// Keyboard and mouse input for SUNSPROUT GARDEN: tools on keys 1-4, seeds on keys
// 5-0, Space or Enter to end the day, P to pause, M to mute, Esc to close a panel.
// Clicks carry the canvas position of the pointer, so the game can act on the bed
// under it; actions are edge-triggered, so one press means one action.

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;
export const ACTION_SELL = 16;
export const ACTION_CLOSE = 32;

/** Build the input tracker for one canvas. */
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const queue = [];
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let clicked = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function keyFor(event) {
    return event.key.toLowerCase();
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = keyFor(event);
    keys.add(key);
    pressed.add(key);
    if (key === ' ' || key === 'enter') queue.push(ACTION_CONFIRM);
    if (key === 'p') queue.push(ACTION_PAUSE);
    if (key === 'm') queue.push(ACTION_MUTE);
    if (key === 'x') queue.push(ACTION_SELL);
    if (key === 'escape') queue.push(ACTION_CLOSE);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(keyFor(event)));
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    mouseX = point.x;
    mouseY = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const point = canvasPoint(event);
    mouseX = point.x;
    mouseY = point.y;
    mouseDown = true;
    clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** The pointer's position in canvas pixels. */
    get mouse() {
      return { x: mouseX, y: mouseY, down: mouseDown };
    },
    /** Was the canvas clicked since the last call? Clears the flag. */
    takeClick() {
      const was = clicked;
      clicked = false;
      return was;
    },
    /** Is this key held down right now? */
    held(key) {
      return keys.has(key);
    },
    /** The keys pressed down since the last call, in order. Clears the set. */
    takePressed() {
      const list = [...pressed];
      pressed.clear();
      return list;
    },
    /** The action bits queued since the last call. Clears the queue. */
    takeActions() {
      let actions = ACTION_NONE;
      while (queue.length > 0) actions |= queue.shift();
      return actions;
    },
  };
}
