// input.js — keyboard and mouse input for Starfall Charter.
// Produces one plain input object per frame: movement keys, aim in world
// coordinates, fire held, and edge-triggered actions (scan, mine, jump,
// map, launch, restart). The engine never reads the DOM itself.

export function createInput(canvas) {
  const keys = {};
  const mouse = { x: 640, y: 360, down: false };
  const pressed = {};
  window.addEventListener('keydown', (event) => {
    if (!keys[event.code]) pressed[event.code] = true;
    keys[event.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keys[event.code] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    mouse.down = true;
    mouse.x = event.offsetX;
    mouse.y = event.offsetY;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  return {
    keys,
    mouse,
    pressed,
    // Read the current frame's input, then clear edge triggers.
    read(camX, camY) {
      const out = {
        up: !!(keys.KeyW || keys.ArrowUp),
        down: !!(keys.KeyS || keys.ArrowDown),
        left: !!(keys.KeyA || keys.ArrowLeft),
        right: !!(keys.KeyD || keys.ArrowRight),
        fire: mouse.down,
        aimX: mouse.x + camX,
        aimY: mouse.y + camY,
        scan: !!pressed.KeyE,
        mine: !!pressed.KeyQ,
        jump: pressed.BracketRight ? 1 : pressed.BracketLeft ? -1 : 0,
        map: !!pressed.KeyM,
        codex: !!pressed.KeyC,
        launch: !!pressed.Enter,
        restart: !!pressed.KeyR,
        modeKey: null,
      };
      for (let n = 1; n <= 8; n++) {
        if (pressed[`Digit${n}`]) out.modeKey = n - 1;
      }
      for (const k of Object.keys(pressed)) pressed[k] = false;
      return out;
    },
  };
}
