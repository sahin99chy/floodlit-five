// Keyboard and mouse, read every frame. WASD or arrows move, Space passes
// (tap) or shoots (hold and release), Shift sprints, M mutes, P pauses.
// Clicking the pitch passes toward the click; clicking a teammate passes to them.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

const MOVE_KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let passHeld = false;
  let passPressed = false;
  let passReleased = false;
  let click = null;
  let pointer = { x: 0, y: 0 };

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Space') {
      passHeld = true;
      passPressed = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'Space') {
      passHeld = false;
      passReleased = true;
    }
  });
  window.addEventListener('blur', () => {
    held.clear();
    passHeld = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    click = { x: pointer.x, y: pointer.y };
    if (event.pointerType === 'mouse') passPressed = true;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });

  return {
    /** Normalised move direction from the held keys, {x, y} or {x:0,y:0}. */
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
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length };
    },
    sprinting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    passHeld() {
      return passHeld;
    },
    /** True once when Space (or a click) starts; consumed by takePass. */
    takePassPress() {
      const value = passPressed;
      passPressed = false;
      return value;
    },
    /** True once when Space is released; consumed by takePassRelease. */
    takePassRelease() {
      const value = passReleased;
      passReleased = false;
      return value;
    },
    /** The latest click in canvas pixels, once; null when there was none. */
    takeClick() {
      const value = click;
      click = null;
      return value;
    },
    /** Difficulty picked on the title screen: 'amateur' | 'pro' | 'legend' or null. */
    takeDifficulty() {
      if (pressed.has('Digit1')) return 'amateur';
      if (pressed.has('Digit2')) return 'pro';
      if (pressed.has('Digit3')) return 'legend';
      return null;
    },
    pointer() {
      return pointer;
    },
    /** One-shot actions (confirm, pause, mute, restart) since the last call. */
    takeActions() {
      let actions = 0;
      if (pressed.has('Space') || pressed.has('Enter')) actions |= ACTION_CONFIRM;
      if (pressed.has('KeyP') || pressed.has('Escape')) actions |= ACTION_PAUSE;
      if (pressed.has('KeyM')) actions |= ACTION_MUTE;
      if (pressed.has('KeyR')) actions |= ACTION_RESTART;
      pressed.clear();
      return actions;
    },
  };
}
