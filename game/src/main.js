// main.js — the conductor: boot, the frame loop, modes (title, play,
// panels, day report), particles and ripples, and the order everything is
// drawn in. The simulation lives in fishing.js; this file listens to its
// events and turns them into sound, splashes and story.

import { CAST_X, DAY, DOCK, SPECIES, VIEW, phaseAt, speciesById, spotAtX } from './config.js';
import { makeRandom, seedFromUrl } from './random.js';
import { loadState, recordCatch, saveState } from './state.js';
import { createFishing, rodReach } from './fishing.js';
import { createScene, drawBackdrop, drawDock, drawForeground, drawRipple, drawWater } from './scene.js';
import { drawAngler, drawBobber, drawFish, drawRod, quadPoint, rodGeometry } from './sprites.js';
import {
  drawCatchCard, drawDayReport, drawHelp, drawHint, drawHud, drawLogPanel,
  drawPowerMeter, drawShopPanel, drawTension, drawTitle, drawToast, hudButtons, shopLayout,
} from './ui.js';
import { createInput, inside } from './input.js';
import { setMuted, sfx, wakeAudio } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const rng = makeRandom(seedFromUrl());
const state = loadState();
const scene = createScene(makeRandom(20261214));
const fishing = createFishing(rng, state);
const input = createInput(canvas);
setMuted(state.muted);

let mode = 'title'; // title | play | log | shop | help | report
let clock = 0;
let toast = null;
let catchCard = null;
let pendingReport = false;
let castSwing = 0; // rod swing animation after a release, seconds left
let crankAngle = 0;
let ambientTimer = 5;
const particles = [];
const ripples = [];

function rollWeather() {
  state.weather = rng.chance(0.26) ? 'rain' : 'clear';
}
if (state.hour <= DAY.startHour && state.today.casts === 0) rollWeather();

function showToast(text) {
  toast = { text, alpha: 1.6 };
}

function splash(x, y, count, spread = 1) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x + rng.range(-8, 8) * spread,
      y,
      vx: rng.range(-70, 70) * spread,
      vy: rng.range(-190, -60),
      life: rng.range(0.35, 0.8),
      age: 0,
      r: rng.range(1.4, 3.4),
      color: 'rgba(225,244,252,0.9)',
      gravity: 520,
    });
  }
  ripples.push({ x, y: y + 4, r: 8, alpha: 0.55 });
}

function sparkles(x, y, count, color = 'rgba(255,217,119,0.95)') {
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const v = rng.range(24, 95);
    particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 34,
      life: rng.range(0.5, 1.1),
      age: 0,
      r: rng.range(1.6, 3.2),
      color,
      gravity: -30,
    });
  }
}

// A cast is spent time: the clock moves when it resolves, whatever happened.
function spendCast() {
  state.today.casts += 1;
  state.totals.casts += 1;
  state.hour += DAY.minutesPerCast / 60;
  if (state.hour >= DAY.endHour) pendingReport = true;
  saveState(state);
}

function resolveResult(result) {
  spendCast();
  if (result.kind === 'caught') {
    const record = recordCatch(state, result.fish.species, result.fish.kg, result.fish.coins);
    catchCard = { fish: result.fish, ...record };
    sfx.catchJingle(result.fish.species.stars);
    setTimeout(() => sfx.coin(), 260);
    splash(DOCK.anglerX + 96, VIEW.horizon + 26, 34, 1.3);
    sparkles(DOCK.anglerX + 96, VIEW.horizon - 30, 26);
  } else {
    const lines = {
      spooked: 'Too soon — it spooked and slipped away.',
      stolen: 'It took the bait and left you the story.',
      snapped: 'The line sang… then snapped.',
      escaped: 'It ran for the deep and shook free.',
    };
    showToast(lines[result.kind] || 'It got away.');
    if (result.kind === 'snapped') state.totals.snapped += 1;
    else state.totals.escaped += 1;
    saveState(state);
    fishing.resetToAim();
    maybeReport();
  }
}

function maybeReport() {
  if (pendingReport && mode === 'play' && !catchCard) {
    pendingReport = false;
    mode = 'report';
  }
}

function startNextDay() {
  state.day += 1;
  state.hour = DAY.startHour;
  state.today = { casts: 0, caught: 0, coins: 0, bestName: null, bestKg: 0 };
  rollWeather();
  fishing.resetToAim();
  mode = 'play';
  saveState(state);
  showToast(state.weather === 'rain'
    ? `Day ${state.day} — rain on the lake. The fish will be stirring.`
    : `Day ${state.day} — first light on Duskwater.`);
}

function buyGear(row) {
  if (row.price === null || !row.affordable) {
    if (row.price !== null) showToast('Not enough coins yet — the lake provides.');
    return;
  }
  state.coins -= row.price;
  state.gear[row.gear.id] += 1;
  saveState(state);
  sfx.buy();
  showToast(`${row.gear.name}: ${row.gear.levels[state.gear[row.gear.id]]}. Fine tackle.`);
}

function handlePress(event) {
  wakeAudio();
  if (mode === 'title') {
    mode = 'play';
    sfx.ui();
    return;
  }
  if (mode === 'report') {
    startNextDay();
    return;
  }
  if (mode === 'log' || mode === 'help') {
    mode = 'play';
    sfx.ui();
    return;
  }
  if (mode === 'shop') {
    if (event.source === 'mouse') {
      for (const row of shopLayout(state).rows) {
        if (inside(event.x, event.y, row.buy)) {
          buyGear(row);
          return;
        }
      }
    }
    return;
  }
  // play mode
  if (catchCard) {
    catchCard = null;
    fishing.resetToAim();
    sfx.ui();
    maybeReport();
    return;
  }
  if (event.source === 'mouse') {
    for (const b of hudButtons()) {
      if (inside(event.x, event.y, { ...b, h: 58 })) {
        pressHudButton(b.id);
        return;
      }
    }
  }
  if (fishing.phase === 'aim') fishing.beginCharge();
  else if (fishing.phase === 'wait' || fishing.phase === 'bite') fishing.strike();
}

function handleRelease() {
  if (mode !== 'play' || catchCard) return;
  if (fishing.phase === 'charge') {
    const geom = currentRodGeometry();
    fishing.releaseCast(geom.tip);
    castSwing = 0.45;
  }
}

function pressHudButton(id) {
  sfx.ui();
  if (id === 'log') mode = 'log';
  else if (id === 'shop') mode = 'shop';
  else if (id === 'help') mode = 'help';
  else if (id === 'mute') {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveState(state);
  }
}

function handleKey(key) {
  wakeAudio();
  if (key === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveState(state);
    return;
  }
  if (mode === 'title') {
    mode = 'play';
    return;
  }
  if (key === 'escape') {
    if (mode === 'log' || mode === 'shop' || mode === 'help') mode = 'play';
    return;
  }
  if (mode === 'play' && !catchCard) {
    if (key === 'l') mode = 'log';
    else if (key === 'b') mode = 'shop';
    else if (key === 'h') mode = 'help';
    else if (key === 'n' && fishing.phase === 'aim') {
      pendingReport = false;
      mode = 'report';
    }
  } else if ((mode === 'log' && key === 'l') || (mode === 'shop' && key === 'b') || (mode === 'help' && key === 'h')) {
    mode = 'play';
  }
}

function currentRodGeometry() {
  let bend = 0;
  let swing = 0;
  if (fishing.phase === 'charge') {
    bend = -fishing.power * 0.55;
    swing = fishing.power * 0.34;
  } else if (castSwing > 0) {
    swing = -0.5 * (castSwing / 0.45);
    bend = 0.25 * (castSwing / 0.45);
  } else if (fishing.phase === 'fight') {
    bend = 0.25 + fishing.tension * 0.95;
    swing = -0.12;
  } else if (fishing.phase === 'wait' || fishing.phase === 'bite') {
    bend = 0.12;
  }
  return rodGeometry(DOCK.anglerX, DOCK.deckY, bend, swing);
}

function hintText() {
  if (mode !== 'play' || catchCard) return '';
  switch (fishing.phase) {
    case 'aim': {
      const spot = spotAtX(fishing.aimX);
      return `${spot.name} — ${spot.depth}. Hold SPACE to charge your cast.`;
    }
    case 'charge':
      return 'Release on the mark to land it there.';
    case 'wait':
      return 'Wait for it… a dip is a tease, the plunge is the promise.';
    case 'bite':
      return 'STRIKE! Press SPACE!';
    case 'fight':
      return fishing.surgePhase === 'surge'
        ? 'Let it run — release!'
        : 'Hold SPACE to reel. Ease off when it thrashes.';
    default:
      return '';
  }
}

function update(dt) {
  clock += dt;
  if (castSwing > 0) castSwing = Math.max(0, castSwing - dt);
  if (toast) toast.alpha -= dt * 0.55;

  for (const event of input.drain()) {
    if (event.type === 'press') handlePress(event);
    else if (event.type === 'release') handleRelease();
    else if (event.type === 'key') handleKey(event.key);
  }

  if (mode === 'play' && !catchCard && !shot) {
    const reach = rodReach(state.gear.rod);
    fishing.aimX = Math.max(CAST_X.min, Math.min(reach, input.mouse.x));
    fishing.update(dt, input.actionHeld());
    if (fishing.phase === 'fight' && fishing.reeling) crankAngle -= dt * 11;
    for (const name of fishing.drainEvents()) {
      if (name === 'cast') sfx.cast();
      else if (name === 'plop') {
        sfx.plop();
        splash(fishing.landX, VIEW.horizon + 6, 12, 0.7);
      } else if (name === 'nibble') {
        sfx.nibble();
        ripples.push({ x: fishing.bobber.x, y: VIEW.horizon + 8, r: 6, alpha: 0.5 });
      } else if (name === 'bite') {
        sfx.bite();
        splash(fishing.bobber.x, VIEW.horizon + 6, 16, 0.9);
      } else if (name === 'hook') {
        sfx.hook();
        splash(fishing.bobber.x, VIEW.horizon + 8, 22, 1.1);
      } else if (name === 'surge') {
        sfx.splash();
        const p = fishing.fishScreenPos(DOCK.anglerX, VIEW.horizon);
        splash(p.x, VIEW.horizon + 10, 20, 1.2);
      } else if (name === 'reel-tick') sfx.reelClick();
      else if (name === 'creak') sfx.creak();
      else if (name === 'snap') sfx.snap();
      else if (name === 'miss' || name === 'escape') sfx.miss();
    }
    if (fishing.phase === 'done' && fishing.result) {
      const result = fishing.result;
      fishing.result = null;
      resolveResult(result);
    }
  }

  // Ambient life, once audio is awake.
  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    ambientTimer = rng.range(6, 15);
    const phase = phaseAt(state.hour);
    if (phase === 'day' || phase === 'dawn') sfx.bird();
    else if (phase === 'night' && rng.chance(0.5)) sfx.owl();
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.r += dt * 42;
    r.alpha -= dt * 0.5;
    if (r.alpha <= 0) ripples.splice(i, 1);
  }
  // Idle ripples around a waiting bobber.
  if (mode === 'play' && (fishing.phase === 'wait' || fishing.phase === 'bite') && rng.chance(dt * 1.6)) {
    ripples.push({ x: fishing.bobber.x, y: VIEW.horizon + 9, r: 7, alpha: 0.4 });
  }
}

function drawLineTo(x, y, sag, alpha = 0.85) {
  const geom = currentRodGeometry();
  ctx.save();
  ctx.strokeStyle = `rgba(240,244,238,${alpha})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(geom.tip.x, geom.tip.y);
  ctx.quadraticCurveTo((geom.tip.x + x) / 2, Math.max(geom.tip.y, y) + sag, x, y);
  ctx.stroke();
  ctx.restore();
}

function drawPlay() {
  const env = { hour: state.hour, weather: state.weather, t: clock, lantern: state.gear.lantern };
  const backdrop = drawBackdrop(ctx, scene, env);
  drawWater(ctx, scene, env, backdrop);

  const surfaceY = VIEW.horizon + 8;
  const phase = fishing.phase;

  // Aim ring and spot label.
  if (mode === 'play' && (phase === 'aim' || phase === 'charge') && !catchCard) {
    const spot = spotAtX(fishing.aimX);
    const pulse = 1 + Math.sin(clock * 3.2) * 0.08;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,240,200,0.9)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.ellipse(fishing.aimX, surfaceY + 16, 44 * pulse, 13 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(9,26,36,0.72)';
    const label = `${spot.name} · ${spot.depth}`;
    ctx.font = 'bold 16px Georgia, serif';
    const w = ctx.measureText(label).width + 28;
    ctx.beginPath();
    ctx.roundRect(fishing.aimX - w / 2, surfaceY - 52, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, fishing.aimX, surfaceY - 36);
    if (phase === 'charge') {
      const px = fishing.predictedLanding();
      ctx.strokeStyle = 'rgba(255,217,119,0.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(px, surfaceY + 16, 20, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px, surfaceY - 26);
      ctx.lineTo(px, surfaceY + 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  // The fish's shadow circling in, then the bobber it is inspecting.
  if ((phase === 'wait' || phase === 'bite') && fishing.fish) {
    const approach = fishing.shadowT;
    const shadowX = fishing.bobber.x + (1 - approach) * 150 * Math.cos(clock * 0.7);
    const shadowY = surfaceY + 30 + Math.sin(clock * 1.3) * 6;
    const len = 44 + fishing.fish.cm * 1.15;
    drawFish(ctx, fishing.fish.species, shadowX, shadowY, len, {
      shadow: true,
      alpha: 0.2 + approach * 0.38,
      flip: Math.cos(clock * 0.7) > 0,
      angle: Math.sin(clock * 1.1) * 0.1,
      tailPhase: clock * 6,
    });
  }

  drawDock(ctx, env);

  // Angler and rod.
  const lean = phase === 'fight' ? fishing.tension * 0.9 - 0.15 : phase === 'charge' ? -fishing.power * 0.4 : 0;
  drawAngler(ctx, DOCK.anglerX, DOCK.deckY, {
    lean,
    crank: crankAngle,
    bob: Math.sin(clock * 1.8) * 1.1,
  });
  const geom = currentRodGeometry();
  drawRod(ctx, geom, phase === 'fight' ? fishing.tension : 0);

  // Line and whatever is on the end of it.
  if (phase === 'fly') {
    const t = Math.min(1, fishing.flyT);
    const bx = fishing.fromX + (fishing.landX - fishing.fromX) * t;
    const by = fishing.fromY + (surfaceY - fishing.fromY) * t - Math.sin(t * Math.PI) * 150;
    drawLineTo(bx, by, 26 * (1 - t), 0.7);
    drawBobber(ctx, bx, by - 4, 0, clock);
  } else if (phase === 'wait' || phase === 'bite') {
    const bobY = drawBobber(ctx, fishing.bobber.x, surfaceY, fishing.bobber.dip, clock);
    drawLineTo(fishing.bobber.x, bobY - 14, 34);
    if (phase === 'bite') {
      const pop = 1 + Math.sin(clock * 16) * 0.14;
      ctx.save();
      ctx.translate(fishing.bobber.x, surfaceY - 58);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#ffd977';
      ctx.strokeStyle = 'rgba(90,50,10,0.85)';
      ctx.lineWidth = 5;
      ctx.font = 'bold 52px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText('!', 0, 0);
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  } else if (phase === 'fight' && fishing.fish) {
    const p = fishing.fishScreenPos(DOCK.anglerX, VIEW.horizon);
    const surging = fishing.surgePhase === 'surge';
    const leap = surging ? Math.sin(Math.min(1, 1 - fishing.surgeLeft) * Math.PI) : 0;
    const fishY = p.y - leap * 74;
    const len = 54 + fishing.fish.cm * 1.5;
    // Wake and shadow under the fighting fish.
    drawFish(ctx, fishing.fish.species, p.x, surfaceY + 34, len, {
      shadow: true, alpha: 0.45, flip: true, tailPhase: clock * 9,
    });
    drawFish(ctx, fishing.fish.species, p.x, fishY, len, {
      flip: true,
      angle: surging ? 0.42 - leap * 0.75 : Math.sin(clock * 5) * 0.12,
      tailPhase: clock * (surging ? 16 : 9),
    });
    drawLineTo(p.x - len * 0.46, fishY - 4, 3 + (1 - fishing.tension) * 16);
    if (rng.chance(0.5)) splash(p.x, surfaceY + 8, 2, 0.8);
  } else if (catchCard) {
    drawLineTo(DOCK.anglerX + 96, VIEW.horizon - 6, 18, 0.6);
  }

  for (const r of ripples) drawRipple(ctx, r.x, r.y, r.r, Math.max(0, r.alpha));
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawForeground(ctx, scene, env, backdrop);

  if (mode !== 'title') {
    drawHud(ctx, state, input.mouse);
    if (phase === 'charge' && mode === 'play') {
      const reach = rodReach(state.gear.rod);
      const sweet = (fishing.aimX - CAST_X.min) / (reach - CAST_X.min);
      drawPowerMeter(ctx, fishing.power, sweet);
    }
    if (phase === 'fight' && mode === 'play' && !catchCard) drawTension(ctx, fishing, clock);
    drawHint(ctx, hintText());
    drawToast(ctx, toast);
  }
  if (catchCard) drawCatchCard(ctx, catchCard, clock);
  if (mode === 'log') drawLogPanel(ctx, state);
  else if (mode === 'shop') drawShopPanel(ctx, state, input.mouse);
  else if (mode === 'help') drawHelp(ctx);
  else if (mode === 'report') drawDayReport(ctx, state);
  else if (mode === 'title') drawTitle(ctx, state, clock);
}

// Staged moments for the entry screenshots: real renders of this game's own
// code, arranged at its best. ?shot=hooked|bite|catch|log with a fixed seed.
function stageShot(name) {
  mode = 'play';
  state.coins = 486;
  state.day = 6;
  state.gear = { rod: 2, line: 2, lure: 1, bait: 2, lantern: 2 };
  state.today = { casts: 11, caught: 7, coins: 132, bestName: 'Northern Pike', bestKg: 4.82 };
  state.totals = { casts: 74, caught: 41, coins: 612, escaped: 9, snapped: 3 };
  const logged = {
    minnow: [9, 0.19], perch: [8, 0.61], dace: [5, 0.74], bluegill: [4, 0.88],
    carp: [3, 2.9], trout: [2, 1.64], bass: [3, 2.71], catfish: [2, 3.95], pike: [1, 4.82],
  };
  for (const s of SPECIES) {
    const e = logged[s.id];
    state.log[s.id] = e ? { count: e[0], bestKg: e[1] } : { count: 0, bestKg: 0 };
  }
  state.weather = 'clear';

  if (name === 'hooked') {
    state.hour = 18.55;
    const pike = speciesById('pike');
    fishing.phase = 'fight';
    fishing.landX = 712;
    fishing.spot = spotAtX(712);
    fishing.fish = { species: pike, kg: 4.82, cm: 84, coins: 96, frac: 0.68 };
    fishing.lineOut = 0.44;
    fishing.tension = 0.74;
    fishing.staminaMax = 100;
    fishing.stamina = 42;
    fishing.surgePhase = 'surge';
    fishing.surgeLeft = 0.55;
    const p = fishing.fishScreenPos(DOCK.anglerX, VIEW.horizon);
    splash(p.x, VIEW.horizon + 10, 42, 1.5);
    ripples.push({ x: p.x, y: VIEW.horizon + 14, r: 34, alpha: 0.6 });
    ripples.push({ x: p.x, y: VIEW.horizon + 14, r: 58, alpha: 0.4 });
  } else if (name === 'bite') {
    state.hour = 6.35;
    const trout = speciesById('trout');
    fishing.phase = 'bite';
    fishing.landX = 692;
    fishing.spot = spotAtX(692);
    fishing.bobber.x = 692;
    fishing.bobber.dip = 1;
    fishing.fish = { species: trout, kg: 1.64, cm: 41, coins: 44, frac: 0.66 };
    fishing.shadowT = 1;
    ripples.push({ x: 692, y: VIEW.horizon + 12, r: 26, alpha: 0.65 });
    ripples.push({ x: 692, y: VIEW.horizon + 12, r: 48, alpha: 0.45 });
    splash(692, VIEW.horizon + 8, 14, 0.8);
  } else if (name === 'catch') {
    state.hour = 7.05;
    const koi = speciesById('koi');
    fishing.phase = 'aim';
    catchCard = {
      fish: { species: koi, kg: 3.26, cm: 61, coins: 268, frac: 0.71 },
      isNewSpecies: true,
      isPersonalBest: true,
    };
    sparkles(VIEW.width / 2, 300, 30);
  } else if (name === 'log') {
    state.hour = 19.25;
    mode = 'log';
  }
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawPlay();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
