import { Progress } from './progress/progress.ts';
import { browserSpeaker } from './speech/speaker.ts';

/** What this browser keeps of the learner's progress (in localStorage, where it can), and its own voice. One of each for the visit. */
export const progress = new Progress(() => localStorage);
export const speaker = browserSpeaker();
