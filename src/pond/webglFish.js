// Real-time 3D WebGL Goldfish / Koi Renderer
// Renders an articulated 3D mesh with procedural scale normal-mapping, wet specular highlights,
// banking roll, leap pitch, and translucent rayed veil fins.

const FISH_VERT = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec4 aUvType; // x=u, y=v, z=partType (0=body, 1=tail, 2=fin), w=alphaHint

uniform vec2 uResolution;

varying vec3 vNormal;
varying vec4 vUvType;

void main() {
  // Convert pixel space (0..W, 0..H) to NDC (-1..1, 1..-1), preserving Z depth for 3D occlusion
  vec2 ndc = (aPos.xy / uResolution) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  float depth = clamp(-aPos.z / 160.0 + 0.5, 0.01, 0.99);
  gl_Position = vec4(ndc, depth * 2.0 - 1.0, 1.0);
  vNormal = aNormal;
  vUvType = aUvType;
}
`;

const FISH_FRAG = `
precision highp float;

varying vec3 vNormal;
varying vec4 vUvType;

uniform float uAirborne;
uniform float uTime;
uniform float uMouthOpen;
uniform float uVariant;

// Smooth 2D value noise for organic mottled koi markings
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise2(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  float u = vUvType.x;
  float v = vUvType.y; // -1..1 across body/fin width (0 = dorsal spine)
  float part = vUvType.z;
  float alphaHint = vUvType.w;

  vec3 N = normalize(vNormal);
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L = normalize(vec3(-0.32, -0.46, 0.83));
  vec3 H = normalize(L + V);

  if (part < 0.5) {
    // --- BODY SHADING ---
    // Subtle satin scale micro-shimmer (soft, natural aquatic skin — no dot artifacts)
    float scaleMask = smoothstep(0.18, 0.28, u) * smoothstep(1.0, 0.88, u);
    float su = u * 44.0;
    float sv = v * 12.0 + mod(floor(su), 2.0) * 0.5;
    vec2 cell = fract(vec2(su, sv)) - 0.5;
    float scaleArc = smoothstep(0.55, 0.15, length(cell));
    vec3 scaleBump = vec3(-cell.x * 0.09, -cell.y * 0.09, 0.0) * scaleMask;
    N = normalize(N + scaleBump);

    // Three natural koi / goldfish color variants
    float flank = smoothstep(0.16, 0.82, abs(v));
    vec3 dorsalCol = vec3(0.72, 0.36, 0.17);
    vec3 headCol = vec3(0.79, 0.42, 0.20);
    vec3 flankCol = vec3(0.91, 0.80, 0.70);
    vec3 darkCol = vec3(0.22, 0.13, 0.08);
    vec3 lightCol = vec3(0.95, 0.90, 0.84);
    float darkMix = 0.74;
    float lightMix = 0.58;

    if (uVariant > 0.5 && uVariant < 1.5) {
      // Variant 1: Kohaku crimson-tangerine & pearl-white koi
      dorsalCol = vec3(0.86, 0.30, 0.14);
      headCol = vec3(0.90, 0.34, 0.16);
      flankCol = vec3(0.97, 0.93, 0.89);
      darkCol = vec3(0.68, 0.18, 0.09);
      lightCol = vec3(0.98, 0.96, 0.94);
      darkMix = 0.52;
      lightMix = 0.86;
    } else if (uVariant >= 1.5 && uVariant < 2.5) {
      // Variant 2: Golden Yamabuki amber-gold & charcoal koi
      dorsalCol = vec3(0.86, 0.62, 0.18);
      headCol = vec3(0.92, 0.68, 0.22);
      flankCol = vec3(0.96, 0.88, 0.66);
      darkCol = vec3(0.24, 0.18, 0.10);
      lightCol = vec3(0.99, 0.94, 0.78);
      darkMix = 0.48;
      lightMix = 0.64;
    } else if (uVariant >= 2.5 && uVariant < 3.5) {
      // Variant 3: Taisho Sanke pearl-white with coral-red & ink blotches
      dorsalCol = vec3(0.94, 0.89, 0.84);
      headCol = vec3(0.90, 0.38, 0.20);
      flankCol = vec3(0.98, 0.95, 0.91);
      darkCol = vec3(0.16, 0.14, 0.13);
      lightCol = vec3(0.88, 0.34, 0.16);
      darkMix = 0.78;
      lightMix = 0.84;
    } else if (uVariant >= 3.5) {
      // Variant 4: Warm Ochiba russet-amber & champagne koi
      dorsalCol = vec3(0.66, 0.42, 0.24);
      headCol = vec3(0.74, 0.48, 0.26);
      flankCol = vec3(0.89, 0.82, 0.72);
      darkCol = vec3(0.28, 0.20, 0.14);
      lightCol = vec3(0.95, 0.88, 0.78);
      darkMix = 0.62;
      lightMix = 0.54;
    }

    vec3 col = mix(mix(headCol, dorsalCol, smoothstep(0.05, 0.35, u)), flankCol, flank * 0.82);

    // Organic mottled koi patches seeded per variant
    float seedOff = uVariant * 3.7;
    float m1 = fbm(vec2(u * 4.8 + 1.4 + seedOff, v * 2.6 + 0.7));
    float m2 = fbm(vec2(u * 7.5 + 4.8 - seedOff, v * 3.5 - 2.1));
    float darkPatch = smoothstep(0.49, 0.68, m1) * (1.0 - flank * 0.38) * smoothstep(0.06, 0.22, u);
    float pearlPatch = smoothstep(0.52, 0.70, m2) * smoothstep(0.14, 0.48, u);
    col = mix(col, darkCol, darkPatch * darkMix);
    col = mix(col, lightCol, pearlPatch * lightMix);

    // Subtle natural satin scale finish
    col *= mix(0.95, 1.03, scaleArc * 0.5 + 0.5 * (1.0 - scaleMask));

    // Curved gill operculum crease around u = 0.205
    float gillU = 0.205 - 0.032 * (1.0 - v * v);
    float gill = exp(-pow((u - gillU) / 0.008, 2.0)) * smoothstep(0.16, 0.45, abs(v)) * smoothstep(0.92, 0.65, abs(v));
    col = mix(col, vec3(0.30, 0.14, 0.08), gill * 0.48);

    // Mouth cavity darkening at very tip when gulping/feeding
    float mouthZone = smoothstep(0.045, 0.0, u) * smoothstep(0.45, 0.0, abs(v));
    col = mix(col, vec3(0.22, 0.09, 0.05), mouthZone * uMouthOpen * 0.85);

    // Glossy 3D eyes around u = 0.085, abs(v) = 0.56
    float eyeDistL = length(vec2((u - 0.085) * 2.4, (abs(v) - 0.56) * 0.62));
    if (eyeDistL < 0.042) {
      float iris = smoothstep(0.042, 0.030, eyeDistL);
      float pupil = smoothstep(0.026, 0.016, eyeDistL);
      col = mix(col, vec3(0.78, 0.58, 0.34), iris);
      col = mix(col, vec3(0.05, 0.04, 0.04), pupil);
      float glint = smoothstep(0.010, 0.003, length(vec2((u - 0.079) * 2.4, (abs(v) - 0.53) * 0.62)));
      col = mix(col, vec3(1.0), glint * 0.92);
    }

    // Soft wrap diffuse + delicate wet sheen
    float NdotL = dot(N, L);
    float wrapDiff = clamp((NdotL + 0.65) / 1.65, 0.0, 1.0);
    float spec = pow(max(dot(N, H), 0.0), mix(36.0, 56.0, uAirborne));
    float fresnel = pow(1.0 - max(N.z, 0.0), 3.2);

    vec3 lit = col * (0.62 + 0.44 * wrapDiff);
    lit += vec3(1.0, 0.95, 0.88) * spec * mix(0.28, 0.68, uAirborne);
    lit += vec3(0.88, 0.94, 0.90) * fresnel * 0.16;

    // Gentle clear-water tint when submerged
    if (uAirborne < 0.5) {
      lit = mix(lit, lit * vec3(0.88, 0.98, 0.92), 0.18);
    }

    gl_FragColor = vec4(lit, 1.0);
  } else {
    // --- TRANSLUCENT VEIL TAIL & FINS (premultiplied alpha output) ---
    float rayFreq = part < 1.5 ? 64.0 : 42.0;
    float ray = 0.5 + 0.5 * sin(v * rayFreq);
    float baseFade = smoothstep(1.0, 0.0, u);
    vec3 rootCol = vec3(0.80, 0.44, 0.24);
    vec3 tipCol = vec3(0.96, 0.90, 0.84);
    vec3 finCol = mix(tipCol, rootCol, pow(baseFade, 1.25));
    finCol *= 0.90 + 0.14 * ray;

    float NdotL = abs(dot(N, L));
    float spec = pow(max(abs(dot(N, H)), 0.0), 24.0);
    finCol = finCol * (0.76 + 0.28 * NdotL) + vec3(1.0, 0.97, 0.94) * spec * 0.22;

    if (uAirborne < 0.5) {
      finCol = mix(finCol, finCol * vec3(0.90, 0.98, 0.93), 0.14);
    }

    float alpha = clamp(alphaHint * (0.76 + 0.24 * ray), 0.0, 0.92);
    gl_FragColor = vec4(finCol * alpha, alpha);
  }
}
`;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function koiBodyRx(u) {
  if (u < 0.09) {
    return 0.24 + 0.44 * Math.sin((u / 0.09) * Math.PI * 0.5);
  }
  if (u < 0.34) {
    return lerp(0.68, 1.0, Math.sin(((u - 0.09) / 0.25) * Math.PI * 0.5));
  }
  return lerp(1.0, 0.10, Math.pow((u - 0.34) / 0.66, 1.35));
}

function koiBodyRz(u) {
  if (u < 0.08) {
    return 0.18 + 0.56 * Math.sin((u / 0.08) * Math.PI * 0.5);
  }
  if (u < 0.30) {
    return lerp(0.74, 1.12, Math.sin(((u - 0.08) / 0.22) * Math.PI * 0.5));
  }
  return lerp(1.12, 0.16, Math.pow((u - 0.30) / 0.70, 1.15));
}

function sampleSpineSmooth(nodes, t) {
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

  const len = Math.hypot(dx, dy) || 1;
  // Forward vector points from tail toward nose (-dx, -dy)
  const fx = -dx / len;
  const fy = -dy / len;
  // Right-side normal vector
  const nx = -fy;
  const ny = fx;

  return { x, y, fx, fy, nx, ny };
}

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s));
  }
  return s;
}

export class WebGLFishRenderer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1280;
    this.canvas.height = 720;
    this.gl =
      this.canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }) ||
      this.canvas.getContext('experimental-webgl');

    if (!this.gl) {
      this.supported = false;
      return;
    }
    this.supported = true;
    const gl = this.gl;

    const prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, FISH_VERT));
    gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, FISH_FRAG));
    gl.linkProgram(prog);
    this.prog = prog;

    this.locPos = gl.getAttribLocation(prog, 'aPos');
    this.locNorm = gl.getAttribLocation(prog, 'aNormal');
    this.locUv = gl.getAttribLocation(prog, 'aUvType');
    this.locRes = gl.getUniformLocation(prog, 'uResolution');
    this.locAir = gl.getUniformLocation(prog, 'uAirborne');
    this.locTime = gl.getUniformLocation(prog, 'uTime');
    this.locMouth = gl.getUniformLocation(prog, 'uMouthOpen');
    this.locVariant = gl.getUniformLocation(prog, 'uVariant');

    // Preallocate buffers (max 3000 vertices, 10 floats per vertex)
    this.strideFloats = 10;
    this.vboData = new Float32Array(3000 * this.strideFloats);
    this.bodyIdxData = new Uint16Array(6000);
    this.finIdxData = new Uint16Array(6000);

    this.vbo = gl.createBuffer();
    this.bodyIbo = gl.createBuffer();
    this.finIbo = gl.createBuffer();
  }

  resize(width, height) {
    if (!this.supported) return;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = Math.max(1, width);
      this.canvas.height = Math.max(1, height);
    }
  }

  render(
    width,
    height,
    renderSpine,
    tailSpine,
    swimPhase,
    turnRate,
    leapHeight,
    leapPitch,
    mouthOpen,
    airborne,
    timeSec,
    sizeScale = 1.0,
    colorVariant = 0
  ) {
    if (!this.supported) return null;
    this.resize(width, height);
    const gl = this.gl;

    let vCount = 0;
    let bodyIdxCount = 0;
    let finIdxCount = 0;
    const V = this.vboData;

    const pushVertex = (x, y, z, nx, ny, nz, u, v, part, alphaHint) => {
      const o = vCount * 10;
      V[o] = x;
      V[o + 1] = y;
      V[o + 2] = z;
      V[o + 3] = nx;
      V[o + 4] = ny;
      V[o + 5] = nz;
      V[o + 6] = u;
      V[o + 7] = v;
      V[o + 8] = part;
      V[o + 9] = alphaHint;
      return vCount++;
    };

    const scale = (1 + leapHeight * 0.48) * sizeScale;
    const maxRx = 23.0 * scale;
    const maxRz = 24.5 * scale;
    const rollBase = clamp(-turnRate * 7.5, -0.58, 0.58);

    // ------------------------------------------------------------------
    // 1. 3D Body Mesh (34 rings x 18 radial vertices)
    // ------------------------------------------------------------------
    const rings = 34;
    const radial = 18;
    const bodyBaseV = vCount;

    for (let r = 0; r <= rings; r++) {
      const u = r / rings;
      const pose = sampleSpineSmooth(renderSpine, u);
      const rx = koiBodyRx(u) * maxRx;
      const rz = koiBodyRz(u) * maxRz;
      // Pitch along body during leap
      const zCenter = (0.5 - u) * 44 * leapPitch;
      const roll = rollBase * Math.sin(u * Math.PI);
      const cosR = Math.cos(roll);
      const sinR = Math.sin(roll);

      for (let s = 0; s <= radial; s++) {
        // Upper hemisphere + flanks (theta from -0.65*PI to +0.65*PI covers full visible 3D dorsal & sides)
        const frac = s / radial;
        const theta = lerp(-Math.PI * 0.72, Math.PI * 0.72, frac);
        const localSide = Math.sin(theta) * rx;
        const localUp = Math.cos(theta) * rz;

        // Apply roll around spine forward axis
        const rolledSide = localSide * cosR - localUp * sinR;
        const rolledUp = localSide * sinR + localUp * cosR;

        const wx = pose.x + pose.nx * rolledSide;
        const wy = pose.y + pose.ny * rolledSide;
        const wz = zCenter + rolledUp;

        // Analytical 3D normal
        const nLocalSide = Math.sin(theta) / Math.max(0.1, rx);
        const nLocalUp = Math.cos(theta) / Math.max(0.1, rz);
        const nRolledSide = nLocalSide * cosR - nLocalUp * sinR;
        const nRolledUp = nLocalSide * sinR + nLocalUp * cosR;
        let nx = pose.nx * nRolledSide;
        let ny = pose.ny * nRolledSide;
        let nz = nRolledUp;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;

        const vCoord = lerp(-1.0, 1.0, frac);
        pushVertex(wx, wy, wz, nx, ny, nz, u, vCoord, 0.0, 1.0);
      }
    }

    const rowStride = radial + 1;
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < radial; s++) {
        const a = bodyBaseV + r * rowStride + s;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        this.bodyIdxData[bodyIdxCount++] = a;
        this.bodyIdxData[bodyIdxCount++] = c;
        this.bodyIdxData[bodyIdxCount++] = b;
        this.bodyIdxData[bodyIdxCount++] = b;
        this.bodyIdxData[bodyIdxCount++] = c;
        this.bodyIdxData[bodyIdxCount++] = d;
      }
    }

    // ------------------------------------------------------------------
    // 2. Flowing Forked 3D Veil Tail (12 x 14 grid)
    // ------------------------------------------------------------------
    const tRows = 12;
    const tCols = 14;
    const tailBaseV = vCount;
    const tailRoll = rollBase * 0.45;

    for (let r = 0; r <= tRows; r++) {
      const u = r / tRows;
      const pose = sampleSpineSmooth(tailSpine, u);
      const halfSpan = lerp(5.5, 45.0, Math.pow(u, 0.65)) * scale;
      // Fork notch pulls tip inward near centerline
      const zDrop = -u * 8 * scale;

      for (let c = 0; c <= tCols; c++) {
        const vNorm = lerp(-1, 1, c / tCols);
        const forkRetract = u > 0.26 ? Math.exp(-Math.pow(vNorm * 2.0, 2)) * (u - 0.26) * 34 * scale : 0;
        const lat = vNorm * halfSpan;
        const flutterZ = Math.sin(swimPhase - u * 4.2 + vNorm * 1.4) * (3.5 * u) * scale;

        const wx = pose.x + pose.nx * lat - pose.fx * forkRetract;
        const wy = pose.y + pose.ny * lat - pose.fy * forkRetract;
        const wz = zDrop + flutterZ + vNorm * tailRoll * 14;

        const edgeFade = (1 - Math.pow(u, 1.15)) * (1 - 0.14 * Math.pow(Math.abs(vNorm), 3));
        const alpha = clamp(lerp(0.95, 0.36, u) * (0.58 + 0.42 * edgeFade), 0.22, 0.95);
        pushVertex(wx, wy, wz, pose.nx * 0.25, pose.ny * 0.25, 0.96, u, vNorm, 1.0, alpha);
      }
    }

    const tStride = tCols + 1;
    for (let r = 0; r < tRows; r++) {
      for (let c = 0; c < tCols; c++) {
        const a = tailBaseV + r * tStride + c;
        const b = a + 1;
        const d = a + tStride;
        const e = d + 1;
        this.finIdxData[finIdxCount++] = a;
        this.finIdxData[finIdxCount++] = d;
        this.finIdxData[finIdxCount++] = b;
        this.finIdxData[finIdxCount++] = b;
        this.finIdxData[finIdxCount++] = d;
        this.finIdxData[finIdxCount++] = e;
      }
    }

    // ------------------------------------------------------------------
    // 3. Pectoral & Pelvic Translucent Fins
    // ------------------------------------------------------------------
    const addSideFin = (uAnchor, finLen, finWidth, sweepAngle, flapPhase) => {
      const pose = sampleSpineSmooth(renderSpine, uAnchor);
      const rx = koiBodyRx(uAnchor) * maxRx * 0.86;
      const rows = 8;
      const cols = 6;

      for (const side of [-1, 1]) {
        const baseV = vCount;
        const flap = Math.sin(flapPhase + side * 0.35) * 0.14 + turnRate * side * 1.1;
        const ang = Math.atan2(pose.fy, pose.fx) + side * (sweepAngle + flap);
        const dirX = Math.cos(ang);
        const dirY = Math.sin(ang);
        const perpX = -dirY * side;
        const perpY = dirX * side;

        const rootX = pose.x + pose.nx * side * rx;
        const rootY = pose.y + pose.ny * side * rx;

        for (let r = 0; r <= rows; r++) {
          const u = r / rows;
          const chord = lerp(finWidth * 0.35, finWidth, Math.sin(u * Math.PI * 0.65));
          const span = u * finLen * scale;
          const zWave = -3.0 * scale + Math.sin(swimPhase + u * 2.2) * 2.4 * u * scale;

          for (let c = 0; c <= cols; c++) {
            const vNorm = lerp(-0.5, 0.5, c / cols);
            const wx = rootX + dirX * span + perpX * vNorm * chord * scale;
            const wy = rootY + dirY * span + perpY * vNorm * chord * scale;
            const alpha = clamp(lerp(0.86, 0.24, Math.pow(u, 1.05)) * (1 - Math.pow(Math.abs(vNorm) * 1.7, 2) * 0.45), 0.14, 0.88);
            pushVertex(wx, wy, zWave, 0, 0, 1, u, vNorm * 2.0, 2.0, alpha);
          }
        }

        const stride = cols + 1;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const a = baseV + r * stride + c;
            const b = a + 1;
            const d = a + stride;
            const e = d + 1;
            this.finIdxData[finIdxCount++] = a;
            this.finIdxData[finIdxCount++] = d;
            this.finIdxData[finIdxCount++] = b;
            this.finIdxData[finIdxCount++] = b;
            this.finIdxData[finIdxCount++] = d;
            this.finIdxData[finIdxCount++] = e;
          }
        }
      }
    };

    addSideFin(0.24, 46, 34, 1.72, swimPhase * 0.85);
    addSideFin(0.55, 24, 18, 2.12, swimPhase * 0.85 - 1.2);

    // ------------------------------------------------------------------
    // 4. Translucent Dorsal Fin Crest along Back
    // ------------------------------------------------------------------
    const dRows = 12;
    const dCols = 3;
    const dBaseV = vCount;
    for (let r = 0; r <= dRows; r++) {
      const uFrac = r / dRows;
      const u = lerp(0.28, 0.66, uFrac);
      const pose = sampleSpineSmooth(renderSpine, u);
      const rz = koiBodyRz(u) * maxRz;
      const roll = rollBase * Math.sin(u * Math.PI);
      const finH = Math.sin(uFrac * Math.PI) * 14 * scale;

      for (let c = 0; c <= dCols; c++) {
        const hFrac = c / dCols;
        const sway = Math.sin(swimPhase - u * 4.8) * (3.5 * hFrac) * scale + Math.sin(roll) * (rz + hFrac * finH);
        const wx = pose.x + pose.nx * sway;
        const wy = pose.y + pose.ny * sway;
        const wz = rz * Math.cos(roll) + hFrac * finH;
        const alpha = lerp(0.75, 0.18, hFrac) * Math.sin(uFrac * Math.PI * 0.92 + 0.12);
        pushVertex(wx, wy, wz, pose.nx * 0.8, pose.ny * 0.8, 0.6, hFrac, uFrac * 2 - 1, 2.0, clamp(alpha, 0.05, 0.78));
      }
    }
    for (let r = 0; r < dRows; r++) {
      for (let c = 0; c < dCols; c++) {
        const a = dBaseV + r * (dCols + 1) + c;
        const b = a + 1;
        const d = a + (dCols + 1);
        const e = d + 1;
        this.finIdxData[finIdxCount++] = a;
        this.finIdxData[finIdxCount++] = d;
        this.finIdxData[finIdxCount++] = b;
        this.finIdxData[finIdxCount++] = b;
        this.finIdxData[finIdxCount++] = d;
        this.finIdxData[finIdxCount++] = e;
      }
    }

    // ------------------------------------------------------------------
    // Upload & Draw
    // ------------------------------------------------------------------
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.prog);
    gl.uniform2f(this.locRes, width, height);
    gl.uniform1f(this.locAir, airborne ? 1.0 : 0.0);
    gl.uniform1f(this.locTime, timeSec);
    gl.uniform1f(this.locMouth, mouthOpen || 0.0);
    gl.uniform1f(this.locVariant, colorVariant || 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.vboData.subarray(0, vCount * 10), gl.DYNAMIC_DRAW);

    const B = 4;
    gl.enableVertexAttribArray(this.locPos);
    gl.vertexAttribPointer(this.locPos, 3, gl.FLOAT, false, 10 * B, 0);
    gl.enableVertexAttribArray(this.locNorm);
    gl.vertexAttribPointer(this.locNorm, 3, gl.FLOAT, false, 10 * B, 3 * B);
    gl.enableVertexAttribArray(this.locUv);
    gl.vertexAttribPointer(this.locUv, 4, gl.FLOAT, false, 10 * B, 6 * B);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Draw opaque 3D body first with depth write
    gl.depthMask(true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bodyIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.bodyIdxData.subarray(0, bodyIdxCount), gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, bodyIdxCount, gl.UNSIGNED_SHORT, 0);

    // Draw translucent veil fins & tail with depth test on, depth write off
    gl.depthMask(false);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.finIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.finIdxData.subarray(0, finIdxCount), gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, finIdxCount, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(true);

    return this.canvas;
  }
}
