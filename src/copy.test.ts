import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const EM_DASH = String.fromCharCode(0x2014);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe('UI copy', () => {
  it('has no em dashes anywhere in src or index.html', () => {
    const all = [...files('src'), 'index.html'];
    const hits = all.filter((f) => readFileSync(f, 'utf8').includes(EM_DASH));
    expect(hits).toEqual([]);
  });
});
