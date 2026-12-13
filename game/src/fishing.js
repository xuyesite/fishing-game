// fishing.js — the cast-to-catch simulation: charging a cast, waiting on
// the bobber, reading the bite, and the fight that follows. Pure logic, no
// drawing; main.js renders what this reports and plays its events as sound.

import { CAST_X, SPECIES, TUNE, phaseAt, spotAtX } from './config.js';

const PHASE_ORDER = ['dawn', 'day', 'dusk', 'night'];

// How far a rod of this level can throw, in lake pixels.
export function rodReach(rodLevel) {
  return [985, 1085, 1175, 1245][rodLevel] ?? 1245;
}

// Roll which fish found the bait. Spot is a hard filter; the hour is a
// strong preference with a long tail, so the lake never feels empty but
// dawn trout at noon stay a story you tell.
export function rollSpecies(rng, state, spot, hour) {
  const phase = phaseAt(hour);
  const lure = state.gear.lure;
  const lantern = state.gear.lantern;
  const pool = [];
  for (const s of SPECIES) {
    if (!s.spots.includes(spot.id)) continue;
    let w = s.weight;
    if (s.times.includes(phase)) {
      // in its hours: full weight
    } else {
      const gap = Math.min(
        ...s.times.map((t) => Math.abs(PHASE_ORDER.indexOf(t) - PHASE_ORDER.indexOf(phase))),
      );
      w *= gap === 1 ? 0.07 : 0.018;
    }
    // A finer lure turns rarer heads; rain stirs the whole lake up.
    w *= 1 + lure * 0.5 * (s.stars - 1);
    if (state.weather === 'rain' && s.stars >= 3) w *= 1.4;
    if (phase === 'night' && s.times.includes('night')) w *= 1 + lantern * 0.45;
    pool.push({ species: s, weight: w });
  }
  return rng.weighted(pool).species;
}

// Size and value of one individual fish. Weight skews small; the big ones
// are the ones you remember.
export function rollFish(rng, species) {
  const frac = Math.pow(rng.next(), 1.55);
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * frac;
  const cm = species.cm[0] + (species.cm[1] - species.cm[0]) * Math.min(1, frac * 1.15);
  const coins = Math.max(1, Math.round(species.coins * (0.55 + frac * 1.25)));
  return { species, kg, cm, coins, frac };
}

export function createFishing(rng, state) {
  const f = {
    phase: 'aim', // aim | charge | fly | wait | bite | fight | done
    aimX: 640,
    power: 0,
    chargeDir: 1,
    flyT: 0,
    fromX: 0,
    fromY: 0,
    landX: 0,
    spot: null,
    bobber: { x: 0, y: 0, dip: 0 },
    fish: null, // {species, kg, cm, coins, frac} once the cast lands
    waitTotal: 0,
    waitLeft: 0,
    nibbles: [], // seconds-from-now marks for teasing dips
    biteLeft: 0,
    shadowT: 0, // 0 far off .. 1 at the bobber
    // fight
    lineOut: 1, // 1 at the landing spot, 0 at the dock
    tension: 0,
    stamina: 0,
    staminaMax: 1,
    surgePhase: 'calm', // calm | warn | surge
    surgeLeft: 0,
    snapLeft: 0,
    reeling: false,
    result: null, // {kind: 'caught'|'snapped'|'escaped'|'spooked'|'stolen', fish}
    events: [],
  };

  function emit(name) {
    f.events.push(name);
  }
  f.drainEvents = () => f.events.splice(0, f.events.length);

  f.resetToAim = () => {
    f.phase = 'aim';
    f.power = 0;
    f.fish = null;
    f.result = null;
    f.tension = 0;
    f.reeling = false;
  };

  // Where the current charge would land, for the on-screen marker.
  f.predictedLanding = () => {
    const reach = rodReach(state.gear.rod);
    return CAST_X.min + f.power * (reach - CAST_X.min);
  };

  f.beginCharge = () => {
    if (f.phase !== 'aim') return;
    f.phase = 'charge';
    f.power = 0;
    f.chargeDir = 1;
  };

  f.releaseCast = (rodTip) => {
    if (f.phase !== 'charge') return;
    const reach = rodReach(state.gear.rod);
    const scatter = (rng.next() * 2 - 1) * (26 - state.gear.rod * 6);
    f.landX = Math.max(CAST_X.min, Math.min(CAST_X.max, f.predictedLanding() + scatter));
    f.spot = spotAtX(f.landX);
    f.fromX = rodTip.x;
    f.fromY = rodTip.y;
    f.flyT = 0;
    f.phase = 'fly';
    emit('cast');
  };

  function landCast() {
    f.bobber.x = f.landX;
    f.bobber.dip = 0;
    f.fish = rollFish(rng, rollSpecies(rng, state, f.spot, state.hour));
    let wait = rng.range(TUNE.biteWait[0], TUNE.biteWait[1]);
    wait *= 1 - state.gear.bait * 0.16;
    if (state.weather === 'rain') wait *= 0.74;
    if (phaseAt(state.hour) === 'night') wait *= 1 - state.gear.lantern * 0.17;
    // Rarer fish inspect the offering longer.
    wait *= 1 + (f.fish.species.stars - 1) * 0.14;
    f.waitTotal = Math.max(0.9, wait);
    f.waitLeft = f.waitTotal;
    f.shadowT = 0;
    f.nibbles = [];
    const nibbleChance = TUNE.nibbleChance - state.gear.bait * 0.11;
    if (rng.chance(Math.max(0.12, nibbleChance))) {
      const count = rng.int(1, 2);
      for (let i = 0; i < count; i++) {
        f.nibbles.push(f.waitTotal * rng.range(0.35, 0.82));
      }
      f.nibbles.sort((a, b) => b - a);
    }
    f.phase = 'wait';
    emit('plop');
  }

  // The strike: one button, three meanings depending on the phase.
  f.strike = () => {
    if (f.phase === 'wait') {
      f.result = { kind: 'spooked', fish: f.fish };
      f.phase = 'done';
      emit('miss');
    } else if (f.phase === 'bite') {
      f.phase = 'fight';
      f.lineOut = 1;
      f.tension = 0.35;
      f.staminaMax = f.fish.species.fight.stamina * (0.75 + f.fish.frac * 0.6);
      f.stamina = f.staminaMax;
      f.surgePhase = 'calm';
      f.surgeLeft = rng.range(1.1, 2.0);
      f.snapLeft = TUNE.snapGrace + state.gear.line * 0.2;
      emit('hook');
    }
  };

  function updateWait(dt) {
    f.waitLeft -= dt;
    const progress = 1 - f.waitLeft / f.waitTotal;
    f.shadowT = Math.max(0, Math.min(1, (progress - 0.45) / 0.55));
    while (f.nibbles.length && f.waitLeft <= f.nibbles[0]) {
      f.nibbles.shift();
      f.bobber.dip = 0.55;
      emit('nibble');
    }
    if (f.waitLeft <= 0) {
      f.phase = 'bite';
      f.biteLeft = f.fish.species.window + state.gear.bait * 0.06;
      f.bobber.dip = 1;
      emit('bite');
    }
  }

  function updateFight(dt, holding) {
    const fight = f.fish.species.fight;
    const tired = f.stamina <= 0;
    f.reeling = holding;

    // Surge cycle: calm, a visible warning, then the run. Reading the
    // warning and easing off is the whole skill of the fight.
    if (!tired) {
      f.surgeLeft -= dt;
      if (f.surgeLeft <= 0) {
        if (f.surgePhase === 'calm') {
          f.surgePhase = 'warn';
          f.surgeLeft = 0.48;
          emit('surge-warn');
        } else if (f.surgePhase === 'warn') {
          f.surgePhase = 'surge';
          f.surgeLeft = rng.range(0.65, 1.15) * (0.7 + fight.surge * 0.45);
          emit('surge');
        } else {
          f.surgePhase = 'calm';
          f.surgeLeft = rng.range(1.2, 2.5) / (0.6 + fight.surge * 0.5);
        }
      }
    } else if (f.surgePhase !== 'calm') {
      f.surgePhase = 'calm';
    }
    const surging = f.surgePhase === 'surge';

    const sizeDrag = 1 / (0.72 + f.fish.kg * 0.11);
    if (holding) {
      const rate = TUNE.reelRate * sizeDrag * (tired ? TUNE.tiredBonus : 1);
      f.lineOut -= rate * dt * (surging ? 0.25 : 1);
      let rise = TUNE.tensionRise * (0.75 + fight.surge * 0.35);
      if (surging) rise += TUNE.surgeTension * fight.surge;
      rise *= 1 - state.gear.line * 0.14;
      f.tension += rise * dt;
      if (f.tension > 0.22) {
        // Working a fish hard tires it faster; babying the line does not.
        const effort = 0.55 + f.tension;
        f.stamina = Math.max(0, f.stamina - TUNE.staminaDrain * effort * dt * (surging ? 0.4 : 1));
      }
      if (rng.chance(dt * 9)) emit('reel-tick');
      if (f.tension > 0.78 && rng.chance(dt * 3.2)) emit('creak');
    } else {
      const run = TUNE.escapeRate * fight.escape * (surging ? 2.3 : 1) * (tired ? 0.25 : 1);
      f.lineOut += run * dt;
      f.tension -= TUNE.tensionFall * dt;
      if (!tired) f.stamina = Math.min(f.staminaMax, f.stamina + dt * 1.6);
    }
    f.tension = Math.max(0, Math.min(1.15, f.tension));

    if (f.tension >= 1) {
      f.snapLeft -= dt;
      if (f.snapLeft <= 0) {
        f.result = { kind: 'snapped', fish: f.fish };
        f.phase = 'done';
        emit('snap');
        return;
      }
    } else {
      f.snapLeft = Math.min(
        TUNE.snapGrace + state.gear.line * 0.2,
        f.snapLeft + dt * 1.4,
      );
    }

    if (f.lineOut <= 0.02) {
      f.result = { kind: 'caught', fish: f.fish };
      f.phase = 'done';
      emit('caught');
    } else if (f.lineOut >= 1.14) {
      f.result = { kind: 'escaped', fish: f.fish };
      f.phase = 'done';
      emit('escape');
    }
  }

  f.update = (dt, holding) => {
    // The bobber's dip eases back unless a bite is holding it under.
    if (f.phase !== 'bite') f.bobber.dip = Math.max(0, f.bobber.dip - dt * 2.4);

    switch (f.phase) {
      case 'charge': {
        f.power += (dt / TUNE.chargeSeconds) * f.chargeDir;
        if (f.power >= 1) {
          f.power = 1;
          f.chargeDir = -1; // overcharge sweeps back down: timing, not holding
        } else if (f.power <= 0) {
          f.power = 0;
          f.chargeDir = 1;
        }
        break;
      }
      case 'fly': {
        f.flyT += dt / TUNE.castFlightSeconds;
        if (f.flyT >= 1) landCast();
        break;
      }
      case 'wait':
        updateWait(dt);
        break;
      case 'bite': {
        f.biteLeft -= dt;
        if (f.biteLeft <= 0) {
          f.result = { kind: 'stolen', fish: f.fish };
          f.phase = 'done';
          emit('miss');
        }
        break;
      }
      case 'fight':
        updateFight(dt, holding);
        break;
      default:
        break;
    }
  };

  // Where the fish is on screen during the fight (and its shadow before).
  f.fishScreenPos = (dockX, surfaceY) => {
    const x = dockX + 70 + f.lineOut * (f.landX - dockX - 70);
    return { x, y: surfaceY + 26 + Math.sin(f.lineOut * 9) * 7 };
  };

  return f;
}
