// Keyboard input for a turn-based game: every keypress is one turn, so presses
// are queued as one-shot actions and taken once by the loop — a press between
// two frames is never lost and never counted twice. Arrows and hjkl move,
// . waits, R rests, I lists gear, Enter starts or restarts, 1/2/3 answer a
// choice menu.
export const ACTION_CONFIRM = 1;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], KeyK: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1], KeyJ: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], KeyH: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0], KeyL: [1, 0],
};
const CONFIRM = new Set(['Enter', 'Space']);
const WAIT = new Set(['Period', 'Numpad5']);
const REST = new Set(['KeyR']);
const GEAR = new Set(['KeyI']);
const CHOICES = new Set(['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3']);

export function createInput() {
  let actions = 0;
  const moves = [];
  const choices = [];

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (Object.hasOwn(MOVES, event.code)) {
      moves.push(MOVES[event.code]);
    } else if (CONFIRM.has(event.code)) {
      actions |= ACTION_CONFIRM;
    } else if (WAIT.has(event.code)) {
      moves.push('wait');
    } else if (REST.has(event.code)) {
      moves.push('rest');
    } else if (GEAR.has(event.code)) {
      moves.push('gear');
    } else if (CHOICES.has(event.code)) {
      choices.push(event.code.replace('Digit', '').replace('Numpad', ''));
    } else return;
    event.preventDefault();
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Queued moves ('wait' / 'rest' / 'gear' or [dx, dy]), oldest first. */
    takeMoves() {
      return moves.splice(0, moves.length);
    },
    /** Queued encounter choices ('1', '2' or '3'), oldest first. */
    takeChoices() {
      return choices.splice(0, choices.length);
    },
  };
}
