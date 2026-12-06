#!/usr/bin/env node
// Dev-only tool, not shipped with the game and not loaded by index.html.
// Scans one or more PNG spritesheets for connected regions of non-transparent
// pixels and prints a candidate {sheet, x, y, w, h} bounding box for each,
// to be hand-curated into assets/sprite-manifest.js.
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function readPng(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = buf.subarray(0, 8);
  const expected = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!sig.equals(expected)) throw new Error(`${filePath} is not a PNG`);

  let offset = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  let palette = null; // array of [r,g,b]
  let trns = null; // array of alpha per palette index
  const idatChunks = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + length);

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data.readUInt8(8);
      colorType = data.readUInt8(9);
    } else if (type === 'PLTE') {
      palette = [];
      for (let i = 0; i < data.length; i += 3) {
        palette.push([data[i], data[i + 1], data[i + 2]]);
      }
    } else if (type === 'tRNS') {
      trns = Array.from(data);
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }

    offset += 8 + length + 4; // length + type + data + crc
  }

  if (colorType !== 3 || bitDepth !== 8) {
    throw new Error(`${filePath}: only 8-bit palette (colorType 3) PNGs are supported by this tool`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bytesPerPixel = 1;
  const stride = width * bytesPerPixel;
  const alpha = new Uint8Array(width * height);
  const indexGrid = new Uint8Array(width * height);

  let pos = 0;
  let prevRow = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const filterType = raw[pos];
    pos += 1;
    const row = raw.subarray(pos, pos + stride);
    pos += stride;
    const out = new Uint8Array(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bytesPerPixel ? out[x - bytesPerPixel] : 0;
      const b = prevRow[x];
      const c = x >= bytesPerPixel ? prevRow[x - bytesPerPixel] : 0;
      let predictor;
      switch (filterType) {
        case 0: predictor = 0; break;
        case 1: predictor = a; break;
        case 2: predictor = b; break;
        case 3: predictor = Math.floor((a + b) / 2); break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          predictor = (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
          break;
        }
        default: throw new Error(`unsupported PNG filter type ${filterType}`);
      }
      out[x] = (row[x] + predictor) & 0xff;
    }
    for (let x = 0; x < width; x++) {
      const idx = out[x];
      indexGrid[y * width + x] = idx;
      const a = trns && idx < trns.length ? trns[idx] : 255;
      alpha[y * width + x] = a;
    }
    prevRow = out;
  }

  return { width, height, alpha };
}

function findRegions(width, height, alpha, minPixels) {
  const visited = new Uint8Array(width * height);
  const regions = [];
  const stack = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const start = y * width + x;
      if (visited[start] || alpha[start] <= 10) continue;

      stack.length = 0;
      stack.push(start);
      visited[start] = 1;
      let minX = x, maxX = x, minY = y, maxY = y, count = 0;

      while (stack.length) {
        const p = stack.pop();
        const py = Math.floor(p / width);
        const px = p % width;
        count++;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;

        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = px + dx, ny = py + dy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const np = ny * width + nx;
            if (!visited[np] && alpha[np] > 10) {
              visited[np] = 1;
              stack.push(np);
            }
          }
        }
      }

      if (count >= minPixels) {
        regions.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, pixels: count });
      }
    }
  }

  regions.sort((a, b) => (a.y - b.y) || (a.x - b.x));
  return regions;
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: node tools/scan-sprites.js <sheet.png> [more.png ...]');
  process.exit(1);
}

for (const file of files) {
  const sheet = path.basename(file, path.extname(file));
  const { width, height, alpha } = readPng(file);
  const regions = findRegions(width, height, alpha, 15);
  console.log(`== ${sheet} (${file}) size=${width}x${height} regions=${regions.length} ==`);
  for (const r of regions) {
    console.log(`  {sheet:"${sheet}", x:${r.x}, y:${r.y}, w:${r.w}, h:${r.h}} // ${r.pixels}px`);
  }
}
