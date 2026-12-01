// The six crops of SUNSPROUT GARDEN. Each one has its own schedule (how many watered
// days it takes to ripen), its own price (seed cost and sale price) and the seasons it
// loves: in season it grows a full day per watered day, out of season only half a day.
// Growth has five stages: 0 seed, 1 sprout, 2 growing, 3 fruiting, 4 ready to pick.

export const GROWTH_STAGES = ['Seed', 'Sprout', 'Growing', 'Fruiting', 'Ready'];

export const CROPS = [
  {
    id: 'tomato',
    name: 'Tomato',
    key: '5',
    growDays: 4,
    seedPrice: 6,
    sellPrice: 14,
    seasons: ['spring', 'summer'],
    leaf: '#3f9e4d',
    fruit: '#e23b2e',
    fruitDark: '#a81f16',
    blurb: 'Fast and friendly, loves the warm months.',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    key: '6',
    growDays: 3,
    seedPrice: 4,
    sellPrice: 10,
    seasons: ['spring', 'autumn'],
    leaf: '#4da34a',
    fruit: '#f07f13',
    fruitDark: '#b85c05',
    blurb: 'Quick to the table; hides its orange under the soil.',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    key: '7',
    growDays: 7,
    seedPrice: 10,
    sellPrice: 26,
    seasons: ['autumn'],
    leaf: '#2f7d32',
    fruit: '#f08c1e',
    fruitDark: '#b35f08',
    blurb: 'Slow, heavy and worth the wait in autumn.',
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    key: '8',
    growDays: 5,
    seedPrice: 8,
    sellPrice: 18,
    seasons: ['spring', 'summer'],
    leaf: '#3e8e41',
    fruit: '#ef2d5e',
    fruitDark: '#b0123c',
    blurb: 'Sweet red berries, two summers in a row.',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    key: '9',
    growDays: 6,
    seedPrice: 5,
    sellPrice: 12,
    seasons: ['summer'],
    leaf: '#3c8a3c',
    fruit: '#f7c948',
    fruitDark: '#8a6d1d',
    blurb: 'Tall and sunny; bees visit it and leave honey coins.',
  },
  {
    id: 'corn',
    name: 'Corn',
    key: '0',
    growDays: 6,
    seedPrice: 7,
    sellPrice: 16,
    seasons: ['summer', 'autumn'],
    leaf: '#5aa843',
    fruit: '#f5d90a',
    fruitDark: '#a68f04',
    blurb: 'Grows tall and golden through late summer.',
  },
];

/** Look a crop up by its id. */
export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

/** Is this crop in its favourite season right now? */
export function cropInSeason(crop, seasonId) {
  return crop.seasons.includes(seasonId);
}

/** Which growth stage a crop is in, from its watered-day progress. */
export function growthStage(crop, progress) {
  const fraction = Math.min(1, progress / crop.growDays);
  return Math.min(4, Math.floor(fraction * 5));
}
