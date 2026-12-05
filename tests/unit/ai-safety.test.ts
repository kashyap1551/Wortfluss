import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('keeping the key and the switch safe', () => {
  it('denies Claude Code any command with the go switch', () => {
    const { permissions } = JSON.parse(read('.claude/settings.json')) as { permissions: { deny: string[] } };
    expect(permissions.deny).toContain('Bash(*AI_EVAL_GO*)');
    expect(permissions.deny).toContain('Read(**/.env*)');
  });

  it('keeps key files and run output out of git', () => {
    const ignored = read('.gitignore').split('\n');
    expect(ignored).toContain('.env*');
    expect(ignored).toContain('eval-runs/');
  });

  it('puts nothing of the AI layer into the browser', () => {
    // The browser may name Groq in words (the privacy line); it may not hold its code, its address or a key.
    const files = readdirSync(new URL('../../src/', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) expect(read(`src/${file}`), file).not.toMatch(/server\/|groq\.com|API_KEY/i);
  });
});
