// The site's words and which pictures go where. Names and lines come from the game's own files wherever the game
// has them (so a rename in the game shows up here on the next build); the rest is written for the site, in the
// game's voice: kid friendly, no violent words, never "run" or "turn game".
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GAME } from './paths.mjs';

const game = (p) => import(pathToFileURL(join(GAME, p)).href);

const names = await game('src/game/names.ts');
const words = await game('src/game/screens/setup/words.ts');
const strings = await game('src/game/strings.ts');
const perks = await game('src/game/perks/index.ts');
const streaks = await game('src/game/perks/streak-words.ts');
const { ACHIEVEMENTS } = await game('steam/app/achievements.mjs');

/** Gameplay stills (the film's final1080/<name>.jpg) by where they show. */
export const STILLS = {
  features: {
    fling: '04-sling__c-first',
    scoop: '03-logo__b-first',
    build: '13-builder__c-first',
    online: '50-online__a-first',
    split: '49-split__a-first',
    bots: '22-break__b-side',
    daily: '33-place-dino__c-orbit',
    streaks: '39-carpet__c-drone',
  },
  modes: {
    ffa: '42-ffa__c-first',
    teams: '43-teams__c-first',
    gems: '44-gems__a-first',
    cube: '45-cube__c-chase',
    hill: '46-hill__c-chase',
    fort: '47-fort__c-drone',
    paint: '48-paint__a-drone',
  },
  builder: '41-builder__c-lab',
  gallery: [
    '02-open-rocket__a-first',
    '01-open-ranger__b-first',
    '30-place-city__b-drone',
    '05-catapult__a-first',
    '37-giantmode__b-side',
    '33b-comet__b-comet',
    '12-clone__b-third',
    '31-place-moon__b-orbit',
    '17-sticky__b-first',
    '25-jetpack__a-chase',
    '38-bitstorm__c-first',
    '34-night__c-first',
    '24-fort__a-high',
    '53-end__c-drone',
  ],
};
/** Every still the page uses. */
export const ALL_STILLS = [
  ...new Set(
    Object.values(STILLS).flatMap((v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v : Object.values(v))),
  ),
];

/** A still's file stem on the site (the film's name without the camera suffix). */
export const slug = (name) => name.replace(/__.*$/, '');

export const TAGLINE = strings.COPY.tagline; // "Fling bits, blast your friends into bits!"
export const PITCH =
  'A bright voxel arena where every blaster flings real bits. Break it, scoop it up, fling it back, build a fort and blast your friends into bits.';
export const DESCRIPTION =
  'BlasTaBits: a bright voxel arena for ages 10 and up. Fling bits, scoop up what breaks, build forts and blast your friends into bits. Up to 8 online, 4 on one screen, computer players and a Daily Arena.';

const levels = Object.values(names.LEVEL_NAMES);
const streakNames = Object.values(streaks.STREAK_NAMES);

export const FEATURES = [
  {
    id: 'fling',
    title: 'Fling bits',
    line: 'Every blaster launches real voxel bits. Walls crumble, towers topple and friends go pop.',
  },
  {
    id: 'scoop',
    title: 'Scoop and fling back',
    line: 'Whatever breaks becomes ammo. Scoop the bits at your feet into your hopper and send them right back.',
  },
  {
    id: 'build',
    title: 'Build and dig',
    line: 'Throw up walls, stairs, roofs and floors with the quick builder, or dig a tunnel under the whole fight.',
  },
  {
    id: 'online',
    title: 'Up to 8 online',
    line: 'Rooms for 8 players. Computer players fill any empty seats, so a match is always full.',
  },
  {
    id: 'split',
    title: 'Split screen for 4',
    line: 'Up to four players on one screen, each on their own controller. Bring snacks.',
  },
  {
    id: 'bots',
    title: 'Computer players',
    line: `Four levels to take on: ${levels.slice(0, -1).join(', ')} and ${levels.at(-1)}. They build, dig, grab gems and lay mines too.`,
  },
  {
    id: 'daily',
    title: 'Daily Arena',
    line: 'A new map every day, with the same map and computer players for everyone. Three minutes to top the board.',
  },
  {
    id: 'streaks',
    title: 'Perks and blast streaks',
    line: `Pick ${3} perks from ${perks.PERK_LIST.length}. Blast rivals in a row to call in a ${streakNames[0]}, a ${streakNames.find((n) => n === 'Bit Storm') ?? streakNames[5]} or ${streakNames.find((n) => n === 'Giant Mode') ?? streakNames[6]}.`,
  },
];

/** Site rewording where a game line uses a word the site keeps away from (see FORBIDDEN). */
const tidy = (t) => t.replace(/the clock runs out/g, 'the clock stops');

export const MODES = Object.keys(names.MODE_NAMES).map((id) => ({
  id,
  name: names.MODE_NAMES[id],
  pitch: words.MODE_PITCH[id],
  details: tidy(words.MODE_DETAILS[id]),
  still: STILLS.modes[id],
}));

/** The places, in the game's order (achievements.mjs PLACES), named from each theme.ts. */
const PLACE_IDS = readdirSync(join(GAME, 'src/game/world/themes'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);
const ORDER = ['meadow', 'desert', 'candy', 'jungle', 'city', 'space', 'shipyard', 'volcano'];
export const PLACES = [...ORDER.filter((id) => PLACE_IDS.includes(id)), ...PLACE_IDS.filter((id) => !ORDER.includes(id))].map(
  (id) => {
    const src = readFileSync(join(GAME, 'src/game/world/themes', id, 'theme.ts'), 'utf8');
    const name = src.match(/\bname:\s*'([^']+)'/)?.[1] ?? id;
    return { id, name, line: words.PLACE_LINES[id] ?? '' };
  },
);

/** The blasters: the game's names and lines, in the order the setup lists them, the quick builder last. */
const BLASTER_ORDER = ['sling', 'catapult', 'hopper', 'spiral', 'ranger', 'whirler', 'pip', 'rocket', 'lobber', 'toss', 'clone', 'builder'];
/** Where the game's line says something the site may not (see FORBIDDEN), the site's own line. */
const LINE_FIXES = { clone: 'Sends a twin of you dashing off to fool everyone.' };
export const BLASTERS = BLASTER_ORDER.map((id) => ({
  id,
  name: names.LAUNCHER_NAMES[id],
  line: LINE_FIXES[id] ?? strings.BLASTERS[id].line,
  special: strings.BLASTERS[id].special,
}));

/** Specials (thrown with the Special button, from pads and streaks), the site's short lines from play.md. */
const SPECIAL_LINES = {
  boomer: 'Lob it and it pops, digging a crater.',
  gum: 'Sticks to a wall, or rides along on a rival, beeping.',
  boing: 'Bounces four times, then pops.',
  buzz: 'Sticks where it lands, then beeps when a rival comes near. Big pop!',
  missile: 'Chases the nearest rival in front of you.',
  pad: 'Pops when a rival steps on it.',
  bouncer: 'Ricochets off walls up to four times.',
  giant: 'One huge, heavy block that breaks into lots of bits.',
  smoke: 'A big cloud of voxel smoke to hide in.',
  ice: 'Freezes the ground into a slippery patch.',
  gel: 'A patch of bouncy gel: an instant trampoline.',
};
export const SPECIALS = Object.keys(SPECIAL_LINES).map((id) => ({ id, name: names.SPECIAL_NAMES[id], line: SPECIAL_LINES[id] }));
export const JETPACK = { name: 'Jetpack', line: 'Grab one from a pad, hold Jump in the air to fly, and let it cool when it gets too hot.' };

export const STREAKS = streakNames;
export const PERK_COUNT = perks.PERK_LIST.length;
export const PERK_SAMPLES = perks.PERK_LIST.filter((p) => p.group !== 'risky').slice(0, 99).map((p) => ({ name: p.name, line: p.line }));

export const ACHIEVEMENT_LIST = ACHIEVEMENTS.map(({ id, name, description }) => ({ id, name, description }));

/** Words players never see in this game (the kit's lint list, plus the site's). */
export const FORBIDDEN = /\b(shoot\w*|shot|shots|kill\w*|gun\w*|dead|die|dies|died|dying|blood\w*|murder\w*|weapon\w*|bullet\w*|grenade\w*|run|runs|running|ran|turn game)\b/i;
