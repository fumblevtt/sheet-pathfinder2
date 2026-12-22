import { describe, expect, test } from 'bun:test';

import {
  addCondition,
  advancementAt,
  armorClass,
  attackPenalties,
  automaticSpellRank,
  bulkLimits,
  checkFormula,
  classDc,
  damageFormula,
  degreeOfSuccess,
  gainTemporary,
  heal,
  parseConditions,
  proficiency,
  recover,
  SKILLS,
  skillModifier,
  spellAttack,
  spellDc,
  spendHeroPoint,
  statistic,
  stepCondition,
  strikeModifier,
  takeDamage,
  totalBulk,
} from './rules';
import { BLANK, createData, type PathfinderSheetData } from './schema';

/** A level 5 character with Str +4, Dex +3, Con +2, Int +1, Wis +0, Cha −1. */
function hero(): PathfinderSheetData {
  const data = createData('Mira');
  data.level = 5;
  data.attributes.str.modifier = 4;
  data.attributes.dex.modifier = 3;
  data.attributes.con.modifier = 2;
  data.attributes.int.modifier = 1;
  data.attributes.cha.modifier = -1;
  return data;
}

const skill = (data: PathfinderSheetData, key: string) => {
  const found = SKILLS.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`No skill ${key}`);
  return skillModifier(data, found);
};

describe('statistics', () => {
  test('proficiency is level plus 2 per rank, and nothing when untrained', () => {
    expect([0, 1, 2, 3, 4].map((rank) => proficiency(5, rank))).toEqual([0, 7, 9, 11, 13]);
  });

  test('a statistic adds attribute, proficiency and item bonus', () => {
    expect(statistic(hero(), 'con', { rank: 2, item: 1 })).toBe(12);
    expect(statistic(hero(), 'cha', { rank: 0, item: 0 })).toBe(-1);
  });

  test('the armor check penalty lowers only the four skills printed with it', () => {
    const data = hero();
    const before = SKILLS.map((entry) => skillModifier(data, entry));
    data.armor.checkPenalty = 2;
    const lowered = SKILLS.filter((entry, index) => skillModifier(data, entry) !== before[index]);
    expect(lowered.map(({ key }) => key)).toEqual([
      'acrobatics',
      'athletics',
      'stealth',
      'thievery',
    ]);
    data.skills.athletics.rank = 1;
    expect(skill(data, 'athletics')).toBe(4 + 7 - 2);
  });

  test('Armor Class caps Dexterity and counts a shield only while it is raised', () => {
    const data = hero();
    data.armor.ranks.medium = 1;
    expect(armorClass(data)).toBe(13);
    data.armor.worn = 'medium';
    data.armor.item = 4;
    expect(armorClass(data)).toBe(10 + 3 + 7 + 4);
    data.armor.dexCap = '1';
    expect(armorClass(data)).toBe(10 + 1 + 7 + 4);
    data.armor.dexCap = '0';
    expect(armorClass(data)).toBe(10 + 0 + 7 + 4);
    data.shield.bonus = 2;
    expect(armorClass(data)).toBe(21);
    data.shield.raised = true;
    expect(armorClass(data)).toBe(23);
  });

  test('a Dex cap never raises a low Dexterity', () => {
    const data = hero();
    data.attributes.dex.modifier = -1;
    data.armor.dexCap = '2';
    expect(armorClass(data)).toBe(9);
  });

  test('class DC, spell attack and spell DC', () => {
    const data = hero();
    data.classDc = { attribute: 'str', rank: 1, item: 0 };
    expect(classDc(data)).toBe(21);
    data.spellcasting = { attribute: 'int', attackRank: 1, dcRank: 2 };
    expect(spellAttack(data)).toBe(8);
    expect(spellDc(data)).toBe(20);
    expect([1, 2, 3, 20].map(automaticSpellRank)).toEqual([1, 1, 2, 10]);
  });
});

describe('strikes', () => {
  test('use the chosen attribute and the weapon category proficiency', () => {
    const data = hero();
    data.weaponRanks.martial = 2;
    const strike = BLANK.meleeStrikes;
    expect(strikeModifier(data, { ...strike, category: 'martial', item: 1 })).toBe(14);
    expect(strikeModifier(data, { ...strike, category: 'martial', attribute: 'dex' })).toBe(12);
    expect(attackPenalties(false)).toEqual([0, -5, -10]);
    expect(attackPenalties(true)).toEqual([0, -4, -8]);
  });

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

describe('dying', () => {
  const dying = (value: number, wounded = 0) => {
    const data = hero();
    data.hp = { ...data.hp, dying: value, wounded };
    return data;
  };
  const after = (data: PathfinderSheetData) => [data.hp.dying, data.hp.wounded];

  test('recovery checks move the dying value', () => {
    expect(after(recover(dying(3), 'criticalSuccess'))).toEqual([1, 0]);
    expect(after(recover(dying(3), 'success'))).toEqual([2, 0]);
    expect(after(recover(dying(1), 'failure'))).toEqual([2, 0]);
    expect(after(recover(dying(3), 'criticalFailure'))).toEqual([4, 0]);
  });

  test('losing the dying condition adds a wound', () => {
    expect(after(recover(dying(1), 'success'))).toEqual([0, 1]);
    expect(after(recover(dying(1, 1), 'criticalSuccess'))).toEqual([0, 2]);
  });

  test('a character who is not dying anymore is left alone', () => {
    const data = dying(0);
    expect(recover(data, 'success')).toBe(data);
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

describe('Hit Points', () => {
  const hurt = (hp: Partial<PathfinderSheetData['hp']>) => {
    const data = hero();
    return { ...data, hp: { ...data.hp, max: 50, current: 20, ...hp } };
  };

  test('damage uses up temporary Hit Points first and stops at 0', () => {
    expect(takeDamage(hurt({ temporary: 5 }), 8).hp).toMatchObject({ temporary: 0, current: 17 });
    expect(takeDamage(hurt({ temporary: 5 }), 3).hp).toMatchObject({ temporary: 2, current: 20 });
    expect(takeDamage(hurt({}), 99).hp.current).toBe(0);
  });

  test('healing stops at the maximum and never lowers Hit Points', () => {
    expect(heal(hurt({}), 10).hp.current).toBe(30);
    expect(heal(hurt({}), 99).hp.current).toBe(50);
    expect(heal(hurt({ current: 60 }), 5).hp.current).toBe(60);
  });

  test('healing ends dying and leaves the character wounded', () => {
    const dying = hurt({ current: 0, dying: 2, wounded: 1 });
    expect(heal(dying, 4).hp).toMatchObject({ current: 4, dying: 0, wounded: 2 });
    expect(heal(dying, 0)).toBe(dying);
    const dead = hurt({ current: 0, dying: 4 });
    expect(heal(dead, 10)).toBe(dead);
  });

  test('of two amounts of temporary Hit Points, the higher counts', () => {
    expect(gainTemporary(hurt({ temporary: 5 }), 3).hp.temporary).toBe(5);
    expect(gainTemporary(hurt({ temporary: 5 }), 8).hp.temporary).toBe(8);
  });
});

describe('conditions', () => {
  test('are read from text, with or without a value', () => {
    expect(parseConditions('Frightened 1, Off-guard\nPersistent damage 5;')).toEqual([
      { name: 'Frightened', value: 1 },
      { name: 'Off-guard', value: null },
      { name: 'Persistent damage', value: 5 },
    ]);
    expect(parseConditions(' , ')).toEqual([]);
  });

  test('end when their value drops to 0 or when they have none', () => {
    const text = 'Frightened 2, Prone';
    expect(stepCondition(text, 0, 1)).toBe('Frightened 3, Prone');
    expect(stepCondition(stepCondition(text, 0, -1), 0, -1)).toBe('Prone');
    expect(stepCondition(text, 1, -1)).toBe('Frightened 2');
  });

  test('adding one again replaces its value', () => {
    expect(addCondition('Sickened 1, Prone', { name: 'sickened', value: 2 })).toBe(
      'Prone, sickened 2',
    );
  });
});
