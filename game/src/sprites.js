// sprites.js — everything with a face: the twelve fish (each drawn from its
// shape, colours and pattern so a pike never looks like a perch), the
// angler on the dock, the rod and its bend, the bobber, and shop icons.

function bodyProfile(shape) {
  // depth: body height as a fraction of length; snout: how pointed the head
  // is; tail: fork depth. These three numbers separate most silhouettes.
  switch (shape) {
    case 'round': return { depth: 0.58, snout: 0.35, tail: 0.34 };
    case 'plump': return { depth: 0.44, snout: 0.45, tail: 0.3 };
    case 'catfish': return { depth: 0.36, snout: 0.55, tail: 0.26 };
    case 'koi': return { depth: 0.4, snout: 0.5, tail: 0.42 };
    case 'armored': return { depth: 0.3, snout: 0.9, tail: 0.4 };
    case 'eel': return { depth: 0.16, snout: 0.7, tail: 0.1 };
    default: return { depth: 0.27, snout: 0.75, tail: 0.32 }; // slender
  }
}

function bodyPath(ctx, len, depth, snout) {
  const h = len * depth;
  const noseX = len * 0.5;
  const tailX = -len * 0.5;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  // back, over the top to the tail root
  ctx.bezierCurveTo(
    noseX - len * (0.16 + snout * 0.1), -h * 0.62,
    tailX + len * 0.34, -h * 0.52,
    tailX + len * 0.1, -h * 0.13,
  );
  ctx.lineTo(tailX + len * 0.1, h * 0.13);
  // belly back to the nose
  ctx.bezierCurveTo(
    tailX + len * 0.34, h * 0.55,
    noseX - len * 0.2, h * 0.6,
    noseX, 0,
  );
  ctx.closePath();
}

function drawPattern(ctx, species, len, depth) {
  const { pattern, ink } = species.colors;
  const h = len * depth;
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = ink;
  if (pattern === 'bars') {
    for (let i = 0; i < 5; i++) {
      const x = len * (0.28 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 0.52, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'stripe') {
    ctx.beginPath();
    ctx.ellipse(-len * 0.05, h * 0.02, len * 0.42, h * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'rainbow') {
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#e77a9b';
    ctx.beginPath();
    ctx.ellipse(-len * 0.04, 0, len * 0.43, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = ink;
    for (let i = 0; i < 26; i++) {
      const x = len * (0.4 - ((i * 37) % 80) / 100);
      const y = ((i * 53) % 60 - 30) / 100 * h;
      ctx.beginPath();
      ctx.arc(x, y, len * 0.012, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'spots') {
    ctx.fillStyle = '#e9e4b8';
    ctx.globalAlpha = 0.8;
    for (let i = 0; i < 30; i++) {
      const x = len * (0.42 - ((i * 29) % 84) / 100);
      const y = ((i * 41) % 64 - 32) / 100 * h;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.022, len * 0.013, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'scales') {
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, len * 0.008);
    const r = len * 0.055;
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 8; col++) {
        const x = len * 0.36 - col * r * 1.35 + (row % 2 ? r * 0.6 : 0);
        const y = row * r * 0.95;
        ctx.beginPath();
        ctx.arc(x, y, r, Math.PI * 0.15, Math.PI * 0.95);
        ctx.stroke();
      }
    }
  } else if (pattern === 'scutes') {
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 9; i++) {
      const x = len * (0.34 - i * 0.095);
      for (const yOff of [-h * 0.3, 0, h * 0.3]) {
        ctx.beginPath();
        ctx.moveTo(x, yOff - len * 0.028);
        ctx.lineTo(x + len * 0.032, yOff);
        ctx.lineTo(x, yOff + len * 0.028);
        ctx.lineTo(x - len * 0.032, yOff);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// Draw one fish centred at (x, y), facing right (or left with flip), `len`
// pixels nose to tail. opts: {angle, flip, tailPhase, silhouette, shadow, alpha}
export function drawFish(ctx, species, x, y, len, opts = {}) {
  const { angle = 0, flip = false, tailPhase = 0, silhouette = false, shadow = false, alpha = 1 } = opts;
  const { depth, snout, tail } = bodyProfile(species.shape);
  const c = species.colors;
  const sway = Math.sin(tailPhase) * len * 0.05;

  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  if (species.shape === 'eel') {
    // A ribbon of a body, undulating.
    ctx.strokeStyle = silhouette ? '#22303a' : shadow ? 'rgba(10,26,38,0.55)' : c.body;
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.lineWidth = len * (pass === 0 ? 0.085 : 0.05);
      ctx.globalAlpha = alpha * (pass === 0 ? 0.55 : 1);
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const px = len * (0.5 - t);
        const py = Math.sin(t * 6.2 + tailPhase) * len * 0.075 * t;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    if (!silhouette && !shadow) {
      ctx.fillStyle = '#1d2b33';
      ctx.beginPath();
      ctx.arc(len * 0.42, -len * 0.02, len * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const bodyFill = silhouette ? '#22303a' : shadow ? 'rgba(10,26,38,0.55)' : c.body;
  const finFill = silhouette ? '#22303a' : shadow ? 'rgba(10,26,38,0.45)' : c.fin;

  // Tail fin (behind the body): a forked fan sweeping with the tail beat.
  // A sturgeon's upper lobe runs long, like a shark's.
  ctx.fillStyle = finFill;
  const tailRootX = -len * 0.4;
  const tailLen = len * tail;
  const tailH = len * depth * (species.shape === 'round' ? 0.82 : 1.3);
  const upper = species.shape === 'armored' ? 1.45 : 1;
  ctx.beginPath();
  ctx.moveTo(tailRootX, -len * depth * 0.14);
  ctx.quadraticCurveTo(
    tailRootX - tailLen * 0.72, -tailH * 0.42 * upper + sway,
    tailRootX - tailLen, -tailH * 0.5 * upper + sway,
  );
  ctx.quadraticCurveTo(
    tailRootX - tailLen * 0.52, sway * 0.55,
    tailRootX - tailLen, tailH * 0.5 + sway,
  );
  ctx.quadraticCurveTo(
    tailRootX - tailLen * 0.72, tailH * 0.42 + sway,
    tailRootX, len * depth * 0.14,
  );
  ctx.closePath();
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  const dorsalH = species.shape === 'round' ? 0.3 : 0.2;
  ctx.moveTo(len * 0.16, -len * depth * 0.44);
  ctx.quadraticCurveTo(-len * 0.02, -len * depth * (0.44 + dorsalH), -len * 0.26, -len * depth * 0.4);
  ctx.quadraticCurveTo(-len * 0.05, -len * depth * 0.34, len * 0.16, -len * depth * 0.44);
  ctx.fill();

  // Body with a belly gradient.
  bodyPath(ctx, len, depth, snout);
  if (!silhouette && !shadow) {
    const grad = ctx.createLinearGradient(0, -len * depth * 0.6, 0, len * depth * 0.6);
    grad.addColorStop(0, c.body);
    grad.addColorStop(0.62, c.body);
    grad.addColorStop(1, c.belly);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = bodyFill;
  }
  ctx.fill();

  if (!silhouette && !shadow) {
    ctx.save();
    bodyPath(ctx, len, depth, snout);
    ctx.clip();
    drawPattern(ctx, species, len, depth);
    // A soft sheen along the flank.
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(len * 0.05, -len * depth * 0.28, len * 0.34, len * depth * 0.16, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pectoral fin, paddling.
  ctx.fillStyle = finFill;
  ctx.save();
  ctx.translate(len * 0.18, len * depth * 0.22);
  ctx.rotate(0.7 + Math.sin(tailPhase * 1.4) * 0.25);
  ctx.beginPath();
  ctx.ellipse(len * 0.07, 0, len * 0.085, len * 0.032, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Koi carry their fins like sleeves.
  if (species.shape === 'koi' && !silhouette && !shadow) {
    ctx.globalAlpha = alpha * 0.75;
    ctx.fillStyle = c.fin;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.1, side * len * depth * 0.3);
      ctx.quadraticCurveTo(-len * 0.3, side * len * depth * 0.85, -len * 0.52, side * len * depth * 0.5);
      ctx.quadraticCurveTo(-len * 0.28, side * len * depth * 0.34, len * 0.1, side * len * depth * 0.3);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
  }

  // Whiskers: catfish long, carp and koi short.
  const whisker = species.shape === 'catfish' ? 0.34
    : species.shape === 'plump' || species.shape === 'koi' ? 0.13 : 0;
  if (whisker && !shadow) {
    ctx.strokeStyle = silhouette ? '#22303a' : c.ink;
    ctx.lineWidth = Math.max(1.2, len * 0.011);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, side * len * depth * 0.14);
      ctx.quadraticCurveTo(
        len * (0.46 + whisker * 0.5), side * len * depth * 0.42,
        len * (0.46 + whisker), side * len * depth * 0.3 + Math.sin(tailPhase + side) * 2,
      );
      ctx.stroke();
    }
  }

  // Gill curve and eye.
  if (!silhouette && !shadow) {
    ctx.strokeStyle = c.ink;
    ctx.globalAlpha = alpha * 0.45;
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, len * depth * 0.42, -1.15, 1.15);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#16232b';
    ctx.beginPath();
    ctx.arc(len * 0.36, -len * depth * 0.16, Math.max(1.8, len * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(len * 0.372, -len * depth * 0.19, Math.max(0.8, len * 0.011), 0, Math.PI * 2);
    ctx.fill();
    // Mouth: a bass's gape, a pike's grin, everyone else's small smile.
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    ctx.beginPath();
    if (species.id === 'bass') {
      ctx.arc(len * 0.44, len * depth * 0.1, len * 0.055, 0.4, 2.4);
    } else if (species.id === 'pike') {
      ctx.moveTo(len * 0.5, len * depth * 0.05);
      ctx.quadraticCurveTo(len * 0.36, len * depth * 0.22, len * 0.24, len * depth * 0.14);
    } else {
      ctx.arc(len * 0.44, len * depth * 0.02, len * 0.04, 0.5, 1.9);
    }
    ctx.stroke();
  }

  ctx.restore();
}

// Rod geometry shared by the angler drawing and the line: grip, tip, and
// the control point that bows the blank under load.
export function rodGeometry(anglerX, deckY, bend, swing) {
  const grip = { x: anglerX + 26, y: deckY - 86 };
  const restAngle = -0.72 + swing; // radians from horizontal, up is negative
  const rodLen = 218;
  const tip = {
    x: grip.x + Math.cos(restAngle) * rodLen - bend * 46,
    y: grip.y + Math.sin(restAngle) * rodLen + bend * 58,
  };
  const control = {
    x: grip.x + Math.cos(restAngle) * rodLen * 0.55,
    y: grip.y + Math.sin(restAngle) * rodLen * 0.55 - bend * 10,
  };
  return { grip, tip, control };
}

export function drawRod(ctx, geom, bend) {
  ctx.save();
  ctx.lineCap = 'round';
  // Blank, tapering by drawing it in two passes.
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(geom.grip.x - 16, geom.grip.y + 10);
  ctx.quadraticCurveTo(geom.control.x, geom.control.y, geom.tip.x, geom.tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#96683c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(geom.grip.x, geom.grip.y);
  ctx.quadraticCurveTo(geom.control.x, geom.control.y, geom.tip.x, geom.tip.y);
  ctx.stroke();
  // Guides.
  ctx.fillStyle = '#d8c9a3';
  for (const t of [0.45, 0.68, 0.86, 1]) {
    const p = quadPoint(geom.grip, geom.control, geom.tip, t);
    ctx.beginPath();
    ctx.arc(p.x, p.y, t === 1 ? 3 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Reel under the grip.
  ctx.fillStyle = '#3c4a52';
  ctx.beginPath();
  ctx.arc(geom.grip.x + 4, geom.grip.y + 13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9b37e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(geom.grip.x + 4, geom.grip.y + 13, 5.5, 0, Math.PI * 2);
  ctx.stroke();
  void bend;
  ctx.restore();
}

export function quadPoint(p0, p1, p2, t) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

// The angler: hat, jacket, waders, and a lean that answers the tension.
// pose: {lean (-1..1), crank (radians), bob (pixels), holding}
export function drawAngler(ctx, x, deckY, pose) {
  const bob = pose.bob || 0;
  const lean = (pose.lean || 0) * 10;
  ctx.save();
  ctx.translate(x, deckY + bob);

  // Shadow on the boards.
  ctx.fillStyle = 'rgba(8,20,28,0.35)';
  ctx.beginPath();
  ctx.ellipse(4, 3, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs in waders, planted apart.
  ctx.strokeStyle = '#4a5d4f';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -58);
  ctx.lineTo(-16, -4);
  ctx.moveTo(8, -58);
  ctx.lineTo(20, -4);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#33302a';
  ctx.fillRect(-28, -9, 24, 9);
  ctx.fillRect(10, -9, 26, 9);

  // Jacket torso, leaning with the fight.
  ctx.save();
  ctx.translate(2, -58);
  ctx.rotate(lean * 0.006);
  const jacket = ctx.createLinearGradient(0, -52, 0, 6);
  jacket.addColorStop(0, '#c96f3b');
  jacket.addColorStop(1, '#a8542a');
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(-17, 4);
  ctx.quadraticCurveTo(-21, -34, -12, -50);
  ctx.quadraticCurveTo(0, -58, 14, -50);
  ctx.quadraticCurveTo(21, -30, 17, 4);
  ctx.quadraticCurveTo(0, 10, -17, 4);
  ctx.fill();
  // Pocket and zip.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(-13, -18, 11, 12);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -52);
  ctx.lineTo(2, 4);
  ctx.stroke();

  // Head, beard, and the hat that has seen every dawn.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(3, -66, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath();
  ctx.arc(7, -58, 8, 0.2, Math.PI * 0.95);
  ctx.fill();
  ctx.fillStyle = '#5d6b3a';
  ctx.beginPath();
  ctx.ellipse(3, -76, 21, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -80, 12, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c96f3b';
  ctx.fillRect(-10, -79, 24, 4);

  // Arms reaching to the grip; the far hand cranks the reel.
  ctx.strokeStyle = '#b45f30';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(10, -42);
  ctx.quadraticCurveTo(24, -34, 30, -27);
  ctx.stroke();
  const crankR = 7;
  const handX = 32 + Math.cos(pose.crank || 0) * crankR;
  const handY = -14 + Math.sin(pose.crank || 0) * crankR;
  ctx.beginPath();
  ctx.moveTo(8, -36);
  ctx.quadraticCurveTo(22, -26, handX, handY);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(30, -27, 5.5, 0, Math.PI * 2);
  ctx.arc(handX, handY, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// The bobber: red over white, riding the surface, dipping on a nibble and
// plunging on the bite.
export function drawBobber(ctx, x, surfaceY, dip, t) {
  const bob = Math.sin(t * 2.1 + x * 0.01) * 2.2;
  const y = surfaceY + bob + dip * 13;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.7) * 0.14 + dip * 0.5);
  // Stem and tip.
  ctx.strokeStyle = '#e8e2d2';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -15);
  ctx.stroke();
  ctx.fillStyle = '#e0483c';
  ctx.beginPath();
  ctx.arc(0, -17, 3.4, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#f4efe2';
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#e0483c';
  ctx.fillRect(-8, -8, 16, 8.5);
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,40,52,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  return y;
}

// Small line icons for the shop, drawn at (x, y) within `size` pixels.
export function drawGearIcon(ctx, icon, x, y, size, level) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 40;
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const gold = ['#9aa7ad', '#c9a86a', '#e3c07f', '#ffd977'][level] || '#c9a86a';
  if (icon === 'rod') {
    ctx.strokeStyle = '#96683c';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-16, 16);
    ctx.quadraticCurveTo(2, -6, 17, -17);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,230,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(17, -17);
    ctx.lineTo(17, 4);
    ctx.stroke();
    ctx.fillStyle = '#e0483c';
    ctx.beginPath();
    ctx.arc(17, 8, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c4a52';
    ctx.beginPath();
    ctx.arc(-9, 13, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'line') {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    for (const r of [9.5, 6]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(9, -9);
    ctx.quadraticCurveTo(18, -16, 16, -4);
    ctx.stroke();
  } else if (icon === 'lure') {
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.ellipse(0, -2, 7, 13, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-2, -7, 2.6, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d8dee2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(4, 13, 5, Math.PI * 0.9, Math.PI * 2.15);
    ctx.stroke();
    ctx.fillStyle = '#22303a';
    ctx.beginPath();
    ctx.arc(-3, -11, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'bait') {
    ctx.strokeStyle = '#b9cdd6';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(-11, -8, 22, 24);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-13, -14, 26, 7);
    ctx.strokeStyle = '#c96f8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.bezierCurveTo(-6, 2, 4, 8, 3, 0);
    ctx.bezierCurveTo(2, -6, 8, -2, 7, 4);
    ctx.stroke();
  } else if (icon === 'lantern') {
    ctx.strokeStyle = '#3c4a52';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -15, 6, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3c4a52';
    ctx.fillRect(-9, -10, 18, 4);
    ctx.fillRect(-10, 13, 20, 5);
    const glow = ctx.createRadialGradient(0, 2, 1, 0, 2, 13);
    glow.addColorStop(0, level === 0 ? '#5a6b72' : '#ffe9a8');
    glow.addColorStop(1, level === 0 ? '#42525a' : '#f0a832');
    ctx.fillStyle = glow;
    ctx.fillRect(-8, -6, 16, 19);
    ctx.strokeStyle = 'rgba(30,44,52,0.6)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-8, -6, 16, 19);
  }
  ctx.restore();
}
