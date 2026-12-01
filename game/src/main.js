// Boot and the one loop for SUNSPROUT GARDEN: input is read every frame, the garden
// advances in fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between six screens: title, play, paused, day summary, season change and the harvest
// festival at the end of the year.
//
// ?seed=N fixes the weather and pest rolls. ?shot=cover|plant|harvest|autumn (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { CROPS } from './crops.js';
import { createRandom } from './random.js';
import {
  EVENT_FESTIVAL, EVENT_SEASON, buySeed, createGardenState, endDay, harvestPlot,
  plantSeed, plotStage, resetGarden, sellHarvest, shovelPlot, updateGarden,
  waterPlot,
} from './state.js';
import { createInput, ACTION_CLOSE, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL } from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_FESTIVAL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SEASON, SCREEN_SUMMARY,
  SCREEN_TITLE, createRenderer, plotAtPoint, plotRect, seedRowAtPoint, sellButtonRect,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createGardenState(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // A handle for automated play-testing: the page's own state, read-only from outside.
  window.__garden = state;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetGarden(state);
    state.screen = SCREEN_PLAY;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.startMelody();
    announce('Playing. Plant seeds, water them, and end the day with Space.');
  }

  function endTheDay() {
    const events = endDay(state);
    audio.dayEnd();
    if (events & EVENT_SEASON) audio.season();
    if (events & EVENT_FESTIVAL) {
      screen = SCREEN_FESTIVAL;
      if (state.festivalScore > best) {
        best = state.festivalScore;
        saveBest(best);
      }
      announce(`Harvest Festival! Your garden earned ${state.festivalScore} coins.`);
    } else if (events & EVENT_SEASON) {
      screen = SCREEN_SEASON;
      announce(`${state.seasonReport.name} has arrived.`);
    } else {
      screen = SCREEN_SUMMARY;
      announce(`Day ${state.dayReport.day} of ${state.dayReport.season}.`);
    }
  }

  function useToolOnBed(index) {
    const rect = plotRect(index);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    if (state.tool === 'water') {
      waterPlot(state, index);
      // Droplets fall where the can points.
      for (let i = 0; i < 10; i += 1) {
        state.particles.push({
          x: cx + (state.rng() - 0.5) * 60, y: cy - 40,
          vx: (state.rng() - 0.5) * 20, vy: 60 + state.rng() * 80,
          life: 0.5, maxLife: 0.5, colour: '#7cc7ff', size: 2 + state.rng() * 2,
        });
      }
      audio.water();
    } else if (state.tool === 'plant') {
      const before = state.plots[index].crop;
      if (plantSeed(state, index)) {
        audio.plant();
        for (let i = 0; i < 8; i += 1) {
          state.particles.push({
            x: cx + (state.rng() - 0.5) * 50, y: cy + 20,
            vx: (state.rng() - 0.5) * 40, vy: -20 - state.rng() * 30,
            life: 0.6, maxLife: 0.6, colour: '#7ec850', size: 2 + state.rng() * 2,
          });
        }
      } else if (before === state.plots[index].crop) audio.error();
    } else if (state.tool === 'hand') {
      const plot = state.plots[index];
      if (plot.pest) {
        shovelPlot(state, index);
        audio.squish();
      } else if (plotStage(state, index) === 4) {
        if (harvestPlot(state, index)) audio.harvest();
      } else {
        audio.error();
      }
    } else if (state.tool === 'shovel') {
      const result = shovelPlot(state, index);
      if (result === 'pest') audio.squish();
      else if (result === 'compost') audio.harvest();
      else audio.error();
    }
  }

  function handleClick() {
    if (!input.takeClick()) return;
    audio.unlock();
    const mouse = input.mouse;
    state.mouse = { x: mouse.x, y: mouse.y, down: mouse.down };
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen === SCREEN_SUMMARY || screen === SCREEN_SEASON) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen === SCREEN_FESTIVAL) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // The sell-all button in the sidebar.
    const sell = sellButtonRect();
    if (mouse.x >= sell.x && mouse.x < sell.x + sell.w && mouse.y >= sell.y && mouse.y < sell.y + sell.h) {
      if (sellHarvest(state) > 0) audio.coin();
      else audio.error();
      return;
    }
    // A seed row: the row selects the seed, the + buys one.
    const row = seedRowAtPoint(mouse.x, mouse.y);
    if (row) {
      if (row.buy) {
        if (buySeed(state, row.crop.id)) audio.coin();
        else audio.error();
      } else {
        state.selectedSeed = row.crop.id;
        state.tool = 'plant';
      }
      return;
    }
    // Otherwise a bed, if the pointer is over one.
    const index = plotAtPoint(mouse.x, mouse.y);
    if (index >= 0) useToolOnBed(index);
  }

  function handleKeys() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_SELL && screen === SCREEN_PLAY) {
      if (sellHarvest(state) > 0) audio.coin();
      else audio.error();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_CLOSE) {
      if (screen === SCREEN_PAUSED || screen === SCREEN_SUMMARY || screen === SCREEN_SEASON) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_SUMMARY || screen === SCREEN_SEASON) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else if (screen === SCREEN_FESTIVAL) startGame();
      else if (screen === SCREEN_PLAY) endTheDay();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    // Tools on 1-4, seeds on 5-0: each press selects once, even if the press lands
    // between two frames.
    for (const key of input.takePressed()) {
      if (key >= '1' && key <= '4') state.tool = ['water', 'plant', 'hand', 'shovel'][Number(key) - 1];
      const crop = CROPS.find((c) => c.key === key);
      if (crop) {
        state.selectedSeed = crop.id;
        state.tool = 'plant';
      }
    }
  }

  function step() {
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) {
      const honey = updateGarden(state, STEP);
      if (honey) audio.bee();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Input runs every frame, on every screen: overlays dismiss with a key or a
    // click, so they cannot starve the loop the way a step-gated handler would.
    state.mouse = input.mouse;
    handleKeys();
    handleClick();
    while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
      step();
      accumulator -= STEP;
    }
    if (screen !== SCREEN_TITLE && screen !== SCREEN_PLAY) accumulator = 0;
    state.screen = screen;
    renderer.draw(state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunsprout Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
