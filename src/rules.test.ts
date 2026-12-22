import { describe, expect, test } from 'bun:test';

import {
  advancementAt,
  automaticSpellRank,
  bulkLimits,
  checkFormula,
  damageFormula,
  degreeOfSuccess,
  proficiency,
  spendHeroPoint,
  totalBulk,
} from './rules';
import { hero } from './testHero';

test('proficiency is level plus 2 per rank, and nothing when untrained', () => {
  expect([0, 1, 2, 3, 4].map((rank) => proficiency(5, rank))).toEqual([0, 7, 9, 11, 13]);
});

test('cantrips and focus spells have half the level as their rank, rounded up', () => {
  expect([1, 2, 3, 20].map(automaticSpellRank)).toEqual([1, 1, 2, 10]);
});

describe('damage', () => {
  test('damage fields become formulas, free text does not', () => {
    expect(damageFormula('1d8 + 4')).toBe('1d8+4');
    expect(damageFormula('d8+d6')).toBe('1d8+1d6');
    expect(damageFormula('2D6-1')).toBe('2D6-1');
    for (const text of ['', '1d8 fire', 'd', '+4', '1d8+']) expect(damageFormula(text)).toBeNull();
  });
});

describe('checks', () => {
  test('formula', () => {
    expect([7, 0, -2].map(checkFormula)).toEqual(['1d20+7', '1d20', '1d20-2']);
  });

  test('ten above or below the DC is critical', () => {
    expect(degreeOfSuccess(10, 30, 20)).toBe('criticalSuccess');
    expect(degreeOfSuccess(10, 29, 20)).toBe('success');
    expect(degreeOfSuccess(10, 20, 20)).toBe('success');
    expect(degreeOfSuccess(10, 19, 20)).toBe('failure');
    expect(degreeOfSuccess(10, 11, 20)).toBe('failure');
    expect(degreeOfSuccess(10, 10, 20)).toBe('criticalFailure');
  });

  test('a natural 20 or 1 shifts the result by one degree', () => {
    expect(degreeOfSuccess(20, 22, 20)).toBe('criticalSuccess');
    expect(degreeOfSuccess(20, 19, 20)).toBe('success');
    expect(degreeOfSuccess(20, 10, 20)).toBe('failure');
    expect(degreeOfSuccess(20, 40, 20)).toBe('criticalSuccess');
    expect(degreeOfSuccess(1, 30, 20)).toBe('success');
    expect(degreeOfSuccess(1, 21, 20)).toBe('failure');
    expect(degreeOfSuccess(1, 11, 20)).toBe('criticalFailure');
  });

  test('Hero Points never go below 0', () => {
    const data = hero();
    expect(spendHeroPoint(data).heroPoints).toBe(0);
    expect(spendHeroPoint(spendHeroPoint(data)).heroPoints).toBe(0);
  });
});

test('bulk adds numbers and rounds light items down to tens', () => {
  const data = hero();
  const bulks = ['2', 'L', '9L', '', '–', '1'];
  data.held = bulks.map((bulk) => ({ name: '', bulk }));
  expect(totalBulk(data)).toBe(4);
  data.consumables = Array.from({ length: 6 }, () => ({ name: '', bulk: 'l' }));
  expect(totalBulk(data)).toBe(4);
  expect(bulkLimits(data)).toEqual({ encumbered: 9, max: 14 });
});

test('feats follow the levels printed on the sheet', () => {
  const levels = Array.from({ length: 19 }, (_, index) => index + 2);
  const withFeat = (feat: string) => levels.filter((level) => advancementAt(level).feat === feat);
  expect(withFeat('general')).toEqual([3, 7, 11, 15, 19]);
  expect(withFeat('ancestry')).toEqual([5, 9, 13, 17]);
  expect(withFeat('skill')).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
  expect(levels.filter((level) => advancementAt(level).boosts)).toEqual([5, 10, 15, 20]);
  expect(advancementAt(3).classGain).toBe('feature');
  expect(advancementAt(4).classGain).toBe('feat');
});
