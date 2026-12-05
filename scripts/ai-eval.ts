// npm run eval:ai: the Day-0 test of the live AI. It calls Groq only with both switches set in the terminal
// (see `command` below) and GROQ_API_KEY in .env.local. Without both it says what it would do and calls nothing.
// With "-- --fresh-only" it runs the retry of the fresh sentences alone.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { groqClient } from '../server/ai/groq.ts';
import { describePlan, evaluate, mayRun, type Saved, type Store } from './eval/evaluate.ts';
import { loadBank, loadCases } from './eval/inputs.ts';
import { loadSpelling } from './spelling.ts';

const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--fresh-only')) {
  console.error('The only option is --fresh-only. Nothing was called.');
  process.exit(1);
}
const freshOnly = args.length > 0;
const command = `AI_ENABLED=true AI_EVAL_GO=yes npm run eval:ai${freshOnly ? ' -- --fresh-only' : ''}`;
const path = (name: string) => fileURLToPath(new URL(`../${name}`, import.meta.url));
const runs = path('eval-runs');
const answers = path('eval-runs/answers.jsonl');

function fileStore(): Store {
  // A line cut off by an interrupted run is dropped, and that call is asked again.
  const records = (existsSync(answers) ? readFileSync(answers, 'utf8').split('\n') : []).flatMap((line) => {
    try {
      return [JSON.parse(line) as Saved];
    } catch {
      return [];
    }
  });
  return {
    records,
    add(record) {
      records.push(record);
      mkdirSync(runs, { recursive: true });
      appendFileSync(answers, `\n${JSON.stringify(record)}\n`);
    },
  };
}

const inputs = { freshOnly, cases: loadCases(), words: loadBank(), store: fileStore() };

if (!mayRun(process.env)) {
  describePlan({ ...inputs, print: console.log });
  console.log('');
  console.log('Nothing was called. To run it, with GROQ_API_KEY=... in .env.local, type in your own terminal:');
  console.log(`  ${command}`);
} else {
  const file = path('.env.local');
  const key = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')).GROQ_API_KEY : undefined;
  if (!key) {
    console.error('No GROQ_API_KEY in .env.local. Nothing was called.');
    process.exit(1);
  }
  mkdirSync(runs, { recursive: true });
  const output = path(`eval-runs/run-${new Date().toISOString().replace(/[:.]/g, '-')}.txt`);
  const print = (line: string) => {
    console.log(line);
    appendFileSync(output, `${line}\n`);
  };
  const result = await evaluate({
    ...inputs,
    print,
    spelling: loadSpelling(),
    send: groqClient({ apiKey: key, timeoutMs: 60_000 }),
    now: Date.now,
    sleep: (ms) => new Promise<void>((done) => setTimeout(done, ms)),
  });
  print(`Saved to ${output}`);
  process.exitCode = result.finished ? 0 : 2;
}
