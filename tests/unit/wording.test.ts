import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TEXT } from '../../src/ui/text.ts';

describe('wording', () => {
  it('lists every English word the site shows in docs/WORDING.md', () => {
    const doc = readFileSync(new URL('../../docs/WORDING.md', import.meta.url), 'utf8');
    const missing = Object.entries(TEXT).filter(([key, value]) => !doc.includes(`| ${key} | ${value} |`));
    expect(missing).toEqual([]);
  });
});
