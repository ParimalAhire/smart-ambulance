import { describe, expect, it } from 'vitest';
import { en } from './en';
import { hi } from './hi';
import { mr } from './mr';

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

describe.each([
  ['hi', hi],
  ['mr', mr],
])('%s', (_, messages) => {
  it('has every string, non-empty, with the same placeholders', () => {
    for (const [key, text] of Object.entries(en)) {
      const other = messages[key as keyof typeof en];
      expect(other, key).toBeTruthy();
      expect(placeholders(other), key).toBe(placeholders(text));
    }
    expect(Object.keys(messages).sort()).toEqual(Object.keys(en).sort());
  });
});
