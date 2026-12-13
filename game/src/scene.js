// scene.js — the lake itself: sky blended through the day, layered
// mountains and pines, water with a glitter path, the dock, reeds, lily
// pads, rain and fireflies. Decoration is seeded once so the lake is the
// same lake every visit; only light and weather change.

import { DOCK, SKY_KEYS, SPOTS, VIEW } from './config.js';

function hexRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// The palette at any hour, blended between the keyed skies in config.
export function paletteAt(hour) {
  const keys = SKY_KEYS;
  if (hour <= keys[0].hour) return { ...keys[0] };
  for (let i = 1; i < keys.length; i++) {
    if (hour <= keys[i].hour) {
      const a = keys[i - 1];
      const b = keys[i];
      const t = (hour - a.hour) / (b.hour - a.hour);
      const out = { hour };
      for (const k of ['top', 'mid', 'low', 'sun', 'waterTop', 'waterDeep', 'far', 'near']) {
        out[k] = mix(a[k], b[k], t);
      }
      out.glow = a.glow + (b.glow - a.glow) * t;
      return out;
    }
  }
  return { ...keys[keys.length - 1] };
}

// Sun by day, moon by night: one body arcing over the lake.
export function sunPosition(hour) {
  const dayT = (hour - 5) / 15; // 05:00 east .. 20:00 west
  if (dayT >= 0 && dayT <= 1) {
    return {
      x: 140 + dayT * 1000,
      y: VIEW.horizon - 30 - Math.sin(dayT * Math.PI) * 270,
      isMoon: false,
      strength: Math.sin(Math.min(1, Math.max(0.06, dayT)) * Math.PI),
    };
  }
  const nightT = hour > 20 ? (hour - 20) / 4 : (hour + 4) / 4;
  return {
    x: 240 + nightT * 820,
    y: VIEW.horizon - 60 - Math.sin(Math.min(1, nightT) * Math.PI) * 210,
    isMoon: true,
    strength: 0.8,
  };
}

export function createScene(rng) {
  const stars = Array.from({ length: 150 }, () => ({
    x: rng.range(0, VIEW.width),
    y: rng.range(0, VIEW.horizon - 90),
    r: rng.range(0.6, 1.9),
    tw: rng.range(0, Math.PI * 2),
  }));
  const clouds = Array.from({ length: 7 }, (_, i) => ({
    x: rng.range(-80, VIEW.width),
    y: 36 + i * 26 + rng.range(-8, 10),
    scale: rng.range(0.7, 1.7),
    speed: rng.range(2.2, 5.5),
  }));
  const farPines = [];
  for (let x = -10; x < VIEW.width + 20; x += rng.range(13, 26)) {
    farPines.push({ x, h: rng.range(26, 58) });
  }
  const reeds = [];
  for (const clusterX of [352, 596, 640, 762, 1188, 1236]) {
    const blades = rng.int(7, 12);
    for (let i = 0; i < blades; i++) {
      reeds.push({
        x: clusterX + rng.range(-26, 26),
        h: rng.range(46, 96),
        lean: rng.range(-7, 7),
        phase: rng.range(0, Math.PI * 2),
        cattail: rng.chance(0.34),
      });
    }
  }
  const lilies = Array.from({ length: 17 }, () => ({
    x: rng.range(820, 1020),
    y: VIEW.horizon + rng.range(16, 120),
    r: rng.range(11, 24),
    flower: rng.chance(0.3),
    phase: rng.range(0, Math.PI * 2),
  }));
  const sparkles = Array.from({ length: 130 }, () => ({
    x: rng.range(0, VIEW.width),
    y: VIEW.horizon + Math.pow(rng.next(), 1.6) * (VIEW.height - VIEW.horizon - 14),
    len: rng.range(5, 20),
    phase: rng.range(0, Math.PI * 2),
    speed: rng.range(0.6, 1.8),
  }));
  const fireflies = Array.from({ length: 26 }, () => ({
    x: rng.range(300, 1250),
    y: VIEW.horizon + rng.range(-46, 60),
    phase: rng.range(0, Math.PI * 2),
    drift: rng.range(6, 20),
  }));
  const birds = Array.from({ length: 5 }, (_, i) => ({
    x: rng.range(0, VIEW.width),
    y: 70 + i * 22 + rng.range(-8, 8),
    speed: rng.range(9, 16),
    phase: rng.range(0, Math.PI * 2),
  }));
  return { stars, clouds, farPines, reeds, lilies, sparkles, fireflies, birds };
}

function ridge(ctx, baseY, peaks, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, baseY);
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(VIEW.width + 20, baseY);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6, baseY - h * 0.16, 3.2, h * 0.16);
  for (let tier = 0; tier < 3; tier++) {
    const w = h * (0.42 - tier * 0.1);
    const yBase = baseY - h * (0.1 + tier * 0.26);
    const yTip = yBase - h * 0.42;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yBase);
    ctx.lineTo(x, yTip);
    ctx.lineTo(x + w / 2, yBase);
    ctx.closePath();
    ctx.fill();
  }
}

// env: {hour, weather, t, lantern}
export function drawBackdrop(ctx, scene, env) {
  const pal = paletteAt(env.hour);
  const sun = sunPosition(env.hour);
  const nightness = Math.max(0, Math.min(1, (env.hour - 19.2) / 1.6)) +
    Math.max(0, Math.min(1, (6.2 - env.hour) / 1.2)) * 0.7;

  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.horizon);
  sky.addColorStop(0, pal.top);
  sky.addColorStop(0.55, pal.mid);
  sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.horizon + 2);

  if (nightness > 0.03) {
    for (const star of scene.stars) {
      const a = nightness * (0.45 + 0.55 * Math.abs(Math.sin(env.t * 0.9 + star.tw)));
      ctx.fillStyle = `rgba(240,244,255,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun or moon, with a halo the weather can dim.
  const dim = env.weather === 'rain' ? 0.35 : 1;
  const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, sun.isMoon ? 90 : 170);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.save();
  ctx.globalAlpha = (sun.isMoon ? 0.5 : 0.75) * pal.glow * dim;
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 180, sun.y - 180, 360, 360);
  ctx.restore();
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.isMoon ? 21 : 30, 0, Math.PI * 2);
  ctx.fill();
  if (sun.isMoon) {
    ctx.fillStyle = 'rgba(160,170,190,0.5)';
    for (const [dx, dy, r] of [[-7, -4, 4.5], [6, 5, 3.4], [2, -10, 2.6]]) {
      ctx.beginPath();
      ctx.arc(sun.x + dx, sun.y + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Clouds drift; rain clouds sit lower and darker.
  for (const cloud of scene.clouds) {
    const x = ((cloud.x + env.t * cloud.speed) % (VIEW.width + 260)) - 130;
    const y = cloud.y + (env.weather === 'rain' ? 16 : 0);
    ctx.fillStyle = env.weather === 'rain'
      ? 'rgba(70,84,102,0.75)'
      : `rgba(255,252,246,${0.5 + pal.glow * 0.3})`;
    ctx.beginPath();
    for (const [dx, dy, r] of [[0, 0, 30], [30, 4, 23], [-30, 5, 21], [8, -11, 22]]) {
      ctx.ellipse(x + dx * cloud.scale, y + dy * cloud.scale, r * cloud.scale, r * 0.52 * cloud.scale, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // Two mountain ridges and the far pine shore.
  ridge(ctx, VIEW.horizon, [
    [60, 300], [210, 196], [330, 262], [470, 168], [610, 252], [740, 190],
    [880, 268], [1010, 182], [1140, 258], [1260, 214],
  ], pal.far);
  // Snow catching the light on the high peaks.
  ctx.fillStyle = `rgba(255,255,255,${0.25 + pal.glow * 0.5})`;
  for (const [x, y] of [[470, 168], [1010, 182], [210, 196]]) {
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 30);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 26, y + 30);
    ctx.lineTo(x + 9, y + 20);
    ctx.lineTo(x, y + 28);
    ctx.lineTo(x - 10, y + 19);
    ctx.closePath();
    ctx.fill();
  }
  ridge(ctx, VIEW.horizon, [
    [-10, 356], [150, 292], [300, 344], [470, 282], [640, 348], [800, 296],
    [960, 350], [1110, 300], [1290, 352],
  ], pal.near);
  for (const tree of scene.farPines) {
    pine(ctx, tree.x, VIEW.horizon + 3, tree.h, pal.near);
  }

  // Birds by day, a long way off.
  if (env.hour > 6.5 && env.hour < 19 && env.weather !== 'rain') {
    ctx.strokeStyle = 'rgba(30,44,58,0.65)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const bird of scene.birds) {
      const x = ((bird.x + env.t * bird.speed) % (VIEW.width + 120)) - 60;
      const flap = Math.sin(env.t * 6 + bird.phase) * 4.5;
      ctx.beginPath();
      ctx.moveTo(x - 8, bird.y + flap);
      ctx.quadraticCurveTo(x - 2, bird.y - 3, x, bird.y);
      ctx.quadraticCurveTo(x + 2, bird.y - 3, x + 8, bird.y + flap);
      ctx.stroke();
    }
  }
  return { pal, sun, nightness };
}

export function drawWater(ctx, scene, env, backdrop) {
  const { pal, sun } = backdrop;
  const grad = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.height);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.22, mix(pal.waterTop, pal.waterDeep, 0.38));
  grad.addColorStop(0.55, mix(pal.waterTop, pal.waterDeep, 0.72));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.horizon, VIEW.width, VIEW.height - VIEW.horizon);

  // Slow caustic bands breathing under the surface, and far-off fish
  // shapes drifting through the deep so the lower water stays alive.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const y = VIEW.horizon + 46 + i * 38 + Math.sin(env.t * 0.35 + i * 1.4) * 7;
    ctx.fillStyle = pal.sun;
    ctx.globalAlpha = 0.028 * pal.glow * (1 - i / 9);
    ctx.beginPath();
    ctx.ellipse(VIEW.width / 2 + Math.sin(env.t * 0.12 + i) * 90, y, 620, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const speed = 9 + i * 3.5;
    const span = VIEW.width + 320;
    const x = ((i * 431 + env.t * speed) % span) - 160;
    const y = VIEW.horizon + 128 + i * 44 + Math.sin(env.t * 0.6 + i * 2.1) * 9;
    const len = 74 + i * 17;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(8,22,34,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 0, len / 2, len * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const wag = Math.sin(env.t * 2.6 + i * 1.9) * len * 0.06;
    ctx.moveTo(-len / 2, 0);
    ctx.lineTo(-len / 2 - len * 0.24, -len * 0.15 + wag);
    ctx.lineTo(-len / 2 - len * 0.24, len * 0.15 + wag);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // The deep hole reads darker, with its little warning buoy.
  const deep = SPOTS[3];
  ctx.fillStyle = 'rgba(6,18,30,0.4)';
  ctx.beginPath();
  ctx.ellipse((deep.x0 + deep.x1) / 2, VIEW.horizon + 92, 118, 62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sun/moon glitter path.
  const dim = env.weather === 'rain' ? 0.3 : 1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const y = VIEW.horizon + 8 + t * 250;
    const spread = 16 + t * 120;
    const wobble = Math.sin(env.t * 2.2 + i * 1.7) * spread * 0.4;
    const w = (10 + t * 46) * (0.6 + 0.4 * Math.sin(env.t * 3.1 + i * 2.3));
    ctx.fillStyle = pal.sun;
    ctx.globalAlpha = 0.16 * pal.glow * dim * (1 - t * 0.55);
    ctx.beginPath();
    ctx.ellipse(sun.x + wobble, y, Math.max(3, w), 2.2 + t * 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Ambient sparkle and slow ripple dashes.
  ctx.strokeStyle = 'rgba(235,248,255,0.5)';
  ctx.lineCap = 'round';
  for (const sp of scene.sparkles) {
    const a = 0.05 + 0.16 * Math.max(0, Math.sin(env.t * sp.speed + sp.phase)) * pal.glow;
    ctx.globalAlpha = a;
    ctx.lineWidth = 1.6;
    const drift = Math.sin(env.t * 0.24 + sp.phase) * 7;
    ctx.beginPath();
    ctx.moveTo(sp.x + drift, sp.y);
    ctx.lineTo(sp.x + drift + sp.len, sp.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Lily pads with the odd flower, bobbing on the cove.
  for (const pad of scene.lilies) {
    const bobY = Math.sin(env.t * 1.3 + pad.phase) * 1.8;
    ctx.fillStyle = 'rgba(46,96,58,0.92)';
    ctx.beginPath();
    ctx.ellipse(pad.x, pad.y + bobY, pad.r, pad.r * 0.42, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(pad.x, pad.y + bobY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,190,130,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(pad.x, pad.y + bobY, pad.r * 0.72, pad.r * 0.3, 0, 0.4, Math.PI * 2 - 0.4);
    ctx.stroke();
    if (pad.flower) {
      ctx.fillStyle = '#f2a7c3';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + pad.phase;
        ctx.beginPath();
        ctx.ellipse(
          pad.x + Math.cos(a) * 4.5, pad.y + bobY - 3 + Math.sin(a) * 2.4,
          4.6, 2.8, a, 0, Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = '#ffd977';
      ctx.beginPath();
      ctx.arc(pad.x, pad.y + bobY - 3, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Buoy over the deep hole.
  const buoyX = 1148;
  const buoyY = VIEW.horizon + 30 + Math.sin(env.t * 1.8) * 2.4;
  ctx.fillStyle = '#c94f38';
  ctx.beginPath();
  ctx.moveTo(buoyX - 11, buoyY);
  ctx.lineTo(buoyX + 11, buoyY);
  ctx.lineTo(buoyX + 6, buoyY + 12);
  ctx.lineTo(buoyX - 6, buoyY + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4efe2';
  ctx.fillRect(buoyX - 8.5, buoyY + 3, 17, 3.4);
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(buoyX, buoyY);
  ctx.lineTo(buoyX, buoyY - 20);
  ctx.stroke();
  ctx.fillStyle = '#e8b13c';
  ctx.beginPath();
  ctx.moveTo(buoyX, buoyY - 20);
  ctx.lineTo(buoyX + 15 + Math.sin(env.t * 3.4) * 2, buoyY - 15.5);
  ctx.lineTo(buoyX, buoyY - 11);
  ctx.closePath();
  ctx.fill();
}

export function drawDock(ctx, env) {
  const deckY = DOCK.deckY;
  // Posts going down into the water, with their reflections.
  ctx.fillStyle = '#4c3826';
  for (const x of [26, 118, 206, 288]) {
    ctx.fillRect(x, deckY, 13, 96);
    ctx.fillStyle = 'rgba(40,30,20,0.4)';
    ctx.fillRect(x + 2, deckY + 96, 9, 42);
    ctx.fillStyle = '#4c3826';
  }
  // Deck planks.
  const deck = ctx.createLinearGradient(0, deckY - 8, 0, deckY + 12);
  deck.addColorStop(0, '#9a7148');
  deck.addColorStop(1, '#75532f');
  ctx.fillStyle = deck;
  ctx.fillRect(-6, deckY - 8, 322, 15);
  ctx.strokeStyle = 'rgba(50,34,18,0.55)';
  ctx.lineWidth = 1.6;
  for (let x = 16; x < 316; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, deckY - 8);
    ctx.lineTo(x, deckY + 7);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,230,190,0.16)';
  ctx.fillRect(-6, deckY - 8, 322, 3);

  // A bucket and a coiled rope: the dock is lived on.
  ctx.fillStyle = '#7d8b99';
  ctx.beginPath();
  ctx.moveTo(150, deckY - 8);
  ctx.lineTo(156, deckY - 34);
  ctx.lineTo(182, deckY - 34);
  ctx.lineTo(188, deckY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(140,200,225,0.85)';
  ctx.beginPath();
  ctx.ellipse(169, deckY - 34, 13, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9b37e';
  ctx.lineWidth = 3.4;
  for (const r of [13, 9, 5]) {
    ctx.beginPath();
    ctx.ellipse(96, deckY - 10, r, r * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The lantern, lit from dusk, brighter with better glass.
  if (env.lantern > 0) {
    const lx = 292;
    const ly = deckY - 8;
    ctx.fillStyle = '#4c3826';
    ctx.fillRect(lx - 2.5, ly - 62, 5, 62);
    ctx.fillRect(lx - 2.5, ly - 62, 20, 4.5);
    const lit = env.hour > 17.4 || env.hour < 6.4;
    if (lit) {
      const radius = 90 + env.lantern * 55;
      const glow = ctx.createRadialGradient(lx + 15, ly - 44, 4, lx + 15, ly - 44, radius);
      glow.addColorStop(0, 'rgba(255,214,140,0.5)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx + 15 - radius, ly - 44 - radius, radius * 2, radius * 2);
    }
    ctx.fillStyle = '#33414a';
    ctx.fillRect(lx + 7, ly - 58, 16, 5);
    ctx.fillRect(lx + 6, ly - 36, 18, 5);
    ctx.fillStyle = lit ? '#ffd98a' : '#8fa5ad';
    ctx.fillRect(lx + 9, ly - 53, 12, 17);
    if (lit) {
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.ellipse(lx + 15, ly - 44, 3.4, 5.6 + Math.sin(env.t * 9) * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Foreground reeds, rain, fireflies and a gentle vignette to sit the UI in.
export function drawForeground(ctx, scene, env, backdrop) {
  const { pal } = backdrop;
  for (const reed of scene.reeds) {
    const sway = Math.sin(env.t * 1.1 + reed.phase) * 3.2;
    const baseY = VIEW.horizon + 44 + (reed.x % 37);
    ctx.strokeStyle = 'rgba(52,94,62,0.95)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(reed.x, baseY);
    ctx.quadraticCurveTo(
      reed.x + reed.lean * 0.4, baseY - reed.h * 0.6,
      reed.x + reed.lean + sway, baseY - reed.h,
    );
    ctx.stroke();
    if (reed.cattail) {
      ctx.fillStyle = '#6e4a2a';
      ctx.beginPath();
      ctx.ellipse(reed.x + reed.lean + sway, baseY - reed.h + 9, 3.6, 10, reed.lean * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (env.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,224,240,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const x = ((i * 173 + env.t * 420) % (VIEW.width + 80)) - 40;
      const y = ((i * 311 + env.t * 780) % VIEW.height);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    // Rings where the rain lands.
    ctx.strokeStyle = 'rgba(220,240,250,0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) {
      const cycle = (env.t * 0.9 + i * 0.37) % 1;
      const x = (i * 197) % VIEW.width;
      const y = VIEW.horizon + 16 + ((i * 89) % 250);
      ctx.globalAlpha = 0.4 * (1 - cycle);
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + cycle * 15, (4 + cycle * 15) * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const fireflyAlpha = Math.max(0, Math.min(1, (env.hour - 18.6) / 1.4));
  if (fireflyAlpha > 0.02 && env.weather !== 'rain') {
    for (const fly of scene.fireflies) {
      const x = fly.x + Math.sin(env.t * 0.5 + fly.phase) * fly.drift;
      const y = fly.y + Math.cos(env.t * 0.7 + fly.phase * 1.7) * 9;
      const pulse = Math.max(0, Math.sin(env.t * 1.6 + fly.phase * 3));
      ctx.fillStyle = `rgba(255,232,150,${(fireflyAlpha * pulse * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,220,120,${(fireflyAlpha * pulse * 0.22).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vignette, stronger at night.
  const v = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
    VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72,
  );
  v.addColorStop(0, 'rgba(4,12,20,0)');
  v.addColorStop(1, `rgba(4,12,20,${0.16 + (1 - pal.glow) * 0.22})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

// A ripple ring on the surface; main.js spawns these for casts and splashes.
export function drawRipple(ctx, x, y, radius, alpha) {
  ctx.save();
  ctx.strokeStyle = `rgba(235,248,255,${alpha})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
