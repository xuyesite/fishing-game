// ui.js — everything the angler reads: the HUD, contextual hints, power and
// tension meters, the catch card, the species log, the tackle shop, the
// day report and the title. Panels register their buttons here so input.js
// and the drawing always agree on where things are.

import { GEAR, PHASE_LABEL, SPECIES, VIEW, phaseAt } from './config.js';
import { clockLabel, speciesLogged } from './state.js';
import { drawFish, drawGearIcon } from './sprites.js';

const INK = '#f4ead2';
const GOLD = '#e8b13c';
const PANEL = 'rgba(9,26,36,0.88)';
const PANEL_EDGE = 'rgba(232,177,60,0.45)';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function drawCoin(ctx, x, y, r) {
  ctx.save();
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#d99a26');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a8741a';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#a8741a';
  ctx.font = `bold ${Math.round(r * 1.15)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
  ctx.restore();
}

export function drawStars(ctx, x, y, stars, size = 9) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `${size * 2}px Georgia, serif`;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < stars ? GOLD : 'rgba(244,234,210,0.28)';
    ctx.fillText('★', x + i * size * 1.9, y);
  }
  ctx.restore();
}

// Top-right pill buttons; ids are what input.js reports back.
export function hudButtons() {
  const y = 16;
  const defs = [
    { id: 'log', label: 'Log  [L]', w: 92 },
    { id: 'shop', label: 'Shop  [B]', w: 104 },
    { id: 'help', label: 'Help  [H]', w: 100 },
    { id: 'mute', label: 'Sound  [M]', w: 112 },
  ];
  let x = VIEW.width - 16;
  const out = [];
  for (let i = defs.length - 1; i >= 0; i--) {
    x -= defs[i].w;
    out.push({ ...defs[i], x, y, h: 38 });
    x -= 10;
  }
  return out.reverse();
}

export function drawHud(ctx, state, mouse) {
  // Left cluster: coins, day, clock.
  panel(ctx, 16, 16, 348, 58);
  drawCoin(ctx, 48, 45, 15);
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(String(state.coins), 74, 46);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.85)';
  const phase = PHASE_LABEL[phaseAt(state.hour)];
  ctx.fillText(
    `Day ${state.day} · ${clockLabel(state.hour)} · ${phase}${state.weather === 'rain' ? ' · Rain' : ''}`,
    148, 46,
  );

  // Right cluster: today's catch count, then the buttons.
  const buttons = hudButtons();
  const countX = buttons[0].x - 224;
  panel(ctx, countX, 16, 210, 58);
  ctx.fillStyle = INK;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`🐟 ${state.today.caught}`, countX + 20, 46);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.8)';
  ctx.fillText(`today · ${state.totals.caught} all-time`, countX + 74, 47);

  for (const b of buttons) {
    const hover = mouse && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
    roundRect(ctx, b.x, b.y, b.w, 58, 12);
    ctx.fillStyle = hover ? 'rgba(38,74,94,0.92)' : PANEL;
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = b.id === 'mute' && state.muted ? 'rgba(244,234,210,0.45)' : INK;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, 46);
  }
  ctx.textAlign = 'left';
}

// One contextual line at the bottom: what to do right now.
export function drawHint(ctx, text) {
  if (!text) return;
  ctx.save();
  ctx.font = '600 19px Georgia, serif';
  const w = ctx.measureText(text).width + 44;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 52;
  roundRect(ctx, x, y, w, 38, 19);
  ctx.fillStyle = 'rgba(9,26,36,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,234,210,0.25)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, y + 20);
  ctx.restore();
}

// Cast power, with the sweet mark where the aim ring sits.
export function drawPowerMeter(ctx, power, sweet) {
  const w = 420;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 104;
  ctx.save();
  roundRect(ctx, x - 6, y - 6, w + 12, 30, 15);
  ctx.fillStyle = 'rgba(9,26,36,0.78)';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc97f');
  grad.addColorStop(0.62, '#e8d44d');
  grad.addColorStop(1, '#e0483c');
  roundRect(ctx, x, y, w * Math.max(0.02, power), 18, 9);
  ctx.fillStyle = grad;
  ctx.fill();
  // Sweet zone for the aimed spot.
  const sweetX = x + sweet * w;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillRect(sweetX - 2, y - 4, 4, 26);
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('aim', sweetX, y - 14);
  ctx.restore();
}

// The fight, read at a glance: tension with its danger zone, the fish's
// remaining stamina, and a shout when it runs.
export function drawTension(ctx, fishing, t) {
  const w = 520;
  const x = (VIEW.width - w) / 2;
  const y = 96;
  ctx.save();
  panel(ctx, x - 18, y - 16, w + 36, 96);
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LINE TENSION', x, y + 2);
  ctx.textAlign = 'right';
  const species = fishing.fish.species;
  ctx.fillStyle = 'rgba(244,234,210,0.85)';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(
    fishing.stamina <= 0 ? 'it is spent — bring it in' : `something ${species.stars >= 4 ? 'heavy' : 'lively'} is on`,
    x + w, y + 2,
  );

  // Tension track: calm, working, danger.
  const ty = y + 18;
  roundRect(ctx, x, ty, w, 18, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const zones = [[0, 0.55, '#5da86a'], [0.55, 0.82, '#e8c44d'], [0.82, 1, '#e0483c']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x + a * w, ty, (b - a) * w, 18);
  }
  ctx.globalAlpha = 1;
  const tension = Math.min(1, fishing.tension);
  const fillGrad = ctx.createLinearGradient(x, 0, x + w, 0);
  fillGrad.addColorStop(0, '#7fc97f');
  fillGrad.addColorStop(0.6, '#e8d44d');
  fillGrad.addColorStop(0.85, '#e07a3c');
  fillGrad.addColorStop(1, '#e0483c');
  roundRect(ctx, x, ty, Math.max(10, w * tension), 18, 9);
  ctx.fillStyle = fillGrad;
  ctx.fill();
  if (fishing.tension >= 0.98) {
    ctx.fillStyle = Math.sin(t * 18) > 0 ? '#ff6b5e' : INK;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EASE OFF — THE LINE IS SINGING', VIEW.width / 2, ty + 9);
  }

  // Stamina: how much fight is left in the fish.
  const sy = ty + 30;
  ctx.fillStyle = 'rgba(244,234,210,0.8)';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('FISH STAMINA', x, sy + 7);
  roundRect(ctx, x + 118, sy, w - 118, 11, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  roundRect(ctx, x + 118, sy, Math.max(0, (w - 118) * (fishing.stamina / fishing.staminaMax)), 11, 6);
  ctx.fillStyle = '#6db3d9';
  ctx.fill();

  if (fishing.surgePhase === 'warn') {
    ctx.fillStyle = '#ffd977';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('It is about to run…', VIEW.width / 2, y + 104);
  } else if (fishing.surgePhase === 'surge') {
    ctx.fillStyle = '#ff9d5c';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('IT RUNS! Let it go!', VIEW.width / 2, y + 104);
  }
  ctx.restore();
}

export function drawToast(ctx, toast) {
  if (!toast || toast.alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, toast.alpha);
  ctx.font = 'italic 600 25px Georgia, serif';
  const w = ctx.measureText(toast.text).width + 52;
  const x = (VIEW.width - w) / 2;
  const y = 150;
  roundRect(ctx, x, y, w, 48, 24);
  ctx.fillStyle = 'rgba(9,26,36,0.82)';
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(toast.text, VIEW.width / 2, y + 25);
  ctx.restore();
}

// The catch, celebrated: portrait, name, stars, size, and what it paid.
export function drawCatchCard(ctx, info, t) {
  const { fish, isNewSpecies, isPersonalBest } = info;
  const s = fish.species;
  const w = 560;
  const h = 392;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2 - 26;
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,24,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, x, y, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(244,234,210,0.75)';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText(isNewSpecies ? '✦  NEW SPECIES FOR THE LOG  ✦' : 'CAUGHT!', VIEW.width / 2, y + 34);
  ctx.fillStyle = INK;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(s.name, VIEW.width / 2, y + 74);
  drawStars(ctx, VIEW.width / 2 - 46, y + 108, s.stars, 10);

  // Portrait pool: a disc of lake water the fish swims across.
  const poolY = y + 196;
  const pool = ctx.createRadialGradient(VIEW.width / 2, poolY, 10, VIEW.width / 2, poolY, 190);
  pool.addColorStop(0, 'rgba(84,150,180,0.5)');
  pool.addColorStop(1, 'rgba(30,70,96,0.12)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(VIEW.width / 2, poolY, 200, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  const swim = Math.sin(t * 1.6) * 16;
  drawFish(ctx, s, VIEW.width / 2 + swim, poolY, 300, {
    angle: Math.sin(t * 1.6 + 0.6) * 0.05,
    tailPhase: t * 7,
  });

  ctx.fillStyle = INK;
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText(
    `${fish.kg.toFixed(2)} kg · ${Math.round(fish.cm)} cm${isPersonalBest && !isNewSpecies ? ' · personal best!' : ''}`,
    VIEW.width / 2, y + 292,
  );
  drawCoin(ctx, VIEW.width / 2 - 52, y + 330, 13);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`+${fish.coins}`, VIEW.width / 2 - 32, y + 331);
  ctx.fillStyle = 'rgba(244,234,210,0.65)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Space or click to cast again', VIEW.width / 2, y + h - 24);
  ctx.restore();
}

function habitatHint(species) {
  const spotNames = { shallows: 'Shallows', reeds: 'Reeds', lilies: 'Lilies', deep: 'Deep Hole' };
  const times = species.times.length >= 4
    ? 'all hours'
    : species.times.map((t) => PHASE_LABEL[t]).join(' · ');
  return `${species.spots.map((id) => spotNames[id]).join(' / ')} — ${times}`;
}

// The species log: what the lake has given you, and what today was worth.
export function drawLogPanel(ctx, state) {
  const w = 1040;
  const h = 600;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, x, y, w, h);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText("Angler's Log", x + 36, y + 44);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.85)';
  ctx.fillText(
    `Day ${state.day} so far: ${state.today.caught} caught · ${state.today.coins} coins earned` +
      (state.today.bestName ? ` · best ${state.today.bestName} ${state.today.bestKg.toFixed(2)} kg` : ''),
    x + 36, y + 80,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`${speciesLogged(state)} / ${SPECIES.length} species`, x + w - 36, y + 44);

  const cols = 4;
  const cardW = (w - 72 - (cols - 1) * 14) / cols;
  const cardH = 142;
  SPECIES.forEach((s, i) => {
    const cx = x + 36 + (i % cols) * (cardW + 14);
    const cy = y + 104 + Math.floor(i / cols) * (cardH + 12);
    const entry = state.log[s.id];
    const known = entry.count > 0;
    roundRect(ctx, cx, cy, cardW, cardH, 12);
    ctx.fillStyle = known ? 'rgba(38,74,94,0.55)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = known ? PANEL_EDGE : 'rgba(244,234,210,0.14)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawFish(ctx, s, cx + cardW / 2 + 8, cy + 36, 116, {
      tailPhase: i * 1.7,
      silhouette: !known,
      alpha: known ? 1 : 0.75,
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = known ? INK : 'rgba(244,234,210,0.45)';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(known ? s.name : '· · ·', cx + cardW / 2, cy + 74);
    drawStars(ctx, cx + cardW / 2 - 38, cy + 93, s.stars, 8);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = 'rgba(244,234,210,0.82)';
    if (known) {
      ctx.fillText(`caught ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`, cx + cardW / 2, cy + 113);
    } else {
      ctx.fillText('not yet met', cx + cardW / 2, cy + 113);
    }
    ctx.font = 'italic 12.5px Georgia, serif';
    ctx.fillStyle = 'rgba(244,234,210,0.6)';
    ctx.fillText(habitatHint(s), cx + cardW / 2, cy + 130);
  });

  ctx.textAlign = 'center';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.65)';
  ctx.fillText('L or Esc to close · spots and hours matter — dawn and dusk fish keep their own time', VIEW.width / 2, y + h - 22);
  ctx.restore();
}

// Shop rows with their buy buttons, shared by drawing and clicking.
export function shopLayout(state) {
  const w = 880;
  const h = 560;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  const rows = GEAR.map((g, i) => {
    const level = state.gear[g.id];
    const price = level >= 3 ? null : g.prices[level];
    return {
      gear: g,
      level,
      price,
      affordable: price !== null && state.coins >= price,
      row: { x: x + 32, y: y + 118 + i * 82, w: w - 64, h: 72 },
      buy: { x: x + w - 196, y: y + 132 + i * 82, w: 140, h: 46 },
    };
  });
  return { x, y, w, h, rows };
}

export function drawShopPanel(ctx, state, mouse) {
  const { x, y, w, h, rows } = shopLayout(state);
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, x, y, w, h);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Tackle Shop', x + 36, y + 46);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.8)';
  ctx.fillText('Gear changes the cast, the fight, and what comes to look.', x + 36, y + 82);
  drawCoin(ctx, x + w - 128, y + 46, 14);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(String(state.coins), x + w - 104, y + 47);

  for (const r of rows) {
    roundRect(ctx, r.row.x, r.row.y, r.row.w, r.row.h, 12);
    ctx.fillStyle = 'rgba(38,74,94,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,210,0.16)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawGearIcon(ctx, r.gear.icon, r.row.x + 44, r.row.y + 36, 52, r.level);
    ctx.fillStyle = INK;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(r.gear.name, r.row.x + 86, r.row.y + 24);
    // Level pips.
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i <= r.level ? GOLD : 'rgba(244,234,210,0.22)';
      ctx.beginPath();
      ctx.arc(r.row.x + 92 + i * 18, r.row.y + 50, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = 'rgba(244,234,210,0.9)';
    const next = r.level >= 3 ? 'the finest there is' : `→ ${r.gear.levels[r.level + 1]}`;
    ctx.fillText(`${r.gear.levels[r.level]}  ${next}`, r.row.x + 180, r.row.y + 25);
    ctx.font = 'italic 14.5px Georgia, serif';
    ctx.fillStyle = 'rgba(244,234,210,0.66)';
    ctx.fillText(r.gear.blurb, r.row.x + 180, r.row.y + 50);

    const hover = mouse && mouse.x >= r.buy.x && mouse.x <= r.buy.x + r.buy.w &&
      mouse.y >= r.buy.y && mouse.y <= r.buy.y + r.buy.h;
    roundRect(ctx, r.buy.x, r.buy.y, r.buy.w, r.buy.h, 12);
    if (r.price === null) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
    } else if (r.affordable) {
      ctx.fillStyle = hover ? '#c98f2a' : '#a8741a';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
    }
    ctx.fill();
    ctx.textAlign = 'center';
    if (r.price === null) {
      ctx.fillStyle = 'rgba(244,234,210,0.6)';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillText('MAX', r.buy.x + r.buy.w / 2, r.buy.y + 24);
    } else {
      drawCoin(ctx, r.buy.x + 34, r.buy.y + 23, 10);
      ctx.fillStyle = r.affordable ? '#fff6dd' : 'rgba(244,234,210,0.45)';
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText(String(r.price), r.buy.x + r.buy.w / 2 + 12, r.buy.y + 24);
    }
    ctx.textAlign = 'left';
  }

  ctx.textAlign = 'center';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.65)';
  ctx.fillText('B or Esc to close · fish pay for gear, gear finds better fish', VIEW.width / 2, y + h - 22);
  ctx.restore();
}

// The day, summed up as the light goes.
export function drawDayReport(ctx, state) {
  const w = 620;
  const h = 470;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2 - 20;
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(244,234,210,0.75)';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('THE LIGHT GOES OFF THE WATER', VIEW.width / 2, y + 42);
  ctx.fillStyle = INK;
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(`Day ${state.day} on Duskwater`, VIEW.width / 2, y + 88);

  const lines = [
    ['Casts made', String(state.today.casts)],
    ['Fish caught', String(state.today.caught)],
    ['Coins earned', String(state.today.coins)],
    ['Best of the day', state.today.bestName ? `${state.today.bestName} · ${state.today.bestKg.toFixed(2)} kg` : '—'],
    ['Species in the log', `${speciesLogged(state)} / ${SPECIES.length}`],
    ['Coins in pocket', String(state.coins)],
  ];
  lines.forEach(([label, value], i) => {
    const ly = y + 150 + i * 42;
    ctx.textAlign = 'left';
    ctx.font = '19px Georgia, serif';
    ctx.fillStyle = 'rgba(244,234,210,0.82)';
    ctx.fillText(label, x + 84, ly);
    ctx.textAlign = 'right';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(value, x + w - 84, ly);
    if (i < lines.length - 1) {
      ctx.strokeStyle = 'rgba(244,234,210,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 84, ly + 21);
      ctx.lineTo(x + w - 84, ly + 21);
      ctx.stroke();
    }
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Sleep, and fish the dawn  [Space]', VIEW.width / 2, y + h - 38);
  ctx.restore();
}

// Title over the lake; the first input puts it away and starts the day.
export function drawTitle(ctx, state, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,24,0.34)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = INK;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('Duskwater Angler', VIEW.width / 2, 196);
  ctx.shadowBlur = 10;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.92)';
  ctx.fillText('a quiet lake, twelve kinds of fish, and the whole day to learn them', VIEW.width / 2, 256);
  ctx.shadowBlur = 0;

  const lines = [
    'Move the mouse to choose a spot — shallows, reeds, lilies, the deep hole.',
    'Hold SPACE or the mouse to charge the cast, release on the mark.',
    'Wait for the real bite. A dip is a tease; the plunge is the promise.',
    'Reel with SPACE held. When it runs, let it run — or the line sings and snaps.',
  ];
  ctx.font = '19px Georgia, serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = 'rgba(9,26,36,0.55)';
    const w = ctx.measureText(line).width + 40;
    roundRect(ctx, (VIEW.width - w) / 2, 318 + i * 42, w, 34, 17);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(line, VIEW.width / 2, 336 + i * 42);
  });

  const pulse = 0.72 + Math.sin(t * 2.6) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(
    state.totals.caught > 0 ? `Day ${state.day} — click or press SPACE to fish` : 'Click or press SPACE to make your first cast',
    VIEW.width / 2, 556,
  );
  ctx.globalAlpha = 1;
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.75)';
  ctx.fillText('L log · B shop · H help · M sound · N end the day', VIEW.width / 2, 594);
  ctx.restore();
}

export function drawHelp(ctx) {
  const w = 760;
  const h = 540;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,24,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText('How to fish Duskwater', x + 40, y + 48);
  const rows = [
    ['Aim', 'Mouse picks the spot. Shallows are kind, the Deep Hole is not.'],
    ['Cast', 'Hold SPACE / mouse to charge, release when the bar meets the mark.'],
    ['Wait', 'Nibbles dip the bobber. Striking then spooks the fish.'],
    ['Strike', 'When it plunges and the ! shows, press SPACE — quickly.'],
    ['Fight', 'Hold to reel, release to let it run. Red tension snaps line.'],
    ['Read it', 'A thrash means a run is coming. Ease off before it goes.'],
    ['Hours', 'Dawn trout, dusk pike, night catfish. Each cast spends the day.'],
    ['Gear', 'Coins buy rod, line, lure, bait, lantern in the shop [B].'],
    ['Log', 'Twelve species to meet [L]. The gold one keeps dawn and dusk.'],
  ];
  rows.forEach(([key, text], i) => {
    const ry = y + 102 + i * 44;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillStyle = GOLD;
    ctx.fillText(key, x + 40, ry);
    ctx.font = '17.5px Georgia, serif';
    ctx.fillStyle = 'rgba(244,234,210,0.92)';
    ctx.fillText(text, x + 132, ry);
  });
  ctx.textAlign = 'center';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = 'rgba(244,234,210,0.65)';
  ctx.fillText('H or Esc to close', VIEW.width / 2, y + h - 26);
  ctx.restore();
}
