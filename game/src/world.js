// The world: a seeded pass of nine connected regions, the quest that waits at
// its summit, the gear that gates its dangers, and the turn rules. No drawing
// and no browser here — the renderer reads state, the input feeds it actions,
// and shots.js stages scenes through the same public functions a player uses.
import { COLS, GEAR, PLAYER_HP, PLAYER_RATIONS, REGIONS, ROWS, T } from './config.js';
import { createRandom } from './random.js';
import { createQuest } from './quest.js';
import { blockedReason } from './gear.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_ENCOUNTER = 'encounter';
export const PHASE_OVER = 'over';
export const PHASE_WIN = 'win';

// Region rectangles: three across, three down, one wall column/row between them.
function regionRect(index) {
  const rx = index % 3;
  const ry = Math.floor(index / 3);
  return { x0: 2 + rx * 20, y0: 1 + ry * 8, w: 19, h: 7 };
}

function key(x, y) {
  return `${x},${y}`;
}

export function createWorld(random) {
  const seed = random.seed;
  let state = null;

  function build() {
    // A fresh PRNG from the seed on every build: a reset rebuilds the exact
    // same pass, quest and clues a fresh game has, not the next draw.
    const rng = createRandom(seed);
    const quest = createQuest(rng);
    const grid = [];
    for (let y = 0; y < ROWS; y += 1) grid.push(new Array(COLS).fill(T.WALL));

    // Carve each region's floor in its theme.
    for (let index = 0; index < 9; index += 1) {
      const r = regionRect(index);
      const theme = REGIONS[index].theme;
      for (let y = r.y0; y < r.y0 + r.h; y += 1) {
        for (let x = r.x0; x < r.x0 + r.w; x += 1) {
          let tile = T.TRAIL;
          if (theme === 'pine') tile = rng.next() < 0.55 ? T.GRASS : T.TRAIL;
          else if (theme === 'scree') tile = rng.next() < 0.45 ? T.SCREE : T.TRAIL;
          else if (theme === 'wolves') tile = rng.next() < 0.5 ? T.GRASS : T.TRAIL;
          else if (theme === 'dark') tile = T.DARK;
          else if (theme === 'cliff') tile = T.TRAIL;
          else if (theme === 'ice') tile = T.TRAIL;
          else if (theme === 'ruins') tile = rng.next() < 0.3 ? T.SCREE : T.TRAIL;
          else if (theme === 'summit') tile = rng.next() < 0.35 ? T.SNOW : T.TRAIL;
          grid[y][x] = tile;
        }
      }
    }

    // Pines in Pine Gate, a scree drift in the Scree Field.
    const pines = regionRect(0);
    for (let i = 0; i < 14; i += 1) grid[pines.y0 + rng.int(7)][pines.x0 + rng.int(19)] = T.PINE;

    // The Cliff Pass: a full-width chasm band — cross it only with rope.
    const cliff = regionRect(5);
    for (let x = cliff.x0; x < cliff.x0 + cliff.w; x += 1) grid[cliff.y0 + 3][x] = T.CHASM;

    // The Icefall: a full-width ice band — cross it only with crampons.
    const ice = regionRect(6);
    for (let x = ice.x0; x < ice.x0 + ice.w; x += 1) grid[ice.y0 + 3][x] = T.ICE;

    // Corridors between neighbours: horizontal at mid-height, vertical at mid-width.
    const corridors = {};
    function hCorridor(a, b) {
      const ra = regionRect(a);
      const y = ra.y0 + 3;
      const from = ra.x0 + ra.w - 1;
      const to = regionRect(b).x0;
      const tiles = [];
      for (let x = from; x <= to; x += 1) {
        grid[y][x] = T.TRAIL;
        tiles.push({ x, y });
      }
      corridors[`h${a}${b}`] = tiles;
    }
    function vCorridor(a, b) {
      const ra = regionRect(a);
      const x = ra.x0 + 9;
      const from = ra.y0 + ra.h - 1;
      const to = regionRect(b).y0;
      const tiles = [];
      for (let y = from; y <= to; y += 1) {
        grid[y][x] = T.TRAIL;
        tiles.push({ x, y });
      }
      corridors[`v${a}${b}`] = tiles;
    }
    hCorridor(0, 1); hCorridor(1, 2); hCorridor(3, 4); hCorridor(4, 5); hCorridor(6, 7); hCorridor(7, 8);
    vCorridor(0, 3); vCorridor(1, 4); vCorridor(2, 5); vCorridor(3, 6); vCorridor(4, 7); vCorridor(5, 8);

    // The shrine (true clue) in Shrine Hollow, the decoy sign in the Old Ruins.
    const shrineR = regionRect(2);
    const shrine = { x: shrineR.x0 + 9, y: shrineR.y0 + 3 };
    grid[shrine.y][shrine.x] = T.SHRINE;
    const ruinsR = regionRect(7);
    const sign = { x: ruinsR.x0 + 4, y: ruinsR.y0 + 3 };
    grid[sign.y][sign.x] = T.SIGN;

    // The quest target at the summit, by quest type.
    const summitR = regionRect(8);
    const target = { x: summitR.x0 + 9, y: summitR.y0 + 3 };
    grid[target.y][target.x] = quest.type === 'relic' ? T.CAIRN : quest.type === 'curse' ? T.BELL : T.DEN;

    // Gear, hidden where the pass keeps it: crampons by the shrine, the lantern
    // at an abandoned camp in Wolfwood, the rope in a climber's cache in the ruins.
    const gearAt = new Map();
    function placeGear(gearKey, region, dx, dy) {
      const r = regionRect(region);
      const x = r.x0 + dx;
      const y = r.y0 + dy;
      grid[y][x] = T.GEAR;
      gearAt.set(key(x, y), gearKey);
    }
    placeGear('crampons', 2, 5, 5);
    placeGear('lantern', 3, 14, 1);
    placeGear('rope', 7, 14, 5);

    // A few rations cached along the way.
    const rationSpots = [{ x: regionRect(0).x0 + 15, y: regionRect(0).y0 + 5 }, { x: regionRect(1).x0 + 3, y: regionRect(1).y0 + 1 }, { x: regionRect(5).x0 + 15, y: regionRect(5).y0 + 5 }];
    for (const spot of rationSpots) grid[spot.y][spot.x] = T.RATION;

    // The wolf pack, in Wolfwood.
    const wolfR = regionRect(3);
    const wolves = [
      { x: wolfR.x0 + 13, y: wolfR.y0 + 2 },
      { x: wolfR.x0 + 15, y: wolfR.y0 + 3 },
      { x: wolfR.x0 + 13, y: wolfR.y0 + 4 },
    ];
    for (const w of wolves) grid[w.y][w.x] = T.WOLF;

    // The White Wolf, only when the quest is the beast.
    const beast = quest.type === 'beast' ? { x: target.x, y: target.y } : null;

    const startR = regionRect(0);
    const start = { x: startR.x0 + 2, y: startR.y0 + 3 };
    grid[start.y][start.x] = T.START;

    return {
      seed, quest, grid, corridors, shrine, sign, target, gearAt, wolves, beast,
      start,
      phase: PHASE_TITLE,
      weather: 'clear',
      changed: false,
      clueKnown: false,
      decoyRead: false,
      encounter: null,
      sneakCooldown: 0,
      noisePackSpawned: false,
      outcome: null,
      log: [
        'The mountain called. You answered.',
        'Reach the summit (region 9). Find the shrine in region 3 first.',
      ],
      player: {
        x: start.x, y: start.y, hp: PLAYER_HP, maxHp: PLAYER_HP,
        rations: PLAYER_RATIONS, noise: 0, gear: new Set(), turns: 0,
        regionsVisited: new Set([0]),
      },
    };
  }

  function reset() {
    state = build();
  }

  function regionAt(x, y) {
    for (let index = 0; index < 9; index += 1) {
      const r = regionRect(index);
      if (x >= r.x0 && x < r.x0 + r.w && y >= r.y0 && y < r.y0 + r.h) return index;
    }
    return -1;
  }

  function tileAt(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return T.WALL;
    return state.grid[y][x];
  }

  function say(line) {
    state.log.push(line);
    if (state.log.length > 5) state.log.shift();
  }

  function score() {
    const p = state.player;
    return p.regionsVisited.size * 100 + (state.quest.done ? 500 : 0)
      + (state.phase === PHASE_WIN ? 300 : 0)
      + Math.max(0, 150 - p.turns) + p.rations * 10;
  }

  function die(cause) {
    state.player.hp = 0;
    state.phase = PHASE_OVER;
    state.outcome = {
      result: 'dead', cause,
      score: score(),
      regions: state.player.regionsVisited.size,
      questDone: state.quest.done,
      turns: state.player.turns,
    };
    say(`You died — ${cause}.`);
  }

  /** The pass changes on the way back: rockfall buries the old trail east of the
   * Hollow, a goat path opens between the Cliff Pass and the Old Ruins, and snow
   * begins to fall over the lower pass. */
  function changePass() {
    if (state.changed) return;
    state.changed = true;
    state.weather = 'snow';
    for (const tile of state.corridors.h45) state.grid[tile.y][tile.x] = T.WALL;
    // The new goat path: down from the Cliff Pass, then west into the Old Ruins.
    const cliff = regionRect(5);
    const ruins = regionRect(7);
    const px = cliff.x0 + 9;
    for (let y = cliff.y0 + cliff.h - 1; y <= ruins.y0; y += 1) state.grid[y][px] = T.TRAIL;
    for (let x = ruins.x0 + ruins.w - 1; x <= px; x += 1) state.grid[ruins.y0][x] = T.TRAIL;
    // Snow dusts the lower pass.
    for (let index = 0; index < 3; index += 1) {
      const r = regionRect(index);
      for (let i = 0; i < 12; i += 1) {
        const x = r.x0 + random.int(r.w);
        const y = r.y0 + random.int(r.h);
        if (state.grid[y][x] === T.TRAIL) state.grid[y][x] = T.SNOW;
      }
    }
    say('ROCKFALL! The old trail east of the Hollow is buried under stone.');
    say('A goat path opens between the Cliff Pass and the Old Ruins. Snow begins to fall.');
  }

  function finishQuest() {
    state.quest.done = true;
    say(state.quest.doneText);
    changePass();
    say('The way home is the way you came — but the pass has changed.');
  }

  function openEncounter(kind, x, y) {
    state.phase = PHASE_ENCOUNTER;
    state.encounter = { kind, x, y };
    if (kind === 'wolves') say('A wolf pack bars the trail — three grey shapes in the pines.');
    else say('The White Wolf rises from its den, eyes like cold moons.');
  }

  function adjacentWolf(x, y) {
    if (state.sneakCooldown > 0) return null;
    for (const w of state.wolves) {
      if (Math.abs(w.x - x) + Math.abs(w.y - y) === 1) return w;
    }
    return null;
  }

  function afterStep() {
    const p = state.player;
    const region = regionAt(p.x, p.y);
    if (region >= 0) p.regionsVisited.add(region);
    // Noise draws a fresh pack once the trail gets loud.
    if (p.noise >= 6 && state.wolves.length === 0 && !state.noisePackSpawned) {
      state.noisePackSpawned = true;
      const spots = [{ x: p.x + 2, y: p.y }, { x: p.x + 3, y: p.y + 1 }, { x: p.x + 2, y: p.y + 1 }];
      for (const spot of spots) {
        if (tileAt(spot.x, spot.y) === T.TRAIL) {
          state.wolves.push({ x: spot.x, y: spot.y });
          state.grid[spot.y][spot.x] = T.WOLF;
        }
      }
      say('Your noise draws another pack out of the trees!');
    }
    // Stepping onto the quest target tries the rite.
    if (p.x === state.target.x && p.y === state.target.y && !state.quest.done) {
      if (state.quest.type === 'beast') {
        openEncounter('beast', p.x, p.y);
        return;
      }
      if (state.clueKnown) finishQuest();
      else say(state.quest.attemptWithoutClue);
    }
    // A wolf beside the trail starts an encounter.
    const wolf = adjacentWolf(p.x, p.y);
    if (wolf && state.phase === PHASE_PLAY) openEncounter('wolves', wolf.x, wolf.y);
    // Home, quest done: the run is won.
    if (state.quest.done && p.x === state.start.x && p.y === state.start.y) {
      state.phase = PHASE_WIN;
      state.outcome = {
        result: 'won', cause: 'You came home with the quest done.',
        score: score(), regions: p.regionsVisited.size,
        questDone: true, turns: p.turns,
      };
      say('You stand at the trailhead again, quest done. The mountain lets you go.');
    }
  }

  function stepOnto(nx, ny) {
    const p = state.player;
    const tile = tileAt(nx, ny);
    if (tile === T.WALL || tile === T.PINE) {
      say('Rock. The mountain says no.');
      return false;
    }
    const blocked = blockedReason(tile, p.gear);
    if (blocked) {
      say(blocked);
      return false;
    }
    p.x = nx;
    p.y = ny;
    p.turns += 1;
    if (state.sneakCooldown > 0) state.sneakCooldown -= 1;
    // Pickups.
    const gearKey = state.gearAt.get(key(nx, ny));
    if (gearKey) {
      p.gear.add(gearKey);
      state.gearAt.delete(key(nx, ny));
      state.grid[ny][nx] = T.TRAIL;
      say(`Found ${GEAR[gearKey].name} — ${GEAR[gearKey].blurb}.`);
    } else if (tile === T.RATION) {
      p.rations += 1;
      state.grid[ny][nx] = T.TRAIL;
      say('Found a cached ration. +1 ration.');
    } else if (tile === T.SHRINE) {
      if (!state.clueKnown) {
        state.clueKnown = true;
        say('The shrine\'s inscription is the TRUE clue. Read it in the panel.');
      }
    } else if (tile === T.SIGN) {
      if (!state.decoyRead) {
        state.decoyRead = true;
        say('A weathered sign. Its advice smells wrong — the shrine knows better.');
      }
    }
    afterStep();
    return true;
  }

  /** One keyboard turn: move, wait, or rest. Returns false when nothing happened. */
  function move(dx, dy) {
    if (state.phase !== PHASE_PLAY) return false;
    return stepOnto(state.player.x + dx, state.player.y + dy);
  }

  function wait() {
    if (state.phase !== PHASE_PLAY) return false;
    state.player.turns += 1;
    say('You wait, listening to the mountain.');
    return true;
  }

  function rest() {
    if (state.phase !== PHASE_PLAY) return false;
    const p = state.player;
    p.turns += 1;
    p.noise += 1;
    if (p.hp < p.maxHp) {
      p.hp += 1;
      say('You rest a turn, breath steaming. +1 HP, +1 noise.');
    } else {
      say('You rest a turn. Already hale — but the noise carries.');
    }
    return true;
  }

  function start() {
    state.phase = PHASE_PLAY;
    say('You step onto the trail. The mountain is waiting.');
  }

  // ---- staging helpers for the ?shot= scenes (same rules, set-up positions) ----
  function teleport(x, y) {
    state.player.x = x;
    state.player.y = y;
    const region = regionAt(x, y);
    if (region >= 0) state.player.regionsVisited.add(region);
  }

  function giveGear(gearKey) {
    state.player.gear.add(gearKey);
  }

  reset();
  return {
    // A getter: reset() builds a fresh state object, and this always reads the current one.
    get state() {
      return state;
    },
    reset,
    start,
    move,
    wait,
    rest,
    die,
    score,
    regionAt,
    tileAt,
    changePass,
    finishQuest,
    openEncounter,
    teleport,
    giveGear,
    say,
  };
}
