// All biological, botanical, fluid-rafting, and optical elements of the Murk pond
import { WebGLFishRenderer } from './webglFish';
import { drawRealisticKoi } from './koiRenderer';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ---------------------------------------------------------------------------
// 1. Pond Bed + Procedural Caustics
// ---------------------------------------------------------------------------
export function createPondBedTexture(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');

  // Rich mottled jade-olive pond gradient matching reference
  const bg = ctx.createRadialGradient(
    width * 0.49,
    height * 0.47,
    width * 0.05,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  bg.addColorStop(0, '#325a48');
  bg.addColorStop(0.42, '#254839');
  bg.addColorStop(0.8, '#1b382c');
  bg.addColorStop(1, '#132a20');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Organic dappled mossy silt & olive light patches on the pond floor
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const r = (45 + Math.random() * 145) * (width / 1440);
    const patch = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = i % 3;
    patch.addColorStop(
      0,
      tone === 0
        ? 'rgba(72, 118, 92, 0.22)'
        : tone === 1
          ? 'rgba(18, 42, 32, 0.28)'
          : 'rgba(84, 128, 96, 0.14)'
    );
    patch.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = patch;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle submerged river stones & sediment flecks
  for (let i = 0; i < 56; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const rx = (4 + Math.random() * 15) * (width / 1440);
    const ry = rx * (0.58 + Math.random() * 0.36);
    const rot = Math.random() * Math.PI;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 40, 31, 0.42)' : 'rgba(54, 94, 74, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return canvas;
}

// Precompute a tileable cellular caustic texture for crisp real-time caustic webs
export function createCausticTile(size = 256) {
  const raw = document.createElement('canvas');
  raw.width = size;
  raw.height = size;
  const rctx = raw.getContext('2d');
  const img = rctx.createImageData(size, size);
  const data = img.data;

  // Generate 28 toroidal feature points for seamless Worley F2-F1 caustic web
  const pts = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 28; i++) {
    pts.push({ x: rand(), y: rand() });
  }

  for (let py = 0; py < size; py++) {
    const v = py / size;
    for (let px = 0; px < size; px++) {
      const u = px / size;
      let d1 = 999;
      let d2 = 999;
      for (let i = 0; i < pts.length; i++) {
        let dx = Math.abs(u - pts[i].x);
        let dy = Math.abs(v - pts[i].y);
        if (dx > 0.5) dx = 1.0 - dx;
        if (dy > 0.5) dy = 1.0 - dy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < d1) {
          d2 = d1;
          d1 = dist;
        } else if (dist < d2) {
          d2 = dist;
        }
      }
      // Feathery soft glowing caustic filaments
      const edge = clamp(1.0 - (d2 - d1) * 10.5, 0, 1);
      const web = Math.pow(edge, 1.85);
      const idx = (py * size + px) * 4;
      data[idx] = Math.round(150 * web);
      data[idx + 1] = Math.round(220 * web);
      data[idx + 2] = Math.round(182 * web);
      data[idx + 3] = Math.round(255 * web);
    }
  }
  rctx.putImageData(img, 0, 0);

  // Softly blur tile seamlessly so caustic nets look feathery and natural
  const blurred = document.createElement('canvas');
  blurred.width = size;
  blurred.height = size;
  const bctx = blurred.getContext('2d');
  bctx.filter = 'blur(1.4px)';
  bctx.drawImage(raw, 0, 0);
  return blurred;
}

export function drawCaustics(ctx, causticTile, width, height, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  const tileW = Math.max(260, width * 0.25);
  const drawTiledLayer = (ox, oy, scale, alpha) => {
    ctx.globalAlpha = alpha;
    const step = tileW * scale;
    const startX = ((ox % step) + step) % step - step;
    const startY = ((oy % step) + step) % step - step;
    for (let y = startY; y < height; y += step) {
      for (let x = startX; x < width; x += step) {
        ctx.drawImage(causticTile, x, y, step + 1, step + 1);
      }
    }
  };

  // Two slow counter-drifting caustic web layers create calm organic pond light
  drawTiledLayer(time * 2.8, Math.sin(time * 0.14) * 10 + time * 1.6, 1.0, 0.16);
  drawTiledLayer(-time * 2.2 + 90, time * 2.6 + Math.cos(time * 0.12) * 9, 1.36, 0.10);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 2. Floating `murk` Letter Mask & Surface Type Renderer
// ---------------------------------------------------------------------------
export function buildMurkMask(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');

  const label = 'PLAYLIST';
  let fontSize = clamp(width * 0.125, 48, 210);
  ctx.font = `400 ${fontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-0.02em';
  const measured = ctx.measureText(label).width;
  const maxAllowed = width * 0.52;
  if (measured > maxAllowed && measured > 0) {
    fontSize = fontSize * (maxAllowed / measured);
    ctx.font = `400 ${fontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cx = width * 0.5;
  const cy = height * 0.49;

  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, cx, cy);

  // Downsample into collision grid (cell = 4px) for fast bubble/duckweed rafting
  const cell = 4;
  const gw = Math.ceil(width / cell);
  const gh = Math.ceil(height / cell);
  const imgData = ctx.getImageData(0, 0, width, height).data;
  const occupied = new Uint8Array(gw * gh);

  for (let gy = 0; gy < gh; gy++) {
    const py = Math.min(height - 1, gy * cell + 2);
    for (let gx = 0; gx < gw; gx++) {
      const px = Math.min(width - 1, gx * cell + 2);
      const alpha = imgData[(py * width + px) * 4 + 3];
      if (alpha > 45) {
        occupied[gy * gw + gx] = 1;
      }
    }
  }

  return {
    fontSize,
    cx,
    cy,
    cell,
    gw,
    gh,
    occupied,
    isInside(x, y, pad = 6) {
      const gx0 = Math.floor((x - pad) / cell);
      const gx1 = Math.floor((x + pad) / cell);
      const gy0 = Math.floor((y - pad) / cell);
      const gy1 = Math.floor((y + pad) / cell);
      for (let gy = gy0; gy <= gy1; gy++) {
        if (gy < 0 || gy >= gh) continue;
        for (let gx = gx0; gx <= gx1; gx++) {
          if (gx < 0 || gx >= gw) continue;
          if (occupied[gy * gw + gx]) return true;
        }
      }
      return false;
    },
    pushOut(x, y, pad = 7) {
      if (!this.isInside(x, y, pad)) return null;
      // Find nearest clear direction in 8 compass directions
      let bestX = 0;
      let bestY = 0;
      for (let r = cell; r <= pad + 16; r += cell) {
        let found = false;
        for (let a = 0; a < 8; a++) {
          const ang = (a * Math.PI) / 4;
          const tx = x + Math.cos(ang) * r;
          const ty = y + Math.sin(ang) * r;
          if (!this.isInside(tx, ty, pad * 0.7)) {
            bestX += Math.cos(ang);
            bestY += Math.sin(ang);
            found = true;
          }
        }
        if (found) {
          const len = Math.hypot(bestX, bestY) || 1;
          return { nx: bestX / len, ny: bestY / len };
        }
      }
      return { nx: 0, ny: -1 };
    },
  };
}

export function drawMurkType(ctx, mask, time) {
  ctx.save();
  const floatY = Math.sin(time * 0.85) * 1.4;
  ctx.font = `400 ${mask.fontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-0.02em';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft water-line shadow underneath the floating letterforms
  ctx.shadowColor = 'rgba(8, 24, 17, 0.36)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = 'rgba(241, 244, 238, 0.94)';
  ctx.fillText('PLAYLIST', mask.cx, mask.cy + floatY);

  // Subtle top crisp edge highlight
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeText('PLAYLIST', mask.cx, mask.cy + floatY);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 3. Lilypads & Pink Lotus Blossoms
// ---------------------------------------------------------------------------
export function createLilyPads(width, height) {
  const s = Math.min(width / 1440, height / 840);
  const scale = clamp(s, 0.62, 1.35);

  return [
    // Left cluster behind Pond radio
    {
      x: width * 0.185,
      y: height * 0.46,
      baseX: width * 0.185,
      baseY: height * 0.46,
      radius: 78 * scale,
      angle: 0.72,
      notchWidth: 0.42,
      hueShift: 0,
      hasLotus: 'bloom',
      lotusOffsetX: -22 * scale,
      lotusOffsetY: -22 * scale,
      lotusScale: scale * 1.28,
      phase: 0.2,
      tiltX: 0,
      tiltY: 0,
    },
    {
      x: width * 0.125,
      y: height * 0.60,
      baseX: width * 0.125,
      baseY: height * 0.60,
      radius: 42 * scale,
      angle: -2.15,
      notchWidth: 0.46,
      hueShift: -8,
      hasLotus: null,
      phase: 1.7,
      tiltX: 0,
      tiltY: 0,
    },
    // Right cluster cleanly outside `murk` letters
    {
      x: width * 0.845,
      y: height * 0.37,
      baseX: width * 0.845,
      baseY: height * 0.37,
      radius: 88 * scale,
      angle: 2.55,
      notchWidth: 0.4,
      hueShift: 5,
      hasLotus: null,
      phase: 2.4,
      tiltX: 0,
      tiltY: 0,
    },
    {
      x: width * 0.79,
      y: height * 0.25,
      baseX: width * 0.79,
      baseY: height * 0.25,
      radius: 30 * scale,
      angle: 1.4,
      notchWidth: 0.48,
      hueShift: 10,
      hasLotus: null,
      phase: 3.8,
      tiltX: 0,
      tiltY: 0,
    },
    {
      x: width * 0.785,
      y: height * 0.60,
      baseX: width * 0.785,
      baseY: height * 0.60,
      radius: 46 * scale,
      angle: 2.85,
      notchWidth: 0.46,
      hueShift: -5,
      hasLotus: null,
      phase: 4.9,
      tiltX: 0,
      tiltY: 0,
    },
    {
      x: width * 0.835,
      y: height * 0.695,
      baseX: width * 0.835,
      baseY: height * 0.695,
      radius: 80 * scale,
      angle: -2.65,
      notchWidth: 0.42,
      hueShift: 2,
      hasLotus: 'bud',
      lotusOffsetX: -30 * scale,
      lotusOffsetY: 14 * scale,
      lotusScale: scale * 1.12,
      phase: 5.6,
      tiltX: 0,
      tiltY: 0,
    },
  ];
}

export function updateLilyPads(pads, fishes, time) {
  const fishList = Array.isArray(fishes) ? fishes : [fishes];
  for (const pad of pads) {
    // Smooth continuous floating bob & gentle water drift
    const bobX = Math.sin(time * 0.55 + pad.phase) * 7.5 + Math.sin(time * 0.25 + pad.phase * 0.7) * 4.0;
    const bobY = Math.cos(time * 0.46 + pad.phase * 1.3) * 6.0;
    pad.x = pad.baseX + bobX;
    pad.y = pad.baseY + bobY;

    // Gentle tilt if any fish swims beneath
    let pushX = 0;
    let pushY = 0;
    for (const fish of fishList) {
      const dx = pad.x - fish.headX;
      const dy = pad.y - fish.headY;
      const dist = Math.hypot(dx, dy);
      if (dist < pad.radius + 55 && fish.leapHeight < 0.15) {
        const push = (1 - dist / (pad.radius + 55)) * 0.12;
        pushX += (dx / (dist || 1)) * push;
        pushY += (dy / (dist || 1)) * push;
      }
    }
    if (pushX !== 0 || pushY !== 0) {
      pad.tiltX = lerp(pad.tiltX, pushX, 0.12);
      pad.tiltY = lerp(pad.tiltY, pushY, 0.12);
    } else {
      pad.tiltX = lerp(pad.tiltX, 0, 0.05);
      pad.tiltY = lerp(pad.tiltY, 0, 0.05);
    }
  }
}

export function drawLilyPadShadows(ctx, pads) {
  ctx.save();
  for (const pad of pads) {
    ctx.save();
    ctx.translate(pad.x + 11, pad.y + 13);
    ctx.rotate(pad.angle);
    ctx.fillStyle = 'rgba(6, 18, 13, 0.34)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, pad.radius * 0.99, pad.notchWidth * 0.5, Math.PI * 2 - pad.notchWidth * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawLotusBloom(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft shadow on lilypad/water
  ctx.fillStyle = 'rgba(18, 42, 26, 0.30)';
  ctx.beginPath();
  ctx.ellipse(3, 5, 25, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  const sway = Math.sin(time * 0.7) * 0.04;
  ctx.rotate(sway);

  // Outer lush rounded pink-cream petals (10)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    ctx.save();
    ctx.rotate(a);
    const grad = ctx.createLinearGradient(0, 0, 0, -26);
    grad.addColorStop(0, '#dc8da3');
    grad.addColorStop(0.5, '#f6cdd8');
    grad.addColorStop(1, '#fff6f8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(11, -7, 10, -21, 0, -26);
    ctx.bezierCurveTo(-10, -21, -11, -7, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(205, 120, 144, 0.25)';
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.restore();
  }

  // Middle cupped petals (8)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.5;
    ctx.save();
    ctx.rotate(a);
    const grad = ctx.createLinearGradient(0, 0, 0, -18);
    grad.addColorStop(0, '#ea9fb3');
    grad.addColorStop(0.6, '#fbe2e9');
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(8, -5, 7, -15, 0, -19);
    ctx.bezierCurveTo(-7, -15, -8, -5, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  // Golden stamen crown
  const centerGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 7.5);
  centerGrad.addColorStop(0, '#f7d96b');
  centerGrad.addColorStop(0.65, '#e6b23e');
  centerGrad.addColorStop(1, '#c88d2c');
  ctx.fillStyle = centerGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = '#ffe994';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLotusBud(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(0.6 + Math.sin(time * 0.8) * 0.04);

  // Soft shadow
  ctx.fillStyle = 'rgba(18, 42, 26, 0.3)';
  ctx.beginPath();
  ctx.ellipse(3, 4, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer green sepal base
  ctx.fillStyle = '#4e7d45';
  ctx.beginPath();
  ctx.ellipse(-5, 0, 7, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Closed plump pink-cream lotus bud
  const grad = ctx.createLinearGradient(-10, -8, 14, 6);
  grad.addColorStop(0, '#d8889e');
  grad.addColorStop(0.55, '#f2c3cf');
  grad.addColorStop(1, '#fff2f5');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.quadraticCurveTo(2, -13, 15, -2);
  ctx.quadraticCurveTo(2, 11, -8, 0);
  ctx.fill();

  // Inner overlapping petal seam
  ctx.strokeStyle = 'rgba(195, 115, 138, 0.35)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-5, -1);
  ctx.quadraticCurveTo(4, -5, 13, -2);
  ctx.stroke();

  ctx.restore();
}

export function drawLilyPads(ctx, pads, time) {
  for (const pad of pads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.scale(1 - Math.abs(pad.tiltX) * 0.3, 1 - Math.abs(pad.tiltY) * 0.3);
    ctx.rotate(pad.angle + Math.sin(time * 0.35 + pad.phase) * 0.025);

    const r = pad.radius;
    const halfNotch = pad.notchWidth * 0.5;

    // Subtle meniscus highlight ring in water around pad
    ctx.strokeStyle = 'rgba(180, 232, 198, 0.22)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.2, halfNotch, Math.PI * 2 - halfNotch);
    ctx.stroke();

    // Rich botanical leaf gradient
    const leafGrad = ctx.createRadialGradient(-r * 0.18, -r * 0.18, r * 0.06, 0, 0, r);
    leafGrad.addColorStop(0, '#74b558');
    leafGrad.addColorStop(0.55, '#539140');
    leafGrad.addColorStop(0.88, '#3f7631');
    leafGrad.addColorStop(1, '#2f5d24');

    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, halfNotch, Math.PI * 2 - halfNotch);
    ctx.closePath();
    ctx.fill();

    // Radial leaf veins
    ctx.strokeStyle = 'rgba(154, 212, 118, 0.28)';
    ctx.lineWidth = 1;
    const veinCount = 13;
    const startA = halfNotch + 0.18;
    const endA = Math.PI * 2 - halfNotch - 0.18;
    for (let i = 0; i < veinCount; i++) {
      const a = lerp(startA, endA, i / (veinCount - 1));
      const vr = r * (0.86 + (i % 2) * 0.05);
      const midA = a + Math.sin(i * 2.1) * 0.04;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(
        Math.cos(midA) * vr * 0.52,
        Math.sin(midA) * vr * 0.52,
        Math.cos(a) * vr,
        Math.sin(a) * vr
      );
      ctx.stroke();
    }

    // Center petiole dimple
    ctx.fillStyle = 'rgba(195, 224, 145, 0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.5, r * 0.055), 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp leaf rim
    ctx.strokeStyle = 'rgba(130, 194, 96, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, halfNotch, Math.PI * 2 - halfNotch);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();

    if (pad.hasLotus === 'bloom') {
      drawLotusBloom(ctx, pad.x + pad.lotusOffsetX, pad.y + pad.lotusOffsetY, pad.lotusScale, time);
    } else if (pad.hasLotus === 'bud') {
      drawLotusBud(ctx, pad.x + pad.lotusOffsetX, pad.y + pad.lotusOffsetY, pad.lotusScale, time);
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Articulated Koi / Goldfish (Hunts Worm + Double-Click Leap)
// ---------------------------------------------------------------------------
const FISH_PROFILE = [0.36, 0.78, 0.96, 1.0, 0.95, 0.84, 0.70, 0.56, 0.42, 0.31, 0.21, 0.14, 0.09, 0.06];

let sharedFishRenderer = null;
function getSharedFishRenderer() {
  if (!sharedFishRenderer) {
    sharedFishRenderer = new WebGLFishRenderer();
  }
  return sharedFishRenderer;
}

export class KoiFish {
  constructor(width, height, options = {}) {
    this.width = width;
    this.height = height;
    this.sizeScale = options.sizeScale ?? 1.0;
    this.colorVariant = options.colorVariant ?? 0;
    this.segCount = FISH_PROFILE.length;
    this.segLen = 13.5 * this.sizeScale;
    this.maxRadius = 22.5 * this.sizeScale;

    this.headX = width * (options.startXFrac ?? 0.43);
    this.headY = height * (options.startYFrac ?? 0.62);
    this.angle = options.startAngle ?? -0.9;
    this.speed = 2.0;
    this.swimPhase = options.phaseOffset ?? 0;

    this.spine = Array.from({ length: this.segCount }, (_, i) => ({
      x: this.headX - Math.cos(this.angle) * i * this.segLen,
      y: this.headY - Math.sin(this.angle) * i * this.segLen,
    }));

    this.renderSpine = Array.from({ length: this.segCount }, (_, i) => ({
      x: this.spine[i].x,
      y: this.spine[i].y,
    }));

    this.tailLen = 12.2 * this.sizeScale;
    this.tailSpine = Array.from({ length: 7 }, (_, i) => ({
      x: this.spine[this.segCount - 1].x - Math.cos(this.angle) * i * this.tailLen,
      y: this.spine[this.segCount - 1].y - Math.sin(this.angle) * i * this.tailLen,
    }));

    this.fishRenderer = getSharedFishRenderer();
    this.cruiseAngle = options.cruiseOffset ?? 1.6;
    this.cruiseSpeedMult = options.cruiseSpeed ?? 1.0;
    this.leapTimer = 0;
    this.leapDuration = 0.92;
    this.isLeaping = false;
    this.leapHeight = 0;
    this.leapPitch = 0;
    this.turnRate = 0;
    this.lungeCooldown = 0;
    this.mouthOpen = 0;
    this.feedStrikeTimer = 0;
    this.rippleCooldown = 0;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  triggerLeap(onSplash) {
    if (this.isLeaping) return false;
    this.isLeaping = true;
    this.leapTimer = 0;
    this.speed = 4.6;
    if (onSplash) onSplash(this.headX, this.headY, 0.95);
    return true;
  }

  update(dt, pointer, worm, onRipple, onSplash, peers = []) {
    const dt60 = Math.min(dt * 60, 2.5);
    this.lungeCooldown = Math.max(0, this.lungeCooldown - dt);
    this.feedStrikeTimer = Math.max(0, this.feedStrikeTimer - dt);

    // Choose target: hunt worm if cursor has been active inside viewport & worm isn't swallowed
    const wormVisible = worm.swallowTimer <= 0;
    const wormActive = pointer.active && pointer.idleTime < 6.0 && wormVisible;

    let targetX = this.headX + Math.cos(this.angle) * 140;
    let targetY = this.headY + Math.sin(this.angle) * 140;

    if (this.feedStrikeTimer > 0) {
      // Glide naturally through the feeding strike without snapping sideways
      targetX = this.headX + Math.cos(this.angle) * 140;
      targetY = this.headY + Math.sin(this.angle) * 140;
    } else if (wormActive) {
      targetX = worm.headX;
      targetY = worm.headY;
    } else if (wormVisible) {
      // Open-water figure-eight cruise so the fish stays prominent in clear view
      this.cruiseAngle += dt * 0.40 * this.cruiseSpeedMult;
      targetX = this.width * 0.48 + Math.sin(this.cruiseAngle) * this.width * 0.23;
      targetY = this.height * 0.50 + Math.sin(this.cruiseAngle * 1.45 + this.colorVariant) * this.height * 0.22;
    }

    // Gentle peer-fish separation so school doesn't stack
    for (const peer of peers) {
      if (peer === this) continue;
      const sx = this.headX - peer.headX;
      const sy = this.headY - peer.headY;
      const sDist = Math.hypot(sx, sy);
      if (sDist < 110 && sDist > 1) {
        const push = (1 - sDist / 110) * 95;
        targetX += (sx / sDist) * push;
        targetY += (sy / sDist) * push;
      }
    }

    const dx = targetX - this.headX;
    const dy = targetY - this.headY;
    const dist = Math.hypot(dx, dy);

    const desiredAngle = Math.atan2(dy, dx);
    const diff = angleDiff(this.angle, desiredAngle);
    const maxTurn = (this.isLeaping ? 0.032 : 0.072) * dt60;
    const deltaAng = clamp(diff, -maxTurn, maxTurn);
    this.angle += deltaAng;
    this.turnRate = lerp(this.turnRate, deltaAng, 0.25);

    // Dynamic swim speed + feeding lunge acceleration
    let targetSpeed = 1.85;
    if (this.isLeaping) {
      targetSpeed = 4.4;
    } else if (this.feedStrikeTimer > 0) {
      targetSpeed = 2.65;
    } else if (wormActive) {
      if (dist > 220) targetSpeed = 3.5;
      else if (dist > 75) targetSpeed = 2.85;
      else targetSpeed = 3.2; // Smooth feeding lunge
    }
    this.speed = lerp(this.speed, targetSpeed, 0.08 * dt60);

    // Mouth opens as fish closes in to feed on the worm
    const targetMouth = wormActive && dist < 95 ? clamp(1 - dist / 95, 0.2, 1.0) : 0;
    this.mouthOpen = lerp(this.mouthOpen, targetMouth, 0.22 * dt60);

    // Move head
    this.headX += Math.cos(this.angle) * this.speed * dt60;
    this.headY += Math.sin(this.angle) * this.speed * dt60;

    // Gentle boundary wrap-in
    const margin = 65;
    if (this.headX < margin) this.angle = lerp(this.angle, 0, 0.06);
    if (this.headX > this.width - margin) this.angle = lerp(this.angle, Math.PI, 0.06);
    if (this.headY < margin) this.angle = lerp(this.angle, Math.PI * 0.5, 0.06);
    if (this.headY > this.height - margin) this.angle = lerp(this.angle, -Math.PI * 0.5, 0.06);

    // Feeding Strike & Swallow!
    if (wormActive && dist < 28 && !this.isLeaping && this.lungeCooldown <= 0) {
      this.lungeCooldown = 1.45;
      this.feedStrikeTimer = 0.52;
      worm.swallowTimer = 1.05;
      if (onSplash) onSplash(worm.headX, worm.headY, 0.62);
    }

    // Leap arc state machine (or gentle surface breach during feeding gulp)
    if (this.isLeaping) {
      this.leapTimer += dt;
      const p = this.leapTimer / this.leapDuration;
      if (p >= 1.0) {
        this.isLeaping = false;
        this.leapHeight = 0;
        this.leapPitch = 0;
        if (onSplash) onSplash(this.headX, this.headY, 1.25);
      } else {
        this.leapHeight = Math.sin(p * Math.PI);
        this.leapPitch = Math.cos(p * Math.PI) * 0.85;
      }
    } else if (this.feedStrikeTimer > 0) {
      const fp = 1 - this.feedStrikeTimer / 0.42;
      this.leapHeight = Math.sin(fp * Math.PI) * 0.24;
      this.leapPitch = Math.cos(fp * Math.PI) * 0.32;
    } else {
      this.leapHeight = 0;
      this.leapPitch = 0;
    }

    // Advance swim undulation
    this.swimPhase += (0.11 + this.speed * 0.068) * dt60;

    // 1. Pure path-following backbone constraint (no accumulated wave jitter!)
    this.spine[0].x = this.headX;
    this.spine[0].y = this.headY;

    for (let i = 1; i < this.segCount; i++) {
      const prev = this.spine[i - 1];
      const curr = this.spine[i];
      const vx = curr.x - prev.x;
      const vy = curr.y - prev.y;
      const distSeg = Math.hypot(vx, vy) || 1;
      curr.x = prev.x + (vx / distSeg) * this.segLen;
      curr.y = prev.y + (vy / distSeg) * this.segLen;
    }

    // 2. Compute smooth traveling S-wave renderSpine laterally off the pure backbone
    const waveScale = this.isLeaping ? 1.25 : 0.75 + this.speed * 0.25;
    for (let i = 0; i < this.segCount; i++) {
      const p = this.spine[i];
      const next = this.spine[Math.min(i + 1, this.segCount - 1)];
      const prev = this.spine[Math.max(i - 1, 0)];
      const tx = prev.x - next.x;
      const ty = prev.y - next.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;

      const u = i / (this.segCount - 1);
      const amp = Math.pow(u, 1.45) * 14.5 * waveScale;
      const offset = Math.sin(this.swimPhase - u * 4.4) * amp;
      this.renderSpine[i].x = p.x + nx * offset;
      this.renderSpine[i].y = p.y + ny * offset;
    }

    // 3. Extend smooth flowing tail-fin spine past tail peduncle
    const ped = this.renderSpine[this.segCount - 1];
    const prePed = this.renderSpine[this.segCount - 2];
    const pedBackX = ped.x - prePed.x;
    const pedBackY = ped.y - prePed.y;
    const pedLen = Math.hypot(pedBackX, pedBackY) || 1;
    const bx = pedBackX / pedLen;
    const by = pedBackY / pedLen;
    const bnx = -by;
    const bny = bx;

    for (let i = 0; i < this.tailSpine.length; i++) {
      const tFrac = i / (this.tailSpine.length - 1);
      const distOut = i * this.tailLen;
      const extraWave = Math.sin(this.swimPhase - 4.4 - tFrac * 2.1) * (tFrac * 18.0 * waveScale);
      this.tailSpine[i].x = ped.x + bx * distOut + bnx * extraWave;
      this.tailSpine[i].y = ped.y + by * distOut + bny * extraWave;
    }

    // Emit spaced concentric tail-stroke ripples so waves never pile up over the fish
    this.rippleCooldown = Math.max(0, this.rippleCooldown - dt);
    if (!this.isLeaping && this.rippleCooldown <= 0) {
      this.rippleCooldown = 0.18;
      const tail = this.renderSpine[this.segCount - 2];
      if (onRipple) onRipple(tail.x, tail.y, 0.022, 0.026);
    }
  }

  drawShadow(ctx) {
    const offset = 12 + this.leapHeight * 48;
    const scale = 1 - this.leapHeight * 0.14;
    ctx.save();
    ctx.filter = 'blur(5px)';
    ctx.translate(offset, offset * 1.1);
    ctx.fillStyle = `rgba(5, 16, 11, ${0.36 - this.leapHeight * 0.12})`;

    const { leftPts, rightPts } = this.computeContour(scale);
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
    for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  computeContour(scale = 1) {
    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i < this.segCount; i++) {
      const p = this.renderSpine[i];
      const next = this.renderSpine[Math.min(i + 1, this.segCount - 1)];
      const prev = this.renderSpine[Math.max(i - 1, 0)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      const r = FISH_PROFILE[i] * this.maxRadius * scale;
      leftPts.push({ x: p.x + nx * r, y: p.y + ny * r });
      rightPts.push({ x: p.x - nx * r, y: p.y - ny * r });
    }
    return { leftPts, rightPts };
  }

  drawBody(ctx, airborne = false, timeSec = 0) {
    if (this.fishRenderer && this.fishRenderer.supported) {
      const fishCanvas = this.fishRenderer.render(
        this.width,
        this.height,
        this.renderSpine,
        this.tailSpine,
        this.swimPhase,
        this.turnRate,
        this.leapHeight,
        this.leapPitch,
        this.mouthOpen,
        airborne,
        timeSec,
        this.sizeScale,
        this.colorVariant
      );
      if (fishCanvas) {
        ctx.drawImage(fishCanvas, 0, 0, this.width, this.height);
        return;
      }
    }
    drawRealisticKoi(
      ctx,
      this.renderSpine,
      this.tailSpine,
      this.swimPhase,
      this.turnRate,
      this.leapHeight,
      airborne
    );
  }
}

// ---------------------------------------------------------------------------
// 5. Segmented Pink Earthworm Cursor
// ---------------------------------------------------------------------------
export class WormCursor {
  constructor(x, y) {
    this.segCount = 13;
    this.segLen = 3.5;
    this.headX = x;
    this.headY = y;
    this.phase = 0;
    this.swallowTimer = 0;
    this.rippleCooldown = 0;
    this.segments = Array.from({ length: this.segCount }, (_, i) => ({
      x: x - i * this.segLen,
      y,
    }));
  }

  update(dt, targetX, targetY, active, onRipple) {
    this.swallowTimer = Math.max(0, this.swallowTimer - dt);
    this.rippleCooldown = Math.max(0, this.rippleCooldown - dt);
    const dt60 = Math.min(dt * 60, 2.5);
    const prevX = this.headX;
    const prevY = this.headY;

    this.phase += dt * (active ? 10.5 : 5.5);

    // Subtle idle wiggle at the tip so the worm looks alive even when cursor stops
    const wiggleX = Math.sin(this.phase) * 2.2;
    const wiggleY = Math.cos(this.phase * 0.85) * 2.2;

    this.headX = lerp(this.headX, targetX + wiggleX, 0.34 * dt60);
    this.headY = lerp(this.headY, targetY + wiggleY, 0.34 * dt60);

    this.segments[0].x = this.headX;
    this.segments[0].y = this.headY;

    for (let i = 1; i < this.segCount; i++) {
      const prev = this.segments[i - 1];
      const curr = this.segments[i];
      let ang = Math.atan2(curr.y - prev.y, curr.x - prev.x);
      ang += Math.sin(this.phase - i * 0.72) * 0.18;
      curr.x = prev.x + Math.cos(ang) * this.segLen;
      curr.y = prev.y + Math.sin(ang) * this.segLen;
    }

    const moveDist = Math.hypot(this.headX - prevX, this.headY - prevY);
    if (this.rippleCooldown <= 0 && onRipple) {
      if (moveDist > 1.5) {
        this.rippleCooldown = 0.095;
        onRipple(this.headX, this.headY, 0.020, clamp(moveDist * 0.004, 0.020, 0.042));
      } else {
        this.rippleCooldown = 0.55;
        onRipple(this.headX, this.headY, 0.018, 0.018);
      }
    }
  }

  draw(ctx) {
    if (this.swallowTimer > 0.18) return;
    const fadeIn = this.swallowTimer > 0 ? 1 - this.swallowTimer / 0.18 : 1;
    ctx.save();
    ctx.globalAlpha = fadeIn;
    // Tiny shadow under worm
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(10, 26, 18, 0.35)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(this.segments[0].x + 2, this.segments[0].y + 3);
    for (let i = 1; i < this.segCount; i++) {
      ctx.lineTo(this.segments[i].x + 2, this.segments[i].y + 3);
    }
    ctx.stroke();

    // Draw segmented pink earthworm body from tail to head
    for (let i = this.segCount - 1; i >= 0; i--) {
      const p = this.segments[i];
      const t = i / (this.segCount - 1);
      const isClitellum = i >= 3 && i <= 5;
      const r = isClitellum ? 3.55 : lerp(2.9, 1.85, t);
      ctx.fillStyle = isClitellum ? '#ebb0b8' : i % 2 === 0 ? '#dc7d8b' : '#c66877';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glossy wet highlight on worm head
    ctx.fillStyle = 'rgba(255, 232, 236, 0.65)';
    ctx.beginPath();
    ctx.arc(this.segments[0].x - 0.8, this.segments[0].y - 0.8, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// 6. Duckweed, Water Striders, Bubbles (Rafting vs `murk`), & Splash Rings
// ---------------------------------------------------------------------------
export function createDuckweed(width, height, count = 95) {
  const clusters = [];
  for (let i = 0; i < count; i++) {
    clusters.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 6,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      size: 2.3 + Math.random() * 2.2,
      leaves: 2 + Math.floor(Math.random() * 2),
      tone: i % 3,
    });
  }
  return clusters;
}

export function createBubbles(width, height, mask, count = 46) {
  const bubbles = [];
  for (let i = 0; i < count; i++) {
    bubbles.push(spawnBubble(width, height, mask));
  }
  return bubbles;
}

function spawnBubble(width, height, mask) {
  let x = width * (0.14 + Math.random() * 0.72);
  let y = height * (0.18 + Math.random() * 0.64);
  if (mask) {
    for (let tries = 0; tries < 8; tries++) {
      if (!mask.isInside(x, y, 8)) break;
      x = width * (0.14 + Math.random() * 0.72);
      y = height * (0.18 + Math.random() * 0.64);
    }
  }
  return {
    x,
    y,
    vx: (Math.random() - 0.5) * 14,
    vy: (Math.random() - 0.5) * 10 - 3,
    r: 2.8 + Math.random() * 5.8,
    alpha: 0,
    targetAlpha: 0.58 + Math.random() * 0.34,
    wobblePhase: Math.random() * Math.PI * 2,
  };
}

export function updateSurfaceParticles(
  dt,
  width,
  height,
  mask,
  fishes,
  worm,
  duckweed,
  bubbles,
  splashes
) {
  const fishList = Array.isArray(fishes) ? fishes : [fishes];
  // Duckweed gentle drift + rafting around `murk` letters + fish push
  for (const d of duckweed) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.rot += d.vRot * dt;

    // Gentle drift toward center-top-left breeze
    d.vx = lerp(d.vx, Math.sin(d.y * 0.01) * 7, 0.02);
    d.vy = lerp(d.vy, Math.cos(d.x * 0.01) * 5, 0.02);

    // Repel gently from swimming fish wake
    for (const fish of fishList) {
      const fdx = d.x - fish.headX;
      const fdy = d.y - fish.headY;
      const fdist = Math.hypot(fdx, fdy);
      if (fdist < 58 && fdist > 1) {
        d.vx += (fdx / fdist) * 42 * dt;
        d.vy += (fdy / fdist) * 42 * dt;
      }
    }

    // Raft around `murk` letters
    if (mask) {
      const push = mask.pushOut(d.x, d.y, 4);
      if (push) {
        d.x += push.nx * 1.4;
        d.y += push.ny * 1.4;
        d.vx += push.nx * 12 * dt;
        d.vy += push.ny * 12 * dt;
      }
    }

    if (d.x < -15) d.x = width + 15;
    if (d.x > width + 15) d.x = -15;
    if (d.y < -15) d.y = height + 15;
    if (d.y > height + 15) d.y = -15;
  }

  // Bubbles rafting against `murk` letters
  while (bubbles.length < 64 && Math.random() < dt * 4.5) {
    bubbles.push(spawnBubble(width, height, mask));
  }

  for (const b of bubbles) {
    b.alpha = lerp(b.alpha, b.targetAlpha, 0.08);
    b.wobblePhase += dt * 3.2;

    // Gentle attraction toward the center pond band so bubbles naturally raft along `murk`
    const toCenterX = (width * 0.5 - b.x) * 0.015;
    const toCenterY = (height * 0.49 - b.y) * 0.015;
    b.vx = lerp(b.vx, toCenterX + Math.sin(b.wobblePhase) * 6, 0.04);
    b.vy = lerp(b.vy, toCenterY + Math.cos(b.wobblePhase * 0.8) * 5, 0.04);

    // React to worm cursor & fishes
    const actors = [
      { x: worm.headX, y: worm.headY, rad: 34 },
      ...fishList.map((f) => ({ x: f.headX, y: f.headY, rad: 62 })),
    ];
    for (const actor of actors) {
      const dx = b.x - actor.x;
      const dy = b.y - actor.y;
      const dist = Math.hypot(dx, dy);
      if (dist < actor.rad && dist > 1) {
        b.vx += (dx / dist) * 55 * dt;
        b.vy += (dy / dist) * 55 * dt;
      }
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Raft cleanly against `murk` letterform boundaries!
    if (mask) {
      const push = mask.pushOut(b.x, b.y, b.r + 3);
      if (push) {
        b.x += push.nx * 1.8;
        b.y += push.ny * 1.8;
        // Damp velocity perpendicular to letter edge so bubbles settle/raft along the glyph
        const dot = b.vx * push.nx + b.vy * push.ny;
        if (dot < 0) {
          b.vx -= push.nx * dot * 1.2;
          b.vy -= push.ny * dot * 1.2;
        }
      }
    }

    if (b.x < 10) b.vx = Math.abs(b.vx);
    if (b.x > width - 10) b.vx = -Math.abs(b.vx);
    if (b.y < 10) b.vy = Math.abs(b.vy);
    if (b.y > height - 10) b.vy = -Math.abs(b.vy);
  }

  // Splash droplets & pop rings
  for (let i = splashes.length - 1; i >= 0; i--) {
    const sp = splashes[i];
    sp.age += dt;
    if (sp.age >= sp.life) {
      splashes.splice(i, 1);
      continue;
    }
    if (sp.type === 'drop') {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 120 * dt;
    }
  }
}

export function drawSurfaceParticles(ctx, duckweed, bubbles, splashes) {
  // 1. Duckweed
  const duckColors = ['#66ad4d', '#7ec460', '#4f913a'];
  for (const d of duckweed) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = duckColors[d.tone];
    for (let l = 0; l < d.leaves; l++) {
      const a = (l / d.leaves) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(a) * d.size * 0.65,
        Math.sin(a) * d.size * 0.65,
        d.size,
        d.size * 0.72,
        a,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Translucent bubbles rafting against `murk`
  for (const b of bubbles) {
    ctx.save();
    ctx.globalAlpha = b.alpha;
    const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    g.addColorStop(0.75, 'rgba(215, 246, 232, 0.12)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0.62)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(245, 255, 248, 0.7)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Specular pinpoint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.34, b.y - b.r * 0.34, Math.max(0.9, b.r * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 4. Splash rings & droplets
  for (const sp of splashes) {
    const p = sp.age / sp.life;
    ctx.save();
    if (sp.type === 'ring') {
      ctx.strokeStyle = `rgba(240, 252, 246, ${(1 - p) * 0.62})`;
      ctx.lineWidth = Math.max(0.8, (1 - p) * 2.2);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r0 + p * sp.rMax, 0, Math.PI * 2);
      ctx.stroke();
    } else if (sp.type === 'drop') {
      ctx.fillStyle = `rgba(242, 252, 246, ${(1 - p) * 0.85})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r * (1 - p * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
