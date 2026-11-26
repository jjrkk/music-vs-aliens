import * as Tone from 'tone';
import { TRACKS, type TrackDefinition, type TrackId } from './tracks';

export type SfxName =
  | 'menuMove'
  | 'menuConfirm'
  | 'menuCancel'
  | 'wooferBark'
  | 'vinylDrop'
  | 'skipGlitch'
  | 'hit'
  | 'grooveChime'
  | 'victory'
  | 'guitarStrum';

interface DisposableNode {
  dispose: () => void;
}

class SoundEngine {
  private unlocked = false;
  private unlockPromise: Promise<boolean> | null = null;
  private muted = false;
  private masterGain: Tone.Gain | null = null;
  private limiter: Tone.Limiter | null = null;

  private activeTrackId: TrackId | null = null;
  private queuedTrackId: TrackId | null = null;
  private activeParts: Tone.Part[] = [];
  private activeNodes: DisposableNode[] = [];
  private stingerTimeoutId: number | null = null;

  private ensureMasterBus(): Tone.Gain {
    if (!this.masterGain) {
      this.limiter = new Tone.Limiter(-2).toDestination();
      this.masterGain = new Tone.Gain(this.muted ? 0 : 0.72).connect(this.limiter);
    }
    return this.masterGain;
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public async unlock(): Promise<boolean> {
    if (this.unlocked) return true;
    if (this.unlockPromise) return this.unlockPromise;

    this.unlockPromise = (async () => {
      try {
        await Tone.start();
        this.ensureMasterBus();
        this.unlocked = true;
        if (this.queuedTrackId) {
          const pending = this.queuedTrackId;
          this.queuedTrackId = null;
          this.playTrack(pending);
        }
        return true;
      } catch {
        return false;
      } finally {
        this.unlockPromise = null;
      }
    })();

    return this.unlockPromise;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    Tone.getDestination().mute = muted;
    if (this.masterGain) {
      this.masterGain.gain.rampTo(muted ? 0 : 0.72, 0.04);
    }
  }

  public getActiveTrackId(): TrackId | null {
    return this.activeTrackId;
  }

  public stopAll(): void {
    if (this.stingerTimeoutId !== null) {
      window.clearTimeout(this.stingerTimeoutId);
      this.stingerTimeoutId = null;
    }

    const transport = Tone.getTransport();
    transport.stop();
    transport.cancel(0);
    transport.position = 0;

    for (const part of this.activeParts) {
      try {
        part.stop();
        part.dispose();
      } catch {
        // Already disposed
      }
    }
    this.activeParts = [];

    for (const node of this.activeNodes) {
      try {
        node.dispose();
      } catch {
        // Already disposed
      }
    }
    this.activeNodes = [];
    this.activeTrackId = null;
  }

  public playTrack(trackId: TrackId, options?: { forceRestart?: boolean }): void {
    if (!this.unlocked) {
      this.queuedTrackId = trackId;
      return;
    }

    if (this.activeTrackId === trackId && !options?.forceRestart) {
      return;
    }

    const track = TRACKS[trackId];
    if (!track) return;

    this.stopAll();
    this.activeTrackId = trackId;

    const bus = this.ensureMasterBus();
    const trackFilter = new Tone.Filter({ type: 'lowpass', frequency: 5200, rolloff: -12 }).connect(
      bus,
    );
    this.activeNodes.push(trackFilter);

    const chordSynth = this.createChordVoice(track, trackFilter);
    const leadSynth = this.createLeadVoice(track, trackFilter);
    const bassSynth = this.createBassVoice(track, trackFilter);
    const drums = this.createDrumKit(trackFilter);

    const transport = Tone.getTransport();
    transport.bpm.value = track.bpm;
    transport.swing = track.swing ?? 0;
    transport.swingSubdivision = '8n';

    if (track.chords.length > 0) {
      const chordPart = new Tone.Part((time, step) => {
        chordSynth.triggerAttackRelease(step.notes, step.duration, time, step.velocity ?? 0.45);
      }, track.chords);
      chordPart.loop = true;
      chordPart.loopEnd = track.loopEnd;
      chordPart.start(0);
      this.activeParts.push(chordPart);
    }

    if (track.lead.length > 0) {
      const leadPart = new Tone.Part((time, step) => {
        leadSynth.triggerAttackRelease(step.note, step.duration, time, step.velocity ?? 0.45);
      }, track.lead);
      leadPart.loop = true;
      leadPart.loopEnd = track.loopEnd;
      leadPart.start(0);
      this.activeParts.push(leadPart);
    }

    if (track.bass.length > 0) {
      const bassPart = new Tone.Part((time, step) => {
        bassSynth.triggerAttackRelease(step.note, step.duration, time, step.velocity ?? 0.6);
      }, track.bass);
      bassPart.loop = true;
      bassPart.loopEnd = track.loopEnd;
      bassPart.start(0);
      this.activeParts.push(bassPart);
    }

    if (track.drums.length > 0) {
      const drumPart = new Tone.Part((time, step) => {
        const vel = step.velocity ?? 0.5;
        if (step.kind === 'kick') {
          drums.kick.triggerAttackRelease('C1', '8n', time, vel);
        } else if (step.kind === 'snare') {
          drums.snare.triggerAttackRelease('16n', time, vel * 0.72);
        } else if (step.kind === 'rim') {
          drums.rim.triggerAttackRelease('E4', '32n', time, vel * 0.65);
        } else if (step.kind === 'hat') {
          drums.hat.triggerAttackRelease('32n', time, vel * 0.45);
        }
      }, track.drums);
      drumPart.loop = true;
      drumPart.loopEnd = track.loopEnd;
      drumPart.start(0);
      this.activeParts.push(drumPart);
    }

    transport.start('+0.03');
  }

  /**
   * Plays a vinyl track as a temporary burst (e.g., battle summon stinger)
   * and seamlessly resumes the previous BGM afterward.
   */
  public playStinger(trackId: TrackId, durationMs = 2200, resumeTrackId?: TrackId): void {
    const resumeTarget = resumeTrackId ?? this.activeTrackId ?? undefined;
    this.playTrack(trackId, { forceRestart: true });
    this.stingerTimeoutId = window.setTimeout(() => {
      this.stingerTimeoutId = null;
      if (resumeTarget) {
        this.playTrack(resumeTarget, { forceRestart: true });
      }
    }, durationMs);
  }

  private createChordVoice(
    track: TrackDefinition,
    dest: Tone.ToneAudioNode,
  ): Tone.PolySynth {
    switch (track.chordVoice) {
      case 'rhodes': {
        const chorus = new Tone.Chorus({ frequency: 1.4, delayTime: 3.5, depth: 0.25, wet: 0.28 })
          .connect(dest)
          .start();
        const synth = new Tone.PolySynth(Tone.FMSynth, {
          harmonicity: 2,
          modulationIndex: 1.8,
          oscillator: { type: 'sine' },
          modulation: { type: 'triangle' },
          envelope: { attack: 0.02, decay: 0.45, sustain: 0.35, release: 0.6 },
          modulationEnvelope: { attack: 0.01, decay: 0.25, sustain: 0.1, release: 0.3 },
          volume: -12,
        }).connect(chorus);
        this.activeNodes.push(synth, chorus);
        return synth;
      }
      case 'organ': {
        const vibrato = new Tone.Vibrato({ frequency: 4.5, depth: 0.08, wet: 0.35 }).connect(dest);
        const synth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.03, decay: 0.2, sustain: 0.72, release: 0.35 },
          volume: -11,
        }).connect(vibrato);
        this.activeNodes.push(synth, vibrato);
        return synth;
      }
      case 'pad': {
        const vibrato = new Tone.Vibrato({ frequency: 1.8, depth: 0.22, wet: 0.55 }).connect(dest);
        const filter = new Tone.Filter({ type: 'lowpass', frequency: 1700 }).connect(vibrato);
        const synth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'fatsawtooth', spread: 24, count: 2 },
          envelope: { attack: 0.25, decay: 0.4, sustain: 0.65, release: 0.9 },
          volume: -15,
        }).connect(filter);
        this.activeNodes.push(synth, filter, vibrato);
        return synth;
      }
      case 'fuzz': {
        const distortion = new Tone.Distortion({ distortion: 0.42, wet: 0.55 }).connect(dest);
        const filter = new Tone.Filter({ type: 'lowpass', frequency: 2400 }).connect(distortion);
        const synth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'square' },
          envelope: { attack: 0.008, decay: 0.18, sustain: 0.45, release: 0.12 },
          volume: -16,
        }).connect(filter);
        this.activeNodes.push(synth, filter, distortion);
        return synth;
      }
      case 'jazz_stab': {
        const filter = new Tone.Filter({ type: 'lowpass', frequency: 2600 }).connect(dest);
        const synth = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.01, decay: 0.16, sustain: 0.22, release: 0.2 },
          volume: -10,
        }).connect(filter);
        this.activeNodes.push(synth, filter);
        return synth;
      }
    }
  }

  private createLeadVoice(
    track: TrackDefinition,
    dest: Tone.ToneAudioNode,
  ): Tone.MonoSynth | Tone.Synth {
    switch (track.leadVoice) {
      case 'airy_sine': {
        const delay = new Tone.FeedbackDelay({ delayTime: '8n.', feedback: 0.22, wet: 0.22 }).connect(
          dest,
        );
        const synth = new Tone.Synth({
          oscillator: { type: 'sine' },
          envelope: { attack: 0.04, decay: 0.3, sustain: 0.4, release: 0.5 },
          volume: -12,
        }).connect(delay);
        this.activeNodes.push(synth, delay);
        return synth;
      }
      case 'sine': {
        const vibrato = new Tone.Vibrato({ frequency: 3.4, depth: 0.12, wet: 0.4 }).connect(dest);
        const synth = new Tone.Synth({
          oscillator: { type: 'sine' },
          envelope: { attack: 0.03, decay: 0.25, sustain: 0.45, release: 0.4 },
          volume: -11,
        }).connect(vibrato);
        this.activeNodes.push(synth, vibrato);
        return synth;
      }
      case 'chip_tri': {
        const synth = new Tone.Synth({
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.01, decay: 0.16, sustain: 0.35, release: 0.18 },
          volume: -10,
        }).connect(dest);
        this.activeNodes.push(synth);
        return synth;
      }
      case 'chip_square': {
        const filter = new Tone.Filter({ type: 'lowpass', frequency: 2200 }).connect(dest);
        const synth = new Tone.Synth({
          oscillator: { type: 'pulse', width: 0.32 },
          envelope: { attack: 0.008, decay: 0.15, sustain: 0.3, release: 0.14 },
          volume: -15,
        }).connect(filter);
        this.activeNodes.push(synth, filter);
        return synth;
      }
      case 'theremin': {
        const vibrato = new Tone.Vibrato({ frequency: 5.8, depth: 0.22, wet: 0.7 }).connect(dest);
        const synth = new Tone.Synth({
          oscillator: { type: 'sine' },
          portamento: 0.09,
          envelope: { attack: 0.06, decay: 0.2, sustain: 0.7, release: 0.3 },
          volume: -12,
        }).connect(vibrato);
        this.activeNodes.push(synth, vibrato);
        return synth;
      }
      case 'fuzz_lead': {
        const dist = new Tone.Distortion({ distortion: 0.45, wet: 0.5 }).connect(dest);
        const filter = new Tone.Filter({ type: 'lowpass', frequency: 2100 }).connect(dist);
        const synth = new Tone.MonoSynth({
          oscillator: { type: 'square' },
          filter: { Q: 2, type: 'lowpass', rolloff: -12 },
          envelope: { attack: 0.008, decay: 0.16, sustain: 0.45, release: 0.12 },
          volume: -16,
        }).connect(filter);
        this.activeNodes.push(synth, filter, dist);
        return synth;
      }
    }
  }

  private createBassVoice(track: TrackDefinition, dest: Tone.ToneAudioNode): Tone.MonoSynth {
    switch (track.bassVoice) {
      case 'warm_sub': {
        const synth = new Tone.MonoSynth({
          oscillator: { type: 'triangle' },
          filter: { type: 'lowpass', frequency: 540, Q: 1 },
          envelope: { attack: 0.02, decay: 0.25, sustain: 0.55, release: 0.3 },
          volume: -9,
        }).connect(dest);
        this.activeNodes.push(synth);
        return synth;
      }
      case 'bouncy_tri': {
        const synth = new Tone.MonoSynth({
          oscillator: { type: 'triangle' },
          filter: { type: 'lowpass', frequency: 900, Q: 1.4 },
          envelope: { attack: 0.008, decay: 0.18, sustain: 0.35, release: 0.16 },
          volume: -9,
        }).connect(dest);
        this.activeNodes.push(synth);
        return synth;
      }
      case 'funk_saw': {
        const synth = new Tone.MonoSynth({
          oscillator: { type: 'sawtooth' },
          filter: { type: 'lowpass', frequency: 820, Q: 2.2 },
          filterEnvelope: {
            attack: 0.01,
            decay: 0.15,
            sustain: 0.25,
            release: 0.15,
            baseFrequency: 180,
            octaves: 2.4,
          },
          envelope: { attack: 0.008, decay: 0.18, sustain: 0.32, release: 0.14 },
          volume: -11,
        }).connect(dest);
        this.activeNodes.push(synth);
        return synth;
      }
      case 'rock_fuzz': {
        const dist = new Tone.Distortion({ distortion: 0.3, wet: 0.4 }).connect(dest);
        const synth = new Tone.MonoSynth({
          oscillator: { type: 'sawtooth' },
          filter: { type: 'lowpass', frequency: 750, Q: 1.5 },
          envelope: { attack: 0.006, decay: 0.16, sustain: 0.45, release: 0.12 },
          volume: -11,
        }).connect(dist);
        this.activeNodes.push(synth, dist);
        return synth;
      }
    }
  }

  private createDrumKit(dest: Tone.ToneAudioNode) {
    const kick = new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 4,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.003, decay: 0.22, sustain: 0.01, release: 0.25 },
      volume: -9,
    }).connect(dest);

    const snareFilter = new Tone.Filter({ type: 'bandpass', frequency: 1800, Q: 0.9 }).connect(
      dest,
    );
    const snare = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.003, decay: 0.14, sustain: 0, release: 0.08 },
      volume: -13,
    }).connect(snareFilter);

    const rim = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.002, decay: 0.045, sustain: 0, release: 0.03 },
      volume: -14,
    }).connect(dest);

    const hatFilter = new Tone.Filter({ type: 'highpass', frequency: 6500 }).connect(dest);
    const hat = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.002, decay: 0.045, sustain: 0, release: 0.02 },
      volume: -20,
    }).connect(hatFilter);

    this.activeNodes.push(kick, snare, snareFilter, rim, hat, hatFilter);
    return { kick, snare, rim, hat };
  }

  public playSfx(name: SfxName): void {
    if (!this.unlocked || this.muted) return;
    const bus = this.ensureMasterBus();
    const now = Tone.now();

    switch (name) {
      case 'menuMove': {
        const synth = new Tone.Synth({
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.003, decay: 0.05, sustain: 0, release: 0.03 },
          volume: -14,
        }).connect(bus);
        synth.triggerAttackRelease('G5', '32n', now, 0.55);
        window.setTimeout(() => synth.dispose(), 220);
        break;
      }

      case 'menuConfirm': {
        const synth = new Tone.Synth({
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.004, decay: 0.09, sustain: 0.1, release: 0.12 },
          volume: -12,
        }).connect(bus);
        synth.triggerAttackRelease('C5', '16n', now, 0.65);
        synth.triggerAttackRelease('G5', '16n', now + 0.065, 0.72);
        window.setTimeout(() => synth.dispose(), 380);
        break;
      }

      case 'menuCancel': {
        const synth = new Tone.Synth({
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.004, decay: 0.08, sustain: 0, release: 0.08 },
          volume: -13,
        }).connect(bus);
        synth.triggerAttackRelease('E4', '16n', now, 0.6);
        synth.triggerAttackRelease('C4', '16n', now + 0.055, 0.55);
        window.setTimeout(() => synth.dispose(), 340);
        break;
      }

      case 'wooferBark': {
        const bark = new Tone.MembraneSynth({
          pitchDecay: 0.06,
          octaves: 2.5,
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.005, decay: 0.09, sustain: 0, release: 0.06 },
          volume: -8,
        }).connect(bus);
        bark.triggerAttackRelease('G3', '16n', now, 0.75);
        bark.triggerAttackRelease('A3', '16n', now + 0.12, 0.82);
        window.setTimeout(() => bark.dispose(), 480);
        break;
      }

      case 'vinylDrop': {
        const filter = new Tone.Filter({ type: 'bandpass', frequency: 1400, Q: 1.5 }).connect(bus);
        const crackle = new Tone.NoiseSynth({
          noise: { type: 'brown' },
          envelope: { attack: 0.005, decay: 0.18, sustain: 0.05, release: 0.1 },
          volume: -12,
        }).connect(filter);
        const swoop = new Tone.Synth({
          oscillator: { type: 'sine' },
          envelope: { attack: 0.01, decay: 0.18, sustain: 0, release: 0.08 },
          volume: -12,
        }).connect(bus);
        crackle.triggerAttackRelease('8n', now, 0.65);
        swoop.triggerAttackRelease(170, '8n', now, 0.55);
        swoop.frequency.exponentialRampToValueAtTime(480, now + 0.14);
        window.setTimeout(() => {
          crackle.dispose();
          filter.dispose();
          swoop.dispose();
        }, 520);
        break;
      }

      case 'skipGlitch': {
        const glitch = new Tone.Synth({
          oscillator: { type: 'square' },
          envelope: { attack: 0.002, decay: 0.04, sustain: 0, release: 0.02 },
          volume: -14,
        }).connect(bus);
        const notes = ['E5', 'E5', 'Bb4', 'E5', 'C4'];
        notes.forEach((n, idx) => {
          glitch.triggerAttackRelease(n, '32n', now + idx * 0.055, 0.65);
        });
        window.setTimeout(() => glitch.dispose(), 550);
        break;
      }

      case 'hit': {
        const thud = new Tone.MembraneSynth({
          pitchDecay: 0.05,
          octaves: 5,
          envelope: { attack: 0.002, decay: 0.16, sustain: 0, release: 0.08 },
          volume: -7,
        }).connect(bus);
        const snap = new Tone.NoiseSynth({
          noise: { type: 'white' },
          envelope: { attack: 0.002, decay: 0.06, sustain: 0, release: 0.04 },
          volume: -15,
        }).connect(bus);
        thud.triggerAttackRelease('G1', '16n', now, 0.85);
        snap.triggerAttackRelease('32n', now, 0.6);
        window.setTimeout(() => {
          thud.dispose();
          snap.dispose();
        }, 420);
        break;
      }

      case 'grooveChime': {
        const chime = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.005, decay: 0.25, sustain: 0.1, release: 0.35 },
          volume: -12,
        }).connect(bus);
        const arp = ['C5', 'E5', 'G5', 'B5', 'D6'];
        arp.forEach((n, idx) => {
          chime.triggerAttackRelease(n, '8n', now + idx * 0.055, 0.62);
        });
        window.setTimeout(() => chime.dispose(), 850);
        break;
      }

      case 'victory': {
        const fanfare = new Tone.Synth({
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.01, decay: 0.18, sustain: 0.35, release: 0.35 },
          volume: -10,
        }).connect(bus);
        const seq: Array<[string, number, string]> = [
          ['C5', 0, '16n'],
          ['E5', 0.1, '16n'],
          ['G5', 0.2, '16n'],
          ['B5', 0.3, '8n'],
          ['C6', 0.44, '2n'],
        ];
        for (const [note, offset, dur] of seq) {
          fanfare.triggerAttackRelease(note, dur, now + offset, 0.72);
        }
        window.setTimeout(() => fanfare.dispose(), 1400);
        break;
      }

      case 'guitarStrum': {
        const guitar = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: 'triangle' },
          envelope: { attack: 0.004, decay: 0.28, sustain: 0.12, release: 0.25 },
          volume: -11,
        }).connect(bus);
        const chord = ['E3', 'B3', 'E4', 'G#4', 'B4'];
        chord.forEach((n, idx) => {
          guitar.triggerAttackRelease(n, '8n', now + idx * 0.018, 0.62);
        });
        window.setTimeout(() => guitar.dispose(), 750);
        break;
      }
    }
  }
}

export const soundEngine = new SoundEngine();
