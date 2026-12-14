(function (global) {
  'use strict';

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.noiseBuffer = null;

      this.volume = 0.7;
      this.muted = false;

      this.currentTrack = null;
      this.musicTimer = null;
      this.stepIndex = 0;
      this.lastBlipTime = 0;
      this.lastSlashSfxTime = 0;
      this.lastInfBlockTime = 0;
      this.lastTelegraphTime = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.gain.value = 0.34;
        this.sfxGain.gain.value = 0.85;

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this._buildNoiseBuffer();
        this._applyMasterGain();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _buildNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 1.5, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    _applyMasterGain() {
      if (!this.masterGain || !this.ctx) return;
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }

    setVolume(val01) {
      this.volume = Math.max(0, Math.min(1, val01));
      this._applyMasterGain();
    }

    setMuted(muted) {
      this.muted = !!muted;
      this._applyMasterGain();
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _noteFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    _playTone(opts) {
      if (!this.ctx) return;
      const now = opts.time ?? this.ctx.currentTime;
      const dur = opts.duration ?? 0.15;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = opts.type || 'square';
      osc.frequency.setValueAtTime(opts.freq, now);
      if (opts.endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + dur);
      }
      if (opts.detune) {
        osc.detune.setValueAtTime(opts.detune, now);
      }

      const peak = opts.gain ?? 0.15;
      const attack = opts.attack ?? 0.008;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(opts.bus === 'music' ? this.musicGain : this.sfxGain);

      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    _playNoise(opts) {
      if (!this.ctx || !this.noiseBuffer) return;
      const now = opts.time ?? this.ctx.currentTime;
      const dur = opts.duration ?? 0.12;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = opts.filterType || 'bandpass';
      filter.frequency.setValueAtTime(opts.freq ?? 1200, now);
      if (opts.endFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endFreq), now + dur);
      }
      filter.Q.value = opts.q ?? 1.2;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(opts.gain ?? 0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(opts.bus === 'music' ? this.musicGain : this.sfxGain);

      src.start(now);
      src.stop(now + dur + 0.02);
    }

    // ==================== MUSIC SEQUENCER ====================
    playMusic(trackName) {
      this.init();
      if (this.currentTrack === trackName) return;
      this.stopMusic();
      this.currentTrack = trackName;
      this.stepIndex = 0;

      if (!this.ctx || !trackName) return;

      const tracks = {
        phase1: { stepMs: 112, fn: (s, t) => this._stepPhase1(s, t) },
        phase2: { stepMs: 96, fn: (s, t) => this._stepPhase2(s, t) },
        phase3: { stepMs: 84, fn: (s, t) => this._stepPhase3(s, t) },
        yuta1: { stepMs: 114, fn: (s, t) => this._stepYuta1(s, t) },
        yuta2: { stepMs: 98, fn: (s, t) => this._stepYuta2(s, t) },
        yuta3: { stepMs: 86, fn: (s, t) => this._stepYuta3(s, t) },
        yutaEnding: { stepMs: 220, fn: (s, t) => this._stepYutaEnding(s, t) },
        naoya1: { stepMs: 100, fn: (s, t) => this._stepNaoya1(s, t) },
        naoya2: { stepMs: 88, fn: (s, t) => this._stepNaoya2(s, t) },
        naoya3: { stepMs: 76, fn: (s, t) => this._stepNaoya3(s, t) },
        yutaInterrupt: { stepMs: 200, fn: (s, t) => this._stepYutaInterrupt(s, t) },
        choso1: { stepMs: 112, fn: (s, t) => this._stepChoso1(s, t) },
        choso2: { stepMs: 96, fn: (s, t) => this._stepChoso2(s, t) },
        choso3: { stepMs: 82, fn: (s, t) => this._stepChoso3(s, t) },
        m4Memory: { stepMs: 240, fn: (s, t) => this._stepM4Memory(s, t) },
        kenjaku1: { stepMs: 112, fn: (s, t) => this._stepKenjaku1(s, t) },
        kenjaku2: { stepMs: 96, fn: (s, t) => this._stepKenjaku2(s, t) },
        kenjaku3: { stepMs: 80, fn: (s, t) => this._stepKenjaku3(s, t) },
        kenjaku4: { stepMs: 68, fn: (s, t) => this._stepKenjaku4(s, t) },
        limitless: { stepMs: 82, fn: (s, t) => this._stepLimitless(s, t) },
        melancholy: { stepMs: 185, fn: (s, t) => this._stepMelancholy(s, t) },
        victory: { stepMs: 140, fn: (s, t) => this._stepVictory(s, t) },
        gameover: { stepMs: 240, fn: (s, t) => this._stepGameOver(s, t) }
      };

      const cfg = tracks[trackName];
      if (!cfg) return;

      this.musicTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime + 0.02;
        cfg.fn(this.stepIndex, t);
        this.stepIndex++;
      }, cfg.stepMs);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.currentTrack = null;
    }

    _stepPhase1(step, t) {
      // D minor / Phrygian ominous retro bass + lead
      const s = step % 32;
      const bassPattern = [
        38, 0, 38, 0, 41, 0, 38, 0,
        45, 0, 44, 0, 41, 0, 40, 0,
        38, 0, 38, 0, 43, 0, 41, 0,
        46, 0, 45, 0, 41, 40, 38, 0
      ];
      const leadPattern = [
        62, 0, 65, 69, 0, 68, 65, 0,
        62, 0, 65, 70, 69, 0, 65, 0,
        62, 65, 69, 0, 72, 0, 70, 69,
        68, 0, 65, 0, 64, 65, 62, 0
      ];
      const arpNotes = [50, 53, 57, 62];

      if (bassPattern[s]) {
        this._playTone({
          time: t,
          freq: this._noteFreq(bassPattern[s]),
          type: 'sawtooth',
          duration: 0.16,
          gain: 0.17,
          bus: 'music'
        });
      }
      if (leadPattern[s]) {
        this._playTone({
          time: t,
          freq: this._noteFreq(leadPattern[s]),
          type: 'square',
          duration: 0.14,
          gain: 0.09,
          bus: 'music'
        });
      }
      if (s % 2 === 1) {
        const arp = arpNotes[(s >> 1) % arpNotes.length] + (s >= 16 ? 3 : 0);
        this._playTone({
          time: t,
          freq: this._noteFreq(arp),
          type: 'triangle',
          duration: 0.09,
          gain: 0.06,
          bus: 'music'
        });
      }
      // Percussion
      if (s % 4 === 0) {
        this._playTone({ time: t, freq: 115, endFreq: 38, type: 'sine', duration: 0.1, gain: 0.2, bus: 'music' });
      }
      if (s % 8 === 4) {
        this._playNoise({ time: t, freq: 2400, duration: 0.08, gain: 0.09, filterType: 'highpass', bus: 'music' });
      }
    }

    _stepPhase2(step, t) {
      // Evolved Mahito: faster, aggressive minor drive
      const s = step % 32;
      const bass = [
        38, 38, 50, 38, 41, 41, 53, 41,
        44, 44, 56, 44, 43, 41, 40, 38,
        38, 38, 50, 38, 46, 46, 58, 46,
        45, 45, 57, 45, 43, 41, 40, 37
      ];
      const lead = [
        69, 0, 70, 74, 0, 73, 70, 69,
        68, 0, 70, 74, 77, 0, 74, 0,
        74, 76, 77, 0, 81, 0, 79, 77,
        76, 74, 73, 0, 70, 69, 68, 0
      ];

      this._playTone({
        time: t,
        freq: this._noteFreq(bass[s]),
        type: 'sawtooth',
        duration: 0.09,
        gain: 0.17,
        bus: 'music'
      });

      if (lead[s]) {
        this._playTone({
          time: t,
          freq: this._noteFreq(lead[s]),
          type: 'square',
          duration: 0.11,
          gain: 0.1,
          detune: 6,
          bus: 'music'
        });
      }

      if (s % 4 === 0) {
        this._playTone({ time: t, freq: 140, endFreq: 36, type: 'sine', duration: 0.09, gain: 0.24, bus: 'music' });
      }
      if (s % 4 === 2) {
        this._playNoise({ time: t, freq: 4500, duration: 0.04, gain: 0.05, filterType: 'highpass', bus: 'music' });
      }
      if (s % 8 === 4) {
        this._playNoise({ time: t, freq: 1800, duration: 0.1, gain: 0.13, filterType: 'bandpass', bus: 'music' });
      }
    }

    _stepPhase3(step, t) {
      // Domain Expansion: Self-Embodiment of Perfection (frantic, eerie, cinematic)
      const s = step % 32;
      const roots = [36, 36, 42, 36, 39, 39, 43, 39, 38, 38, 44, 38, 41, 40, 39, 35];
      const root = roots[Math.floor(s / 2)];
      const dimArp = [60, 63, 66, 69, 72, 69, 66, 63];
      const lead = [
        72, 0, 75, 78, 0, 79, 78, 75,
        72, 74, 75, 0, 81, 0, 79, 78,
        84, 0, 83, 81, 79, 0, 78, 75,
        74, 75, 78, 79, 81, 83, 84, 0
      ];

      // Driving octave bass
      this._playTone({
        time: t,
        freq: this._noteFreq(root + (s % 2 === 1 ? 12 : 0)),
        type: 'sawtooth',
        duration: 0.08,
        gain: 0.18,
        bus: 'music'
      });

      // Eerie tritone / diminished arp
      this._playTone({
        time: t,
        freq: this._noteFreq(dimArp[s % dimArp.length] + (s >= 16 ? 3 : 0)),
        type: 'triangle',
        duration: 0.075,
        gain: 0.085,
        bus: 'music'
      });

      if (lead[s]) {
        this._playTone({
          time: t,
          freq: this._noteFreq(lead[s]),
          type: 'square',
          duration: 0.1,
          gain: 0.11,
          detune: -8,
          bus: 'music'
        });
        this._playTone({
          time: t,
          freq: this._noteFreq(lead[s] - 12),
          type: 'sawtooth',
          duration: 0.1,
          gain: 0.06,
          detune: 8,
          bus: 'music'
        });
      }

      if (s % 2 === 0) {
        this._playNoise({ time: t, freq: 6000, duration: 0.03, gain: 0.045, filterType: 'highpass', bus: 'music' });
      }
      if (s % 4 === 0) {
        this._playTone({ time: t, freq: 165, endFreq: 34, type: 'sine', duration: 0.085, gain: 0.26, bus: 'music' });
      }
      if (s % 8 === 4) {
        this._playNoise({ time: t, freq: 1400, duration: 0.11, gain: 0.16, filterType: 'bandpass', bus: 'music' });
      }
    }

    _stepVictory(step, t) {
      const s = step % 16;
      const melody = [60, 64, 67, 72, 71, 67, 69, 72, 74, 72, 69, 67, 64, 67, 72, 0];
      const bass = [48, 0, 48, 0, 45, 0, 45, 0, 41, 0, 43, 0, 48, 0, 48, 0];
      if (melody[s]) {
        this._playTone({ time: t, freq: this._noteFreq(melody[s]), type: 'square', duration: 0.18, gain: 0.11, bus: 'music' });
      }
      if (bass[s]) {
        this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'triangle', duration: 0.25, gain: 0.15, bus: 'music' });
      }
    }

    _stepGameOver(step, t) {
      const s = step % 12;
      const notes = [62, 60, 57, 56, 53, 0, 55, 53, 50, 0, 45, 0];
      if (notes[s]) {
        this._playTone({ time: t, freq: this._noteFreq(notes[s]), type: 'triangle', duration: 0.35, gain: 0.13, bus: 'music' });
      }
    }

    _stepYuta1(step, t) {
      // Cursed Child: precise E minor dueling theme
      const s = step % 32;
      const bass = [40, 0, 40, 0, 47, 0, 40, 0, 43, 0, 43, 0, 45, 0, 43, 0, 40, 0, 40, 0, 48, 0, 47, 0, 45, 0, 43, 0, 42, 0, 47, 0];
      const lead = [64, 0, 67, 71, 0, 74, 71, 0, 72, 0, 71, 69, 67, 0, 66, 0, 64, 67, 71, 0, 76, 0, 74, 72, 71, 0, 69, 0, 67, 66, 64, 0];
      if (bass[s]) {
        this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'triangle', duration: 0.16, gain: 0.16, bus: 'music' });
      }
      if (lead[s]) {
        this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'sine', duration: 0.18, gain: 0.12, bus: 'music' });
        this._playTone({ time: t, freq: this._noteFreq(lead[s] + 12), type: 'triangle', duration: 0.1, gain: 0.04, bus: 'music' });
      }
      if (s % 4 === 0) {
        this._playTone({ time: t, freq: 105, endFreq: 40, type: 'sine', duration: 0.08, gain: 0.16, bus: 'music' });
      }
      if (s % 8 === 4) {
        this._playNoise({ time: t, freq: 3400, duration: 0.05, gain: 0.06, filterType: 'highpass', bus: 'music' });
      }
    }

    _stepYuta2(step, t) {
      // Rika Manifestation: heavy brooding bass + eerie dissonant swells
      const s = step % 32;
      const bass = [40, 40, 52, 40, 41, 41, 53, 41, 43, 43, 55, 43, 46, 45, 43, 41, 40, 40, 52, 40, 48, 48, 60, 48, 47, 46, 45, 43, 41, 40, 38, 39];
      const lead = [71, 0, 72, 76, 0, 75, 72, 71, 69, 0, 72, 76, 79, 0, 76, 0, 76, 77, 79, 0, 83, 0, 81, 79, 77, 76, 75, 0, 72, 71, 69, 0];
      this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'sawtooth', duration: 0.1, gain: 0.16, bus: 'music' });
      if (lead[s]) {
        this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'square', duration: 0.12, gain: 0.09, detune: -5, bus: 'music' });
      }
      if (s % 4 === 0) {
        this._playTone({ time: t, freq: 145, endFreq: 34, type: 'sine', duration: 0.1, gain: 0.24, bus: 'music' });
      }
      if (s % 8 === 4) {
        this._playNoise({ time: t, freq: 1800, duration: 0.1, gain: 0.13, filterType: 'bandpass', bus: 'music' });
      }
    }

    _stepYuta3(step, t) {
      // Execution: relentless tragic high-tempo duel
      const s = step % 32;
      const root = [40, 40, 47, 40, 43, 43, 50, 43, 41, 41, 48, 41, 46, 45, 43, 42][Math.floor(s / 2)];
      const arp = [64, 67, 71, 76, 79, 76, 71, 67];
      const lead = [76, 0, 79, 83, 0, 84, 83, 79, 76, 77, 79, 0, 86, 0, 84, 83, 88, 0, 86, 84, 83, 0, 81, 79, 77, 79, 81, 83, 84, 86, 88, 0];
      this._playTone({ time: t, freq: this._noteFreq(root + (s % 2 === 1 ? 12 : 0)), type: 'sawtooth', duration: 0.08, gain: 0.17, bus: 'music' });
      this._playTone({ time: t, freq: this._noteFreq(arp[s % arp.length]), type: 'triangle', duration: 0.07, gain: 0.08, bus: 'music' });
      if (lead[s]) {
        this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'square', duration: 0.095, gain: 0.11, detune: 6, bus: 'music' });
      }
      if (s % 2 === 0) {
        this._playNoise({ time: t, freq: 5800, duration: 0.03, gain: 0.045, filterType: 'highpass', bus: 'music' });
      }
      if (s % 4 === 0) {
        this._playTone({ time: t, freq: 165, endFreq: 32, type: 'sine', duration: 0.09, gain: 0.25, bus: 'music' });
      }
    }

    _stepYutaEnding(step, t) {
      const s = step % 16;
      const notes = [64, 67, 71, 0, 62, 66, 69, 0, 60, 64, 67, 0, 59, 64, 66, 0];
      if (notes[s]) {
        this._playTone({ time: t, freq: this._noteFreq(notes[s]), type: 'sine', duration: 0.42, gain: 0.13, bus: 'music' });
      }
    }

    _stepNaoya1(step, t) {
      const s = step % 32;
      const bass = [42, 0, 42, 49, 42, 0, 45, 0, 44, 0, 44, 51, 44, 0, 47, 0, 42, 0, 42, 49, 45, 0, 47, 0, 49, 0, 47, 0, 45, 44, 42, 0];
      const lead = [70, 0, 73, 74, 0, 77, 74, 73, 70, 0, 74, 77, 79, 0, 77, 0, 74, 76, 77, 0, 81, 0, 79, 77, 76, 74, 73, 0, 70, 73, 74, 0];
      if (bass[s]) this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'sawtooth', duration: 0.11, gain: 0.15, bus: 'music' });
      if (lead[s]) this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'square', duration: 0.1, gain: 0.09, bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 130, endFreq: 40, type: 'sine', duration: 0.08, gain: 0.2, bus: 'music' });
      if (s % 4 === 2) this._playNoise({ time: t, freq: 5200, duration: 0.03, gain: 0.05, filterType: 'highpass', bus: 'music' });
    }

    _stepNaoya2(step, t) {
      const s = step % 32;
      const bass = [42, 54, 42, 54, 45, 57, 45, 57, 44, 56, 44, 56, 47, 45, 44, 41, 42, 54, 42, 54, 49, 61, 49, 61, 47, 59, 47, 59, 45, 44, 42, 40];
      const lead = [74, 77, 81, 0, 82, 81, 77, 74, 73, 76, 79, 0, 81, 79, 76, 73, 74, 77, 81, 84, 86, 0, 84, 81, 79, 77, 76, 74, 73, 70, 69, 0];
      this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'sawtooth', duration: 0.08, gain: 0.16, bus: 'music' });
      if (lead[s]) this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'square', duration: 0.09, gain: 0.1, bus: 'music' });
      if (s % 2 === 0) this._playNoise({ time: t, freq: 6200, duration: 0.025, gain: 0.04, filterType: 'highpass', bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 155, endFreq: 36, type: 'sine', duration: 0.08, gain: 0.23, bus: 'music' });
    }

    _stepNaoya3(step, t) {
      const s = step % 32;
      const bass = [42, 54, 42, 54, 48, 60, 48, 60, 45, 57, 45, 57, 47, 59, 46, 58, 42, 54, 42, 54, 49, 61, 49, 61, 47, 45, 44, 42, 41, 42, 44, 41];
      const arp = [66, 69, 73, 78, 81, 78, 73, 69];
      this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'sawtooth', duration: 0.07, gain: 0.17, bus: 'music' });
      this._playTone({ time: t, freq: this._noteFreq(arp[s % arp.length]), type: 'square', duration: 0.06, gain: 0.085, bus: 'music' });
      if (s % 2 === 0) this._playNoise({ time: t, freq: 6800, duration: 0.025, gain: 0.05, filterType: 'highpass', bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 175, endFreq: 34, type: 'sine', duration: 0.075, gain: 0.26, bus: 'music' });
    }

    _stepYutaInterrupt(step, t) {
      const s = step % 16;
      const notes = [59, 0, 62, 0, 66, 0, 64, 0, 57, 0, 61, 0, 64, 0, 62, 0];
      if (notes[s]) {
        this._playTone({ time: t, freq: this._noteFreq(notes[s]), type: 'triangle', duration: 0.35, gain: 0.12, bus: 'music' });
      }
    }

    _stepChoso1(step, t) {
      const s = step % 32;
      const bass = [36, 0, 36, 0, 43, 0, 39, 0, 38, 0, 38, 0, 41, 0, 39, 0, 36, 0, 36, 0, 44, 0, 43, 0, 41, 0, 39, 0, 38, 0, 35, 0];
      const lead = [60, 0, 63, 67, 0, 65, 63, 0, 62, 0, 63, 67, 68, 0, 67, 0, 60, 63, 67, 0, 72, 0, 70, 68, 67, 0, 65, 0, 63, 62, 60, 0];
      if (bass[s]) this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'sawtooth', duration: 0.15, gain: 0.16, bus: 'music' });
      if (lead[s]) this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'triangle', duration: 0.16, gain: 0.11, bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 112, endFreq: 36, type: 'sine', duration: 0.1, gain: 0.2, bus: 'music' });
      if (s % 8 === 4) this._playNoise({ time: t, freq: 2200, duration: 0.08, gain: 0.09, filterType: 'bandpass', bus: 'music' });
    }

    _stepChoso2(step, t) {
      const s = step % 32;
      const bass = [36, 36, 48, 36, 39, 39, 51, 39, 43, 43, 55, 43, 41, 39, 38, 35, 36, 36, 48, 36, 44, 44, 56, 44, 43, 41, 39, 38, 36, 35, 34, 35];
      const lead = [67, 0, 68, 72, 0, 71, 68, 67, 65, 0, 68, 72, 75, 0, 72, 0, 72, 74, 75, 0, 79, 0, 77, 75, 74, 72, 71, 0, 68, 67, 65, 0];
      this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'sawtooth', duration: 0.09, gain: 0.17, bus: 'music' });
      if (lead[s]) this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'square', duration: 0.11, gain: 0.095, bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 138, endFreq: 34, type: 'sine', duration: 0.09, gain: 0.23, bus: 'music' });
      if (s % 8 === 4) this._playNoise({ time: t, freq: 1800, duration: 0.1, gain: 0.12, filterType: 'bandpass', bus: 'music' });
    }

    _stepChoso3(step, t) {
      const s = step % 32;
      const root = [36, 36, 43, 36, 39, 39, 46, 39, 41, 41, 48, 41, 43, 42, 41, 35][Math.floor(s / 2)];
      const arp = [60, 63, 67, 72, 75, 72, 67, 63];
      this._playTone({ time: t, freq: this._noteFreq(root + (s % 2 === 1 ? 12 : 0)), type: 'sawtooth', duration: 0.075, gain: 0.17, bus: 'music' });
      this._playTone({ time: t, freq: this._noteFreq(arp[s % arp.length]), type: 'square', duration: 0.07, gain: 0.09, bus: 'music' });
      if (s % 2 === 0) this._playNoise({ time: t, freq: 5600, duration: 0.025, gain: 0.045, filterType: 'highpass', bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 160, endFreq: 32, type: 'sine', duration: 0.08, gain: 0.25, bus: 'music' });
    }

    _stepM4Memory(step, t) {
      // Soft nostalgic music-box memory chimes
      const s = step % 16;
      const notes = [67, 72, 76, 0, 74, 72, 69, 0, 65, 69, 72, 0, 71, 69, 67, 0];
      if (notes[s]) {
        this._playTone({ time: t, freq: this._noteFreq(notes[s]), type: 'sine', duration: 0.45, gain: 0.12, bus: 'music' });
      }
    }

    _stepKenjaku1(step, t) {
      // Calculating Special Grade confrontation
      const s = step % 32;
      const bass = [40, 0, 40, 0, 44, 0, 40, 0, 47, 0, 46, 0, 44, 0, 42, 0, 40, 0, 40, 0, 45, 0, 44, 0, 49, 0, 47, 0, 44, 42, 40, 0];
      const lead = [64, 0, 68, 71, 0, 70, 68, 0, 64, 0, 68, 72, 71, 0, 68, 0, 64, 68, 71, 0, 76, 0, 74, 72, 71, 0, 68, 0, 67, 68, 64, 0];
      if (bass[s]) this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'triangle', duration: 0.15, gain: 0.17, bus: 'music' });
      if (lead[s]) this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'square', duration: 0.13, gain: 0.085, bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 110, endFreq: 36, type: 'sine', duration: 0.1, gain: 0.2, bus: 'music' });
      if (s % 8 === 4) this._playNoise({ time: t, freq: 2600, duration: 0.07, gain: 0.08, filterType: 'highpass', bus: 'music' });
    }

    _stepKenjaku2(step, t) {
      // Gravity Manipulation: heavy low-end pressure
      const s = step % 32;
      const bass = [35, 35, 47, 35, 38, 38, 50, 38, 41, 41, 53, 41, 40, 38, 37, 35, 35, 35, 47, 35, 43, 43, 55, 43, 41, 40, 38, 37, 35, 34, 32, 34];
      const lead = [71, 0, 72, 76, 0, 75, 72, 71, 69, 0, 72, 76, 79, 0, 76, 0, 76, 77, 79, 0, 83, 0, 81, 79, 77, 76, 75, 0, 72, 71, 69, 0];
      this._playTone({ time: t, freq: this._noteFreq(bass[s]), type: 'sawtooth', duration: 0.1, gain: 0.18, bus: 'music' });
      if (lead[s]) this._playTone({ time: t, freq: this._noteFreq(lead[s]), type: 'triangle', duration: 0.12, gain: 0.1, bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 135, endFreq: 30, type: 'sine', duration: 0.11, gain: 0.25, bus: 'music' });
      if (s % 8 === 4) this._playNoise({ time: t, freq: 1500, duration: 0.11, gain: 0.13, filterType: 'bandpass', bus: 'music' });
    }

    _stepKenjaku3(step, t) {
      // Maximum Technique: Uzumaki
      const s = step % 32;
      const root = [36, 36, 42, 36, 39, 39, 45, 39, 41, 41, 47, 41, 44, 43, 42, 35][Math.floor(s / 2)];
      const arp = [60, 63, 66, 72, 75, 72, 66, 63];
      this._playTone({ time: t, freq: this._noteFreq(root + (s % 2 === 1 ? 12 : 0)), type: 'sawtooth', duration: 0.08, gain: 0.18, bus: 'music' });
      this._playTone({ time: t, freq: this._noteFreq(arp[s % arp.length]), type: 'square', duration: 0.07, gain: 0.095, bus: 'music' });
      if (s % 2 === 0) this._playNoise({ time: t, freq: 6200, duration: 0.03, gain: 0.045, filterType: 'highpass', bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 165, endFreq: 32, type: 'sine', duration: 0.085, gain: 0.27, bus: 'music' });
    }

    _stepKenjaku4(step, t) {
      // TRUE UZUMAKI: frantic, overwhelming final stand
      const s = step % 32;
      const root = [36, 42, 37, 43, 39, 45, 41, 47, 43, 49, 44, 50, 42, 39, 37, 35][Math.floor(s / 2)];
      const arp = [60, 66, 72, 75, 78, 75, 72, 66];
      this._playTone({ time: t, freq: this._noteFreq(root + (s % 2 === 1 ? 12 : 0)), type: 'sawtooth', duration: 0.075, gain: 0.2, bus: 'music' });
      this._playTone({ time: t, freq: this._noteFreq(arp[s % arp.length] + (s >= 16 ? 3 : 0)), type: 'square', duration: 0.065, gain: 0.11, bus: 'music' });
      this._playNoise({ time: t, freq: s % 2 === 0 ? 7200 : 2800, duration: 0.035, gain: 0.06, filterType: 'highpass', bus: 'music' });
      if (s % 2 === 0) this._playTone({ time: t, freq: 190, endFreq: 28, type: 'sine', duration: 0.08, gain: 0.29, bus: 'music' });
    }

    _stepLimitless(step, t) {
      // Gojo vs Sukuna Endless Rush
      const s = step % 32;
      const bass = [38, 38, 50, 38, 41, 41, 53, 41, 43, 43, 55, 43, 45, 43, 41, 38];
      const lead = [74, 0, 77, 81, 0, 79, 77, 74, 72, 0, 74, 77, 81, 0, 84, 0];
      this._playTone({ time: t, freq: this._noteFreq(bass[s % 16]), type: 'sawtooth', duration: 0.09, gain: 0.18, bus: 'music' });
      if (lead[s % 16]) this._playTone({ time: t, freq: this._noteFreq(lead[s % 16]), type: 'triangle', duration: 0.1, gain: 0.11, bus: 'music' });
      if (s % 4 === 0) this._playTone({ time: t, freq: 170, endFreq: 32, type: 'sine', duration: 0.09, gain: 0.26, bus: 'music' });
      if (s % 4 === 2) this._playNoise({ time: t, freq: 4800, duration: 0.04, gain: 0.06, filterType: 'highpass', bus: 'music' });
    }

    _stepMelancholy(step, t) {
      // Bittersweet, solemn piano/bell motif for Gojo vs Sukuna Part 3
      const s = step % 32;
      const root = [45, 0, 0, 0, 41, 0, 0, 0, 43, 0, 0, 0, 40, 0, 43, 0][s % 16];
      const melody = [69, 0, 72, 76, 0, 74, 72, 0, 69, 0, 71, 72, 0, 67, 64, 0, 65, 0, 69, 72, 0, 71, 69, 0, 64, 0, 67, 71, 0, 69, 67, 0];
      if (root) {
        this._playTone({ time: t, freq: this._noteFreq(root), type: 'triangle', duration: 0.55, gain: 0.16, bus: 'music' });
      }
      if (melody[s]) {
        this._playTone({ time: t, freq: this._noteFreq(melody[s]), type: 'sine', duration: 0.42, gain: 0.12, bus: 'music' });
      }
    }

    // ==================== SFX ====================
    playMenuMove() {
      this.init();
      this._playTone({ freq: 520, endFreq: 620, type: 'square', duration: 0.05, gain: 0.1 });
    }

    playMenuSelect() {
      this.init();
      const t = this.ctx ? this.ctx.currentTime : 0;
      this._playTone({ time: t, freq: 520, type: 'square', duration: 0.06, gain: 0.12 });
      this._playTone({ time: t + 0.05, freq: 780, type: 'square', duration: 0.09, gain: 0.12 });
    }

    playDialogueBlip(speaker) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastBlipTime < 0.045) return;
      this.lastBlipTime = now;

      if (speaker === 'yuji') {
        this._playTone({ freq: 210 + Math.random() * 25, type: 'square', duration: 0.04, gain: 0.06 });
      } else if (speaker === 'sukuna') {
        this._playTone({ freq: 125 + Math.random() * 18, type: 'sawtooth', duration: 0.05, gain: 0.08 });
      } else if (speaker === 'gojo') {
        this._playTone({ freq: 315 + Math.random() * 25, type: 'sine', duration: 0.04, gain: 0.075 });
      } else if (speaker === 'yuki') {
        this._playTone({ freq: 270 + Math.random() * 25, type: 'triangle', duration: 0.045, gain: 0.08 });
      } else if (speaker === 'kenjaku') {
        this._playTone({ freq: 185 + Math.random() * 20, type: 'sawtooth', duration: 0.05, gain: 0.07 });
      } else if (speaker === 'choso') {
        this._playTone({ freq: 165 + Math.random() * 18, type: 'triangle', duration: 0.045, gain: 0.08 });
      } else if (speaker === 'naoya') {
        this._playTone({ freq: 340 + Math.random() * 65, type: 'square', duration: 0.04, gain: 0.07 });
      } else if (speaker === 'yuta') {
        this._playTone({ freq: 295 + Math.random() * 22, type: 'sine', duration: 0.045, gain: 0.08 });
      } else if (speaker === 'mahito') {
        this._playTone({ freq: 390 + Math.random() * 90, type: 'triangle', duration: 0.045, gain: 0.08 });
      } else {
        this._playTone({ freq: 300, type: 'square', duration: 0.03, gain: 0.05 });
      }
    }

    playQTEStart() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 330, endFreq: 660, type: 'triangle', duration: 0.14, gain: 0.14 });
    }

    playQTETick() {
      if (!this.ctx) return;
      this._playTone({ freq: 880, type: 'sine', duration: 0.03, gain: 0.05 });
    }

    playMiss() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 190, endFreq: 85, type: 'sawtooth', duration: 0.18, gain: 0.16 });
      this._playNoise({ time: t, freq: 500, endFreq: 200, duration: 0.14, gain: 0.12 });
    }

    playGood() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 220, endFreq: 65, type: 'triangle', duration: 0.16, gain: 0.28 });
      this._playNoise({ time: t, freq: 1400, endFreq: 350, duration: 0.12, gain: 0.22 });
      this._playTone({ time: t + 0.03, freq: 523.25, type: 'square', duration: 0.1, gain: 0.1 });
    }

    playGreat() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 280, endFreq: 55, type: 'sawtooth', duration: 0.22, gain: 0.3 });
      this._playNoise({ time: t, freq: 2200, endFreq: 300, duration: 0.16, gain: 0.26 });
      this._playTone({ time: t + 0.04, freq: 659.25, type: 'square', duration: 0.14, gain: 0.13 });
      this._playTone({ time: t + 0.09, freq: 783.99, type: 'square', duration: 0.16, gain: 0.13 });
    }

    playBlackFlash() {
      // Signature unforgettable Black Flash sound effect
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;

      // 1. Momentary cursed vacuum snap
      this._playTone({ time: t, freq: 1400, endFreq: 90, type: 'sine', duration: 0.06, gain: 0.22 });

      // 2. Massive impact sub-drop at t + 0.055s
      const hit = t + 0.055;
      this._playTone({ time: hit, freq: 170, endFreq: 28, type: 'sine', duration: 0.55, gain: 0.55 });
      this._playTone({ time: hit, freq: 130, endFreq: 32, type: 'sawtooth', duration: 0.42, gain: 0.3 });

      // 3. Space-distorting black lightning crackle
      this._playNoise({ time: hit, freq: 3800, endFreq: 420, duration: 0.35, gain: 0.42, filterType: 'bandpass', q: 0.8 });
      this._playNoise({ time: hit + 0.07, freq: 5200, endFreq: 1800, duration: 0.24, gain: 0.25, filterType: 'highpass' });

      // 4. Piercing resonant cursed flash chord
      this._playTone({ time: hit, freq: 1174.66, endFreq: 880, type: 'square', duration: 0.35, gain: 0.16 });
      this._playTone({ time: hit + 0.02, freq: 1760, endFreq: 1318.5, type: 'sawtooth', duration: 0.45, gain: 0.12 });
      this._playTone({ time: hit + 0.12, freq: 587.33, type: 'triangle', duration: 0.5, gain: 0.15 });
    }

    playBulletFire(intensity) {
      if (!this.ctx) return;
      const freq = 420 + (intensity || 0) * 140 + Math.random() * 80;
      this._playTone({ freq, endFreq: freq * 0.55, type: 'triangle', duration: 0.07, gain: 0.07 });
    }

    playTelegraph() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastTelegraphTime < 0.04) return;
      this.lastTelegraphTime = now;
      this._playTone({ time: now, freq: 760, endFreq: 980, type: 'sine', duration: 0.11, gain: 0.08 });
    }

    playPlayerHit() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 190, endFreq: 55, type: 'sawtooth', duration: 0.22, gain: 0.32 });
      this._playNoise({ time: t, freq: 900, endFreq: 200, duration: 0.18, gain: 0.25 });
    }

    playDefendShield() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 392, type: 'triangle', duration: 0.1, gain: 0.16 });
      this._playTone({ time: t + 0.07, freq: 587.33, type: 'triangle', duration: 0.18, gain: 0.16 });
    }

    playPhaseTransform() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 110, endFreq: 440, type: 'sawtooth', duration: 0.7, gain: 0.24 });
      this._playNoise({ time: t, freq: 600, endFreq: 3200, duration: 0.7, gain: 0.2 });
      this._playTone({ time: t + 0.68, freq: 220, endFreq: 55, type: 'square', duration: 0.45, gain: 0.28 });
    }

    playDomainExpansion() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // Deep ominous gong + rising void sweep
      this._playTone({ time: t, freq: 73.42, type: 'sawtooth', duration: 1.4, gain: 0.32 });
      this._playTone({ time: t, freq: 103.83, type: 'triangle', duration: 1.3, gain: 0.22 });
      this._playNoise({ time: t, freq: 300, endFreq: 2800, duration: 1.1, gain: 0.24, filterType: 'bandpass', q: 1.8 });
      this._playTone({ time: t + 0.9, freq: 55, endFreq: 32, type: 'sine', duration: 0.7, gain: 0.45 });
    }

    playVictoryPunch() {
      this.playBlackFlash();
    }

    playSecretUnlock() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // Low cursed bell + ominous tritone swell
      this._playTone({ time: t, freq: 92.5, endFreq: 65.4, type: 'sawtooth', duration: 1.2, gain: 0.28 });
      this._playTone({ time: t + 0.08, freq: 130.8, type: 'triangle', duration: 1.1, gain: 0.2 });
      this._playTone({ time: t + 0.14, freq: 185.0, endFreq: 174.6, type: 'square', duration: 0.9, gain: 0.12 });
      this._playNoise({ time: t, freq: 2200, endFreq: 400, duration: 0.65, gain: 0.18, filterType: 'bandpass', q: 1.5 });
    }

    playDismantle() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // Three razor-sharp metallic slashes + deep severing impact
      for (let i = 0; i < 3; i++) {
        const st = t + i * 0.075;
        this._playNoise({
          time: st,
          freq: 5400 - i * 400,
          endFreq: 900,
          duration: 0.12,
          gain: 0.34,
          filterType: 'bandpass',
          q: 2.2
        });
        this._playTone({
          time: st,
          freq: 1450 + i * 160,
          endFreq: 320,
          type: 'sawtooth',
          duration: 0.1,
          gain: 0.2
        });
      }
      this._playTone({ time: t + 0.18, freq: 140, endFreq: 36, type: 'sine', duration: 0.35, gain: 0.42 });
    }

    playDismantleSlash() {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastSlashSfxTime < 0.045) return;
      this.lastSlashSfxTime = now;
      this._playNoise({
        time: now,
        freq: 5200,
        endFreq: 950,
        duration: 0.11,
        gain: 0.3,
        filterType: 'bandpass',
        q: 2.0
      });
      this._playTone({
        time: now,
        freq: 1480,
        endFreq: 320,
        type: 'sawtooth',
        duration: 0.095,
        gain: 0.19
      });
    }

    playKatanaSlash() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playNoise({ time: t, freq: 6200, endFreq: 1400, duration: 0.14, gain: 0.28, filterType: 'bandpass', q: 2.5 });
      this._playTone({ time: t, freq: 1650, endFreq: 420, type: 'triangle', duration: 0.13, gain: 0.16 });
      this._playTone({ time: t + 0.04, freq: 120, endFreq: 48, type: 'sine', duration: 0.16, gain: 0.24 });
    }

    playRikaRoar() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 95, endFreq: 42, type: 'sawtooth', duration: 1.1, gain: 0.34 });
      this._playTone({ time: t + 0.06, freq: 155, endFreq: 260, type: 'square', duration: 0.85, gain: 0.16 });
      this._playNoise({ time: t, freq: 900, endFreq: 2400, duration: 1.0, gain: 0.26, filterType: 'bandpass', q: 1.2 });
    }

    playConvergence() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 240, endFreq: 880, type: 'triangle', duration: 0.14, gain: 0.24 });
      this._playTone({ time: t + 0.09, freq: 160, endFreq: 42, type: 'sine', duration: 0.35, gain: 0.42 });
      this._playNoise({ time: t + 0.08, freq: 2600, endFreq: 600, duration: 0.22, gain: 0.28, filterType: 'bandpass', q: 1.5 });
    }

    playPiercingBlood() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // Compression hiss -> sonic crack & laser beam roar
      this._playNoise({ time: t, freq: 4200, endFreq: 7200, duration: 0.16, gain: 0.22, filterType: 'bandpass', q: 3 });
      const shot = t + 0.16;
      this._playTone({ time: shot, freq: 1850, endFreq: 260, type: 'sawtooth', duration: 0.42, gain: 0.3 });
      this._playTone({ time: shot, freq: 150, endFreq: 30, type: 'sine', duration: 0.5, gain: 0.48 });
      this._playNoise({ time: shot, freq: 3400, endFreq: 400, duration: 0.38, gain: 0.35, filterType: 'bandpass', q: 0.9 });
    }

    playPlasmaWave() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 110, endFreq: 520, type: 'sawtooth', duration: 0.65, gain: 0.25 });
      const blast = t + 0.62;
      this._playTone({ time: blast, freq: 180, endFreq: 28, type: 'sine', duration: 0.8, gain: 0.58 });
      this._playTone({ time: blast, freq: 440, endFreq: 140, type: 'sawtooth', duration: 0.65, gain: 0.28 });
      this._playNoise({ time: blast, freq: 2400, endFreq: 320, duration: 0.65, gain: 0.42, filterType: 'bandpass', q: 0.8 });
    }

    playNaoyaDash() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 980, endFreq: 420, type: 'triangle', duration: 0.07, gain: 0.1 });
      this._playNoise({ time: t, freq: 4400, endFreq: 1600, duration: 0.06, gain: 0.08, filterType: 'highpass' });
    }

    playShoveImpact() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 140, endFreq: 35, type: 'sine', duration: 0.32, gain: 0.48 });
      this._playNoise({ time: t, freq: 700, endFreq: 180, duration: 0.22, gain: 0.3 });
    }

    playStarRage(chainLevel = 1) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const boost = Math.min(4, chainLevel) * 40;
      // Heavy virtual-mass crunch + golden chime
      this._playTone({ time: t, freq: 180 + boost, endFreq: 26, type: 'sine', duration: 0.55, gain: 0.56 });
      this._playTone({ time: t, freq: 145, endFreq: 34, type: 'sawtooth', duration: 0.4, gain: 0.32 });
      this._playNoise({ time: t, freq: 2400, endFreq: 320, duration: 0.32, gain: 0.36, filterType: 'bandpass', q: 0.9 });
      this._playTone({ time: t + 0.03, freq: 783.99, endFreq: 1046.5, type: 'triangle', duration: 0.38, gain: 0.18 });
      this._playTone({ time: t + 0.08, freq: 1174.66, type: 'sine', duration: 0.42, gain: 0.14 });
    }

    playGravityPulse() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 190, endFreq: 48, type: 'sine', duration: 0.42, gain: 0.34 });
      this._playTone({ time: t + 0.04, freq: 95, endFreq: 36, type: 'triangle', duration: 0.45, gain: 0.26 });
    }

    playUzumaki() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 90, endFreq: 380, type: 'sawtooth', duration: 0.75, gain: 0.26 });
      this._playNoise({ time: t, freq: 600, endFreq: 3600, duration: 0.8, gain: 0.24, filterType: 'bandpass', q: 1.6 });
      this._playTone({ time: t + 0.65, freq: 160, endFreq: 34, type: 'sine', duration: 0.55, gain: 0.45 });
    }

    playTrueUzumaki() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 72, endFreq: 540, type: 'sawtooth', duration: 0.95, gain: 0.34 });
      this._playTone({ time: t + 0.08, freq: 144, endFreq: 720, type: 'square', duration: 0.88, gain: 0.18 });
      this._playNoise({ time: t, freq: 450, endFreq: 4800, duration: 1.0, gain: 0.32, filterType: 'bandpass', q: 1.4 });
      const drop = t + 0.9;
      this._playTone({ time: drop, freq: 210, endFreq: 24, type: 'sine', duration: 0.75, gain: 0.58 });
      this._playNoise({ time: drop, freq: 2600, endFreq: 220, duration: 0.55, gain: 0.42, filterType: 'bandpass', q: 0.8 });
    }

    playMahitoOrbSpawn() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 480, endFreq: 160, type: 'sawtooth', duration: 0.42, gain: 0.22 });
      this._playTone({ time: t + 0.05, freq: 240, endFreq: 95, type: 'triangle', duration: 0.48, gain: 0.26 });
      this._playNoise({ time: t, freq: 1800, endFreq: 600, duration: 0.35, gain: 0.16, filterType: 'bandpass', q: 2.2 });
    }

    playTransfigurationKill() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 280, endFreq: 34, type: 'sawtooth', duration: 0.65, gain: 0.48 });
      this._playTone({ time: t, freq: 620, endFreq: 78, type: 'square', duration: 0.45, gain: 0.3 });
      this._playNoise({ time: t, freq: 3400, endFreq: 180, duration: 0.6, gain: 0.45, filterType: 'bandpass', q: 1.0 });
      this._playTone({ time: t + 0.12, freq: 140, endFreq: 22, type: 'sine', duration: 0.8, gain: 0.58 });
    }

    playLimitlessTechnique(stage = 1) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      if (stage === 1) {
        // Lapse Blue
        this._playTone({ time: t, freq: 620, endFreq: 180, type: 'sine', duration: 0.36, gain: 0.34 });
        this._playTone({ time: t + 0.04, freq: 920, endFreq: 420, type: 'triangle', duration: 0.28, gain: 0.18 });
      } else if (stage === 2) {
        // Reversal Red
        this._playTone({ time: t, freq: 160, endFreq: 680, type: 'sawtooth', duration: 0.3, gain: 0.3 });
        this._playTone({ time: t + 0.12, freq: 240, endFreq: 32, type: 'sine', duration: 0.4, gain: 0.45 });
      } else if (stage === 3) {
        // Imaginary Purple
        this._playTone({ time: t, freq: 260, endFreq: 44, type: 'sawtooth', duration: 0.48, gain: 0.36 });
        this._playTone({ time: t + 0.05, freq: 880, endFreq: 220, type: 'triangle', duration: 0.42, gain: 0.24 });
      } else {
        // Hollow Purple
        this._playTone({ time: t, freq: 120, endFreq: 860, type: 'sawtooth', duration: 0.35, gain: 0.28 });
        const boom = t + 0.22;
        this._playTone({ time: boom, freq: 220, endFreq: 24, type: 'sine', duration: 0.72, gain: 0.6 });
        this._playNoise({ time: boom, freq: 3200, endFreq: 240, duration: 0.55, gain: 0.42, filterType: 'bandpass', q: 0.8 });
      }
    }

    playRCT() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this._playTone({ time: t + idx * 0.06, freq: f, type: 'sine', duration: 0.22, gain: 0.18 });
      });
    }

    playInfinityActivate() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 440, endFreq: 1320, type: 'sine', duration: 0.34, gain: 0.24 });
      this._playTone({ time: t + 0.08, freq: 880, endFreq: 1760, type: 'triangle', duration: 0.32, gain: 0.16 });
    }

    playInfinityBlock() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastInfBlockTime < 0.05) return;
      this.lastInfBlockTime = now;
      this._playTone({ time: now, freq: 1280 + Math.random() * 220, endFreq: 840, type: 'sine', duration: 0.08, gain: 0.08 });
    }

    playWorldCuttingSlash() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 1400, endFreq: 65, type: 'sawtooth', duration: 0.42, gain: 0.42 });
      this._playNoise({ time: t, freq: 5200, endFreq: 420, duration: 0.36, gain: 0.4, filterType: 'bandpass', q: 0.9 });
    }

    playSoulStrike() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 980, endFreq: 180, type: 'triangle', duration: 0.08, gain: 0.24 });
      const hit = t + 0.05;
      this._playTone({ time: hit, freq: 195, endFreq: 26, type: 'sine', duration: 0.55, gain: 0.58 });
      this._playTone({ time: hit, freq: 392, endFreq: 587.33, type: 'triangle', duration: 0.35, gain: 0.2 });
      this._playTone({ time: hit + 0.03, freq: 783.99, endFreq: 1174.66, type: 'sine', duration: 0.38, gain: 0.16 });
      this._playNoise({ time: hit, freq: 3200, endFreq: 400, duration: 0.3, gain: 0.34, filterType: 'bandpass', q: 1.0 });
    }

    playDomainAmpImpact() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 145, endFreq: 32, type: 'sine', duration: 0.28, gain: 0.42 });
      this._playTone({ time: t, freq: 220, endFreq: 75, type: 'sawtooth', duration: 0.18, gain: 0.22 });
      this._playNoise({ time: t, freq: 1100, endFreq: 240, duration: 0.2, gain: 0.24, filterType: 'lowpass' });
    }

    playShrineClashWin() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [587.33, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        this._playTone({ time: t + idx * 0.045, freq: f, type: 'triangle', duration: 0.28, gain: 0.2 });
      });
      this._playNoise({ time: t, freq: 4200, endFreq: 800, duration: 0.3, gain: 0.24, filterType: 'bandpass' });
    }

    playUnsealFlash() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 320, endFreq: 1240, type: 'triangle', duration: 0.35, gain: 0.22 });
      this._playNoise({ time: t + 0.08, freq: 4800, endFreq: 900, duration: 0.32, gain: 0.28, filterType: 'bandpass' });
    }

    playMahoragaSummon() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 65.4, endFreq: 38, type: 'sawtooth', duration: 0.9, gain: 0.35 });
      this._playTone({ time: t + 0.1, freq: 110, type: 'triangle', duration: 0.85, gain: 0.28 });
      this._playNoise({ time: t, freq: 520, endFreq: 180, duration: 0.75, gain: 0.26, filterType: 'lowpass' });
    }

    playWheelSpin(spinNum = 1) {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const pitch = 392 + spinNum * 65;
      // Dharma wheel click + resonant bronze chime
      this._playNoise({ time: t, freq: 2400, endFreq: 900, duration: 0.09, gain: 0.24, filterType: 'bandpass' });
      this._playTone({ time: t + 0.04, freq: pitch, type: 'sine', duration: 0.55, gain: 0.32 });
      this._playTone({ time: t + 0.04, freq: pitch * 1.5, type: 'triangle', duration: 0.45, gain: 0.14 });
    }

    playWheelReverse() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 520, endFreq: 260, type: 'triangle', duration: 0.26, gain: 0.24 });
    }

    playAdaptationComplete() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 293.66, type: 'sine', duration: 0.7, gain: 0.35 });
      this._playTone({ time: t + 0.06, freq: 440, type: 'triangle', duration: 0.65, gain: 0.24 });
      this._playTone({ time: t + 0.12, freq: 587.33, type: 'sawtooth', duration: 0.6, gain: 0.18 });
      this._playNoise({ time: t + 0.18, freq: 3600, endFreq: 420, duration: 0.5, gain: 0.32, filterType: 'bandpass' });
    }

    playUltimateWorldSlash() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      // Sudden high tear -> Reality-severing cleave boom
      this._playTone({ time: t, freq: 2100, endFreq: 90, type: 'sawtooth', duration: 0.52, gain: 0.45 });
      this._playTone({ time: t, freq: 1200, endFreq: 48, type: 'square', duration: 0.48, gain: 0.3 });
      this._playNoise({ time: t, freq: 6400, endFreq: 220, duration: 0.65, gain: 0.48, filterType: 'bandpass', q: 0.8 });
      this._playTone({ time: t + 0.08, freq: 165, endFreq: 22, type: 'sine', duration: 1.05, gain: 0.62 });
    }

    playKamehamehaCharge() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 220, endFreq: 880, type: 'sine', duration: 0.52, gain: 0.32 });
      this._playTone({ time: t + 0.05, freq: 330, endFreq: 1320, type: 'triangle', duration: 0.48, gain: 0.22 });
      this._playNoise({ time: t, freq: 1600, endFreq: 4200, duration: 0.5, gain: 0.16, filterType: 'bandpass' });
    }

    playKamehamehaFire() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this._playTone({ time: t, freq: 1100, endFreq: 180, type: 'sawtooth', duration: 0.78, gain: 0.42 });
      this._playTone({ time: t, freq: 150, endFreq: 38, type: 'sine', duration: 0.95, gain: 0.55 });
      this._playNoise({ time: t, freq: 2800, endFreq: 380, duration: 0.85, gain: 0.42, filterType: 'lowpass' });
    }
  }

  global.Game = global.Game || {};
  global.Game.AudioManager = AudioManager;
})(window);
