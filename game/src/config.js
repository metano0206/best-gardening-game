// SUNSPROUT GARDEN — every tuning number, colour and layout slot in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Four seasons, ten days each: one full garden year is forty days. */
export const DAYS_PER_SEASON = 10;
export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', colour: '#7ec850', sky: '#bfe8a8', soil: '#7a5230' },
  { id: 'summer', name: 'Summer', short: 'SUM', colour: '#f2b705', sky: '#ffe9a8', soil: '#6e4a26' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', colour: '#e07b39', sky: '#f6c98f', soil: '#5f3d22' },
  { id: 'winter', name: 'Winter', short: 'WIN', colour: '#7fb3d5', sky: '#dfeef7', soil: '#4c3a28' },
];

/** Weather for a day: rain waters every bed for free. */
export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', chance: 0.55 },
  { id: 'cloudy', name: 'Cloudy', chance: 0.25 },
  { id: 'rainy', name: 'Rainy', chance: 0.20 },
];

/** Layout of the 1280x720 canvas, in logical pixels. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  sidebar: { x: 0, y: 64, w: 208, h: 656 },
  garden: { x: 216, y: 72, w: 1056, h: 530 },
  plot: { w: 170, h: 128, gapX: 6, gapY: 6 },
  bottomBar: { x: 0, y: 616, w: 1280, h: 104 },
  rows: 4,
  cols: 6,
};

/** The four tools, in the order their number keys select them. */
export const TOOLS = [
  { id: 'water', key: '1', name: 'Watering Can', hint: 'Click a bed to water it' },
  { id: 'plant', key: '2', name: 'Plant Seeds', hint: 'Click an empty bed to sow' },
  { id: 'hand', key: '3', name: 'Harvest Hand', hint: 'Click a ripe crop to pick it' },
  { id: 'shovel', key: '4', name: 'Shovel', hint: 'Compost a crop, or clear a bed' },
];

/** Coins the gardener starts with, and the autumn festival goal. */
export const START_COINS = 60;
export const FESTIVAL_GOAL = 300;

/** A bee visit on a sunflower pays this many coins, as honey. */
export const HONEY_COINS = 2;

/** How often a new aphid may appear on a planted bed, per day. */
export const PEST_CHANCE_PER_DAY = 0.35;

/** Local-storage key for the best festival score. */
export const BEST_KEY = 'sunsprout-garden-best';
