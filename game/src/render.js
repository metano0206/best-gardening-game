// All drawing for SUNSPROUT GARDEN: the garden beds, the crops at each of their five
// growth stages, the gardener with her watering can, the sidebar shop, the season
// calendar, and the title, day-summary, season-change and festival overlays.
// Everything is drawn with canvas paths — no image files, no network.

import { DAYS_PER_SEASON, FESTIVAL_GOAL, LAYOUT, TOOLS } from './config.js';
import { CROPS, GROWTH_STAGES, cropById, cropInSeason } from './crops.js';
import { currentSeason, festivalProgress, plotReady, plotStage } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_SEASON = 'season';
export const SCREEN_FESTIVAL = 'festival';

/** The rectangle of one bed, by its index (0-23, row-major). */
export function plotRect(index) {
  const row = Math.floor(index / LAYOUT.cols);
  const col = index % LAYOUT.cols;
  return {
    x: LAYOUT.garden.x + col * (LAYOUT.plot.w + LAYOUT.plot.gapX),
    y: LAYOUT.garden.y + row * (LAYOUT.plot.h + LAYOUT.plot.gapY),
    w: LAYOUT.plot.w,
    h: LAYOUT.plot.h,
  };
}

/** Which bed, if any, holds this canvas point. */
export function plotAtPoint(x, y) {
  for (let i = 0; i < LAYOUT.rows * LAYOUT.cols; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

/** The sell-all button's rectangle, so clicks can find it. */
export function sellButtonRect() {
  return { x: 12, y: 654, w: 184, h: 34 };
}

/** The seed row a click falls on, for selecting or buying, or null. */
export function seedRowAtPoint(x, y) {
  if (x < 8 || x > 200) return null;
  const top = 296;
  for (let i = 0; i < CROPS.length; i += 1) {
    const rowY = top + i * 30;
    if (y >= rowY && y < rowY + 28) return { crop: CROPS[i], buy: x > 168 };
  }
  return null;
}

/** A small rounded panel helper. */
function panel(ctx, x, y, w, h, fill, stroke = 'rgba(0,0,0,0.25)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = 'bold') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function circle(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, angle, length, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(length / 2, 0, length / 2, length / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A droplet, for the moisture marker and the watering-can cursor. */
function droplet(ctx, x, y, size, colour = '#7cc7ff') {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.8, y + size * 0.2, x, y + size * 0.8);
  ctx.quadraticCurveTo(x - size * 0.8, y + size * 0.2, x, y - size);
  ctx.fill();
}

/** One crop, drawn at (cx, cy) — the soil line of its bed — at the given stage. */
function drawCrop(ctx, crop, stage, cx, cy) {
  const leafCol = crop.leaf;
  const fruitCol = crop.fruit;
  const darkCol = crop.fruitDark;
  if (stage === 0) {
    // Seeds: three little dots pressed into the soil.
    circle(ctx, cx - 12, cy - 4, 3.5, '#e8dcc8');
    circle(ctx, cx + 2, cy - 6, 3.5, '#e8dcc8');
    circle(ctx, cx + 14, cy - 3, 3.5, '#e8dcc8');
    return;
  }
  if (stage === 1) {
    // Sprout: two shy leaves.
    leaf(ctx, cx, cy, -0.9, 22, leafCol);
    leaf(ctx, cx, cy, -2.2, 22, leafCol);
    return;
  }
  if (crop.id === 'sunflower') {
    // Tall stem and a big yellow face that follows the sun.
    ctx.strokeStyle = leafCol;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - (stage === 2 ? 34 : stage === 3 ? 52 : 66));
    ctx.stroke();
    leaf(ctx, cx, cy - 22, -0.6, 24, leafCol);
    leaf(ctx, cx, cy - 30, -2.5, 24, leafCol);
    if (stage >= 3) {
      const hy = cy - (stage === 3 ? 58 : 74);
      const petals = stage === 4 ? 12 : 8;
      for (let i = 0; i < petals; i += 1) {
        const a = (i / petals) * Math.PI * 2;
        ellipse(ctx, cx + Math.cos(a) * 20, hy + Math.sin(a) * 20, 9, 5, fruitCol);
      }
      circle(ctx, cx, hy, stage === 4 ? 13 : 10, darkCol);
      if (stage === 4) {
        circle(ctx, cx - 4, hy - 3, 2, '#5d4a12');
        circle(ctx, cx + 4, hy + 2, 2, '#5d4a12');
        circle(ctx, cx + 1, hy - 5, 2, '#5d4a12');
      }
    }
    return;
  }
  if (crop.id === 'corn') {
    // Tall stalks; a golden cob appears from the fruiting stage on.
    const height = stage === 2 ? 40 : stage === 3 ? 56 : 68;
    for (const dx of [-12, 0, 12]) {
      ctx.strokeStyle = leafCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy);
      ctx.lineTo(cx + dx, cy - height);
      ctx.stroke();
      leaf(ctx, cx + dx, cy - height * 0.6, -0.7, 22, leafCol);
      leaf(ctx, cx + dx, cy - height * 0.8, -2.4, 22, leafCol);
    }
    if (stage >= 3) {
      ellipse(ctx, cx + 14, cy - 30, 8, stage === 4 ? 20 : 13, fruitCol);
      ctx.strokeStyle = darkCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + 14, cy - 48);
      ctx.lineTo(cx + 14, cy - 14);
      ctx.stroke();
    }
    return;
  }
  if (crop.id === 'carrot') {
    // Leafy tops above the soil, orange shoulders peeking out below.
    leaf(ctx, cx - 8, cy - 6, -0.8, 26, leafCol);
    leaf(ctx, cx + 8, cy - 6, -2.3, 26, leafCol);
    leaf(ctx, cx, cy - 10, -1.57, 26, '#6cbf5e');
    if (stage >= 2) {
      ctx.fillStyle = fruitCol;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 2);
      ctx.lineTo(cx + 14, cy - 2);
      ctx.lineTo(cx, cy + (stage === 4 ? 22 : 12));
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  // Bushy crops (tomato, strawberry, pumpkin): leaves, then fruit.
  const spread = crop.id === 'pumpkin' ? 46 : 34;
  const height = stage === 2 ? 26 : stage === 3 ? 34 : 40;
  ellipse(ctx, cx, cy - height * 0.5, spread, height * 0.62, leafCol);
  leaf(ctx, cx - spread * 0.6, cy - height, -0.7, 22, '#5cb85c');
  leaf(ctx, cx + spread * 0.6, cy - height, -2.4, 22, '#5cb85c');
  if (stage >= 3) {
    const fruits = stage === 4
      ? [[-18, -14, 11], [8, -20, 12], [20, -6, 10], [-2, -4, 9]]
      : [[-12, -12, 7], [12, -16, 7]];
    for (const [dx, dy, r] of fruits) {
      if (crop.id === 'pumpkin') {
        ellipse(ctx, cx + dx * 1.4, cy + dy + 8, r * 1.5, r * 1.2, fruitCol);
        ctx.strokeStyle = darkCol;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + dx * 1.4, cy + dy + 8 - r * 1.2);
        ctx.lineTo(cx + dx * 1.4, cy + dy + 8 + r * 1.2);
        ctx.stroke();
      } else if (crop.id === 'strawberry') {
        ctx.fillStyle = fruitCol;
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy + dy - r);
        ctx.quadraticCurveTo(cx + dx + r, cy + dy, cx + dx, cy + dy + r);
        ctx.quadraticCurveTo(cx + dx - r, cy + dy, cx + dx, cy + dy - r);
        ctx.fill();
        circle(ctx, cx + dx - 3, cy + dy - 2, 1.2, '#fff');
        circle(ctx, cx + dx + 3, cy + dy + 2, 1.2, '#fff');
      } else {
        circle(ctx, cx + dx, cy + dy, r, fruitCol);
        circle(ctx, cx + dx - 3, cy + dy - 3, r * 0.3, 'rgba(255,255,255,0.55)');
      }
    }
  }
}

/** The watering can the gardener holds, drawn at (x, y) pointing right. */
function drawWateringCan(ctx, x, y, scale, tilted) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(tilted ? -0.35 : 0.12);
  // Body.
  ctx.fillStyle = '#5b8c5a';
  ctx.beginPath();
  ctx.roundRect(-16, -12, 32, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#4a7a49';
  ctx.beginPath();
  ctx.roundRect(-16, -12, 32, 8, 7);
  ctx.fill();
  // Spout and rose.
  ctx.strokeStyle = '#4a7a49';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -14);
  ctx.stroke();
  circle(ctx, 32, -15, 6, '#7ba05b');
  // Handle.
  ctx.strokeStyle = '#3e6b3d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 1, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

/** The gardener: a small figure in a straw hat, standing by the beds with her can. */
function drawGardener(ctx, state, x, y) {
  const bob = Math.sin(state.time * 2) * 2;
  const watering = state.tool === 'water';
  // Legs and dress.
  ctx.fillStyle = '#7a5a3a';
  ctx.beginPath();
  ctx.roundRect(x - 9, y - 26 + bob, 8, 26, 3);
  ctx.roundRect(x + 1, y - 26 + bob, 8, 26, 3);
  ctx.fill();
  ctx.fillStyle = '#e07840';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 24 + bob);
  ctx.lineTo(x + 16, y - 24 + bob);
  ctx.lineTo(x + 10, y - 52 + bob);
  ctx.lineTo(x - 10, y - 52 + bob);
  ctx.closePath();
  ctx.fill();
  // Arms reaching to the can.
  ctx.strokeStyle = '#f2c9a0';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 48 + bob);
  ctx.lineTo(x + 26, y - 36 + bob);
  ctx.stroke();
  // Head and straw hat.
  circle(ctx, x, y - 62 + bob, 11, '#f2c9a0');
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.ellipse(x, y - 70 + bob, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 70 + bob, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#e07840';
  ctx.fillRect(x - 10, y - 73 + bob, 20, 3);
  // The can, held out in front.
  drawWateringCan(ctx, x + 34, y - 32 + bob, 1, watering);
  // A drip from the rose when she is holding the can ready.
  if (watering) {
    const t = (state.time * 1.4) % 1;
    droplet(ctx, x + 66, y - 20 + t * 34, 4);
    droplet(ctx, x + 60, y - 26 + ((state.time * 1.4 + 0.5) % 1) * 34, 3);
  }
}

/** The season calendar in the top bar: season, day, weather and forecast. */
function drawCalendar(ctx, state) {
  const season = currentSeason(state);
  const x = 884;
  panel(ctx, x, 6, 388, 52, 'rgba(255,255,255,0.92)');
  text(ctx, season.name, x + 14, 30, 24, season.colour === '#7fb3d5' ? '#4a7fa5' : season.colour);
  text(ctx, `Day ${state.day} / ${DAYS_PER_SEASON}`, x + 150, 29, 17, '#3a2c1c');
  text(ctx, `${state.weather.name} · next: ${state.forecast[0]?.name ?? '—'}`, x + 14, 50, 13, '#6b5a44');
  // Ten day-dots, filled up to today.
  for (let i = 0; i < DAYS_PER_SEASON; i += 1) {
    circle(ctx, x + 268 + i * 11, 44, 4, i < state.day ? season.colour : '#d8cbb8');
  }
}

/** The top bar: title, coins, festival goal and the calendar. */
function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2f5d33';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#274e2b';
  ctx.fillRect(0, 58, 1280, 6);
  leaf(ctx, 30, 32, -0.7, 26, '#7ec850');
  leaf(ctx, 30, 32, -2.4, 26, '#a8e063');
  text(ctx, 'SUNSPROUT GARDEN', 46, 40, 22, '#fff8e7');
  // Coins.
  circle(ctx, 330, 32, 13, '#ffd94d');
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(330, 32, 13, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, '¢', 330, 37, 15, '#8a6d1d', 'center');
  text(ctx, String(state.coins), 350, 40, 26, '#ffd94d');
  // Festival goal.
  text(ctx, 'Harvest Festival', 470, 26, 14, '#cfe8c0');
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(470, 32, 220, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.roundRect(470, 32, 220 * festivalProgress(state), 14, 7);
  ctx.fill();
  text(ctx, `${state.earned}/${FESTIVAL_GOAL}c`, 700, 45, 14, '#fff8e7');
  drawCalendar(ctx, state);
}

/** The left sidebar: tools, the seed shop and the harvest basket. */
function drawSidebar(ctx, state) {
  ctx.fillStyle = '#f3e9d2';
  ctx.fillRect(0, 64, 208, 656);
  ctx.fillStyle = '#e0cfa8';
  ctx.fillRect(204, 64, 4, 656);
  // Tools.
  text(ctx, 'TOOLS  (1-4)', 14, 88, 15, '#5a4632');
  TOOLS.forEach((tool, i) => {
    const y = 96 + i * 42;
    const active = state.tool === tool.id;
    panel(ctx, 10, y, 188, 38, active ? '#fff8e7' : '#e9dcc0', active ? '#2f5d33' : 'rgba(0,0,0,0.15)');
    ctx.fillStyle = '#2f5d33';
    ctx.beginPath();
    ctx.roundRect(18, y + 9, 20, 20, 5);
    ctx.fill();
    text(ctx, tool.key, 28, y + 24, 13, '#fff', 'center');
    text(ctx, tool.name, 46, y + 24, 14, '#3a2c1c');
  });
  // Seed shop.
  text(ctx, 'SEED SHOP  (5-0 · + to buy)', 14, 288, 12, '#5a4632');
  CROPS.forEach((crop, i) => {
    const y = 296 + i * 30;
    const selected = state.selectedSeed === crop.id && state.tool === 'plant';
    panel(ctx, 10, y, 188, 28, selected ? '#fff8e7' : '#e9dcc0', selected ? '#2f5d33' : 'rgba(0,0,0,0.1)');
    circle(ctx, 24, y + 14, 7, crop.fruit);
    text(ctx, crop.name, 38, y + 19, 14, '#3a2c1c');
    text(ctx, `x${state.seeds[crop.id]}`, 118, y + 19, 14, state.seeds[crop.id] > 0 ? '#2f5d33' : '#b05548');
    text(ctx, `${crop.seedPrice}c`, 146, y + 19, 13, '#8a6d1d');
    ctx.fillStyle = '#2f5d33';
    ctx.beginPath();
    ctx.roundRect(172, y + 5, 20, 18, 4);
    ctx.fill();
    text(ctx, '+', 182, y + 19, 14, '#fff', 'center');
  });
  // Harvest basket.
  text(ctx, 'HARVEST BASKET', 14, 500, 15, '#5a4632');
  CROPS.forEach((crop, i) => {
    const y = 510 + i * 22;
    circle(ctx, 22, y + 6, 6, crop.fruit);
    text(ctx, crop.name, 36, y + 12, 13, '#3a2c1c');
    text(ctx, `x${state.harvest[crop.id]}`, 118, y + 12, 13, '#2f5d33');
    text(ctx, `${crop.sellPrice}c`, 150, y + 12, 12, '#8a6d1d');
  });
  const rect = sellButtonRect();
  panel(ctx, rect.x, rect.y, rect.w, rect.h, '#2f5d33', '#1e3d21');
  text(ctx, 'SELL ALL  (X)', rect.x + rect.w / 2, rect.y + 23, 15, '#fff8e7', 'center');
  text(ctx, `Compost: ${state.compost}  ·  Bees love sunflowers`, 14, 708, 12, '#5a4632');
}

/** One bed: soil, moisture, the crop, pests and the ready glow. */
function drawPlot(ctx, state, index, hovered) {
  const rect = plotRect(index);
  const plot = state.plots[index];
  const season = currentSeason(state);
  const soil = plot.moisture > 0 ? '#4a2f18' : season.soil;
  ctx.fillStyle = soil;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + (rect.h / 4) * i);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h / 4) * i);
    ctx.stroke();
  }
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h - 22;
  if (plot.crop) {
    const crop = cropById(plot.crop);
    const stage = plotStage(state, index);
    if (stage === 4) {
      ctx.strokeStyle = 'rgba(255,217,77,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 10);
      ctx.stroke();
    }
    drawCrop(ctx, crop, stage, cx, cy);
    if (plot.pest) {
      // Aphids: three dark dots with a warning bubble.
      for (const [dx, dy] of [[-14, -46], [4, -52], [16, -40]]) {
        circle(ctx, cx + dx, cy + dy, 4, '#2b2b2b');
        ctx.strokeStyle = '#2b2b2b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + dx - 4, cy + dy - 4);
        ctx.lineTo(cx + dx - 7, cy + dy - 8);
        ctx.moveTo(cx + dx + 4, cy + dy - 4);
        ctx.lineTo(cx + dx + 7, cy + dy - 8);
        ctx.stroke();
      }
      circle(ctx, rect.x + rect.w - 16, rect.y + 16, 10, '#e23b2e');
      text(ctx, '!', rect.x + rect.w - 16, rect.y + 20, 14, '#fff', 'center');
    }
    text(ctx, GROWTH_STAGES[stage], rect.x + 10, rect.y + 18, 12, 'rgba(255,255,255,0.85)');
  } else {
    text(ctx, 'empty bed', cx, cy - 30, 13, 'rgba(255,255,255,0.45)', 'center');
  }
  if (plot.moisture > 0) droplet(ctx, rect.x + 14, rect.y + rect.h - 12, 6);
  if (hovered) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 10);
    ctx.stroke();
  }
}

/** The bottom bar: the gardener, the order board, messages and controls. */
function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#2f5d33';
  ctx.fillRect(0, 616, 1280, 104);
  ctx.fillStyle = '#274e2b';
  ctx.fillRect(0, 616, 1280, 4);
  drawGardener(ctx, state, 62, 706);
  // Order board.
  panel(ctx, 140, 626, 380, 84, 'rgba(255,248,231,0.95)');
  text(ctx, "TODAY'S ORDER", 156, 650, 14, '#8a6d1d');
  if (state.order) {
    const crop = cropById(state.order.cropId);
    circle(ctx, 168, 676, 9, crop.fruit);
    text(ctx, `${crop.name} x${state.order.count}`, 184, 681, 17, '#3a2c1c');
    text(ctx, `→ +${state.order.bonus}c`, 300, 681, 17, '#2f5d33');
    text(
      ctx,
      state.order.done ? 'DONE!' : `${state.order.got}/${state.order.count} picked`,
      400, 681, 15, state.order.done ? '#2f5d33' : '#8a6d1d',
    );
    text(ctx, 'Deliver by picking the crop — the bonus pays itself.', 156, 702, 12, '#6b5a44');
  }
  // Message line, shortened with an ellipsis so it never runs into the controls.
  if (state.messageTimer > 0) {
    ctx.font = 'bold 16px "Trebuchet MS", "Segoe UI", sans-serif';
    let shown = state.message;
    while (shown.length > 0 && ctx.measureText(`${shown}…`).width > 380) shown = shown.slice(0, -1);
    if (shown.length < state.message.length) shown += '…';
    text(ctx, shown, 548, 668, 16, '#fff8e7');
  }
  // Controls.
  text(ctx, 'Click a bed to use the tool  ·  1-4 tools  ·  5-0 seeds', 940, 652, 13, '#cfe8c0');
  text(ctx, 'SPACE end day  ·  X sell  ·  P pause  ·  M mute', 940, 676, 13, '#cfe8c0');
  const tool = TOOLS.find((t) => t.id === state.tool);
  text(ctx, tool ? `Using: ${tool.name} — ${tool.hint}` : '', 940, 700, 13, '#ffd94d');
}

/** Bees, particles and floating labels, over the garden. */
function drawEffects(ctx, state) {
  for (const bee of state.bees) {
    const wobble = Math.sin(state.time * 14 + bee.x) * 3;
    ellipse(ctx, bee.x, bee.y + wobble, 7, 5, '#f7c948');
    ctx.strokeStyle = '#5d4a12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bee.x - 2, bee.y + wobble - 4);
    ctx.lineTo(bee.x - 2, bee.y + wobble + 4);
    ctx.moveTo(bee.x + 2, bee.y + wobble - 4);
    ctx.lineTo(bee.x + 2, bee.y + wobble + 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(bee.x - 3, bee.y + wobble - 6, 5, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    circle(ctx, p.x, p.y, p.size, p.colour);
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 16px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(40,25,10,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    text(ctx, f.text, f.x, f.y, 16, f.colour, 'center');
  }
  ctx.globalAlpha = 1;
}

/** Rain streaks while the weather is rainy. */
function drawRain(ctx, state) {
  if (state.weather.id !== 'rainy') return;
  ctx.strokeStyle = 'rgba(174,194,224,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 97 + state.time * 240) % 1300 - 10;
    const y = (i * 53 + state.time * 520) % 760 - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
  }
}

/** A centred overlay panel with a title and lines of text. */
function drawOverlay(ctx, title, lines, accent = '#2f5d33') {
  ctx.fillStyle = 'rgba(20,30,20,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const w = 640;
  const h = 120 + lines.length * 30;
  const x = (1280 - w) / 2;
  const y = (720 - h) / 2;
  panel(ctx, x, y, w, h, '#fff8e7', accent);
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, w, 8);
  text(ctx, title, 640, y + 58, 32, accent, 'center');
  lines.forEach((line, i) => {
    text(ctx, line, 640, y + 104 + i * 30, 17, '#3a2c1c', 'center', 'normal');
  });
}

/** The title screen: a garden in bloom behind the how-to panel. */
function drawTitle(ctx, state) {
  drawGardenScene(ctx, state, -1);
  ctx.fillStyle = 'rgba(20,40,20,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  const w = 720;
  const h = 470;
  const x = (1280 - w) / 2;
  const y = (720 - h) / 2;
  panel(ctx, x, y, w, h, '#fff8e7', '#2f5d33');
  ctx.fillStyle = '#2f5d33';
  ctx.fillRect(x, y, w, 8);
  text(ctx, 'SUNSPROUT GARDEN', 640, y + 78, 40, '#2f5d33', 'center');
  text(ctx, 'Grow a garden through four seasons — and beat the Harvest Festival!', 640, y + 112, 17, '#5a4632', 'center', 'normal');
  const lines = [
    'Plant seeds in the beds, water them every day, and pick them when they are ripe.',
    'Seeds cost coins — sell your harvest to buy more. Each crop loves its own season.',
    'Fill the daily order for a bonus. Squish aphids, feed compost, and let the bees',
    'visit your sunflowers for honey coins. Reach 300 coins by the end of autumn!',
    '',
    'Click a bed to use the tool  ·  1-4 tools  ·  5-0 choose a seed  ·  SPACE ends the day',
    'X sells the harvest  ·  P pauses  ·  M mutes the music',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, y + 158 + i * 30, 16, '#3a2c1c', 'center', 'normal');
  });
  text(ctx, 'Press ENTER or click to start', 640, y + 412, 20, '#2f5d33', 'center');
  if (state.best > 0) text(ctx, `Best festival score: ${state.best} coins`, 640, y + 444, 15, '#8a6d1d', 'center', 'normal');
}

/** The garden scene shared by play, pause and the title backdrop. */
function drawGardenScene(ctx, state, hovered) {
  const season = currentSeason(state);
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(1, '#8fbf6f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  // A soft sun and drifting clouds.
  circle(ctx, 1180, 90, 34, 'rgba(255,240,170,0.9)');
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((state.time * 12 + i * 420) % 1400) - 60;
    ellipse(ctx, cx, 84 + i * 26, 52, 16, 'rgba(255,255,255,0.75)');
  }
  // Grass.
  ctx.fillStyle = season.id === 'winter' ? '#cfe3d8' : '#7ec850';
  ctx.fillRect(0, 64, 1280, 656);
  drawTopBar(ctx, state);
  drawSidebar(ctx, state);
  for (let i = 0; i < state.plots.length; i += 1) drawPlot(ctx, state, i, i === hovered);
  drawEffects(ctx, state);
  drawRain(ctx, state);
  drawBottomBar(ctx, state);
}

/** The watering-can cursor, drawn at the pointer while the can is the active tool. */
function drawCanCursor(ctx, state) {
  if (state.tool !== 'water') return;
  const mouse = state.mouse ?? { x: 640, y: 360 };
  drawWateringCan(ctx, mouse.x - 6, mouse.y - 6, 0.9, true);
  droplet(ctx, mouse.x + 22, mouse.y + 16, 4);
  droplet(ctx, mouse.x + 28, mouse.y + 22, 3);
}

/** Build the renderer for one canvas. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    /** Paint the whole game for the given screen. `best` is the saved festival score. */
    draw(state, screen, best = 0) {
      state.best = best;
      ctx.clearRect(0, 0, 1280, 720);
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, state);
        return;
      }
      const hovered = state.mouse ? plotAtPoint(state.mouse.x, state.mouse.y) : -1;
      drawGardenScene(ctx, state, screen === SCREEN_PLAY ? hovered : -1);
      if (screen === SCREEN_PLAY) drawCanCursor(ctx, state);
      if (screen === SCREEN_PAUSED) {
        drawOverlay(ctx, 'PAUSED', ['Take a breath, gardener.', 'Press P or click to keep growing.']);
      } else if (screen === SCREEN_SUMMARY && state.dayReport) {
        const r = state.dayReport;
        drawOverlay(ctx, `Day ${r.day} of ${r.season}`, [
          `${r.grown} crop${r.grown === 1 ? '' : 's'} grew a stage · ${r.ready} ripe and ready to pick`,
          `Coins earned yesterday: ${r.earnedToday}  ·  Festival progress: ${state.earned}/${FESTIVAL_GOAL}`,
          `Tomorrow's weather: ${r.weather}`,
          '',
          'Press SPACE or click to start the new day',
        ]);
      } else if (screen === SCREEN_SEASON && state.seasonReport) {
        const season = currentSeason(state);
        drawOverlay(ctx, `${season.name} has arrived!`, [
          `The garden changes with the season — ${season.name} crops grow fastest now.`,
          `Festival progress: ${state.earned}/${FESTIVAL_GOAL} coins`,
          '',
          'Press SPACE or click to keep gardening',
        ], season.colour);
      } else if (screen === SCREEN_FESTIVAL) {
        const met = state.festivalScore >= FESTIVAL_GOAL;
        drawOverlay(ctx, 'Harvest Festival!', [
          `Your garden earned ${state.festivalScore} coins this year.`,
          met ? 'The festival goal is met — the village feasts on your harvest!' : `The goal was ${FESTIVAL_GOAL} coins — plant bolder next year!`,
          `Best festival score: ${Math.max(best, state.festivalScore)} coins`,
          '',
          'Press ENTER or click to plant a new year',
        ], '#e07b39');
      }
    },
  };
}
