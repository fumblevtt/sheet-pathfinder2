import { expect, test } from 'bun:test';

import de from '../lang/de.json';
import en from '../lang/en.json';

const placeholders = (texts: Record<string, string>) =>
  Object.entries(texts).map(([key, text]) => [key, (text.match(/\{\w+\}/g) ?? []).sort()]);

test('both languages have the same keys and placeholders', () => {
  expect(placeholders(de)).toEqual(placeholders(en));
});
