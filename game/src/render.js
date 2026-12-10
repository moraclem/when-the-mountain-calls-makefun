// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Everything is
// ASCII in one monospace font — the map, the panel, the menus, the title art.
import { CELL_H, CELL_W, COLS, FIELD, LOG_Y, MAP_X, MAP_Y, PALETTE, PANEL_W, PANEL_X, REGIONS, ROWS, T } from './config.js';
import { gearLine } from './gear.js';
import { beastOptions, wolfOptions } from './encounters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ENCOUNTER = 'encounter';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const MONO = '"DejaVu Sans Mono", "Liberation Mono", Menlo, Consolas, monospace';
const MAP_FONT = `15px ${MONO}`;
const PANEL_FONT = `14px ${MONO}`;
const PANEL_BIG = `bold 17px ${MONO}`;

const TILE_COLORS = {
  [T.WALL]: PALETTE.wall,
  [T.TRAIL]: PALETTE.trail,
  [T.GRASS]: PALETTE.grass,
  [T.SCREE]: PALETTE.scree,
  [T.PINE]: PALETTE.pine,
  [T.ICE]: PALETTE.ice,
  [T.CHASM]: PALETTE.chasm,
  [T.DARK]: PALETTE.dark,
  [T.SNOW]: PALETTE.snow,
  [T.SHRINE]: PALETTE.shrine,
  [T.SIGN]: PALETTE.warn,
  [T.CAIRN]: PALETTE.shrine,
  [T.BELL]: PALETTE.shrine,
  [T.DEN]: PALETTE.beast,
  [T.WOLF]: PALETTE.wolf,
  [T.GEAR]: PALETTE.gear,
  [T.RATION]: PALETTE.ok,
  [T.START]: PALETTE.bright,
};

function wrap(text, width) {
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const current = lines[lines.length - 1];
    if (current.length === 0) lines[lines.length - 1] = word;
    else if (current.length + 1 + word.length <= width) lines[lines.length - 1] = `${current} ${word}`;
    else lines.push(word);
  }
  return lines;
}

const TITLE_ART = [
  '          /\\          ',
  '         /  \\         ',
  '        / /\\ \\        ',
  '       / /  \\ \\       ',
  '      / / /\\ \\ \\      ',
  '     /_/ /  \\ \\_\\     ',
  '    /   /    \\   \\    ',
  '   /___/      \\___\\   ',
];

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, font, color, align = 'left') {
    context.font = font;
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'top';
    context.fillText(value, x, y);
  }

  function drawMap(state) {
    context.fillStyle = PALETTE.mapBg;
    context.fillRect(MAP_X - 4, MAP_Y - 4, COLS * CELL_W + 8, ROWS * CELL_H + 8);
    const p = state.player;
    const hasLantern = p.gear.has('lantern');
    context.font = MAP_FONT;
    context.textAlign = 'left';
    context.textBaseline = 'top';
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const tile = state.grid[y][x];
        // The Hollow is dark: without a lantern you see only the step beside you.
        if (tile === T.DARK && !hasLantern && Math.abs(x - p.x) + Math.abs(y - p.y) > 1) continue;
        const px = MAP_X + x * CELL_W;
        const py = MAP_Y + y * CELL_H;
        if (x === p.x && y === p.y) {
          context.fillStyle = PALETTE.player;
          context.fillText('@', px, py);
          continue;
        }
        context.fillStyle = TILE_COLORS[tile] ?? PALETTE.trail;
        context.fillText(tile, px, py);
      }
    }
    // The quest target glows, so the eye finds it.
    const t = state.target;
    if (!state.quest.done) {
      context.fillStyle = PALETTE.bright;
      context.fillText(state.grid[t.y][t.x], MAP_X + t.x * CELL_W, MAP_Y + t.y * CELL_H);
    }
  }

  function regionIndexAt(state) {
    for (let i = 0; i < 9; i += 1) {
      const rx = i % 3;
      const ry = Math.floor(i / 3);
      const x0 = 2 + rx * 20;
      const y0 = 1 + ry * 8;
      if (state.player.x >= x0 && state.player.x < x0 + 19 && state.player.y >= y0 && state.player.y < y0 + 7) return i;
    }
    return 0;
  }

  function drawPanel(state) {
    const x = PANEL_X;
    const w = PANEL_W;
    context.fillStyle = PALETTE.panelBg;
    context.fillRect(x, MAP_Y - 4, w, ROWS * CELL_H + 8);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(x, MAP_Y - 4, w, ROWS * CELL_H + 8);
    let y = MAP_Y + 8;
    text('WHEN THE MOUNTAIN CALLS', x + 14, y, PANEL_BIG, PALETTE.bright);
    y += 26;
    text(`Seed ${state.seed}   ·   Weather: ${state.weather}${state.changed ? '   ·   PASS CHANGED' : ''}`, x + 14, y, PANEL_FONT, state.changed ? PALETTE.warn : PALETTE.muted);
    y += 24;
    const region = regionIndexAt(state);
    text(`Region ${region + 1}/9 — ${REGIONS[region].name}`, x + 14, y, PANEL_FONT, PALETTE.text);
    y += 22;
    text(`Quest: ${state.quest.short}`, x + 14, y, PANEL_FONT, state.quest.done ? PALETTE.ok : PALETTE.text);
    y += 22;
    text(state.quest.done ? 'Quest: DONE — head home to region 1.' : 'Quest target: the summit (region 9).', x + 14, y, PANEL_FONT, state.quest.done ? PALETTE.ok : PALETTE.muted);
    y += 26;
    text('— Clue —', x + 14, y, PANEL_FONT, PALETTE.bright);
    y += 20;
    if (state.clueKnown) {
      for (const line of wrap(state.quest.clue, 46)) {
        text(line, x + 14, y, PANEL_FONT, PALETTE.ok);
        y += 18;
      }
    } else {
      for (const line of wrap('Not yet found — seek the shrine (S) in region 3, Shrine Hollow.', 46)) {
        text(line, x + 14, y, PANEL_FONT, PALETTE.muted);
        y += 18;
      }
    }
    if (state.decoyRead) {
      y += 4;
      for (const line of wrap(`Decoy sign (do not trust): ${state.quest.decoy}`, 46)) {
        text(line, x + 14, y, PANEL_FONT, PALETTE.warn);
        y += 18;
      }
    }
    y += 8;
    text('— Gear —', x + 14, y, PANEL_FONT, PALETTE.bright);
    y += 20;
    for (const gearKey of ['crampons', 'lantern', 'rope']) {
      text(gearLine(gearKey, state.player.gear.has(gearKey)), x + 14, y, PANEL_FONT, state.player.gear.has(gearKey) ? PALETTE.ok : PALETTE.muted);
      y += 18;
    }
    y += 8;
    const p = state.player;
    const hpBar = '♥'.repeat(p.hp) + '·'.repeat(Math.max(0, p.maxHp - p.hp));
    text(`HP ${hpBar}  ${p.hp}/${p.maxHp}`, x + 14, y, PANEL_FONT, p.hp <= 3 ? PALETTE.hp : PALETTE.text);
    y += 22;
    text(`Rations ${p.rations}    Noise ${p.noise}    Turns ${p.turns}`, x + 14, y, PANEL_FONT, PALETTE.text);
    y += 22;
    text(`Regions visited ${p.regionsVisited.size}/9    Score ${state.scoreValue ?? 0}`, x + 14, y, PANEL_FONT, PALETTE.text);
    y += 26;
    for (const line of wrap('Move: arrows / hjkl · wait: . · rest: R · gear list: I', 46)) {
      text(line, x + 14, y, PANEL_FONT, PALETTE.dim);
      y += 18;
    }
  }

  function drawLog(state) {
    let y = LOG_Y;
    context.fillStyle = PALETTE.panelBg;
    context.fillRect(MAP_X - 4, y - 4, COLS * CELL_W + 8, 62);
    for (const line of state.log.slice(-3)) {
      text(line, MAP_X + 8, y, PANEL_FONT, PALETTE.text);
      y += 19;
    }
    text('All art is original ASCII, drawn for this game. No assets borrowed.', MAP_X + 8, 694, PANEL_FONT, PALETTE.dim);
  }

  function drawEncounter(state) {
    const enc = state.encounter;
    const options = enc.kind === 'beast' ? beastOptions(state) : wolfOptions(state);
    const title = enc.kind === 'beast' ? 'THE WHITE WOLF' : 'WOLF PACK';
    const lines = enc.kind === 'beast'
      ? ['The guardian of the summit bars the den.', 'Choose — each way ends differently.']
      : ['Three grey shapes step onto the trail.', 'Choose — each way ends differently.'];
    const width = 640;
    const height = 150 + options.length * 44;
    // Over the map only: the panel on the right stays readable behind the choice.
    const x = MAP_X + Math.floor((COLS * CELL_W - width) / 2);
    const y = (FIELD.height - height) / 2;
    const centre = x + width / 2;
    context.fillStyle = 'rgba(13,17,23,0.82)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panelBg;
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.warn;
    context.strokeRect(x, y, width, height);
    text(title, centre, y + 22, 'bold 26px ' + MONO, PALETTE.warn, 'center');
    let ly = y + 64;
    for (const line of lines) {
      text(line, centre, ly, PANEL_FONT, PALETTE.text, 'center');
      ly += 20;
    }
    ly += 12;
    for (const option of options) {
      const color = option.disabled ? PALETTE.dim : PALETTE.text;
      text(`[${option.key}] ${option.label}`, x + 40, ly, 'bold 17px ' + MONO, color);
      text(option.detail, x + 40, ly + 22, PANEL_FONT, color);
      ly += 44;
    }
  }

  function drawTitle(state, best) {
    // The map and the panel stay visible: the title sits over the map only,
    // so the cover shows the pass AND the seed / region / quest / clue / gear.
    drawMap(state);
    drawPanel(state);
    drawLog(state);
    const width = 640;
    const height = 470;
    const x = MAP_X + Math.floor((COLS * CELL_W - width) / 2);
    const y = 90;
    const centre = x + width / 2;
    context.fillStyle = 'rgba(13,17,23,0.88)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(x, y, width, height);
    let ty = y + 18;
    context.font = `16px ${MONO}`;
    context.fillStyle = PALETTE.snow;
    context.textAlign = 'center';
    context.textBaseline = 'top';
    for (const line of TITLE_ART) {
      context.fillText(line, centre, ty);
      ty += 19;
    }
    text('WHEN THE MOUNTAIN CALLS', centre, ty + 8, 'bold 34px ' + MONO, PALETTE.bright, 'center');
    text('an ASCII roguelike · nine regions · one quest', centre, ty + 54, PANEL_FONT, PALETTE.muted, 'center');
    const lines = [
      `Seed ${state.seed} — Quest: ${state.quest.title}.`,
      'Arrows / hjkl to move · . to wait · R to rest · I for gear.',
      'Find gear to cross ice, dark and cliffs. Read the shrine\'s true clue.',
      'Finish the quest, then come home — the pass will have changed.',
      best > 0 ? `Best score: ${best}` : '',
      '',
      'Press Enter to climb.',
    ];
    let ly = ty + 92;
    for (const line of lines) {
      if (line) text(line, centre, ly, PANEL_FONT, PALETTE.text, 'center');
      ly += 21;
    }
    text('All art is original ASCII, drawn for this game.', centre, y + height - 30, PANEL_FONT, PALETTE.dim, 'center');
  }

  function drawOutcome(state, won) {
    const o = state.outcome;
    drawMap(state);
    // Over the map only: the panel on the right stays readable behind the outcome.
    const width = 640;
    const height = 430;
    const x = MAP_X + Math.floor((COLS * CELL_W - width) / 2);
    const y = (FIELD.height - height) / 2;
    const centre = x + width / 2;
    context.fillStyle = 'rgba(13,17,23,0.9)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = won ? PALETTE.ok : PALETTE.hp;
    context.strokeRect(x, y, width, height);
    text(won ? 'YOU CAME HOME' : 'THE MOUNTAIN KEEPS YOU', centre, y + 24, 'bold 30px ' + MONO, won ? PALETTE.ok : PALETTE.hp, 'center');
    const lines = [
      o.cause,
      '',
      `Score: ${o.score}`,
      `Regions visited: ${o.regions}/9    Turns: ${o.turns}`,
      `Quest: ${state.quest.title} — ${o.questDone ? 'DONE' : 'not finished'}`,
      `Seed ${state.seed} · ${state.quest.short}`,
      '',
      won ? 'The mountain called. You answered — and came home.' : 'Death ends the run. The mountain waits for the next climber.',
      '',
      'Press Enter to climb again.',
    ];
    let ly = y + 78;
    for (const line of lines) {
      if (line) text(line, centre, ly, PANEL_FONT, PALETTE.text, 'center');
      ly += 22;
    }
    text('All art is original ASCII, drawn for this game.', centre, y + height - 30, PANEL_FONT, PALETTE.dim, 'center');
  }

  /** Paint one frame: the map and panel, then the screen's overlay. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawMap(state);
    drawPanel(state);
    drawLog(state);
    if (screen === SCREEN_ENCOUNTER) drawEncounter(state);
    else if (screen === SCREEN_OVER) drawOutcome(state, false);
    else if (screen === SCREEN_WIN) drawOutcome(state, true);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
