import { expect, test } from 'bun:test';
import * as Value from '@sinclair/typebox/value';

import { BLANK, createData, dropBlankRows, getName, parse, PathfinderSchema } from './schema';

test('a new character is valid and starts at level 1 with a Hero Point', () => {
  const data = createData('Mira');
  expect(Value.Check(PathfinderSchema, data)).toBe(true);
  expect(getName(data)).toBe('Mira');
  expect([data.level, data.heroPoints, data.speed]).toEqual([1, 1, 25]);
  expect([data.meleeStrikes, data.spells, data.lores]).toEqual([[], [], []]);
  expect(data.turn).toEqual({ own: true, actions: 3, reaction: true, attacks: 0 });
});

test('parse keeps what is valid and fills in the rest', () => {
  const data = parse({
    name: 'Tomas',
    level: 7,
    skills: { religion: { rank: 2 } },
    meleeStrikes: [{ name: 'Longsword', damage: '1d8+4' }],
  });
  expect(Value.Check(PathfinderSchema, data)).toBe(true);
  expect([data.name, data.level]).toEqual(['Tomas', 7]);
  expect(data.skills.religion).toEqual({ rank: 2, item: 0 });
  expect(data.meleeStrikes).toHaveLength(1);
  expect(data.meleeStrikes[0]).toMatchObject({ name: 'Longsword', damage: '1d8+4' });
});

test('parse turns garbage into a valid sheet', () => {
  for (const garbage of [{}, null, 'hero', [1, 2], 42, { level: 'x', hp: 3 }]) {
    expect(Value.Check(PathfinderSchema, parse(garbage))).toBe(true);
  }
});

test('rows never filled in are dropped, all others stay in order', () => {
  const data = createData('Mira');
  data.held = [{ name: 'Rope', bulk: 'L' }, BLANK.held, { name: '', bulk: '1' }];
  data.rangedStrikes = [BLANK.rangedStrikes, { ...BLANK.rangedStrikes, damage: '1d6' }];
  const cleaned = dropBlankRows(data);
  expect(cleaned.held).toEqual([
    { name: 'Rope', bulk: 'L' },
    { name: '', bulk: '1' },
  ]);
  expect(cleaned.rangedStrikes.map(({ damage }) => damage)).toEqual(['1d6']);
});

test('conditions stored as text by version 1.0.0 are recognized in both languages', () => {
  expect(parse({ conditions: 'Frightened 2, off-guard; Persistent damage 5' }).conditions).toEqual([
    { name: 'frightened', value: 2 },
    { name: 'offGuard', value: 0 },
    { name: 'Persistent damage', value: 5 },
  ]);
  expect(parse({ conditions: 'Verängstigt 1\nLiegend' }).conditions).toEqual([
    { name: 'frightened', value: 1 },
    { name: 'prone', value: 0 },
  ]);
  expect(parse({ conditions: ' , ' }).conditions).toEqual([]);
});

test('a portrait must be a small image', () => {
  const portrait = 'data:image/jpeg;base64,AAAA';
  expect(parse({ portrait }).portrait).toBe(portrait);
  for (const wrong of ['https://example.com/a.png', 'data:text/html;base64,AAAA', 7]) {
    expect(parse({ portrait: wrong }).portrait).toBe('');
  }
});
