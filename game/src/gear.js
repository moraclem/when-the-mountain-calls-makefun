// Gear: what the pass hides, and which danger each piece opens. A region's
// hazard tiles refuse the adventurer until the right gear is carried — the gear
// shapes every route decision, because the pass is crossed on foot, one turn
// at a time.
import { GEAR, T } from './config.js';

/** The gear pieces, in the order the panel lists them. */
export function gearList() {
  return ['crampons', 'lantern', 'rope'].map((key) => ({ key, ...GEAR[key] }));
}

/**
 * Why the adventurer may not step on `tile` with the gear they carry, or null
 * when the step is allowed. Ice wants crampons, a chasm wants rope, the dark
 * of the Hollow wants a lantern.
 */
export function blockedReason(tile, gear) {
  if (tile === T.ICE && !gear.has('crampons')) return 'The ice is too slick — you need crampons.';
  if (tile === T.CHASM && !gear.has('rope')) return 'The gap is too wide to jump — you need rope.';
  if (tile === T.DARK && !gear.has('lantern')) return 'Too dark to enter — you need a lantern.';
  return null;
}

/** One line for the panel: a tick for carried gear, a dash for gear still out there. */
export function gearLine(key, carried) {
  const def = GEAR[key];
  return `${carried ? '[x]' : '[ ]'} ${def.name} — ${def.blurb}`;
}
