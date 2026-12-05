import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { ChapterFile } from '../../src/content/types.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));

describe('what the browser gets', () => {
  it('holds no key, no name of one and no address of the AI service', () => {
    const out = mkdtempSync(join(tmpdir(), 'wortfluss-dist-'));
    // A planted key in the build's environment must not find its way in.
    const planted = ['gsk', 'plantedkeyplantedkey1234567890'].join('_');
    try {
      const build = spawnSync('npx', ['--no-install', 'vite', 'build', '--outDir', out, '--emptyOutDir'], {
        cwd: root, encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production', GROQ_API_KEY: planted }, shell: process.platform === 'win32',
      });
      expect(build.status, build.stderr).toBe(0);
      const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((name) => statSync(join(out, name)).isFile());
      expect(files.some((name) => name.endsWith('.js'))).toBe(true);
      // No file so large that the build warns.
      for (const name of files) expect(statSync(join(out, name)).size, name).toBeLessThanOrEqual(500_000);
      // Each chapter is a file of its own, and the file the first page loads holds none of its sentences.
      const first = readFileSync(join(out, 'index.html'), 'utf8').match(/assets\/[^"]+\.js/g)!;
      const folder = join(root, 'content/a1');
      for (const chapter of readdirSync(folder).filter((name) => name.endsWith('.json'))) {
        const { words } = JSON.parse(readFileSync(join(folder, chapter), 'utf8')) as ChapterFile;
        const sentence = words[0]!.sentences[0]!.de;
        const holding = files.filter((name) => name.endsWith('.js') && readFileSync(join(out, name), 'utf8').includes(sentence));
        expect(holding, `${chapter}: ${sentence}`).toHaveLength(1);
        expect(first, chapter).not.toContain(holding[0]!.replaceAll('\\', '/'));
        expect(holding[0], chapter).toContain(chapter.replace('.json', '-'));
      }
      for (const name of files) {
        const content = readFileSync(join(out, name), 'latin1');
        for (const forbidden of [planted, /gsk_[A-Za-z0-9]{8,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /Bearer /, /GROQ_API_KEY/, /groq\.com/i]) {
          expect(content, name).not.toMatch(forbidden);
        }
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }, 60_000);
});
