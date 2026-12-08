// Keyboard and mouse input. The game reads movement every frame and takes
// one-shot actions (pass, shoot, confirm, restart) out of a queue, so a tap
// is never lost between frames.
export const ACTION_PASS = 1;
export const ACTION_SHOOT = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_RESTART = 8;
export const ACTION_PAUSE = 16;

const MOVE_KEYS = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let mouse = { x: 0, y: 0, clicked: false };
  let mouseShot = false;
  let shootHeld = false;

  function onKeyDown(event) {
    if (MOVE_KEYS[event.code] || event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'KeyX' || event.code === 'KeyK') actions |= ACTION_PASS;
    // Holding Space charges a shot; releasing it fires (see onKeyUp).
    if (event.code === 'Space') shootHeld = true;
    if (event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
  }

  function onKeyUp(event) {
    held.delete(event.code);
    if (event.code === 'Space') {
      shootHeld = false;
      actions |= ACTION_SHOOT;
    }
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, clicked: true };
    mouseShot = true;
    actions |= ACTION_SHOOT;
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top, clicked: mouse.clicked };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);

  return {
    /** Normalised movement direction from the held keys, or [0, 0]. */
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const move = MOVE_KEYS[code];
        if (move) {
          x += move[0];
          y += move[1];
        }
      }
      if (x === 0 && y === 0) return [0, 0];
      const length = Math.hypot(x, y);
      return [x / length, y / length];
    },
    sprinting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    isShootHeld() {
      return shootHeld;
    },
    mousePosition() {
      return { x: mouse.x, y: mouse.y };
    },
    /** Take and clear the queued one-shot actions. */
    takeActions() {
      const taken = actions;
      actions = 0;
      mouse = { x: mouse.x, y: mouse.y, clicked: false };
      return taken;
    },
    /** Was the last shoot action a mouse click (aim at the click)? Clears on read. */
    takeMouseShot() {
      const was = mouseShot;
      mouseShot = false;
      return was;
    },
  };
}
