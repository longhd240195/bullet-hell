(function (root) {
  const state = { up: false, down: false, left: false, right: false, mouseX: 0, mouseY: 0, firing: false };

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

  function attach(canvas) {
    window.addEventListener('keydown', (e) => handleKeyDown(e.code));
    window.addEventListener('keyup', (e) => handleKeyUp(e.code));
    window.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      handleMouseMove(e.clientX - rect.left, e.clientY - rect.top);
    });
    window.addEventListener('mousedown', (e) => handleMouseDown(e.button));
    window.addEventListener('mouseup', (e) => handleMouseUp(e.button));
  }

  const Input = { state, handleKeyDown, handleKeyUp, handleMouseMove, handleMouseDown, handleMouseUp, attach };

  root.BH = root.BH || {};
  root.BH.Input = Input;
  if (typeof module !== 'undefined' && module.exports) module.exports = Input;
})(typeof window !== 'undefined' ? window : globalThis);
