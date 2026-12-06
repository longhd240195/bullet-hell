(function (root) {
  const C = (typeof module !== 'undefined' && module.exports) ? require('./constants.js') : root.BH.Constants;

  const state = {
    up: false, down: false, left: false, right: false, mouseX: 0, mouseY: 0, firing: false,
    moveVector: null, aimVector: null
  };

  const activeTouches = {};

  const KEY_TO_DIRECTION = { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };

  function handleKeyDown(code) {
    const dir = KEY_TO_DIRECTION[code];
    if (dir) state[dir] = true;
  }

  function handleKeyUp(code) {
    const dir = KEY_TO_DIRECTION[code];
    if (dir) state[dir] = false;
  }

  function handleMouseMove(x, y) {
    state.mouseX = x;
    state.mouseY = y;
  }

  function handleMouseDown(button) {
    if (button === 0) state.firing = true;
  }

  function handleMouseUp(button) {
    if (button === 0) state.firing = false;
  }

  function zoneForX(x) {
    return x < C.CANVAS_WIDTH / 2 ? 'move' : 'aim';
  }

  function computeStickVector(anchor, current, deadzone) {
    const dx = current.x - anchor.x;
    const dy = current.y - anchor.y;
    const dist = Math.hypot(dx, dy);
    if (dist < deadzone) return { x: 0, y: 0 };
    return { x: dx / dist, y: dy / dist };
  }

  function stickAnchor(zone) {
    return {
      x: zone === 'move' ? C.TOUCH_STICK_MARGIN : C.CANVAS_WIDTH - C.TOUCH_STICK_MARGIN,
      y: C.CANVAS_HEIGHT - C.TOUCH_STICK_MARGIN
    };
  }

  function applyStick(touch, x, y) {
    const vec = computeStickVector(touch.anchor, { x, y }, C.TOUCH_STICK_DEADZONE);
    if (touch.zone === 'move') {
      state.moveVector = vec;
    } else if (vec.x !== 0 || vec.y !== 0) {
      state.aimVector = vec;
    }
  }

  function handleTouchStart(id, x, y) {
    const zone = zoneForX(x);
    const touch = { zone, anchor: stickAnchor(zone), current: { x, y } };
    activeTouches[id] = touch;
    if (zone === 'aim') {
      state.firing = true;
      if (!state.aimVector) state.aimVector = { x: 1, y: 0 };
    }
    applyStick(touch, x, y);
  }

  function handleTouchMove(id, x, y) {
    const touch = activeTouches[id];
    if (!touch) return;
    touch.current = { x, y };
    applyStick(touch, x, y);
  }

  function handleTouchEnd(id) {
    const touch = activeTouches[id];
    if (!touch) return;
    if (touch.zone === 'move') {
      state.moveVector = { x: 0, y: 0 };
    } else {
      state.firing = false;
    }
    delete activeTouches[id];
  }

  function canvasPoint(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  function attach(canvas) {
    window.addEventListener('keydown', (e) => handleKeyDown(e.code));
    window.addEventListener('keyup', (e) => handleKeyUp(e.code));
    window.addEventListener('mousemove', (e) => {
      const p = canvasPoint(canvas, e.clientX, e.clientY);
      handleMouseMove(p.x, p.y);
    });
    window.addEventListener('mousedown', (e) => handleMouseDown(e.button));
    window.addEventListener('mouseup', (e) => handleMouseUp(e.button));

    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const p = canvasPoint(canvas, t.clientX, t.clientY);
        handleTouchStart(t.identifier, p.x, p.y);
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const p = canvasPoint(canvas, t.clientX, t.clientY);
        handleTouchMove(t.identifier, p.x, p.y);
      }
    }, { passive: false });
    const endTouch = (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) handleTouchEnd(t.identifier);
    };
    canvas.addEventListener('touchend', endTouch, { passive: false });
    canvas.addEventListener('touchcancel', endTouch, { passive: false });
  }

  const Input = {
    state, activeTouches,
    handleKeyDown, handleKeyUp, handleMouseMove, handleMouseDown, handleMouseUp,
    zoneForX, computeStickVector, stickAnchor, handleTouchStart, handleTouchMove, handleTouchEnd,
    attach
  };

  root.BH = root.BH || {};
  root.BH.Input = Input;
  if (typeof module !== 'undefined' && module.exports) module.exports = Input;
})(typeof window !== 'undefined' ? window : globalThis);
