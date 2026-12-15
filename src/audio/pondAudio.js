// Audio engine for PLAYLIST: streams real Bollywood Mashups, custom local MP3s,
// playlist queues, and procedural Web Audio nature soundscapes + pond SFX.

const BASE_ARCHIVE =
  'https://archive.org/download/best-bollywood-love-mashup-2026-hindi-romantic-songs-soulful-love-songs-bollywoo_202608';

export const BOLLYWOOD_MASHUPS = [
  {
    id: 'ek-villain-mashup',
    title: 'Ek Villain Mashup',
    subtitle: 'DJ Shadow · Bollywood Mix',
    mood: 'Romantic',
    src:
      (typeof window !== 'undefined' && window.__MURK_BOLLYWOOD_AUDIO__) ||
      '/audio/bollywood-mashup.mp3',
  },
  {
    id: 'arijit-singh-mashup',
    title: 'Arijit Singh Mashup',
    subtitle: 'Robby Rai · Acoustic & Soul',
    mood: 'Arijit',
    src: 'https://archive.org/download/HasiBanGayeMashupNehaKakkarMyMp3Song.Com/Arijit%20Singh%20Mashup%20(2014)%20-%20Robby%20Rai%20[DJMaza.Info].mp3',
  },
  {
    id: 'hasi-ban-gaye-mashup',
    title: 'Hasi Ban Gaye Mashup',
    subtitle: 'Neha Kakkar · Rainy Vibes',
    mood: 'Monsoon',
    src: 'https://archive.org/download/HasiBanGayeMashupNehaKakkarMyMp3Song.Com/Hasi_Ban_Gaye_Mashup_-_Neha_Kakkar(MyMp3Song.Com).mp3',
  },
  {
    id: 'kk-emraan-lofi',
    title: 'KK × Emraan Hashmi Mashup',
    subtitle: 'Non-Stop Lofi Jukebox',
    mood: 'Lofi',
    src: `${BASE_ARCHIVE}/K.K_X_Emraan_Hashmi_Mashup__Non-Stop_Jukebox__Part_-_2___Lo-fi_2307___Best_of_KK_Mashup__%23kkforever(256k).mp3`,
  },
  {
    id: 'journey-of-love',
    title: 'Journey Of Love Mashup',
    subtitle: 'Arijit Singh · Tum Ho × Bairan',
    mood: 'Lofi',
    src: `${BASE_ARCHIVE}/Journey_Of_Love_Mashup___R-Fi_Muzik___Arijit_Singh___Latest_Romantic_Songs___Tum_Ho_X_Bairan(256k).mp3`,
  },
  {
    id: 'atif-aslam-hits',
    title: 'Atif Aslam Romantic Mashup',
    subtitle: 'Evergreen Hindi Love Mix',
    mood: 'Acoustic',
    src: `${BASE_ARCHIVE}/Best_of_Atif_Aslam_Romantic_Hits_-_Jukebox___Evergreen_Songs_Of_Atif_Aslam___Hindi_Love_Songs(256k).mp3`,
  },
  {
    id: 'pyaar-ke-sur',
    title: 'Bollywood Love Mashup',
    subtitle: 'Pyaar Ke Sur · Soulful Mix',
    mood: 'Romantic',
    src: `${BASE_ARCHIVE}/Best%20Bollywood%20Love%20Mashup%202026%20%E2%9D%A4%EF%B8%8F%20Hindi%20Romantic%20Songs%20%20Soulful%20Love%20Songs%20%20Bollywood%20Mashup%20-%20Pyaar%20Ke%20Sur.mp3`,
  },
  {
    id: 'arijit-mind-relaxing',
    title: 'Midnight Arijit Lofi',
    subtitle: 'Soft Rain & Late Night Chill',
    mood: 'Lofi',
    src: `${BASE_ARCHIVE}/Mind_relaxing_lofi_song_Arijit_Singh___Soft_songs___Arijit_Singh_songs___best_lofi_song(256k).mp3`,
  },
  {
    id: 'bollywood-hits-mix',
    title: 'Bollywood Hits Mix',
    subtitle: 'Non-stop Mashup Collection',
    mood: 'Party',
    src: 'https://archive.org/download/mashup-hits_202202/Mashup%20Hits.mp3',
  },
];

export const AMBIENT_TRACKS = [
  {
    id: 'light-rain',
    title: 'Light rain',
    subtitle: 'Soft drizzle across floating pads',
    mood: 'Ambience',
  },
  {
    id: 'morning-frogs',
    title: 'Morning frogs',
    subtitle: 'Chorus along the shallow reeds',
    mood: 'Ambience',
  },
  {
    id: 'reed-wind',
    title: 'Reed wind',
    subtitle: 'Warm breeze over green water',
    mood: 'Ambience',
  },
  {
    id: 'deep-murk',
    title: 'Deep murk',
    subtitle: 'Submerged currents & slow bubbles',
    mood: 'Ambience',
  },
];

export const POND_TRACKS = [...BOLLYWOOD_MASHUPS, ...AMBIENT_TRACKS];

export const DEFAULT_PLAYLISTS = [
  {
    id: 'monsoon-mashups',
    name: 'Monsoon Mashups',
    vibe: 'Rainy Romantic',
    trackIds: ['ek-villain-mashup', 'hasi-ban-gaye-mashup', 'arijit-singh-mashup', 'light-rain'],
    builtin: true,
  },
  {
    id: 'late-night-lofi',
    name: 'Midnight Bollywood Lofi',
    vibe: 'Chill & Nostalgic',
    trackIds: ['kk-emraan-lofi', 'journey-of-love', 'arijit-mind-relaxing', 'atif-aslam-hits'],
    builtin: true,
  },
  {
    id: 'all-mashups',
    name: 'All Bollywood Mashups',
    vibe: 'Full Rotation',
    trackIds: BOLLYWOOD_MASHUPS.map((t) => t.id),
    builtin: true,
  },
];

class PondAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.trackGain = null;
    this.isPlaying = false;
    this._loop = true;
    this.queue = [...POND_TRACKS];
    this.queueName = 'All Mashups';
    this.currentIndex = 0;
    this.activeNodes = [];
    this.timers = [];
    this.noiseBuffer = null;
    this.audioEl = null;
    this.customTracks = [];
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  getCurrentTrack() {
    return this.queue[this.currentIndex] || POND_TRACKS[0];
  }

  getState() {
    const track = this.getCurrentTrack();
    return {
      isPlaying: this.isPlaying,
      loop: this._loop,
      track,
      currentIndex: this.currentIndex,
      queue: this.queue,
      queueName: this.queueName,
    };
  }

  get loop() {
    return this._loop;
  }

  set loop(val) {
    this._loop = Boolean(val);
    if (this.audioEl) {
      this.audioEl.loop = this._loop && this.queue.length === 1;
    }
    this.notify();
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
      this.ctx.resume().catch(() => {});
    }
  }

  ensureAudioElement() {
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      this.audioEl.volume = 0.80;
      this.audioEl.addEventListener('ended', () => {
        if (this.queue.length > 1) {
          if (this.currentIndex < this.queue.length - 1 || this._loop) {
            this.next();
            return;
          }
        } else if (this._loop) {
          this.audioEl.currentTime = 0;
          this.audioEl.play().catch(() => {});
          return;
        }
        this.isPlaying = false;
        this.notify();
      });
    }
    return this.audioEl;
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
        // Ignore stopped nodes
      }
    });
    this.activeNodes = [];
  }

  setQueue(tracks, startIndex = 0, queueName = 'Playlist', autoPlay = true) {
    if (!tracks || tracks.length === 0) return;
    this.queue = [...tracks];
    this.queueName = queueName;
    this.currentIndex = ((startIndex % tracks.length) + tracks.length) % tracks.length;
    if (autoPlay) {
      this.startTrack(this.currentIndex);
    } else {
      this.notify();
    }
  }

  playTrack(track, allTracks = null, queueName = null) {
    if (!track) return;
    if (allTracks && allTracks.length > 0) {
      const idx = Math.max(0, allTracks.findIndex((t) => t.id === track.id));
      this.setQueue(allTracks, idx, queueName || this.queueName, true);
      return;
    }
    const existingIdx = this.queue.findIndex((t) => t.id === track.id);
    if (existingIdx >= 0) {
      this.startTrack(existingIdx);
    } else {
      this.setQueue([track, ...this.queue], 0, queueName || 'Now Playing', true);
    }
  }

  addCustomFiles(fileList) {
    const added = [];
    for (const file of Array.from(fileList || [])) {
      const url = URL.createObjectURL(file);
      const title = file.name.replace(/\.[^/.]+$/, '').slice(0, 42);
      const track = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        subtitle: 'Local MP3 Upload',
        mood: 'Custom',
        src: url,
        isCustom: true,
      };
      this.customTracks.unshift(track);
      added.push(track);
    }
    return added;
  }

  startTrack(index) {
    this.ensureContext();
    this.clearTrackNodes();
    this.currentIndex = ((index % this.queue.length) + this.queue.length) % this.queue.length;
    const track = this.getCurrentTrack();

    if (track?.src) {
      const audio = this.ensureAudioElement();
      const targetHref = new URL(track.src, window.location.href).href;
      if (audio.src !== targetHref) {
        audio.src = track.src;
      }
      audio.loop = this._loop && this.queue.length === 1;
      audio.play().catch(() => {});
      this.isPlaying = true;
      this.notify();
      return;
    }

    if (this.audioEl) {
      this.audioEl.pause();
    }

    const now = this.ctx.currentTime;
    this.trackGain.gain.cancelScheduledValues(now);
    this.trackGain.gain.setValueAtTime(Math.max(0.001, this.trackGain.gain.value), now);
    this.trackGain.gain.linearRampToValueAtTime(0.42, now + 0.8);

    this.isPlaying = true;

    if (track?.id === 'light-rain') {
      this.buildRainLayer();
    } else if (track?.id === 'morning-frogs') {
      this.buildFrogsLayer();
    } else if (track?.id === 'reed-wind') {
      this.buildWindLayer();
    } else {
      this.buildDeepMurkLayer();
    }

    this.notify();
  }

  next() {
    const nextIdx = (this.currentIndex + 1) % this.queue.length;
    if (this.isPlaying) {
      this.startTrack(nextIdx);
    } else {
      this.currentIndex = nextIdx;
      this.notify();
    }
  }

  prev() {
    const prevIdx = (this.currentIndex - 1 + this.queue.length) % this.queue.length;
    if (this.isPlaying) {
      this.startTrack(prevIdx);
    } else {
      this.currentIndex = prevIdx;
      this.notify();
    }
  }

  pause() {
    this.isPlaying = false;
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.ctx) {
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
    this.notify();
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    this.startTrack(this.currentIndex);
    return true;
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
    osc1.frequency.value = 98;
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 146.83;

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

  playBubblePop() {
    this.ensureContext();
    if (!this.ctx) return;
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
    this.ensureContext();
    if (!this.ctx) return;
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
