// config.js — every number the lake runs on: spots, species, gear, tuning
// and the sky's palette through the day. No behaviour lives here, only data
// the other modules read.

export const VIEW = { width: 1280, height: 720, horizon: 402 };
export const DOCK = { x: 118, deckY: 408, anglerX: 232, rodTipRest: { x: 318, y: 300 } };
export const CAST_X = { min: 352, max: 1236 };

// A cast lands somewhere along the water; where it lands is the spot, and
// the spot (with the hour) decides which fish are even down there.
export const SPOTS = [
  { id: 'shallows', name: 'Dock Shallows', x0: 340, x1: 566, depth: 'knee-deep',
    hint: 'Small fish, quick bites. A kind place to learn the water.' },
  { id: 'reeds', name: 'Reed Bed', x0: 566, x1: 806, depth: 'waist-deep',
    hint: 'Trout at dawn, pike at dusk. Watch the stems sway.' },
  { id: 'lilies', name: 'Lily Cove', x0: 806, x1: 1032, depth: 'chest-deep',
    hint: 'Carp and bass under the pads. Something gold, some mornings.' },
  { id: 'deep', name: 'The Deep Hole', x0: 1032, x1: 1252, depth: 'over your head',
    hint: 'Cold and dark. Big, slow shapes turn down there at night.' },
];

export function spotAtX(x) {
  for (const spot of SPOTS) if (x >= spot.x0 && x < spot.x1) return spot;
  return SPOTS[SPOTS.length - 1];
}

// The fishing day runs 05:00 to 22:00. Each cast spends a slice of it, so
// dawn and dusk fish are a resource you plan around, not a backdrop.
export const DAY = { startHour: 5, endHour: 22, minutesPerCast: 34 };
export function phaseAt(hour) {
  if (hour < 8) return 'dawn';
  if (hour < 17) return 'day';
  if (hour < 20) return 'dusk';
  return 'night';
}
export const PHASE_LABEL = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };

// Twelve species. `weight` is how likely the lake offers one (before spot,
// hour, weather and lure adjust it); `fight` is stamina, surge strength and
// how fast it takes line back; `window` is the seconds you get to strike.
export const SPECIES = [
  { id: 'minnow', name: 'Mud Minnow', stars: 1, shape: 'slender',
    spots: ['shallows', 'reeds'], times: ['dawn', 'day', 'dusk', 'night'],
    kg: [0.04, 0.22], cm: [7, 14], coins: 3, weight: 30,
    fight: { stamina: 14, surge: 0.25, escape: 0.5 }, window: 1.15,
    colors: { body: '#8a6f4d', belly: '#d9c49a', fin: '#6e5838', pattern: 'plain', ink: '#5d4a2f' },
    blurb: 'Barely a mouthful, but it taught half the village to fish.' },
  { id: 'perch', name: 'Sun Perch', stars: 1, shape: 'round',
    spots: ['shallows', 'lilies'], times: ['dawn', 'day', 'dusk'],
    kg: [0.15, 0.7], cm: [13, 24], coins: 6, weight: 26,
    fight: { stamina: 22, surge: 0.35, escape: 0.6 }, window: 1.05,
    colors: { body: '#e08a3c', belly: '#f7d774', fin: '#c25e2e', pattern: 'bars', ink: '#9c4a24' },
    blurb: 'It carries a little of the afternoon around with it.' },
  { id: 'dace', name: 'Reed Dace', stars: 2, shape: 'slender',
    spots: ['reeds', 'shallows'], times: ['dawn', 'day'],
    kg: [0.2, 0.9], cm: [18, 32], coins: 11, weight: 18,
    fight: { stamina: 30, surge: 0.5, escape: 0.85 }, window: 0.95,
    colors: { body: '#7fae8e', belly: '#e8f0d8', fin: '#5d8a6a', pattern: 'stripe', ink: '#3f6b4e' },
    blurb: 'Silver-green and quick; the reeds hide its coming and going.' },
  { id: 'bluegill', name: 'Dusk Bluegill', stars: 2, shape: 'round',
    spots: ['shallows', 'reeds'], times: ['dusk', 'day'],
    kg: [0.25, 1.0], cm: [15, 27], coins: 13, weight: 15,
    fight: { stamina: 34, surge: 0.55, escape: 0.7 }, window: 0.95,
    colors: { body: '#4e7fa8', belly: '#f2c14e', fin: '#37597a', pattern: 'bars', ink: '#2c4763' },
    blurb: 'A blue cheek, a gold belly, and opinions about your bait.' },
  { id: 'carp', name: 'Lily Carp', stars: 2, shape: 'plump',
    spots: ['lilies', 'shallows'], times: ['day', 'dusk'],
    kg: [0.8, 3.4], cm: [30, 55], coins: 18, weight: 14,
    fight: { stamina: 55, surge: 0.7, escape: 0.75 }, window: 1.0,
    colors: { body: '#b07a3f', belly: '#ecd9ae', fin: '#8a5a2b', pattern: 'scales', ink: '#7c5226' },
    blurb: 'Old, unhurried, and heavier than it has any right to be.' },
  { id: 'trout', name: 'Rainbow Trout', stars: 3, shape: 'slender',
    spots: ['reeds', 'deep'], times: ['dawn'],
    kg: [0.5, 2.2], cm: [28, 48], coins: 30, weight: 10,
    fight: { stamina: 48, surge: 0.95, escape: 1.05 }, window: 0.85,
    colors: { body: '#6d8f7a', belly: '#f3e6d4', fin: '#55705f', pattern: 'rainbow', ink: '#43584b' },
    blurb: 'Only dawn water is cold and kind enough for it.' },
  { id: 'bass', name: 'Largemouth Bass', stars: 3, shape: 'plump',
    spots: ['lilies', 'reeds'], times: ['day', 'dusk'],
    kg: [0.7, 3.8], cm: [32, 58], coins: 34, weight: 10,
    fight: { stamina: 62, surge: 1.0, escape: 0.95 }, window: 0.85,
    colors: { body: '#5c7a3d', belly: '#e9edc9', fin: '#435c2c', pattern: 'stripe', ink: '#33471f' },
    blurb: 'It hits like a dropped stone and argues the whole way in.' },
  { id: 'catfish', name: 'Channel Catfish', stars: 3, shape: 'catfish',
    spots: ['deep', 'shallows'], times: ['night', 'dusk'],
    kg: [1.2, 5.5], cm: [40, 75], coins: 40, weight: 9,
    fight: { stamina: 78, surge: 0.85, escape: 0.8 }, window: 0.95,
    colors: { body: '#5a6b7a', belly: '#cfd8dc', fin: '#42525f', pattern: 'plain', ink: '#37434d' },
    blurb: 'Whiskers first, questions later. It tastes the whole lake.' },
  { id: 'pike', name: 'Northern Pike', stars: 4, shape: 'slender',
    spots: ['reeds', 'deep'], times: ['dusk'],
    kg: [1.5, 6.5], cm: [55, 95], coins: 65, weight: 5,
    fight: { stamina: 78, surge: 1.35, escape: 1.15 }, window: 0.75,
    colors: { body: '#4f6b4a', belly: '#e6e3c2', fin: '#c96f3b', pattern: 'spots', ink: '#38502f' },
    blurb: 'A green torpedo with teeth. Reel like you mean it, then don’t.' },
  { id: 'eel', name: 'Glass Eel', stars: 4, shape: 'eel',
    spots: ['deep'], times: ['night'],
    kg: [0.3, 1.4], cm: [45, 80], coins: 80, weight: 4,
    fight: { stamina: 58, surge: 1.1, escape: 1.25 }, window: 0.7,
    colors: { body: '#bcd8d2', belly: '#eef7f2', fin: '#93bab2', pattern: 'plain', ink: '#6f9a92' },
    blurb: 'You can see the lake through it. It prefers it that way.' },
  { id: 'koi', name: 'Golden Koi', stars: 5, shape: 'koi',
    spots: ['lilies'], times: ['dawn', 'dusk'],
    kg: [1.0, 4.2], cm: [40, 70], coins: 220, weight: 1.1,
    fight: { stamina: 95, surge: 1.25, escape: 1.1 }, window: 0.7,
    colors: { body: '#f0a832', belly: '#ffe9b0', fin: '#f7c65c', pattern: 'scales', ink: '#c47f1d' },
    blurb: 'The village swears it grants luck. The village is not wrong.' },
  { id: 'sturgeon', name: 'Moon Sturgeon', stars: 5, shape: 'armored',
    spots: ['deep'], times: ['night'],
    kg: [6, 18], cm: [90, 150], coins: 300, weight: 0.9,
    fight: { stamina: 150, surge: 1.5, escape: 0.95 }, window: 0.8,
    colors: { body: '#7d8b99', belly: '#e8edf0', fin: '#5d6b78', pattern: 'scutes', ink: '#4c5966' },
    blurb: 'Older than the dock, older than the village. It surfaces for the moon.' },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Gear: four levels each (0 is what you start with). Prices are for levels
// 1, 2 and 3. Effects are read by fishing.js; blurbs are read by the shop.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod', prices: [60, 160, 380],
    levels: ['Willow switch', 'Cane rod', 'Split-bamboo rod', 'Moonwood rod'],
    blurb: 'A better rod throws farther and lands where you aimed.' },
  { id: 'line', name: 'Line', icon: 'line', prices: [50, 140, 330],
    levels: ['Cotton thread', 'Braided line', 'Silk-core line', 'Spider-silk line'],
    blurb: 'Stronger line forgives a heavier hand on the reel.' },
  { id: 'lure', name: 'Lure', icon: 'lure', prices: [70, 180, 420],
    levels: ['Bread ball', 'Painted spoon', 'Feathered jig', 'Glimmer lure'],
    blurb: 'A finer lure turns the heads of rarer fish.' },
  { id: 'bait', name: 'Bait', icon: 'bait', prices: [45, 120, 290],
    levels: ['Garden worms', 'Sweet corn', 'Anise paste', 'Dawn dew bait'],
    blurb: 'Good bait brings bites sooner — and honest ones.' },
  { id: 'lantern', name: 'Lantern', icon: 'lantern', prices: [55, 150, 350],
    levels: ['No lantern', 'Candle lantern', 'Oil lantern', 'Moon-glass lantern'],
    blurb: 'Light on the water wakes the night fish up.' },
];
export const gearById = (id) => GEAR.find((g) => g.id === id);

// Fight and cast tuning, gathered so balance is one edit away.
export const TUNE = {
  chargeSeconds: 1.15,        // hold this long for a full-power cast
  castFlightSeconds: 0.85,
  biteWait: [2.2, 6.5],       // seconds before something finds the bait
  nibbleChance: 0.55,         // a teasing dip before the real bite
  reelRate: 0.175,            // fraction of the line recovered per second
  escapeRate: 0.042,          // fraction the fish takes back per second
  tensionRise: 0.38,          // per second while reeling
  tensionFall: 0.42,          // per second while letting it run
  surgeTension: 0.85,         // extra rise while reeling into a surge
  snapGrace: 0.55,            // seconds pinned in the red before it snaps
  staminaDrain: 9.5,          // fish stamina lost per second of reeling
  tiredBonus: 1.7,            // reel-rate multiplier once the fish is spent
};

// Sky and water palettes keyed by hour; scene.js blends between neighbours.
export const SKY_KEYS = [
  { hour: 5.0,  top: '#2c3e63', mid: '#7d6a8f', low: '#e8a37c', sun: '#ffd9a0',
    waterTop: '#3d5a74', waterDeep: '#16283a', far: '#46587a', near: '#2c3e55', glow: 0.55 },
  { hour: 7.0,  top: '#5d8fc4', mid: '#a8c6e2', low: '#f6d9a8', sun: '#fff0c0',
    waterTop: '#4d7d9c', waterDeep: '#1d3a52', far: '#6d8db0', near: '#3d5a78', glow: 0.8 },
  { hour: 11.0, top: '#4a90d9', mid: '#9fd0f0', low: '#dff2f7', sun: '#fffbe8',
    waterTop: '#3f86a8', waterDeep: '#17425e', far: '#7ba7c9', near: '#4a7396', glow: 1.0 },
  { hour: 16.0, top: '#5b93cc', mid: '#b5d4ea', low: '#f2e3bb', sun: '#fff3cf',
    waterTop: '#47849f', waterDeep: '#1a405a', far: '#7799b8', near: '#46688a', glow: 0.95 },
  { hour: 18.6, top: '#4a4a7d', mid: '#b06a7d', low: '#f59a5c', sun: '#ffb347',
    waterTop: '#4a5f83', waterDeep: '#1a2c47', far: '#5d5d8a', near: '#363d63', glow: 0.75 },
  { hour: 20.0, top: '#1d2a4d', mid: '#3d4470', low: '#8a5f7d', sun: '#f4ead2',
    waterTop: '#2c4460', waterDeep: '#101f33', far: '#333f63', near: '#1f2a47', glow: 0.4 },
  { hour: 22.0, top: '#101a33', mid: '#22304f', low: '#3d4a68', sun: '#f7f1de',
    waterTop: '#1e324a', waterDeep: '#0a1626', far: '#24334f', near: '#16233a', glow: 0.28 },
];
