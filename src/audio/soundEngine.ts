class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private musicPlaying: boolean = false;
  private musicTimer: number | null = null;
  private oceanGain: GainNode | null = null;
  private oceanSource: AudioBufferSourceNode | null = null;
  private stepIndex: number = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAndStartMusic() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    if (!this.musicPlaying) {
      this.startBackgroundMusic();
    }
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) {
      this.stopBackgroundMusic();
    } else {
      const ctx = this.ensureContext();
      if (ctx) {
        this.startBackgroundMusic();
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private startBackgroundMusic() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || this.musicPlaying) return;
    this.musicPlaying = true;

    // Gentle procedural ocean wave ambience (filtered pink-ish noise)
    try {
      const bufferSize = ctx.sampleRate * 4;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        const wave = 0.55 + 0.45 * Math.sin((i / ctx.sampleRate) * Math.PI * 0.5);
        output[i] = (b0 + b1 + b2) * 0.14 * wave;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;

      const gain = ctx.createGain();
      gain.gain.value = 0.09;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();

      this.oceanSource = noise;
      this.oceanGain = gain;
    } catch {
      // Ignore audio errors on restricted environments
    }

    // Tropical marimba/kalimba gentle arpeggio loop (C major pentatonic + Fmaj7)
    const melodyHz = [
      523.25, 659.25, 783.99, 659.25,
      587.33, 698.46, 880.0, 698.46,
      523.25, 659.25, 783.99, 1046.5,
      783.99, 659.25, 587.33, 493.88,
    ];

    const playNote = () => {
      if (!this.musicPlaying || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freq = melodyHz[this.stepIndex % melodyHz.length];
      this.stepIndex++;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    };

    playNote();
    this.musicTimer = window.setInterval(playNote, 520);
  }

  private stopBackgroundMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.oceanSource) {
      try {
        this.oceanSource.stop();
        this.oceanSource.disconnect();
      } catch {
        // ignore
      }
      this.oceanSource = null;
    }
    if (this.oceanGain) {
      this.oceanGain.disconnect();
      this.oceanGain = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.12,
    delay: number = 0,
    endFreq?: number
  ) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    }

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playBlockClick() {
    this.playTone(540, 0.09, 'triangle', 0.14, 0, 720);
  }

  public playBlockReturn() {
    this.playTone(460, 0.08, 'triangle', 0.11, 0, 320);
  }

  public playCollect() {
    this.playTone(659.25, 0.12, 'sine', 0.14, 0);
    this.playTone(880.0, 0.14, 'sine', 0.14, 0.07);
    this.playTone(1174.66, 0.22, 'triangle', 0.12, 0.14);
  }

  public playCorrect() {
    this.playTone(523.25, 0.14, 'triangle', 0.15, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.15, 0.09);
    this.playTone(783.99, 0.16, 'triangle', 0.15, 0.18);
    this.playTone(1046.5, 0.34, 'triangle', 0.16, 0.27);
  }

  public playWrong() {
    this.playTone(230, 0.16, 'sawtooth', 0.09, 0, 185);
    this.playTone(175, 0.24, 'sawtooth', 0.09, 0.12, 135);
  }

  public playJump() {
    this.playTone(280, 0.14, 'sine', 0.09, 0, 520);
  }

  public playDialog() {
    this.playTone(600, 0.05, 'sine', 0.08, 0, 680);
  }

  public playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.15, idx * 0.08);
    });
  }

  public dispose() {
    this.stopBackgroundMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
