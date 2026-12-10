// The screenshot scenes behind ?shot=start|play|return|end. Each one stages a
// real world through the game's own rules — walking the pass with a simple
// pathfinder, opening a real encounter, finishing the quest through the real
// rite — so the frame is what a short game really looks like, and the same
// seed always gives the same frame.
import { PHASE_ENCOUNTER, PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { resolveEncounter } from './encounters.js';
import { SCREEN_ENCOUNTER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Breadth-first path over walkable tiles (gear gates apply, as in play). */
function findPath(world, from, to) {
  const seen = new Set([`${from.x},${from.y}`]);
  const queue = [{ x: from.x, y: from.y, path: [] }];
  while (queue.length > 0) {
    const node = queue.shift();
    if (node.x === to.x && node.y === to.y) return node.path;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = node.x + dx;
      const ny = node.y + dy;
      const k = `${nx},${ny}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const tile = world.tileAt(nx, ny);
      if (tile === '#' || tile === 'T') continue;
      if (tile === '~' && !world.state.player.gear.has('crampons')) continue;
      if (tile === '=' && !world.state.player.gear.has('rope')) continue;
      if (tile === ':' && !world.state.player.gear.has('lantern')) continue;
      queue.push({ x: nx, y: ny, path: [...node.path, [dx, dy]] });
    }
  }
  return null;
}

/** Walk the path one turn at a time, stopping if an encounter opens. */
function walkPath(world, path) {
  if (!path) return;
  for (const [dx, dy] of path) {
    if (world.state.phase !== PHASE_PLAY) return;
    world.move(dx, dy);
  }
}

/** Settle an open encounter the safe way (lure / offer), back to open play. */
function settleEncounter(world) {
  const state = world.state;
  if (state.phase !== PHASE_ENCOUNTER) return;
  // A fixed friendly roll, so the staged scene is the same every run.
  const result = resolveEncounter(state, state.encounter.kind, '2', { next: () => 0.9 });
  for (const line of result.lines) world.say(line);
  if (result.closed) {
    state.encounter = null;
    state.phase = PHASE_PLAY;
  }
  if (result.questDone && !state.changed) {
    world.changePass();
    world.say('The way home is the way you came — but the pass has changed.');
  }
}

/** Walk toward a tile, settling any encounter the trail throws up, and retry. */
function walkTo(world, target) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const path = findPath(world, world.state.player, target);
    walkPath(world, path);
    if (world.state.player.x === target.x && world.state.player.y === target.y) return;
    if (world.state.phase === PHASE_ENCOUNTER) settleEncounter(world);
    else return;
  }
}

/**
 * Set `world` to the named scene (start, play, return or end) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'return' && name !== 'end') {
    // Cover: the title over the fresh pass, a few turns already walked.
    world.start();
    walkTo(world, { x: state.start.x + 6, y: state.start.y });
    state.phase = PHASE_TITLE;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // An ordinary encounter with a real choice: walk into Wolfwood, pick up the
    // lantern at the abandoned camp, and step beside the pack so the menu opens.
    world.start();
    walkTo(world, { x: 16, y: 10 }); // the lantern, Wolfwood camp
    walkTo(world, { x: 16, y: 11 }); // beside the wolf pack
    if (state.phase === PHASE_PLAY) world.openEncounter('wolves', state.wolves[0].x, state.wolves[0].y);
    return { screen: state.phase === PHASE_ENCOUNTER ? SCREEN_ENCOUNTER : SCREEN_PLAY, best: 0 };
  }
  if (name === 'return') {
    // The changed pass on the way back: quest done through the real rite, the
    // rockfall and the goat path in place, snow falling, halfway home.
    world.start();
    world.giveGear('crampons');
    world.giveGear('lantern');
    world.giveGear('rope');
    state.clueKnown = true;
    walkTo(world, state.target);
    if (!state.quest.done) world.finishQuest();
    walkTo(world, { x: 51, y: 12 }); // back through the Cliff Pass, past the rockfall
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // End: a run that died on the mountain, outcome and credits on screen.
  world.start();
  world.giveGear('crampons');
  walkTo(world, { x: 30, y: 4 }); // deep into the Scree Field
  world.die('a fall on the scree, alone in the cold');
  return { screen: state.phase === PHASE_OVER ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
}
