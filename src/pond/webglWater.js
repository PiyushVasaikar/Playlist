// WebGL 2D Shallow-Water Wave Equation Simulation + Refraction & Specular Composite
// Uses 16-bit packed RG/BA in RGBA8 with NEAREST sim sampling + manual bilinear display normals
// for universal GPU compatibility without float-FBO extension failures.

const QUAD_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const PACK_HELPERS = `
float decode16(vec2 rg) {
  return (rg.x + rg.y / 255.0) * 2.0 - 1.0;
}

vec2 encode16(float h) {
  float v = clamp((h + 1.0) * 0.5, 0.0, 1.0) * 255.0;
  float hi = floor(v) / 255.0;
  float lo = fract(v);
  return vec2(hi, lo);
}
`;

const STEP_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uDamping;
${PACK_HELPERS}

void main() {
  vec4 center = texture2D(uState, vUv);
  float curr = decode16(center.rg);
  float prev = decode16(center.ba);

  float left  = decode16(texture2D(uState, vUv - vec2(uTexel.x, 0.0)).rg);
  float right = decode16(texture2D(uState, vUv + vec2(uTexel.x, 0.0)).rg);
  float up    = decode16(texture2D(uState, vUv + vec2(0.0, uTexel.y)).rg);
  float down  = decode16(texture2D(uState, vUv - vec2(0.0, uTexel.y)).rg);

  // Diagonal taps for rounder isotropic circular waves
  float ul = decode16(texture2D(uState, vUv + vec2(-uTexel.x, uTexel.y)).rg);
  float ur = decode16(texture2D(uState, vUv + vec2( uTexel.x, uTexel.y)).rg);
  float dl = decode16(texture2D(uState, vUv + vec2(-uTexel.x,-uTexel.y)).rg);
  float dr = decode16(texture2D(uState, vUv + vec2( uTexel.x,-uTexel.y)).rg);

  float avg = (left + right + up + down) * 0.2 + (ul + ur + dl + dr) * 0.05;
  // Calm, smooth wave speed (c2 = 0.26) with clean dissipation so rings never pile up
  float c2 = 0.26;
  float next = (curr + (curr - prev) * uDamping + c2 * (avg - curr));
  next = clamp(next, -0.45, 0.45);

  // Soft boundary absorption to prevent harsh edge reflections
  float edgeX = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x);
  float edgeY = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
  next *= mix(0.88, 1.0, edgeX * edgeY);

  gl_FragColor = vec4(encode16(next), center.rg);
}
`;

const DROP_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uState;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uStrength;
uniform float uAspect;
${PACK_HELPERS}

void main() {
  vec4 info = texture2D(uState, vUv);
  float curr = decode16(info.rg);

  vec2 d = vUv - uCenter;
  d.x *= uAspect;
  float dist = length(d);
  float drop = max(0.0, 1.0 - dist / uRadius);
  drop = 0.5 - cos(drop * 3.14159265) * 0.5;
  curr += drop * uStrength;

  gl_FragColor = vec4(encode16(curr), info.ba);
}
`;

const COMPOSITE_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uState;
uniform sampler2D uUnderwater;
uniform vec2 uTexel;
uniform float uTime;
${PACK_HELPERS}

float sampleHeight(vec2 uv) {
  vec2 texCoord = uv / uTexel - 0.5;
  vec2 f = fract(texCoord);
  vec2 base = (floor(texCoord) + 0.5) * uTexel;

  float h00 = decode16(texture2D(uState, base).rg);
  float h10 = decode16(texture2D(uState, base + vec2(uTexel.x, 0.0)).rg);
  float h01 = decode16(texture2D(uState, base + vec2(0.0, uTexel.y)).rg);
  float h11 = decode16(texture2D(uState, base + vec2(uTexel.x, uTexel.y)).rg);

  return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
}

void main() {
  // Subtle ambient micro-breeze wave on top of interactive ripples
  float hC = sampleHeight(vUv);
  float hL = sampleHeight(vUv - vec2(uTexel.x * 1.2, 0.0));
  float hR = sampleHeight(vUv + vec2(uTexel.x * 1.2, 0.0));
  float hD = sampleHeight(vUv - vec2(0.0, uTexel.y * 1.2));
  float hU = sampleHeight(vUv + vec2(0.0, uTexel.y * 1.2));

  // Slow rolling pond surface breeze + clean sunlit water flashing
  float slowT = uTime * 0.22;
  float breezeX = sin(vUv.x * 18.0 + slowT) * cos(vUv.y * 13.0 - slowT * 0.7) * 0.0014;
  float breezeY = cos(vUv.y * 16.0 + slowT * 0.85) * sin(vUv.x * 12.0 + slowT * 0.6) * 0.0014;

  // Clamp wave slope so refraction bends the fish gently without ever tearing it
  vec2 waveSlope = clamp(vec2(hL - hR, hD - hU) * 10.5, vec2(-0.36), vec2(0.36));
  vec2 slope = waveSlope + vec2(breezeX, breezeY) * 4.5;
  vec3 normal = normalize(vec3(slope.x, slope.y, 0.22));

  // Gentle liquid refraction (keeps fish whole and realistic!)
  vec2 refractUv = clamp(vUv + normal.xy * 0.011, 0.001, 0.999);
  vec2 disp = normal.xy * 0.0010;

  float r = texture2D(uUnderwater, clamp(refractUv + disp, 0.001, 0.999)).r;
  float g = texture2D(uUnderwater, refractUv).g;
  float b = texture2D(uUnderwater, clamp(refractUv - disp, 0.001, 0.999)).b;
  vec3 color = vec3(r, g, b);

  // Specular highlights along ripple crests (crisp water flashing)
  vec3 light1 = normalize(vec3(-0.32, 0.48, 0.78));
  vec3 light2 = normalize(vec3(0.42, -0.22, 0.84));
  float spec1 = pow(max(dot(normal, light1), 0.0), 36.0);
  float spec2 = pow(max(dot(normal, light2), 0.0), 52.0);
  float softSheen = pow(max(dot(normal, light1), 0.0), 10.0) * 0.045;

  // Caustic convergence lift on wave crests
  float laplacian = (hL + hR + hD + hU - 4.0 * hC);
  color += vec3(0.14, 0.24, 0.18) * clamp(-laplacian * 8.0, 0.0, 0.30);

  // Specular glint tint (clean pale mint-white flashing rings on ripples)
  color += vec3(0.88, 0.97, 0.92) * (spec1 * 0.56 + spec2 * 0.30 + softSheen);

  // Gentle depth vignette around the pond perimeter
  vec2 vig = vUv - 0.5;
  float edgeDark = smoothstep(0.28, 0.84, length(vig * vec2(1.08, 1.0)));
  color = mix(color, color * vec3(0.74, 0.83, 0.78), edgeDark * 0.52);

  gl_FragColor = vec4(color, 1.0);
}
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${info}`);
  }
  return shader;
}

function createProgram(gl, vertSrc, fragSrc) {
  const prog = gl.createProgram();
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`Program link error: ${gl.getProgramInfoLog(prog)}`);
  }
  return prog;
}

export class WebGLWaterSurface {
  constructor(canvas, simWidth = 320, simHeight = 180) {
    this.canvas = canvas;
    this.simWidth = simWidth;
    this.simHeight = simHeight;
    this.gl =
      canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }) ||
      canvas.getContext('experimental-webgl');

    if (!this.gl) {
      this.supported = false;
      return;
    }
    this.supported = true;
    const gl = this.gl;

    // Fullscreen quad
    this.quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    this.stepProg = createProgram(gl, QUAD_VERT, STEP_FRAG);
    this.dropProg = createProgram(gl, QUAD_VERT, DROP_FRAG);
    this.compProg = createProgram(gl, QUAD_VERT, COMPOSITE_FRAG);

    this.fbos = [this.createSimTarget(), this.createSimTarget()];
    this.currIdx = 0;

    // Underwater texture
    this.underwaterTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.underwaterTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  createSimTarget() {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const data = new Uint8Array(this.simWidth * this.simHeight * 4);
    // Neutral 0.0 height encodes to (0.5 -> hi=127, lo=128)
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 127;
      data[i + 1] = 128;
      data[i + 2] = 127;
      data[i + 3] = 128;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.simWidth, this.simHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fbo };
  }

  bindQuad(prog) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  addDrop(normX, normY, radius = 0.025, strength = 0.08) {
    if (!this.supported) return;
    const gl = this.gl;
    const src = this.fbos[this.currIdx];
    const dst = this.fbos[1 - this.currIdx];

    gl.viewport(0, 0, this.simWidth, this.simHeight);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.useProgram(this.dropProg);
    this.bindQuad(this.dropProg);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(gl.getUniformLocation(this.dropProg, 'uState'), 0);
    gl.uniform2f(gl.getUniformLocation(this.dropProg, 'uCenter'), normX, 1.0 - normY);
    gl.uniform1f(gl.getUniformLocation(this.dropProg, 'uRadius'), radius);
    gl.uniform1f(gl.getUniformLocation(this.dropProg, 'uStrength'), strength);
    gl.uniform1f(gl.getUniformLocation(this.dropProg, 'uAspect'), this.canvas.width / Math.max(1, this.canvas.height));

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.currIdx = 1 - this.currIdx;
  }

  step(damping = 0.986) {
    if (!this.supported) return;
    const gl = this.gl;
    const src = this.fbos[this.currIdx];
    const dst = this.fbos[1 - this.currIdx];

    gl.viewport(0, 0, this.simWidth, this.simHeight);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.useProgram(this.stepProg);
    this.bindQuad(this.stepProg);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(gl.getUniformLocation(this.stepProg, 'uState'), 0);
    gl.uniform2f(gl.getUniformLocation(this.stepProg, 'uTexel'), 1 / this.simWidth, 1 / this.simHeight);
    gl.uniform1f(gl.getUniformLocation(this.stepProg, 'uDamping'), damping);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.currIdx = 1 - this.currIdx;
  }

  render(underwaterCanvas, timeSec) {
    if (!this.supported) return;
    const gl = this.gl;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    // Upload latest underwater canvas frame
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.underwaterTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, underwaterCanvas);

    gl.useProgram(this.compProg);
    this.bindQuad(this.compProg);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fbos[this.currIdx].tex);
    gl.uniform1i(gl.getUniformLocation(this.compProg, 'uState'), 0);
    gl.uniform1i(gl.getUniformLocation(this.compProg, 'uUnderwater'), 1);
    gl.uniform2f(gl.getUniformLocation(this.compProg, 'uTexel'), 1 / this.simWidth, 1 / this.simHeight);
    gl.uniform1f(gl.getUniformLocation(this.compProg, 'uTime'), timeSec);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
