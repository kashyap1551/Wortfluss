// The gates, one OK line each. The first failure prints the tool's own output and stops.
import { spawnSync } from 'node:child_process';
import { stripVTControlCharacters } from 'node:util';

const steps: [name: string, command: string, args: string[]][] = [
  ['tsc', 'npx', ['--no-install', 'tsc', '--noEmit']],
  ['lint', 'npx', ['--no-install', 'eslint', '.']],
  ['unit tests', 'npx', ['--no-install', 'vitest', 'run']],
  ['content:check', 'npm', ['run', '--silent', 'content:check']],
  ['build', 'npx', ['--no-install', 'vite', 'build']],
];

for (const [name, command, args] of steps) {
  const run = spawnSync(command, args, { encoding: 'utf8', shell: process.platform === 'win32' });
  const output = stripVTControlCharacters(`${run.stdout ?? ''}${run.stderr ?? ''}`);
  if (run.status !== 0) {
    console.error(output);
    console.error(`FAIL ${name}`);
    process.exit(1);
  }
  const summary =
    name === 'unit tests' ? output.match(/Tests\s+(\d+ passed[^\n]*)/)?.[1] :
    name === 'content:check' ? output.trim().split('\n').at(-1) : undefined;
  console.log(`OK ${name}${summary ? ` (${summary.trim()})` : ''}`);
}
