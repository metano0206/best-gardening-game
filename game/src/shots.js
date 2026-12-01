// The screenshot scenes behind ?shot=cover|plant|harvest|autumn. Each one sets a real
// garden state by hand — the same beds, coins, orders and weather every time — so the
// frame is what a real game looks like and the same seed always gives the same frame.
// No simulation runs in a shot; the renderer paints the staged state twice and the
// page sets window.__shotReady for the screenshot.

import { CROPS } from './crops.js';
import { SCREEN_PLAY } from './render.js';

/** Put one bed into a chosen state: crop, watered-day progress, moisture, pest. */
function setPlot(state, index, cropId, progress, moisture = 2, pest = false) {
  state.plots[index] = { crop: cropId, progress, moisture, pest, composted: false };
}

/** Empty every bed, then fill the seed and harvest baskets from a map. */
function setBaskets(state, seeds, harvest) {
  for (const crop of CROPS) {
    state.seeds[crop.id] = seeds[crop.id] ?? 0;
    state.harvest[crop.id] = harvest[crop.id] ?? 0;
  }
}

/** A fixed burst of droplets over a bed, frozen in place for the frame. */
function frozenSplash(state, x, y) {
  state.particles = [];
  const drops = [
    [0, 0, 3], [-14, -8, 2], [12, -12, 3], [-8, -20, 2], [18, -4, 3],
    [-20, 6, 2], [6, -26, 3], [24, -16, 2], [-4, -32, 2], [14, -28, 3],
  ];
  for (const [dx, dy, size] of drops) {
    state.particles.push({ x: x + dx, y: y + dy, vx: 0, vy: 0, life: 0.8, maxLife: 0.8, colour: '#7cc7ff', size });
  }
}

/** The cover: high summer, beds at every stage, the gardener mid-watering. */
function stageCover(state) {
  state.seasonIndex = 1;
  state.day = 5;
  state.weather = { id: 'sunny', name: 'Sunny' };
  state.forecast = [{ id: 'rainy', name: 'Rainy' }, { id: 'sunny', name: 'Sunny' }, { id: 'cloudy', name: 'Cloudy' }];
  state.coins = 240;
  state.earned = 182;
  state.compost = 3;
  state.tool = 'water';
  state.selectedSeed = 'tomato';
  state.order = { cropId: 'tomato', count: 3, bonus: 34, got: 1, done: false };
  setBaskets(state, { tomato: 4, carrot: 2, pumpkin: 1, strawberry: 3, sunflower: 2, corn: 2 },
    { tomato: 2, carrot: 3, strawberry: 1 });
  // Row by row: every stage of growth on show, and two sunflowers tall for the bees.
  setPlot(state, 0, 'tomato', 0);
  setPlot(state, 1, 'tomato', 1.2);
  setPlot(state, 2, 'tomato', 2.4);
  setPlot(state, 3, 'tomato', 3.2);
  setPlot(state, 4, 'tomato', 4);
  setPlot(state, 5, 'carrot', 3);
  setPlot(state, 6, 'carrot', 0.8);
  setPlot(state, 7, 'strawberry', 2.5);
  setPlot(state, 8, 'strawberry', 5);
  setPlot(state, 9, 'sunflower', 3.6);
  setPlot(state, 10, 'sunflower', 6);
  setPlot(state, 11, 'corn', 4.5);
  setPlot(state, 12, 'corn', 1.8);
  setPlot(state, 13, 'pumpkin', 2.1);
  setPlot(state, 14, 'pumpkin', 4.9);
  setPlot(state, 15, 'tomato', 4);
  setPlot(state, 16, 'carrot', 3);
  setPlot(state, 17, 'strawberry', 1.5);
  setPlot(state, 18, 'sunflower', 4.8);
  setPlot(state, 19, 'corn', 6);
  setPlot(state, 20, 'tomato', 2.8);
  setPlot(state, 21, 'carrot', 1.5);
  setPlot(state, 22, 'pumpkin', 3.5);
  setPlot(state, 23, 'strawberry', 3.8);
  state.bees = [{ x: 700, y: 300, tx: 720, ty: 290, timer: 3 }];
  state.floats = [{ x: 700, y: 260, text: 'Honey +2', colour: '#ffd94d', life: 1.2, maxLife: 1.4 }];
  // The gardener's can hovers over the thirsty tomato bed, mid-splash.
  state.mouse = { x: 640, y: 210, down: true };
  frozenSplash(state, 640, 200);
  state.message = 'Watered the tomatoes! They grow overnight.';
  state.messageTimer = 4;
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Spring planting: young sprouts, seeds in hand, the shop full. */
function stagePlant(state) {
  state.seasonIndex = 0;
  state.day = 1;
  state.weather = { id: 'sunny', name: 'Sunny' };
  state.forecast = [{ id: 'cloudy', name: 'Cloudy' }, { id: 'rainy', name: 'Rainy' }, { id: 'sunny', name: 'Sunny' }];
  state.coins = 60;
  state.earned = 0;
  state.compost = 0;
  state.tool = 'plant';
  state.selectedSeed = 'carrot';
  state.order = { cropId: 'carrot', count: 2, bonus: 26, got: 0, done: false };
  setBaskets(state, { tomato: 3, carrot: 5, pumpkin: 0, strawberry: 2, sunflower: 2, corn: 1 }, {});
  setPlot(state, 0, 'carrot', 0.6);
  setPlot(state, 1, 'carrot', 0);
  setPlot(state, 2, 'tomato', 0.8);
  setPlot(state, 3, 'tomato', 0);
  setPlot(state, 6, 'strawberry', 1);
  setPlot(state, 7, 'strawberry', 0);
  setPlot(state, 8, 'carrot', 0.6);
  setPlot(state, 9, 'tomato', 0);
  setPlot(state, 12, 'sunflower', 1.2);
  setPlot(state, 13, 'sunflower', 0);
  setPlot(state, 14, 'carrot', 0.8);
  setPlot(state, 18, 'corn', 0.6);
  state.mouse = { x: 640, y: 330, down: false };
  state.message = 'Planted carrots. Water them every day!';
  state.messageTimer = 4;
  return { screen: SCREEN_PLAY, best: 0 };
}

/** The harvest: ripe beds, a full basket, coins about to pour in. */
function stageHarvest(state) {
  state.seasonIndex = 1;
  state.day = 8;
  state.weather = { id: 'cloudy', name: 'Cloudy' };
  state.forecast = [{ id: 'sunny', name: 'Sunny' }, { id: 'sunny', name: 'Sunny' }, { id: 'rainy', name: 'Rainy' }];
  state.coins = 318;
  state.earned = 260;
  state.compost = 5;
  state.tool = 'hand';
  state.selectedSeed = 'tomato';
  state.order = { cropId: 'tomato', count: 3, bonus: 34, got: 3, done: true };
  setBaskets(state, { tomato: 1, carrot: 0, pumpkin: 2, strawberry: 1, sunflower: 0, corn: 1 },
    { tomato: 5, carrot: 4, strawberry: 3, corn: 2 });
  setPlot(state, 0, 'tomato', 4);
  setPlot(state, 1, 'tomato', 4);
  setPlot(state, 2, 'tomato', 4);
  setPlot(state, 3, 'strawberry', 5);
  setPlot(state, 4, 'strawberry', 5);
  setPlot(state, 5, 'carrot', 3);
  setPlot(state, 6, 'carrot', 3);
  setPlot(state, 7, 'corn', 6);
  setPlot(state, 8, 'corn', 6);
  setPlot(state, 9, 'sunflower', 6);
  setPlot(state, 10, 'sunflower', 4.8);
  setPlot(state, 11, 'pumpkin', 4.9);
  setPlot(state, 12, 'tomato', 3.2);
  setPlot(state, 13, 'strawberry', 2.5);
  setPlot(state, 14, 'carrot', 1.5);
  setPlot(state, 15, 'corn', 3);
  state.bees = [{ x: 860, y: 290, tx: 880, ty: 280, timer: 2 }];
  state.floats = [
    { x: 320, y: 128, text: 'Picked a Tomato!', colour: '#ffffff', life: 1.2, maxLife: 1.4 },
    { x: 860, y: 255, text: 'Honey +2', colour: '#ffd94d', life: 1.0, maxLife: 1.4 },
  ];
  state.mouse = { x: 320, y: 200, down: false };
  state.message = 'Order complete! Tomato x3 — bonus 34 coins!';
  state.messageTimer = 4;
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Autumn: pumpkins take over, the palette turns gold and the calendar says Autumn. */
function stageAutumn(state) {
  state.seasonIndex = 2;
  state.day = 7;
  state.weather = { id: 'cloudy', name: 'Cloudy' };
  state.forecast = [{ id: 'rainy', name: 'Rainy' }, { id: 'cloudy', name: 'Cloudy' }, { id: 'sunny', name: 'Sunny' }];
  state.coins = 410;
  state.earned = 292;
  state.compost = 2;
  state.tool = 'water';
  state.selectedSeed = 'pumpkin';
  state.order = { cropId: 'pumpkin', count: 2, bonus: 26, got: 1, done: false };
  setBaskets(state, { tomato: 0, carrot: 2, pumpkin: 3, strawberry: 0, sunflower: 0, corn: 2 },
    { pumpkin: 3, carrot: 2, corn: 1 });
  setPlot(state, 0, 'pumpkin', 7);
  setPlot(state, 1, 'pumpkin', 5.6);
  setPlot(state, 2, 'pumpkin', 3.5);
  setPlot(state, 3, 'pumpkin', 7);
  setPlot(state, 4, 'pumpkin', 2.1);
  setPlot(state, 5, 'pumpkin', 4.9);
  setPlot(state, 6, 'carrot', 3);
  setPlot(state, 7, 'carrot', 1.5);
  setPlot(state, 8, 'corn', 6);
  setPlot(state, 9, 'corn', 4.5);
  setPlot(state, 12, 'pumpkin', 6.3);
  setPlot(state, 13, 'pumpkin', 1.4);
  setPlot(state, 14, 'carrot', 2.4);
  setPlot(state, 18, 'pumpkin', 7);
  setPlot(state, 19, 'corn', 3);
  state.mouse = { x: 560, y: 210, down: true };
  frozenSplash(state, 560, 200);
  state.message = 'Autumn pumpkins love the cool days!';
  state.messageTimer = 4;
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * Set `state` to the named scene (cover, plant, harvest or autumn; any other name is
 * the cover) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, state) {
  // Every scene starts from a clean garden, so nothing leaks between shots.
  for (let i = 0; i < state.plots.length; i += 1) {
    state.plots[i] = { crop: null, progress: 0, moisture: 0, pest: false, composted: false };
  }
  state.particles = [];
  state.floats = [];
  state.bees = [];
  state.time = 0;
  state.day = 1;
  if (name === 'plant') return stagePlant(state);
  if (name === 'harvest') return stageHarvest(state);
  if (name === 'autumn') return stageAutumn(state);
  return stageCover(state);
}
