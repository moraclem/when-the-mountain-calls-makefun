// The quest: each seed sets exactly ONE — recover a relic, break a curse, or
// drive out a beast. The shrine in region 3 holds the TRUE clue; the weathered
// sign in the Old Ruins holds a decoy that misleads. Only the true clue lets the
// adventurer finish the quest at the summit.
import { REGIONS } from './config.js';

export const QUEST_TYPES = ['relic', 'curse', 'beast'];

const QUESTS = {
  relic: {
    title: 'Recover the Sunstone Idol',
    short: 'Relic: the Sunstone Idol',
    targetName: 'the cairn of the Sunstone Idol',
    // The true clue, carved at the shrine. It names the one right way.
    clue: 'SHRINE: "Take the Idol only when you stand on the cairn and speak the mountain\'s name: KARA."',
    // The decoy, on the weathered sign in the ruins. It sounds plausible and is wrong.
    decoy: 'SIGN: "The Idol lies beneath the frozen lake — break the ice and dive."',
    attemptWithoutClue: 'The Idol hums and will not move. The shrine\'s inscription holds the rite — find it first.',
    done: 'You speak KARA. The Idol lifts free, warm as sunrise. The quest is done — now get home.',
  },
  curse: {
    title: 'Break the Curse of the Silent Bell',
    short: 'Curse: the Silent Bell',
    targetName: 'the Silent Bell',
    clue: 'SHRINE: "Ring the Bell once, with the hermit\'s name on your lips: ORIN. Never twice."',
    decoy: 'SIGN: "Ring the Bell three times and the curse breaks — the louder the better."',
    attemptWithoutClue: 'The Bell is cold and will not sound. The shrine\'s inscription holds the rite — find it first.',
    done: 'You whisper ORIN and ring once. The Bell sings, the curse unravels like smoke. The quest is done — now get home.',
  },
  beast: {
    title: 'Drive Out the White Wolf',
    short: 'Beast: the White Wolf',
    targetName: 'the White Wolf\'s den',
    clue: 'SHRINE: "The White Wolf is no beast but a guardian. Offer it your last ration and it will go."',
    decoy: 'SIGN: "The White Wolf fears fire — drive it out with a torch and a shout."',
    attemptWithoutClue: 'The White Wolf watches you, unmoving. The shrine\'s inscription holds the truth — find it first.',
    done: 'You lay down your last ration. The White Wolf takes it, bows its great head, and melts into the pines. The quest is done — now get home.',
  },
};

/** Pick the seed's one quest and the texts that go with it. */
export function createQuest(random) {
  const type = random.pick(QUEST_TYPES);
  const def = QUESTS[type];
  return {
    type,
    title: def.title,
    short: def.short,
    targetName: def.targetName,
    clue: def.clue,
    decoy: def.decoy,
    attemptWithoutClue: def.attemptWithoutClue,
    doneText: def.done,
    done: false,
    region: 8, // the quest always waits at the summit, region 9
    regionName: REGIONS[8].name,
  };
}
