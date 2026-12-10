// Encounters: the ordinary dangers of the pass, each one a real choice. A wolf
// pack is not a wall to walk through — fight it, feed it, or slip past it, and
// each way ends differently: hit points, rations, or noise. The White Wolf at
// the summit is the beast quest itself, and only the true clue's way finishes it.
export const ENCOUNTER_WOLVES = 'wolves';
export const ENCOUNTER_BEAST = 'beast';

/** The choice menu an encounter shows. `need` names what an option costs. */
export function wolfOptions(state) {
  return [
    { key: '1', label: 'Fight them off', detail: 'risk 2 HP — win meat (+1 ration)' },
    { key: '2', label: 'Lure them with rations', detail: state.player.rations > 0 ? 'costs 1 ration — safe' : 'no rations left!', disabled: state.player.rations <= 0 },
    { key: '3', label: 'Sneak past', detail: '+2 noise — they may notice you' },
  ];
}

export function beastOptions(state) {
  return [
    { key: '1', label: 'Fight the White Wolf', detail: 'hard fight — risk 3 HP' },
    { key: '2', label: 'Offer your last ration', detail: state.player.rations > 0 ? 'the shrine\'s way — ends the quest' : 'no rations left!', disabled: state.player.rations <= 0 },
    { key: '3', label: 'Slip away', detail: 'the quest waits — no harm done' },
  ];
}

/**
 * Resolve one choice against the encounter. Returns the lines the log shows.
 * Every branch changes something: HP, rations, noise, or the quest itself.
 */
export function resolveEncounter(state, kind, choice, random) {
  const player = state.player;
  const lines = [];
  if (kind === ENCOUNTER_WOLVES) {
    if (choice === '1') {
      if (random.next() < 0.55) {
        player.rations += 1;
        lines.push('You drive the pack off with your staff! +1 ration (wolf meat).');
      } else {
        player.hp -= 2;
        lines.push('The pack tears at you before it breaks — 2 HP. They scatter.');
      }
      state.wolves = state.wolves.filter((w) => w.x !== state.encounter.x || w.y !== state.encounter.y);
    } else if (choice === '2') {
      if (player.rations <= 0) {
        lines.push('No rations to offer. The pack closes in — choose again.');
        return { lines, closed: false };
      }
      player.rations -= 1;
      lines.push('You toss a ration into the snow. The pack takes it and melts away. -1 ration.');
      state.wolves = state.wolves.filter((w) => w.x !== state.encounter.x || w.y !== state.encounter.y);
    } else {
      player.noise += 2;
      if (random.next() < 0.35) {
        player.hp -= 1;
        lines.push('A wolf catches your scent — a snap at your heels, -1 HP, +2 noise.');
      } else {
        lines.push('You slip past low and slow, breath held. +2 noise.');
      }
      state.sneakCooldown = 6;
    }
    return { lines, closed: true };
  }
  // The White Wolf, the beast quest.
  if (choice === '1') {
    if (random.next() < 0.4) {
      lines.push('Against all odds you drive the White Wolf off! But it is not gone — the quest waits.');
    } else {
      player.hp -= 3;
      lines.push('The White Wolf is too fast, too strong — 3 HP. It lets you crawl away.');
    }
    return { lines, closed: true };
  }
  if (choice === '2') {
    if (player.rations <= 0) {
      lines.push('No rations to offer. The White Wolf watches — choose again.');
      return { lines, closed: false };
    }
    player.rations -= 1;
    lines.push(state.quest.doneText);
    state.quest.done = true;
    state.beast = null;
    return { lines, closed: true, questDone: true };
  }
  lines.push('You back away slowly. The White Wolf lets you go — for now.');
  return { lines, closed: true };
}
