// Constants for When the Mountain Calls: the field, the palette, the nine regions
// of the pass, the gear that gates its dangers, and the tuning numbers the world
// and the renderer share. Nothing here knows about the DOM or the keyboard.
export const COLS = 62;
export const ROWS = 26;

// Logical playfield the renderer scales to the window.
export const FIELD = { width: 1280, height: 720 };
export const MAP_X = 16;
export const MAP_Y = 14;
export const CELL_W = 13;
export const CELL_H = 23;
export const PANEL_X = 840;
export const PANEL_W = 424;
export const LOG_Y = 628;

// Terrain glyphs. Each one is a single ASCII character the player reads at a glance.
export const T = {
  WALL: '#',
  TRAIL: '.',
  GRASS: ',',
  SCREE: '^',
  PINE: 'T',
  ICE: '~',
  CHASM: '=',
  DARK: ':',
  SNOW: '*',
  SHRINE: 'S',
  SIGN: '?',
  CAIRN: 'O',
  BELL: 'B',
  DEN: 'W',
  WOLF: 'w',
  GEAR: '!',
  RATION: 'r',
  START: 'H',
};

// The nine regions, in reading order, with the theme that paints each one.
export const REGIONS = [
  { name: 'Pine Gate', theme: 'pine' },
  { name: 'Scree Field', theme: 'scree' },
  { name: 'Shrine Hollow', theme: 'shrine' },
  { name: 'Wolfwood', theme: 'wolves' },
  { name: 'The Hollow', theme: 'dark' },
  { name: 'Cliff Pass', theme: 'cliff' },
  { name: 'Icefall', theme: 'ice' },
  { name: 'Old Ruins', theme: 'ruins' },
  { name: 'The Summit', theme: 'summit' },
];

// Gear: what it is, where the pass hides it, and which danger it opens.
export const GEAR = {
  crampons: { name: 'Crampons', glyph: '!', verb: 'crampons', region: 2, blurb: 'steel teeth for the ice' },
  lantern: { name: 'Lantern', glyph: '!', verb: 'lantern', region: 3, blurb: 'light for the dark Hollow' },
  rope: { name: 'Rope', glyph: '!', verb: 'rope', region: 7, blurb: 'rope for the cliff gaps' },
};

export const PALETTE = {
  backdrop: '#0d1117',
  mapBg: '#10151d',
  panelBg: '#151b26',
  panelEdge: '#2b3648',
  text: '#d7dee8',
  bright: '#f2c14e',
  muted: '#8b98a9',
  dim: '#4a5568',
  hp: '#e5534b',
  ok: '#7bd88a',
  warn: '#e8a33d',
  wall: '#5a6b7f',
  trail: '#9aa7b5',
  grass: '#6f9e5f',
  scree: '#a08b6d',
  pine: '#4e8f5a',
  ice: '#7fc4d8',
  chasm: '#3d4a5c',
  dark: '#232c3a',
  snow: '#cfe3ef',
  shrine: '#e8c96a',
  wolf: '#c98a5a',
  beast: '#e5534b',
  player: '#ffd166',
  gear: '#7fd8c9',
};

export const PLAYER_HP = 10;
export const PLAYER_RATIONS = 3;
export const BEST_KEY = 'mountain-calls-best';
