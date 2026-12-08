// Mesin audio prosedural WebAudio (tanpa file audio eksternal)
class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicOn = true;
  private musicTimer: number | null = null;
  private noteIdx = 0;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.stopMusic();
  }

  setMusicOn(on: boolean) {
    this.musicOn = on;
    if (!on) this.stopMusic();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  step() {
    this.playTone(130 + Math.random() * 25, 0.045, 'triangle', 0.025, 0, 90);
  }

  jump() {
    this.playTone(210, 0.11, 'triangle', 0.055, 0, 410);
  }

  land() {
    this.playTone(115, 0.06, 'triangle', 0.04, 0, 62);
  }

  click() {
    this.playTone(520, 0.05, 'square', 0.04, 0, 680);
  }

  eatApple() {
    this.playTone(523.25, 0.08, 'square', 0.07, 0);
    this.playTone(659.25, 0.09, 'square', 0.07, 0.06);
    this.playTone(783.99, 0.14, 'square', 0.08, 0.12);
  }

  correct() {
    this.playTone(523.25, 0.09, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.09, 0.08);
    this.playTone(783.99, 0.12, 'triangle', 0.09, 0.16);
    this.playTone(1046.5, 0.22, 'triangle', 0.1, 0.24);
  }

  wrong() {
    this.playTone(260, 0.14, 'sawtooth', 0.06, 0, 180);
    this.playTone(185, 0.22, 'sawtooth', 0.06, 0.12, 120);
  }

  eliminate() {
    this.playTone(320, 0.12, 'sawtooth', 0.08, 0, 140);
    this.playTone(180, 0.18, 'sawtooth', 0.07, 0.1, 80);
    this.playTone(110, 0.28, 'square', 0.06, 0.22, 55);
  }

  countdown(finalGo = false) {
    if (finalGo) {
      this.playTone(880, 0.28, 'square', 0.09, 0, 1046.5);
    } else {
      this.playTone(440, 0.12, 'square', 0.06);
    }
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.11, 0.22, 0.33, 0.48, 0.58];
    const durs = [0.1, 0.1, 0.1, 0.14, 0.09, 0.35];
    notes.forEach((n, i) => {
      this.playTone(n, durs[i], 'square', 0.07, times[i]);
    });
  }

  startMusic(tempoMs = 260) {
    if (this.muted || !this.musicOn) return;
    if (this.musicTimer !== null) return;
    // Melodi chiptune ceria ringan (tangga nada C mayor pentatonik)
    const melody = [
      261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0,
      329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 0,
    ];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicOn) {
        this.stopMusic();
        return;
      }
      const f = melody[this.noteIdx % melody.length];
      this.noteIdx++;
      if (f > 0) {
        this.playTone(f, 0.14, 'triangle', 0.022);
      }
    }, tempoMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const gameAudio = new GameAudio();
