// Input: keyboard state plus click helpers for the menu buttons.
export function makeInput() {
  const keys = {};
  const input = {
    keys,
    get up() { return !!(keys.ArrowUp || keys.KeyW); },
    get down() { return !!(keys.ArrowDown || keys.KeyS); },
    get left() { return !!(keys.ArrowLeft || keys.KeyA); },
    get right() { return !!(keys.ArrowRight || keys.KeyD); },
    get nitro() { return !!(keys.ShiftLeft || keys.ShiftRight); },
    useItem: false,
    paused: false,
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' && !e.repeat) input.useItem = true;
    if (e.code === 'KeyP' && !e.repeat) input.paused = !input.paused;
    keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; });
  return input;
}

export function onClick(id, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', fn);
}
