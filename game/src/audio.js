// Gravity Harvest — all sound is synthesized live with WebAudio.
// No audio files are loaded; every effect is a short oscillator/noise burst.
export class SoundSynth {
  constructor() {
    this.audioContext = null;
    this.masterGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensureAudioContext() {
    if (this.audioContext) {
      if (this.audioContext.state === 'suspended') void this.audioContext.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    this.audioContext = new AudioContextClass();
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 0.35;
    this.masterGain.connect(this.audioContext.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  playTone(startFreq, endFreq, durationSeconds, waveType, volume) {
    if (!this.audioContext || this.muted) return;
    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + durationSeconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durationSeconds + 0.02);
  }

  playNoiseBurst(durationSeconds, volume) {
    if (!this.audioContext || this.muted) return;
    const now = this.audioContext.currentTime;
    const length = Math.floor(this.audioContext.sampleRate * durationSeconds);
    const buffer = this.audioContext.createBuffer(1, length, this.audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;
    const gain = this.audioContext.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);
    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    source.connect(filter).connect(gain).connect(this.masterGain);
    source.start(now);
  }

  playCollectSound(comboMultiplier) {
    const base = 520 + comboMultiplier * 60;
    this.playTone(base, base * 1.6, 0.14, 'sine', 0.5);
  }

  playHotCollectSound(comboMultiplier) {
    const base = 660 + comboMultiplier * 60;
    this.playTone(base, base * 2, 0.2, 'triangle', 0.55);
    this.playTone(base * 2, base * 3, 0.16, 'sine', 0.3);
  }

  playCrashSound() {
    this.playNoiseBurst(0.35, 0.7);
    this.playTone(160, 40, 0.4, 'sawtooth', 0.5);
  }

  playPulseSound() {
    this.playTone(220, 880, 0.25, 'sine', 0.45);
  }

  playWaveClearSound() {
    [523, 659, 784, 1047].forEach((freq, i) => {
      window.setTimeout(() => this.playTone(freq, freq, 0.18, 'triangle', 0.4), i * 90);
    });
  }

  playGameOverSound() {
    [392, 330, 262, 196].forEach((freq, i) => {
      window.setTimeout(() => this.playTone(freq, freq * 0.94, 0.3, 'triangle', 0.4), i * 160);
    });
  }

  startBackgroundMusic() {
    if (!this.audioContext || this.musicTimer) return;
    // A slow, quiet arpeggio loop: A minor pentatonic, one note per beat.
    const notes = [220, 261.63, 329.63, 392, 440, 392, 329.63, 261.63];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const freq = notes[this.musicStep % notes.length];
      this.musicStep += 1;
      this.playTone(freq, freq, 0.5, 'sine', 0.08);
    }, 420);
  }

  stopBackgroundMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
}
