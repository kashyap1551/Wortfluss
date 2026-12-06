/** What of a browser's voice and speech the page uses, so that a stand-in can take their place in a test. */
export interface VoiceLike {
  lang: string;
  localService: boolean;
  name: string;
}

export interface UtteranceLike {
  text: string;
  lang: string;
  voice: VoiceLike | null;
  rate: number;
}

export interface SynthLike {
  getVoices(): VoiceLike[];
  speak(utterance: UtteranceLike): void;
  cancel(): void;
  addEventListener?(name: 'voiceschanged', listener: () => void): void;
}

/** A little slower than natural, for a learner. */
export const RATE = 0.9;

const tag = (voice: VoiceLike) => voice.lang.replace('_', '-').toLowerCase();

/**
 * A German voice that is on the device itself (`localService`), so that what is said never leaves it. de-DE first,
 * then any other German. null where there is none: then there is no Listen button.
 */
export function pickVoice(voices: readonly VoiceLike[]): VoiceLike | null {
  const german = voices.filter((voice) => voice.localService && /^de(-|$)/.test(tag(voice)));
  return german.find((voice) => tag(voice) === 'de-de') ?? german[0] ?? null;
}

/** Speaks German with the device's own voice, when it has one. Voices may arrive late; those who asked are told. */
export class Speaker {
  readonly #synth: SynthLike | undefined;
  readonly #make: (text: string) => UtteranceLike;
  readonly #listeners = new Set<() => void>();
  #voice: VoiceLike | null = null;

  constructor(synth: SynthLike | undefined, make: (text: string) => UtteranceLike) {
    this.#synth = synth;
    this.#make = make;
    this.#look();
    synth?.addEventListener?.('voiceschanged', () => {
      const had = this.available;
      this.#look();
      if (had !== this.available) this.#listeners.forEach((tell) => tell());
    });
  }

  get available(): boolean {
    return this.#voice !== null;
  }

  /** Calls `tell` when a voice appears or goes. Returns the way to stop asking. */
  onChange(tell: () => void): () => void {
    this.#listeners.add(tell);
    return () => void this.#listeners.delete(tell);
  }

  speak(text: string): void {
    if (!this.#synth || !this.#voice) return;
    const utterance = this.#make(text);
    utterance.voice = this.#voice;
    utterance.lang = this.#voice.lang;
    utterance.rate = RATE;
    this.#synth.cancel();
    this.#synth.speak(utterance);
  }

  stop(): void {
    this.#synth?.cancel();
  }

  #look(): void {
    try {
      this.#voice = this.#synth ? pickVoice(this.#synth.getVoices()) : null;
    } catch {
      this.#voice = null;
    }
  }
}

/** The browser's own speech, if it has any. */
export function browserSpeaker(): Speaker {
  let synth: SynthLike | undefined;
  try {
    synth = typeof speechSynthesis === 'undefined' ? undefined : (speechSynthesis as unknown as SynthLike);
  } catch {
    synth = undefined;
  }
  return new Speaker(synth, (text) => new SpeechSynthesisUtterance(text) as unknown as UtteranceLike);
}
