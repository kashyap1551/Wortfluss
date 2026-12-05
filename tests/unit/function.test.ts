import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));

/**
 * Vercel turns the function's files into .js one by one, with this tsconfig. Without the rewriting of `.ts` imports
 * its build succeeds and the function then fails to start (seen with `vercel build`, 2026-12-05).
 */
describe('the Vercel function as built', () => {
  it('starts from its compiled files, and without a key says so', () => {
    const { config } = ts.readConfigFile(join(root, 'tsconfig.json'), (path) => readFileSync(path, 'utf8'));
    const { options } = ts.convertCompilerOptionsFromJson(config.compilerOptions, root);
    const out = mkdtempSync(join(tmpdir(), 'wortfluss-function-'));
    try {
      const queue = ['api/judge.ts'];
      for (const file of queue) {
        const source = readFileSync(join(root, file), 'utf8');
        for (const { fileName } of ts.preProcessFile(source).importedFiles) {
          const next = fileName.startsWith('.') ? posix.join(posix.dirname(file), fileName) : null;
          if (next && !queue.includes(next)) queue.push(next);
        }
        const target = join(out, file.replace(/\.ts$/, '.js'));
        mkdirSync(dirname(target), { recursive: true });
        // The chapter files go along as they are.
        writeFileSync(target, file.endsWith('.ts') ? ts.transpileModule(source, { compilerOptions: { ...options, noEmit: false }, fileName: file }).outputText : source);
      }
      writeFileSync(join(out, 'package.json'), '{"type":"module"}');
      const script = `
        const { POST } = await import(${JSON.stringify(pathToFileURL(join(out, 'api/judge.js')).href)});
        const body = JSON.stringify({ en: 'We live in a small flat.', ref: 'Wir wohnen in einer kleinen Wohnung.', answer: 'Wir leben in einer kleinen Wohnung.' });
        const response = await POST(new Request('https://example.test/api/judge', { method: 'POST', headers: { 'content-type': 'application/json' }, body }));
        console.log(response.status);
      `;
      const env = { ...process.env };
      delete env.GROQ_API_KEY;
      const run = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: out, env, encoding: 'utf8' });
      expect(run.stdout.trim(), run.stderr).toBe('503');
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
