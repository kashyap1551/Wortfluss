import { describe, expect, it } from 'vitest';
import { Speaker, pickVoice, type SynthLike, type VoiceLike } from '../../src/speech/speaker';

const voice = (lang: string, localService: boolean, name = `${lang}-${localService}`): VoiceLike => ({ lang, localService, name });

/** A stand-in for speechSynthesis: voices that may arrive late, and a record of what is said. */
function standIn(initial: VoiceLike[] = []) {
  const heard: { text: string; lang: string; voice: VoiceLike | null; rate: number }[] = [];
  const listeners: (() => void)[] = [];
  const state = { voices: initial, cancelled: 0 };
  const synth: SynthLike = {
    getVoices: () => state.voices,
    speak: (u) => void heard.push({ text: u.text, lang: u.lang, voice: u.voice, rate: u.rate }),
    cancel: () => void state.cancelled++,
    addEventListener: (_name, listener) => void listeners.push(listener),
  };
  const make = (text: string) => ({ text, lang: '', voice: null as VoiceLike | null, rate: 1 });
  return { synth, make, heard, state, arrive: (voices: VoiceLike[]) => { state.voices = voices; listeners.forEach((l) => l()); } };
}

describe('the voice', () => {
  it('uses only a German voice that is on the device, so that nothing is sent anywhere', () => {
    expect(pickVoice([voice('de-DE', false), voice('en-US', true), voice('fr-FR', true)])).toBeNull();
    expect(pickVoice([])).toBeNull();
    expect(pickVoice([voice('de-DE', true, 'Anna')])?.name).toBe('Anna');
  });

  it('prefers de-DE to de-AT and de-CH, and takes another German one if it must', () => {
    expect(pickVoice([voice('de-AT', true), voice('de-DE', true, 'Anna'), voice('de-CH', true)])?.name).toBe('Anna');
    expect(pickVoice([voice('de-CH', true, 'Schweiz'), voice('de-AT', true)])?.name).toBe('Schweiz');
    expect(pickVoice([voice('de', true, 'Plain')])?.name).toBe('Plain');
  });

  it('reads a language tag written with an underscore, as some phones write it', () => {
    expect(pickVoice([voice('de_AT', true), voice('de_DE', true, 'Hans')])?.name).toBe('Hans');
    expect(pickVoice([voice('DE-de', true, 'Odd')])?.name).toBe('Odd');
  });

  it('does not take a language that only starts with the same letters', () => {
    expect(pickVoice([voice('dev', true), voice('dsb-DE', true)])).toBeNull();
  });
});

describe('the speaker', () => {
  it('is not available, and says nothing, with no German voice on the device', () => {
    const { synth, make, heard } = standIn([voice('de-DE', false), voice('en-GB', true)]);
    const speaker = new Speaker(synth, make);
    expect(speaker.available).toBe(false);
    speaker.speak('Guten Tag');
    expect(heard).toEqual([]);
  });

  it('is not available where the browser has no speech at all', () => {
    const speaker = new Speaker(undefined, (text) => ({ text, lang: '', voice: null, rate: 1 }));
    expect(speaker.available).toBe(false);
    expect(() => speaker.speak('Hallo')).not.toThrow();
  });

  it('speaks German at rate 0.9 in the voice it picked, stopping what was being said', () => {
    const { synth, make, heard, state } = standIn([voice('en-US', true), voice('de-DE', true, 'Anna')]);
    const speaker = new Speaker(synth, make);
    expect(speaker.available).toBe(true);
    speaker.speak('Ich trinke Wasser.');
    expect(heard).toEqual([{ text: 'Ich trinke Wasser.', lang: 'de-DE', voice: expect.objectContaining({ name: 'Anna' }), rate: 0.9 }]);
    expect(state.cancelled).toBe(1);
  });

  it('hears of voices that arrive late, and tells those who asked', () => {
    const { synth, make, arrive } = standIn([]);
    const speaker = new Speaker(synth, make);
    const told: boolean[] = [];
    speaker.onChange(() => told.push(speaker.available));
    expect(speaker.available).toBe(false);
    arrive([voice('de-DE', true)]);
    expect(speaker.available).toBe(true);
    expect(told).toEqual([true]);
    arrive([voice('de-DE', false)]);
    expect(speaker.available).toBe(false);
    expect(told).toEqual([true, false]);
  });

  it('does not tell again when nothing changed, and can be left', () => {
    const { synth, make, arrive } = standIn([voice('de-DE', true)]);
    const speaker = new Speaker(synth, make);
    let told = 0;
    const leave = speaker.onChange(() => told++);
    arrive([voice('de-DE', true)]);
    expect(told).toBe(0);
    leave();
    arrive([]);
    expect(told).toBe(0);
  });

  it('stops', () => {
    const { synth, make, state } = standIn([voice('de-DE', true)]);
    new Speaker(synth, make).stop();
    expect(state.cancelled).toBe(1);
  });
});
