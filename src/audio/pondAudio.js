// Procedural Web Audio API soundscape & pond SFX engine for Pond radio

export const POND_TRACKS = [
  {
    id: 'bollywood-mashup',
    title: 'Bollywood Mashup',
    subtitle: 'Original Bollywood mashup mix',
    src: (typeof window !== 'undefined' && window.__MURK_BOLLYWOOD_AUDIO__) || '/audio/bollywood-mashup.mp3',
  },
  {
    id: 'bollywood-hits',
    title: 'Bollywood Hits Mix',
    subtitle: 'Non-stop Bollywood mashup',
    src: 'https://archive.org/download/mashup-hits_202202/Mashup%20Hits.mp3',
  },
  {
    id: 'light-rain',
    title: 'Light rain',
    subtitle: 'Soft drizzle across floating pads',
  },
  {
    id: 'morning-frogs',
    title: 'Morning frogs',
    subtitle: 'Chorus along the shallow reeds',
  },
  {
    id: 'reed-wind',
    title: 'Reed wind',
    subtitle: 'Warm breeze over green water',
  },
  {
    id: 'deep-murk',
    title: 'Deep murk',
    subtitle: 'Submerged currents & slow bubbles',
  },
];

class PondAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.trackGain = null;
    this.isPlaying = false;
    this._loop = true;
    this.currentTrackIndex = 0;
    this.activeNodes = [];
    this.timers = [];
    this.noiseBuffer = null;
    this.onTrackEnded = null;
    this.audioEl = null;
    this.customUrl = null;
    this.customTitle = null;
  }

  get loop() {
    return this._loop;
  }

  set loop(val) {
    this._loop = Boolean(val);
    if (this.audioEl) {
      this.audioEl.loop = this._loop;
    }
  }

  ensureAudioElement() {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      this.audioEl.volume = 0.78;
      this.audioEl.loop = this._loop;
      this.audioEl.addEventListener('ended', () => {
        if (!this._loop) {
          this.isPlaying = false;
          this.onTrackEnded?.();
        }
      });
    }
    return this.audioEl;
  }

  loadCustomFile(file) {
    if (!file) return null;
    if (this.customUrl) {
      URL.revokeObjectURL(this.customUrl);
    }
    this.customUrl = URL.createObjectURL(file);
    this.customTitle = file.name.replace(/\.[^/.]+$/, '').slice(0, 26);
    this.clearTrackNodes();
    const audio = this.ensureAudioElement();
    audio.src = this.customUrl;
    audio.loop = this._loop;
    audio.play().catch(() => {});
    this.isPlaying = true;
    return this.customTitle;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.65;
      this.masterGain.connect(this.ctx.destination);

      this.trackGain = this.ctx.createGain();
      this.trackGain.gain.value = 0.0;
      this.trackGain.connect(this.masterGain);

      this.noiseBuffer = this.createPinkNoiseBuffer(4);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  createPinkNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  clearTrackNodes() {
    this.timers.forEach((id) => clearInterval(id));
    this.timers = [];
    this.activeNodes.forEach((node) => {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    });
    this.activeNodes = [];
  }

  startTrack(index) {
    this.ensureContext();
    this.clearTrackNodes();
    this.currentTrackIndex = ((index % POND_TRACKS.length) + POND_TRACKS.length) % POND_TRACKS.length;
    const track = POND_TRACKS[this.currentTrackIndex];
    this.customTitle = null;

    if (track.src) {
      // Real MP3 playback via HTMLAudioElement
      const audio = this.ensureAudioElement();
      if (audio.src !== new URL(track.src, window.location.href).href) {
        audio.src = track.src;
      }
      audio.loop = this._loop;
      audio.play().catch(() => {});
      this.isPlaying = true;
      return;
    }

    // Pause HTML5 audio if switching to a Web Audio nature track
    if (this.audioEl) {
      this.audioEl.pause();
    }

    const now = this.ctx.currentTime;
    this.trackGain.gain.cancelScheduledValues(now);
    this.trackGain.gain.setValueAtTime(Math.max(0.001, this.trackGain.gain.value), now);
    this.trackGain.gain.linearRampToValueAtTime(0.42, now + 0.8);

    this.isPlaying = true;

    if (track.id === 'light-rain') {
      this.buildRainLayer();
    } else if (track.id === 'morning-frogs') {
      this.buildFrogsLayer();
    } else if (track.id === 'reed-wind') {
      this.buildWindLayer();
    } else {
      this.buildDeepMurkLayer();
    }
  }

  buildBollywoodMashupLayer() {
    // Stereo delay bus for lush Bollywood acoustic/lofi ambience
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.3125;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.34;
    const delayLp = this.ctx.createBiquadFilter();
    delayLp.type = 'lowpass';
    delayLp.frequency.value = 2100;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.38;

    delay.connect(delayLp);
    delayLp.connect(fb);
    fb.connect(delay);
    delayLp.connect(wetGain);
    wetGain.connect(this.trackGain);

    // Subtle warm monsoon rain bed beneath the mashup
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    const rainLp = this.ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 1100;
    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0.14;
    rainSrc.connect(rainLp);
    rainLp.connect(rainGain);
    rainGain.connect(this.trackGain);
    rainSrc.start();

    this.activeNodes.push(delay, fb, delayLp, wetGain, rainSrc, rainLp, rainGain);

    const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

    // 8-bar Bollywood mashup progression (2 contrasting 4-bar sections: Dm -> Bb -> Gm -> A7, then F -> C -> Bb -> A7)
    const chords = [
      [50, 57, 60, 65, 69], // Dm9
      [46, 53, 57, 62, 65], // Bbmaj7
      [43, 50, 55, 58, 62], // Gm7
      [45, 52, 57, 61, 64], // A7
      [53, 57, 60, 65, 69], // Fmaj7
      [48, 55, 60, 64, 67], // C
      [46, 53, 57, 62, 65], // Bbmaj7
      [45, 52, 57, 61, 64], // A7
    ];

    // Expressive Bollywood melody phrases in 16-step bars (0 = rest, positive = MIDI note)
    const melodyBars = [
      [69, 0, 72, 74, 72, 0, 69, 67, 65, 0, 67, 69, 65, 0, 0, 0],
      [65, 0, 69, 70, 69, 0, 65, 64, 62, 0, 64, 65, 69, 0, 0, 0],
      [67, 0, 70, 72, 74, 0, 72, 70, 69, 0, 67, 65, 67, 0, 0, 0],
      [69, 0, 67, 65, 64, 0, 65, 67, 64, 0, 61, 62, 64, 0, 0, 0],
      // Mashup Section B (soaring romantic chorus)
      [74, 0, 76, 77, 76, 0, 74, 72, 74, 0, 72, 69, 65, 0, 0, 0],
      [72, 0, 74, 76, 74, 0, 72, 69, 67, 0, 69, 72, 74, 0, 0, 0],
      [70, 0, 72, 74, 72, 0, 70, 69, 67, 0, 69, 70, 69, 0, 0, 0],
      [69, 0, 67, 65, 64, 0, 67, 69, 64, 0, 0, 0, 62, 0, 0, 0],
    ];

    const playChord = (notes, startTime, dur) => {
      notes.forEach((m, idx) => {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(m), startTime);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(950, startTime);
        const vol = idx === 0 ? 0.14 : 0.055;
        g.gain.setValueAtTime(0.0001, startTime);
        g.gain.linearRampToValueAtTime(vol, startTime + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.trackGain);
        osc.start(startTime);
        osc.stop(startTime + dur + 0.05);
      });
    };

    const playLeadPluck = (midi, prevMidi, startTime, dur) => {
      const freq = midiToFreq(midi);
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sawtooth';
      // Subtle Indian meend pitch slide from previous note
      const startFreq = prevMidi ? lerpFreq(midiToFreq(prevMidi), freq, 0.72) : freq;
      osc1.frequency.setValueAtTime(startFreq, startTime);
      osc1.frequency.exponentialRampToValueAtTime(freq, startTime + 0.055);
      osc2.frequency.setValueAtTime(startFreq * 2, startTime);
      osc2.frequency.exponentialRampToValueAtTime(freq * 2, startTime + 0.055);

      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(2400, startTime);
      bp.frequency.exponentialRampToValueAtTime(750, startTime + dur);

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(0.14, startTime + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      const subG = this.ctx.createGain();
      subG.gain.value = 0.18;
      osc2.connect(subG);
      osc1.connect(bp);
      subG.connect(bp);
      bp.connect(g);
      g.connect(this.trackGain);
      g.connect(delay);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.04);
      osc2.stop(startTime + dur + 0.04);
    };

    const lerpFreq = (a, b, t) => a + (b - a) * t;

    const playTablaBayan = (startTime, accent = 1.0) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(142, startTime);
      osc.frequency.exponentialRampToValueAtTime(56, startTime + 0.14);
      g.gain.setValueAtTime(0.24 * accent, startTime);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);
      osc.connect(g);
      g.connect(this.trackGain);
      osc.start(startTime);
      osc.stop(startTime + 0.26);
    };

    const playTablaDayan = (startTime, pitch = 330, accent = 1.0) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch * 1.15, startTime);
      osc.frequency.exponentialRampToValueAtTime(pitch, startTime + 0.035);
      g.gain.setValueAtTime(0.12 * accent, startTime);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.11);
      osc.connect(g);
      g.connect(this.trackGain);
      osc.start(startTime);
      osc.stop(startTime + 0.13);
    };

    const playShaker = (startTime, accent = 1.0) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.045 * accent, startTime);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.045);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.trackGain);
      src.start(startTime, Math.random() * 1.5, 0.06);
    };

    const stepSec = 0.15625; // 96 BPM 16th note
    let stepIndex = 0;
    let lastNote = 69;

    const triggerStep = () => {
      if (!this.isPlaying || !this.ctx) return;
      const now = this.ctx.currentTime + 0.02;
      const bar = Math.floor(stepIndex / 16) % 8;
      const beatStep = stepIndex % 16;

      if (beatStep === 0) {
        playChord(chords[bar], now, stepSec * 15.5);
      }

      const note = melodyBars[bar][beatStep];
      if (note > 0) {
        playLeadPluck(note, lastNote, now, stepSec * 2.8);
        lastNote = note;
      }

      // Keherwa / Bollywood lofi tabla pattern (Dha - Ge - Na - Tin / Na - Ka - Dhin - Na)
      if (beatStep === 0 || beatStep === 6 || beatStep === 10) {
        playTablaBayan(now, beatStep === 0 ? 1.0 : 0.72);
      }
      if (beatStep === 0 || beatStep === 4 || beatStep === 8 || beatStep === 12 || beatStep === 14) {
        playTablaDayan(now, beatStep === 8 ? 370 : 320, beatStep % 4 === 0 ? 0.95 : 0.65);
      }
      if (beatStep % 2 === 1) {
        playShaker(now, beatStep % 4 === 3 ? 0.9 : 0.55);
      }

      stepIndex++;
    };

    triggerStep();
    const timer = setInterval(triggerStep, stepSec * 1000);
    this.timers.push(timer);
  }

  buildRainLayer() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 380;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.55;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(this.trackGain);
    src.start();
    this.activeNodes.push(src, hp, lp, gain);

    // Gentle low water bed
    const subSrc = this.ctx.createBufferSource();
    subSrc.buffer = this.noiseBuffer;
    subSrc.loop = true;
    const subLp = this.ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.value = 260;
    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.35;
    subSrc.connect(subLp);
    subLp.connect(subGain);
    subGain.connect(this.trackGain);
    subSrc.start();
    this.activeNodes.push(subSrc, subLp, subGain);

    // Occasional droplet plinks on lilypads
    const dropTimer = setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      if (Math.random() < 0.75) {
        this.triggerDropTone(520 + Math.random() * 680, 0.045);
      }
    }, 340);
    this.timers.push(dropTimer);
  }

  buildFrogsLayer() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 450;
    bp.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.value = 0.28;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.trackGain);
    src.start();
    this.activeNodes.push(src, bp, g);

    const frogTimer = setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      if (Math.random() < 0.65) {
        this.triggerFrogCroak();
      }
    }, 1100);
    this.timers.push(frogTimer);
  }

  buildWindLayer() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520;
    bp.Q.value = 2.4;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 280;
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);

    const g = this.ctx.createGain();
    g.gain.value = 0.65;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.trackGain);

    src.start();
    lfo.start();
    this.activeNodes.push(src, bp, lfo, lfoGain, g);
  }

  buildDeepMurkLayer() {
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 98; // G2 warm drone
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 146.83; // D3

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 220;

    const g = this.ctx.createGain();
    g.gain.value = 0.22;

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(this.trackGain);
    osc1.start();
    osc2.start();
    this.activeNodes.push(osc1, osc2, lp, g);

    const bubbleTimer = setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      if (Math.random() < 0.6) {
        this.triggerDropTone(260 + Math.random() * 340, 0.06);
      }
    }, 780);
    this.timers.push(bubbleTimer);
  }

  triggerDropTone(freq, volume = 0.05) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.065);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  triggerFrogCroak() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pulses = 2 + Math.floor(Math.random() * 2);
    const baseFreq = 165 + Math.random() * 75;
    for (let i = 0; i < pulses; i++) {
      const start = now + i * 0.13;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.linearRampToValueAtTime(baseFreq * 1.18, start + 0.08);
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 4.2;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.065, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.11);
    }
  }

  pause() {
    this.isPlaying = false;
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.trackGain.gain.cancelScheduledValues(now);
    this.trackGain.gain.setValueAtTime(this.trackGain.gain.value, now);
    this.trackGain.gain.linearRampToValueAtTime(0.0, now + 0.35);
    setTimeout(() => {
      if (!this.isPlaying) {
        this.clearTrackNodes();
      }
    }, 380);
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    if (this.customUrl && this.customTitle && this.audioEl) {
      this.audioEl.play().catch(() => {});
      this.isPlaying = true;
      return true;
    }
    this.startTrack(this.currentTrackIndex);
    return true;
  }

  // Interactive Pond SFX (only audible if context is running / user interacted)
  playBubblePop() {
    if (!this.ctx) {
      this.ensureContext();
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const startFreq = 460 + Math.random() * 240;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 2.1, now + 0.045);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playSplash(intensity = 1.0) {
    if (!this.ctx) {
      this.ensureContext();
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.35);
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22 * intensity, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.5, 0.45);

    // Low water plop
    const osc = this.ctx.createOscillator();
    const plopGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.14);
    plopGain.gain.setValueAtTime(0.14 * intensity, now);
    plopGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(plopGain);
    plopGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }
}

export const pondAudio = new PondAudioEngine();
