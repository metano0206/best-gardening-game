// The garden itself: plots, coins, seeds, orders, pests, bees and the day cycle.
// No drawing happens here — this file is the rules, and the renderer paints what it holds.

import { DAYS_PER_SEASON, FESTIVAL_GOAL, HONEY_COINS, LAYOUT, PEST_CHANCE_PER_DAY, SEASONS, START_COINS, WEATHERS } from './config.js';
import { CROPS, cropById, cropInSeason, growthStage } from './crops.js';
import { pickWeighted, randomInt } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1;
export const EVENT_SEASON = 2;
export const EVENT_FESTIVAL = 4;
export const EVENT_ORDER_DONE = 8;

/** One empty bed: no crop, dry soil, no pest, no compost. */
function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, pest: false, composted: false };
}

/** A fresh garden: spring day 1, a few starter seeds, one order on the board. */
export function createGardenState(rng) {
  const state = {
    rng,
    screen: 'title',
    seasonIndex: 0,
    day: 1,
    weather: pickWeighted(rng, WEATHERS),
    forecast: [],
    coins: START_COINS,
    earned: 0,
    earnedToday: 0,
    compost: 0,
    seeds: {},
    harvest: {},
    plots: [],
    tool: 'water',
    selectedSeed: 'tomato',
    order: null,
    bees: [],
    particles: [],
    floats: [],
    message: 'Welcome to Sunsprout Garden!',
    messageTimer: 4,
    dayReport: null,
    seasonReport: null,
    festivalScore: 0,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, pestsSquished: 0 },
    time: 0,
    beeTimer: 6,
  };
  for (const crop of CROPS) {
    state.seeds[crop.id] = 0;
    state.harvest[crop.id] = 0;
  }
  state.seeds.tomato = 3;
  state.seeds.carrot = 3;
  state.seeds.sunflower = 2;
  for (let i = 0; i < LAYOUT.rows * LAYOUT.cols; i += 1) state.plots.push(emptyPlot());
  for (let i = 0; i < 3; i += 1) state.forecast.push(pickWeighted(rng, WEATHERS));
  state.order = newOrder(rng);
  return state;
}

/** Start a new year over the same garden state (used by the restart button). */
export function resetGarden(state) {
  const fresh = createGardenState(state.rng);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.screen = 'play';
}

/** The season this state is in (clamped, so the festival backdrop still draws). */
export function currentSeason(state) {
  return SEASONS[Math.min(state.seasonIndex, SEASONS.length - 1)];
}

/** A new daily order: a crop, a count, and a coin bonus for filling it. */
export function newOrder(rng) {
  const crop = CROPS[randomInt(rng, CROPS.length)];
  const count = 2 + randomInt(rng, 3);
  return { cropId: crop.id, count, bonus: count * 8 + 10, got: 0, done: false };
}

/** The growth stage of the crop in a plot, or -1 when the bed is empty. */
export function plotStage(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) return -1;
  return growthStage(cropById(plot.crop), plot.progress);
}

/** Is the crop in this plot ripe and ready to pick? */
export function plotReady(state, index) {
  return plotStage(state, index) === 4;
}

/** A short message for the bottom bar, shown for a few seconds. */
export function say(state, text) {
  state.message = text;
  state.messageTimer = 4;
}

/** A floating label that rises and fades over a plot or a panel. */
export function floatText(state, x, y, text, colour = '#ffffff') {
  state.floats.push({ x, y, text, colour, life: 1.4, maxLife: 1.4 });
}

/** A burst of droplets over a plot, for watering. */
export function splash(state, x, y, count = 14) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (state.rng() - 0.5) * 1.6;
    const speed = 60 + state.rng() * 140;
    state.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.5 + state.rng() * 0.3, maxLife: 0.8, colour: '#7cc7ff', size: 2 + state.rng() * 2,
    });
  }
}

/** A puff of green leaves, for planting, and a pop of petals for a squished aphid. */
export function puff(state, x, y, colour, count = 10) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng() * Math.PI * 2;
    const speed = 30 + state.rng() * 70;
    state.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.5 + state.rng() * 0.4, maxLife: 0.9, colour, size: 2 + state.rng() * 3,
    });
  }
}

/** Buy one seed of a crop, if the coins cover it. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedPrice) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedPrice}c).`);
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

/** Sell everything in the harvest basket for coins. */
export function sellHarvest(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n > 0) {
      total += n * crop.sellPrice;
      count += n;
      state.harvest[crop.id] = 0;
    }
  }
  if (count === 0) {
    say(state, 'The harvest basket is empty — pick something ripe first.');
    return 0;
  }
  state.coins += total;
  state.earned += total;
  state.earnedToday += total;
  state.stats.sold += count;
  say(state, `Sold ${count} crops for ${total} coins!`);
  return total;
}

/** Sow the selected seed in an empty bed. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (plot.crop) {
    say(state, 'That bed is already planted.');
    return false;
  }
  const crop = cropById(state.selectedSeed);
  if (state.seeds[crop.id] <= 0) {
    say(state, `No ${crop.name} seeds left — buy some in the seed shop.`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.pest = false;
  plot.composted = false;
  state.stats.planted += 1;
  say(state, `Planted ${crop.name}. Water it every day!`);
  return true;
}

/** Water a bed: its soil stays wet through the next day's growth. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  plot.moisture = 2;
  state.stats.watered += 1;
  return true;
}

/** Pick a ripe crop into the harvest basket; a harvest also makes one compost. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) return false;
  if (!plotReady(state, index)) {
    say(state, `${cropById(plot.crop).name} is not ripe yet — wait for the red stage.`);
    return false;
  }
  const crop = cropById(plot.crop);
  state.harvest[crop.id] += 1;
  state.compost += 1;
  state.stats.harvested += 1;
  state.plots[index] = emptyPlot();
  state.plots[index].moisture = 1;
  if (state.order && !state.order.done && state.order.cropId === crop.id) {
    state.order.got += 1;
    if (state.order.got >= state.order.count) {
      state.order.done = true;
      state.coins += state.order.bonus;
      state.earned += state.order.bonus;
      state.earnedToday += state.order.bonus;
      say(state, `Order complete! ${crop.name} x${state.order.count} — bonus ${state.order.bonus} coins!`);
      return true;
    }
  }
  say(state, `Picked a ${crop.name}! (+1 compost)`);
  return true;
}

/** Squish the aphids on a bed, or feed a crop compost to hurry it along. */
export function shovelPlot(state, index) {
  const plot = state.plots[index];
  if (plot.pest) {
    plot.pest = false;
    state.stats.pestsSquished += 1;
    say(state, 'Aphids squished! That crop can grow again.');
    return 'pest';
  }
  if (!plot.crop) {
    say(state, 'Nothing to dig here — plant a seed first.');
    return false;
  }
  const crop = cropById(plot.crop);
  if (plot.progress >= crop.growDays) {
    say(state, 'Already ripe — pick it with the Harvest Hand.');
    return false;
  }
  if (state.compost <= 0) {
    say(state, 'No compost left — every harvest makes one.');
    return false;
  }
  state.compost -= 1;
  plot.progress = Math.min(crop.growDays, plot.progress + 1);
  plot.composted = true;
  say(state, `Compost fed the ${crop.name} — it grew a whole day!`);
  return 'compost';
}

/**
 * End the day: crops grow on wet soil, rain soaks the beds, aphids may arrive, a new
 * order goes up, and the calendar moves on. Returns an event bitmask for sounds.
 */
export function endDay(state) {
  let events = EVENT_DAY;
  let grown = 0;
  let ready = 0;
  const season = currentSeason(state);
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    const before = growthStage(crop, plot.progress);
    if (!plot.pest && plot.moisture > 0) {
      plot.progress += cropInSeason(crop, season.id) ? 1 : 0.5;
      if (plot.progress > crop.growDays) plot.progress = crop.growDays;
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
    const after = growthStage(crop, plot.progress);
    if (after > before) grown += 1;
    if (after === 4) ready += 1;
  }
  // Aphids: one may settle on a random planted bed each day.
  if (state.rng() < PEST_CHANCE_PER_DAY) {
    const planted = state.plots.map((p, i) => (p.crop && !p.pest ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const pick = planted[randomInt(state.rng, planted.length)];
      state.plots[pick].pest = true;
    }
  }
  state.day += 1;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.seasonIndex += 1;
    if (state.seasonIndex >= SEASONS.length) {
      state.festivalScore = state.earned;
      state.screen = 'festival';
      return EVENT_FESTIVAL;
    }
    events |= EVENT_SEASON;
    state.seasonReport = { name: currentSeason(state).name };
  }
  // Tomorrow's weather, rolled now so the forecast panel can show it.
  state.weather = state.forecast[0] ?? pickWeighted(state.rng, WEATHERS);
  state.forecast.shift();
  state.forecast.push(pickWeighted(state.rng, WEATHERS));
  if (state.weather.id === 'rainy') {
    for (const plot of state.plots) plot.moisture = 2;
  }
  state.order = newOrder(state.rng);
  const earnedToday = state.earnedToday;
  state.earnedToday = 0;
  state.dayReport = {
    grown, ready, earnedToday,
    weather: state.weather.name,
    season: currentSeason(state).name,
    day: state.day,
    orderDone: false,
  };
  state.screen = events & EVENT_SEASON ? 'season' : 'summary';
  return events;
}

/** How many sunflowers are tall enough for bees to visit. */
export function sunflowerCount(state) {
  let count = 0;
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop === 'sunflower' && plotStage(state, i) >= 2) count += 1;
  }
  return count;
}

/**
 * Ambient motion: particles fall, labels rise, bees wander between the tall sunflowers
 * and leave a couple of honey coins each visit. Returns true when a bee paid out.
 */
export function updateGarden(state, dt) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floats.length - 1; i >= 0; i -= 1) {
    const f = state.floats[i];
    f.life -= dt;
    f.y -= 28 * dt;
    if (f.life <= 0) state.floats.splice(i, 1);
  }
  // Bees only show up while sunflowers stand tall.
  const sunny = sunflowerCount(state);
  const want = Math.min(3, sunny);
  while (state.bees.length < want) {
    state.bees.push({
      x: LAYOUT.garden.x + state.rng() * LAYOUT.garden.w,
      y: LAYOUT.garden.y + state.rng() * LAYOUT.garden.h,
      tx: 0, ty: 0, timer: 2 + state.rng() * 3,
    });
  }
  while (state.bees.length > want) state.bees.pop();
  let honey = false;
  for (const bee of state.bees) {
    bee.timer -= dt;
    if (bee.timer <= 0) {
      bee.tx = LAYOUT.garden.x + state.rng() * LAYOUT.garden.w;
      bee.ty = LAYOUT.garden.y + state.rng() * LAYOUT.garden.h;
      bee.timer = 2 + state.rng() * 3;
      state.coins += HONEY_COINS;
      state.earned += HONEY_COINS;
      state.earnedToday += HONEY_COINS;
      floatText(state, bee.x, bee.y - 10, `Honey +${HONEY_COINS}`, '#ffd94d');
      honey = true;
    }
    const dx = bee.tx - bee.x;
    const dy = bee.ty - bee.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 90;
    if (dist > 8) {
      bee.x += (dx / dist) * speed * dt;
      bee.y += (dy / dist) * speed * dt;
    }
  }
  return honey;
}

/** Festival progress: coins earned against the autumn goal. */
export function festivalProgress(state) {
  return Math.min(1, state.earned / FESTIVAL_GOAL);
}
