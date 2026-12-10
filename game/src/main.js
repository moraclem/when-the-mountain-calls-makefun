// Boot and the one loop: the game is turn-based, so each queued keypress is one
// turn — move, wait, rest, or answer a choice — and the renderer paints what is
// there. The game moves between five screens: title, play, encounter, won and
// over.
//
// ?seed=N fixes the pass. ?shot=start|play|return|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, PHASE_ENCOUNTER, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, PHASE_WIN } from './world.js';
import { resolveEncounter } from './encounters.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer, SCREEN_ENCOUNTER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function screenFor(state) {
  if (state.phase === PHASE_TITLE) return SCREEN_TITLE;
  if (state.phase === PHASE_ENCOUNTER) return SCREEN_ENCOUNTER;
  if (state.phase === PHASE_OVER) return SCREEN_OVER;
  if (state.phase === PHASE_WIN) return SCREEN_WIN;
  return SCREEN_PLAY;
}

function runShot(name) {
  const scene = stageShot(name, world);
  world.state.scoreValue = world.score();
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;
  let best = readBest();

  function announce(message) {
    status.textContent = message;
  }

  function refreshScore() {
    world.state.scoreValue = world.score();
  }

  function startGame() {
    world.reset();
    world.start();
    screen = SCREEN_PLAY;
    refreshScore();
    announce(`Playing. Seed ${world.state.seed}. Quest: ${world.state.quest.title}.`);
  }

  function endRun() {
    const outcome = world.state.outcome;
    if (world.state.phase === PHASE_WIN) {
      screen = SCREEN_WIN;
      announce(`You came home. Score ${outcome.score}.`);
    } else {
      screen = SCREEN_OVER;
      announce(`The mountain keeps you. Score ${outcome.score}.`);
    }
    if (outcome.score > best) {
      best = outcome.score;
      saveBest(best);
    }
    refreshScore();
  }

  function resolveChoice(choice) {
    const state = world.state;
    if (state.phase !== PHASE_ENCOUNTER) return;
    const kind = state.encounter.kind;
    const result = resolveEncounter(state, kind, choice, {
      next: () => Math.random(),
    });
    for (const line of result.lines) world.say(line);
    if (!result.closed) {
      announce('That choice is not open to you — choose again.');
      return;
    }
    state.encounter = null;
    if (result.questDone) {
      world.changePass();
      world.say('The way home is the way you came — but the pass has changed.');
    }
    if (state.player.hp <= 0) {
      world.die(kind === 'beast' ? 'the White Wolf' : 'the wolf pack');
      endRun();
      return;
    }
    state.phase = PHASE_PLAY;
    screen = SCREEN_PLAY;
    refreshScore();
    announce(result.lines[result.lines.length - 1] ?? 'The trail is quiet again.');
  }

  function handleMoves() {
    const state = world.state;
    for (const move of input.takeMoves()) {
      if (state.phase !== PHASE_PLAY) break;
      if (move === 'wait') world.wait();
      else if (move === 'rest') world.rest();
      else if (move === 'gear') {
        const carried = [...state.player.gear];
        world.say(carried.length === 0 ? 'You carry no gear yet — the pass hides crampons, a lantern and rope.' : `Gear: ${carried.join(', ')}.`);
      } else world.move(move[0], move[1]);
      if (state.phase === PHASE_WIN || state.phase === PHASE_OVER) {
        endRun();
        return;
      }
    }
    for (const choice of input.takeChoices()) resolveChoice(choice);
    refreshScore();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER || screen === SCREEN_WIN) startGame();
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    handleMoves();
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) announce('Paused — the mountain waits.');
  });

  announce('When the Mountain Calls. Press Enter to climb.');
  refreshScore();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
