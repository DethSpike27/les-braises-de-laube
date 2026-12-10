// Synthétiseur audio procédural Web Audio (sans aucun asset externe)
class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windOsc: AudioNode | null = null;
  private windModInterval: any = null;

  constructor() {
    // Initialisé lors du premier clic/interaction utilisateur
  }

  public initCtx() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      if (this.windGain) this.windGain.gain.setValueAtTime(0, this.ctx?.currentTime || 0);
    } else {
      this.initCtx();
      if (!this.windOsc) {
        this.startAmbientWind();
      } else if (this.windGain) {
        this.windGain.gain.setValueAtTime(0.04, this.ctx?.currentTime || 0);
      }
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // Bruit de fond : Vent polaire avec modulations dynamiques (rafales douces, sifflements ondulants)
  public startAmbientWind() {
    if (this.windOsc || this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const bufferSize = this.ctx.sampleRate * 3;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      // Filtre résonant passe-bas
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(260, this.ctx.currentTime);
      filter.Q.setValueAtTime(2.5, this.ctx.currentTime);
      this.windFilter = filter;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.setValueAtTime(this.isMuted ? 0 : 0.035, this.ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(this.windGain);
      this.windGain.connect(this.ctx.destination);

      whiteNoise.start();
      this.windOsc = whiteNoise;

      // Modulation vivante continue du vent : variation de fréquence et de volume toutes les 2-4 secondes
      if (this.windModInterval) clearInterval(this.windModInterval);
      this.windModInterval = setInterval(() => {
        if (!this.ctx || this.isMuted || !this.windFilter || !this.windGain) return;
        const now = this.ctx.currentTime;
        // Ondulation de filtre entre 180Hz (souffle sourd) et 420Hz (sifflement d'air frais)
        const targetFreq = 180 + Math.random() * 260;
        const targetGain = 0.02 + Math.random() * 0.035;
        this.windFilter.frequency.exponentialRampToValueAtTime(Math.max(80, targetFreq), now + 2.5);
        this.windGain.gain.linearRampToValueAtTime(targetGain, now + 2.5);
      }, 3000);
    } catch (e) {
      // Ignorer si audio non autorisé
    }
  }

  // Son de pas étouffé dans la neige
  public playFootstep() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(90 + Math.random() * 20, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.1);

      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.1);
    } catch (e) {}
  }

  // Son de récolte : bois ou pioche
  public playGather(biome: string) {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      if (biome === "rock" || biome === "ruins") {
        // Tintement métallique / rocheux
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(280, this.ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
      } else {
        // Craquement de bois / feuillage
        osc.type = "sine";
        osc.frequency.setValueAtTime(220, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.18);
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
      }

      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.2);
    } catch (e) {}
  }

  // Bourrasque de vent violente (éteint la torche)
  public playGustOfWind() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(120, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(340, this.ctx.currentTime + 0.5);
      osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 1.2);

      gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.28, this.ctx.currentTime + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.2);

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(450, this.ctx.currentTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 1.2);
    } catch (e) {}
  }

  // Crépitement chaleureux du feu de camp
  public playCampfire() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      // Bips de crépitement doux
      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(400 + Math.random() * 400, this.ctx.currentTime + i * 0.08);

        gain.gain.setValueAtTime(0.12, this.ctx.currentTime + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + i * 0.08 + 0.05);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + i * 0.08);
        osc.stop(this.ctx.currentTime + i * 0.08 + 0.06);
      }
    } catch (e) {}
  }

  // Découverte d'un manuscrit ou d'un trésor (accord mystique)
  public playDiscovery() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const notes = [440, 554.37, 659.25, 880]; // La, Do#, Mi, La
      notes.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime + idx * 0.1);

        gain.gain.setValueAtTime(0.15, this.ctx!.currentTime + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + idx * 0.1 + 0.6);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(this.ctx!.currentTime + idx * 0.1);
        osc.stop(this.ctx!.currentTime + idx * 0.1 + 0.6);
      });
    } catch (e) {}
  }

  // Artisanat réussi (cliquetis d'outils et clochete douce)
  public playCraftSuccess() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = "triangle";
      osc2.type = "sine";
      osc1.frequency.setValueAtTime(587.33, this.ctx.currentTime); // Ré
      osc1.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.18); // La
      osc2.frequency.setValueAtTime(880, this.ctx.currentTime + 0.1);

      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start();
      osc2.start(this.ctx.currentTime + 0.08);
      osc1.stop(this.ctx.currentTime + 0.35);
      osc2.stop(this.ctx.currentTime + 0.35);
    } catch (e) {}
  }

  // Sifflement du blizzard polaire féroce
  public playBlizzardWarning() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(480, this.ctx.currentTime + 0.8);
      osc.frequency.linearRampToValueAtTime(180, this.ctx.currentTime + 1.8);

      filter.type = "bandpass";
      filter.frequency.setValueAtTime(350, this.ctx.currentTime);
      filter.Q.setValueAtTime(3.0, this.ctx.currentTime);

      gain.gain.setValueAtTime(0.02, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.24, this.ctx.currentTime + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.8);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 1.8);
    } catch (e) {}
  }

  // Embrasement final du Phare (fanfare céleste)
  public playLighthouseFanfare() {
    if (this.isMuted) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const chords = [
        { freqs: [261.63, 329.63, 392.00], time: 0 },    // Do majeur
        { freqs: [293.66, 369.99, 440.00], time: 0.4 },  // Ré majeur
        { freqs: [329.63, 415.30, 493.88], time: 0.8 },  // Mi majeur
        { freqs: [523.25, 659.25, 783.99, 1046.5], time: 1.3 }, // Do aigu éclatant
      ];

      chords.forEach(({ freqs, time }) => {
        freqs.forEach((freq) => {
          const osc = this.ctx!.createOscillator();
          const gain = this.ctx!.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, this.ctx!.currentTime + time);

          gain.gain.setValueAtTime(0.16, this.ctx!.currentTime + time);
          gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + time + 1.2);

          osc.connect(gain);
          gain.connect(this.ctx!.destination);
          osc.start(this.ctx!.currentTime + time);
          osc.stop(this.ctx!.currentTime + time + 1.2);
        });
      });
    } catch (e) {}
  }
}

export const sounds = new SoundManager();
