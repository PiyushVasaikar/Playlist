// High-detail anatomical Koi / Goldfish sprite synthesis + smooth Catmull-Rom spine deformation

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Anatomical top-down koi width profile from snout (u=0) to tail peduncle (u=1)
export function koiHalfWidth(u) {
  if (u < 0.08) {
    // Rounded snout
    const t = u / 0.08;
    return 0.22 + 0.56 * Math.sin(t * Math.PI * 0.5);
  }
  if (u < 0.28) {
    // Broad shoulder bulge
    const t = (u - 0.08) / 0.20;
    return lerp(0.78, 1.0, Math.sin(t * Math.PI * 0.5));
  }
  // Smooth muscular taper to tail peduncle
  const t = (u - 0.28) / 0.72;
  return lerp(1.0, 0.14, Math.pow(t, 1.18));
}

function buildKoiBodySprite() {
  const W = 720;
  const H = 220;
  const cy = H * 0.5;
  const noseX = 685;
  const tailX = 35;
  const len = noseX - tailX; // 650px
  const maxHalf = 74;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Build silhouette clipping path
  const traceBody = (c) => {
    c.beginPath();
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = lerp(noseX, tailX, u);
      const hw = koiHalfWidth(u) * maxHalf;
      if (i === 0) c.moveTo(x, cy - hw);
      else c.lineTo(x, cy - hw);
    }
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      const x = lerp(noseX, tailX, u);
      const hw = koiHalfWidth(u) * maxHalf;
      c.lineTo(x, cy + hw);
    }
    c.closePath();
  };

  ctx.save();
  traceBody(ctx);
  ctx.clip();

  // 2. Base 3D cylindrical volume shading across body width (warm amber-copper top -> deep mahogany rim -> pale silver belly glint)
  const volGrad = ctx.createLinearGradient(0, cy - maxHalf, 0, cy + maxHalf);
  volGrad.addColorStop(0.0, '#4f2412');
  volGrad.addColorStop(0.18, '#a64d24');
  volGrad.addColorStop(0.38, '#d9763c');
  volGrad.addColorStop(0.50, '#e89054');
  volGrad.addColorStop(0.66, '#c7622f');
  volGrad.addColorStop(0.84, '#9a4722');
  volGrad.addColorStop(1.0, '#5a2c18');
  ctx.fillStyle = volGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle longitudinal color warmth (richer copper head, slightly lighter silver-peach peduncle)
  const longGrad = ctx.createLinearGradient(noseX, 0, tailX, 0);
  longGrad.addColorStop(0.0, 'rgba(180, 74, 28, 0.25)');
  longGrad.addColorStop(0.5, 'rgba(240, 158, 92, 0.08)');
  longGrad.addColorStop(1.0, 'rgba(232, 198, 172, 0.35)');
  ctx.fillStyle = longGrad;
  ctx.fillRect(0, 0, W, H);

  // 3. Organic mottled koi markings (drawn on blurred layer so patches feather like real skin)
  const blotchCanvas = document.createElement('canvas');
  blotchCanvas.width = W;
  blotchCanvas.height = H;
  const bctx = blotchCanvas.getContext('2d');

  const blotches = [
    // Deep espresso/ink koi markings
    { x: 545, y: cy - 16, rx: 52, ry: 26, rot: 0.25, col: 'rgba(34, 17, 11, 0.72)' },
    { x: 465, y: cy + 20, rx: 46, ry: 22, rot: -0.3, col: 'rgba(42, 20, 12, 0.65)' },
    { x: 355, y: cy - 12, rx: 58, ry: 24, rot: 0.12, col: 'rgba(38, 19, 12, 0.68)' },
    { x: 240, y: cy + 14, rx: 38, ry: 17, rot: -0.2, col: 'rgba(48, 24, 14, 0.58)' },
    { x: 145, y: cy - 6, rx: 32, ry: 12, rot: 0.1, col: 'rgba(56, 28, 16, 0.52)' },
    // Pale cream / pearl calico highlights
    { x: 590, y: cy + 26, rx: 36, ry: 16, rot: 0.18, col: 'rgba(246, 224, 202, 0.48)' },
    { x: 420, y: cy - 30, rx: 44, ry: 16, rot: -0.1, col: 'rgba(248, 228, 208, 0.42)' },
    { x: 295, y: cy + 22, rx: 42, ry: 14, rot: 0.15, col: 'rgba(248, 228, 208, 0.46)' },
    { x: 185, y: cy + 12, rx: 28, ry: 12, rot: -0.1, col: 'rgba(248, 228, 208, 0.45)' },
    // Bright metallic tangerine accents
    { x: 630, y: cy - 4, rx: 42, ry: 24, rot: 0.05, col: 'rgba(235, 116, 48, 0.45)' },
    { x: 500, y: cy - 4, rx: 48, ry: 22, rot: -0.08, col: 'rgba(236, 126, 56, 0.36)' },
  ];

  bctx.filter = 'blur(8px)';
  for (const b of blotches) {
    bctx.save();
    bctx.translate(b.x, b.y);
    bctx.rotate(b.rot);
    bctx.fillStyle = b.col;
    bctx.beginPath();
    bctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2);
    bctx.fill();
    bctx.restore();
  }
  ctx.drawImage(blotchCanvas, 0, 0);

  // 4. Overlapping diamond scale texture across body (from behind head u=0.22 to tail u=0.98)
  ctx.save();
  for (let row = 0; row < 28; row++) {
    const u = lerp(0.21, 0.97, row / 27);
    const x = lerp(noseX, tailX, u);
    const hw = koiHalfWidth(u) * maxHalf;
    const scaleR = lerp(12.5, 6.2, u);
    const cols = Math.max(4, Math.floor((hw * 2) / (scaleR * 1.15)));

    for (let c = -cols; c <= cols; c++) {
      const stagger = (row % 2) * 0.5;
      const y = cy + (c + stagger) * scaleR * 1.12;
      if (Math.abs(y - cy) > hw + 2) continue;

      const distNorm = Math.abs(y - cy) / Math.max(1, hw);
      const edgeFade = 1 - distNorm * 0.45;

      // Dark scale rim
      ctx.strokeStyle = `rgba(42, 18, 10, ${0.24 * edgeFade})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(x, y, scaleR, Math.PI * 0.58, Math.PI * 1.42);
      ctx.stroke();

      // Subtle iridescent golden-pearl scale catchlight
      ctx.strokeStyle = `rgba(255, 226, 194, ${0.20 * (1 - distNorm * 0.65)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(x - 1.2, y, scaleR * 0.88, Math.PI * 0.68, Math.PI * 1.32);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 5. Curved gill plates (operculum) & subtle head ridge
  for (const s of [-1, 1]) {
    ctx.strokeStyle = 'rgba(38, 16, 10, 0.48)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(noseX - 110, cy + s * 16);
    ctx.quadraticCurveTo(noseX - 134, cy + s * 42, noseX - 104, cy + s * 62);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(252, 214, 182, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(noseX - 107, cy + s * 17);
    ctx.quadraticCurveTo(noseX - 130, cy + s * 42, noseX - 101, cy + s * 60);
    ctx.stroke();
  }

  // 6. Soft overhead dorsal wet sheen & rim shadow
  const dorsalSheen = ctx.createLinearGradient(0, cy - 22, 0, cy + 22);
  dorsalSheen.addColorStop(0, 'rgba(255, 240, 220, 0)');
  dorsalSheen.addColorStop(0.42, 'rgba(255, 236, 210, 0.24)');
  dorsalSheen.addColorStop(0.58, 'rgba(255, 244, 230, 0.14)');
  dorsalSheen.addColorStop(1, 'rgba(255, 240, 220, 0)');
  ctx.fillStyle = dorsalSheen;
  ctx.fillRect(tailX, cy - 24, len * 0.94, 48);

  // Subtle dorsal fin crest along back
  ctx.save();
  ctx.filter = 'blur(1px)';
  ctx.strokeStyle = 'rgba(246, 206, 174, 0.55)';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(noseX - 185, cy);
  ctx.quadraticCurveTo(noseX - 310, cy - 2, noseX - 445, cy + 1);
  ctx.stroke();
  ctx.restore();

  // Subtle dark ambient rim around edges for depth
  traceBody(ctx);
  ctx.strokeStyle = 'rgba(22, 10, 6, 0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.restore(); // end clip

  // 7. Delicate snout barbels (whiskers) + glossy amber-rimmed eyes
  for (const s of [-1, 1]) {
    // Tiny koi barbels near mouth
    ctx.strokeStyle = 'rgba(218, 148, 108, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(noseX - 16, cy + s * 14);
    ctx.quadraticCurveTo(noseX - 6, cy + s * 22, noseX - 2, cy + s * 26);
    ctx.stroke();

    // Eye socket + amber iris + deep black pupil + wet pinpoint glint
    const ex = noseX - 52;
    const ey = cy + s * 33;
    ctx.fillStyle = 'rgba(42, 20, 12, 0.7)';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 9.5, 6.2, s * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c88d4e';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 7.8, 4.8, s * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#14100e';
    ctx.beginPath();
    ctx.ellipse(ex + 0.5, ey, 5.2, 3.4, s * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 250, 244, 0.92)';
    ctx.beginPath();
    ctx.arc(ex + 1.8, ey - 1.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, W, H, noseX, tailX, len };
}

function buildPectoralFinSprite() {
  const W = 200;
  const H = 160;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Anchor at (18, H * 0.5) extending right-downwards
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(16, 72);
  ctx.bezierCurveTo(68, 14, 152, 22, 186, 78);
  ctx.bezierCurveTo(176, 126, 98, 142, 18, 92);
  ctx.closePath();

  const grad = ctx.createRadialGradient(26, 80, 8, 100, 80, 160);
  grad.addColorStop(0.0, 'rgba(222, 126, 72, 0.85)');
  grad.addColorStop(0.35, 'rgba(238, 186, 148, 0.52)');
  grad.addColorStop(0.78, 'rgba(248, 226, 208, 0.28)');
  grad.addColorStop(1.0, 'rgba(255, 244, 236, 0.04)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();
  // 28 delicate curved fin rays
  for (let i = 0; i < 28; i++) {
    const t = i / 27;
    const endX = lerp(110, 184, Math.sin(t * Math.PI));
    const endY = lerp(24, 134, t);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 238, 224, 0.34)' : 'rgba(218, 136, 86, 0.24)';
    ctx.lineWidth = lerp(1.5, 0.7, t);
    ctx.beginPath();
    ctx.moveTo(18, lerp(76, 88, t));
    ctx.quadraticCurveTo(lerp(56, 92, t), lerp(44, 114, t), endX, endY);
    ctx.stroke();
  }
  ctx.restore();

  return { canvas, W, H, anchorX: 18, anchorY: 82 };
}

function buildTailFinSprite() {
  const W = 300;
  const H = 260;
  const cy = H * 0.5;
  const rootX = 282; // Attached at right side, tail flows left
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(rootX, cy - 10);
  ctx.bezierCurveTo(210, cy - 42, 92, cy - 108, 14, cy - 102);
  ctx.quadraticCurveTo(64, cy - 32, 112, cy);
  ctx.quadraticCurveTo(64, cy + 32, 14, cy + 102);
  ctx.bezierCurveTo(92, cy + 108, 210, cy + 42, rootX, cy + 10);
  ctx.closePath();

  const grad = ctx.createRadialGradient(rootX, cy, 8, rootX - 130, cy, 265);
  grad.addColorStop(0.0, 'rgba(208, 108, 56, 0.90)');
  grad.addColorStop(0.28, 'rgba(228, 156, 112, 0.62)');
  grad.addColorStop(0.68, 'rgba(246, 214, 190, 0.32)');
  grad.addColorStop(1.0, 'rgba(255, 245, 238, 0.06)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();
  // 42 fine radiating tail rays
  for (let i = 0; i < 42; i++) {
    const t = i / 41;
    const spread = (t - 0.5) * 2; // -1 to 1
    const endX = lerp(18, 112, Math.exp(-Math.pow(spread * 2.1, 2)));
    const endY = cy + spread * 102;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 238, 224, 0.30)' : 'rgba(196, 102, 54, 0.25)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(rootX, cy + spread * 8);
    ctx.quadraticCurveTo(rootX - 110, cy + spread * 48, endX, endY);
    ctx.stroke();
  }
  ctx.restore();

  return { canvas, W, H, rootX, cy };
}

let cachedSprites = null;

function getKoiSprites() {
  if (!cachedSprites) {
    cachedSprites = {
      body: buildKoiBodySprite(),
      pec: buildPectoralFinSprite(),
      tail: buildTailFinSprite(),
    };
  }
  return cachedSprites;
}

// Catmull-Rom interpolation across spine nodes for silky curvature
function sampleSpine(nodes, t) {
  const maxIdx = nodes.length - 1;
  const f = clamp(t, 0, 1) * maxIdx;
  const i1 = Math.min(maxIdx - 1, Math.floor(f));
  const i0 = Math.max(0, i1 - 1);
  const i2 = Math.min(maxIdx, i1 + 1);
  const i3 = Math.min(maxIdx, i1 + 2);
  const u = f - i1;
  const u2 = u * u;
  const u3 = u2 * u;

  const p0 = nodes[i0];
  const p1 = nodes[i1];
  const p2 = nodes[i2];
  const p3 = nodes[i3];

  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * u +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3);
  const y =
    0.5 *
    (2 * p1.y +
      (-p0.y + p2.y) * u +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3);

  // Tangent pointing from tail toward nose
  const dx =
    0.5 *
    ((-p0.x + p2.x) +
      2 * (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u +
      3 * (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u2);
  const dy =
    0.5 *
    ((-p0.y + p2.y) +
      2 * (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u +
      3 * (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u2);

  // Note: nodes[0] is head, nodes[last] is tail, so forward nose vector is (-dx, -dy)
  return { x, y, angle: Math.atan2(-dy, -dx) };
}

export function drawRealisticKoi(ctx, bodySpine, tailSpine, swimPhase, turnRate, leapHeight, airborne) {
  const { body, pec, tail } = getKoiSprites();
  const scale = (1 + leapHeight * 0.48) * 0.275; // Maps 650px sprite body -> ~179px world body

  ctx.save();
  if (airborne) {
    ctx.filter = 'saturate(1.18) brightness(1.08)';
  }

  // 1. Draw translucent pectoral & pelvic fins anchored to body spine
  const drawAnchoredFin = (spineNode, nextNode, side, finScale, sweep) => {
    const bodyAng = Math.atan2(nextNode.y - spineNode.y, nextNode.x - spineNode.x);
    const flap = Math.sin(swimPhase * 0.85 + side * 0.4) * 0.12 + turnRate * side * 1.2;
    const ang = bodyAng + side * (2.02 + sweep + flap);

    ctx.save();
    ctx.translate(spineNode.x, spineNode.y);
    ctx.rotate(ang);
    ctx.scale(finScale, finScale * side);
    ctx.drawImage(pec.canvas, -pec.anchorX, -pec.anchorY);
    ctx.restore();
  };

  drawAnchoredFin(bodySpine[3], bodySpine[2], 1, scale * 0.94, 0.08);
  drawAnchoredFin(bodySpine[3], bodySpine[2], -1, scale * 0.94, 0.08);
  drawAnchoredFin(bodySpine[7], bodySpine[6], 1, scale * 0.54, 0.22);
  drawAnchoredFin(bodySpine[7], bodySpine[6], -1, scale * 0.54, 0.22);

  // 2. Deform flowing forked veil tail smoothly along tailSpine
  const tailSlices = 22;
  const tailSpriteLen = tail.W - 14;
  for (let k = 0; k < tailSlices; k++) {
    const t0 = k / tailSlices;
    const t1 = (k + 1) / tailSlices;
    const tm = (t0 + t1) * 0.5;
    const pose = sampleSpine(tailSpine, tm);

    // Note: in tail sprite, root is on RIGHT (tail.rootX), tip is on LEFT (0)
    const sx = tail.rootX - t1 * tailSpriteLen;
    const sw = (t1 - t0) * tailSpriteLen + 3.0;
    const dw = sw * scale;
    const dh = tail.H * scale;

    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.angle);
    ctx.drawImage(tail.canvas, Math.max(0, sx), 0, Math.min(tail.W - Math.max(0, sx), sw), tail.H, -dw * 0.5, -dh * 0.5, dw, dh);
    ctx.restore();
  }

  // 3. Deform opaque 3D-shaded koi body smoothly along bodySpine (56 overlapping slices)
  const bodySlices = 56;
  for (let k = bodySlices - 1; k >= 0; k--) {
    const t0 = k / bodySlices;
    const t1 = (k + 1) / bodySlices;
    const tm = (t0 + t1) * 0.5;
    const pose = sampleSpine(bodySpine, tm);

    // Include nose overhang on slice 0 and slight overlap to prevent turning gaps
    const extraNose = k === 0 ? 22 : 0;
    const sx = body.noseX - t1 * body.len;
    const sw = (t1 - t0) * body.len + 7.5 + extraNose;
    const clampedSx = Math.max(0, sx);
    const clampedSw = Math.min(body.W - clampedSx, sw);
    const dw = clampedSw * scale;
    const dh = body.H * scale;

    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.angle);
    ctx.drawImage(body.canvas, clampedSx, 0, clampedSw, body.H, -dw * 0.5 + (k === 0 ? 3 * scale : 0), -dh * 0.5, dw, dh);
    ctx.restore();
  }

  // Subtle jade underwater glaze when submerged (so leaping fish pops vividly above water)
  if (!airborne) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.restore();
  }

  ctx.restore();
}
