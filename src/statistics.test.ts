import { describe, expect, test } from 'bun:test';

import { breakdown, type Part } from './breakdown';
import { activeConditions } from './conditions';
import { SKILLS } from './rules';
import { BLANK, type Effect, type PathfinderSheetData } from './schema';
import {
  armorClass,
  attackPenalties,
  classDc,
  damageChange,
  perception,
  save,
  skillCheck,
  speed,
  spellAttack,
  spellDc,
  strikeAttack,
} from './statistics';
import { hero } from './testHero';

const skill = (data: PathfinderSheetData, key: string) => {
  const found = SKILLS.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`No skill ${key}`);
  return skillCheck(data, found).total;
};

const having = (...conditions: [name: string, value?: number][]) => ({
  ...hero(),
  conditions: conditions.map(([name, value = 0]) => ({ name, value })),
});

const effect = (patch: Partial<Effect>): Effect => ({
  name: 'Bless',
  target: 'attack',
  type: 'status',
  value: 1,
  until: 'removed',
  ...patch,
});

/** Everything conditions can change, compared with the same character without them. */
const changes = (data: PathfinderSheetData): Record<string, number> => ({
  ac: armorClass(data).change,
  fortitude: save(data, 'fortitude').change,
  reflex: save(data, 'reflex').change,
  will: save(data, 'will').change,
  perception: perception(data).change,
  athletics: skill(data, 'athletics') - skill(hero(), 'athletics'),
  stealth: skill(data, 'stealth') - skill(hero(), 'stealth'),
  arcana: skill(data, 'arcana') - skill(hero(), 'arcana'),
  melee: strikeAttack(data, BLANK.meleeStrikes).change,
  ranged: strikeAttack(data, BLANK.rangedStrikes).change,
  meleeDamage: damageChange(data, BLANK.meleeStrikes, 'meleeStrikes').total,
  rangedDamage: damageChange(data, BLANK.rangedStrikes, 'rangedStrikes').total,
  spellAttack: spellAttack(data).change,
  spellDc: spellDc(data).change,
  classDc: classDc(data).change,
  speed: speed(data).change,
});
const none = Object.fromEntries(Object.keys(changes(hero())).map((key) => [key, 0]));

describe('statistics', () => {
  test('add attribute, proficiency and item bonus', () => {
    const data = hero();
    data.saves.fortitude = { rank: 2, item: 1 };
    expect(save(data, 'fortitude').total).toBe(12);
    expect(skill(data, 'deception')).toBe(-1);
  });

  test('the armor check penalty lowers only the four skills printed with it', () => {
    const data = hero();
    data.armor.checkPenalty = 2;
    const lowered = SKILLS.filter(
      (entry) => skillCheck(data, entry).total !== skillCheck(hero(), entry).total,
    );
    expect(lowered.map(({ key }) => key)).toEqual([
      'acrobatics',
      'athletics',
      'stealth',
      'thievery',
    ]);
    data.skills.athletics.rank = 1;
    expect(skill(data, 'athletics')).toBe(4 + 7 - 2);
  });

  test('Armor Class caps Dexterity', () => {
    const data = hero();
    data.armor.ranks.medium = 1;
    expect(armorClass(data).total).toBe(13);
    data.armor.worn = 'medium';
    data.armor.item = 4;
    expect(armorClass(data).total).toBe(10 + 3 + 7 + 4);
    data.armor.dexCap = '1';
    expect(armorClass(data).total).toBe(10 + 1 + 7 + 4);
    data.armor.dexCap = '0';
    expect(armorClass(data).total).toBe(10 + 0 + 7 + 4);
  });

  test('a Dex cap never raises a low Dexterity', () => {
    const data = hero();
    data.attributes.dex.modifier = -1;
    data.armor.dexCap = '2';
    expect(armorClass(data).total).toBe(9);
  });

  test('a shield counts only while it is raised and not broken', () => {
    const data = hero();
    data.shield = { bonus: 2, raised: false, hardness: 5, maxHp: 20, brokenThreshold: 10, hp: 20 };
    expect(armorClass(data).change).toBe(0);
    data.shield.raised = true;
    expect(armorClass(data).change).toBe(2);
    data.shield.hp = 10;
    expect(armorClass(data).change).toBe(0);
  });

  test('class DC, spell attack and spell DC', () => {
    const data = hero();
    data.classDc = { attribute: 'str', rank: 1, item: 0 };
    expect(classDc(data).total).toBe(21);
    data.spellcasting = { attribute: 'int', attackRank: 1, dcRank: 2 };
    expect(spellAttack(data).total).toBe(8);
    expect(spellDc(data).total).toBe(20);
  });

  test('strikes use their attribute, category and the attacks already made', () => {
    const data = hero();
    data.weaponRanks.martial = 2;
    const strike = { ...BLANK.meleeStrikes, category: 'martial' as const };
    expect(strikeAttack(data, { ...strike, item: 1 }).total).toBe(14);
    expect(strikeAttack(data, { ...strike, attribute: 'dex' }).total).toBe(12);
    expect([0, 1, 2, 5].map((earlier) => strikeAttack(data, strike, earlier).total)).toEqual([
      13, 8, 3, 3,
    ]);
    expect(strikeAttack(data, { ...strike, agile: true }, 1).total).toBe(9);
    expect(spellAttack(data, 1).total).toBe(1 - 5);
    expect([attackPenalties(false), attackPenalties(true)]).toEqual([
      [0, -5, -10],
      [0, -4, -8],
    ]);
  });
});

describe('conditions', () => {
  test('without any, nothing changes', () => {
    expect(changes(hero())).toEqual(none);
  });

  test('frightened and sickened lower every check and DC, but not damage', () => {
    const all = Object.fromEntries(Object.keys(none).map((key) => [key, -2]));
    const expected = { ...all, meleeDamage: 0, rangedDamage: 0, speed: 0 };
    expect(changes(having(['frightened', 2]))).toEqual(expected);
    expect(changes(having(['sickened', 2]))).toEqual(expected);
  });

  test('others lower only what is based on their attribute', () => {
    expect(changes(having(['clumsy', 1]))).toEqual({
      ...none,
      ac: -1,
      reflex: -1,
      stealth: -1,
      ranged: -1,
    });
    expect(changes(having(['enfeebled', 2]))).toEqual({
      ...none,
      athletics: -2,
      melee: -2,
      meleeDamage: -2,
      classDc: -2,
    });
    expect(changes(having(['drained', 1]))).toEqual({ ...none, fortitude: -1 });
    expect(changes(having(['stupefied', 1]))).toEqual({
      ...none,
      will: -1,
      perception: -1,
      arcana: -1,
      spellAttack: -1,
      spellDc: -1,
    });
  });

  test('fixed penalties', () => {
    expect(changes(having(['offGuard']))).toEqual({ ...none, ac: -2 });
    expect(changes(having(['fatigued']))).toEqual({
      ...none,
      ac: -1,
      fortitude: -1,
      reflex: -1,
      will: -1,
    });
    expect(changes(having(['prone']))).toEqual({
      ...none,
      ac: -2,
      melee: -2,
      ranged: -2,
      spellAttack: -2,
    });
    expect(changes(having(['encumbered']))).toEqual({
      ...none,
      ac: -1,
      reflex: -1,
      stealth: -1,
      ranged: -1,
      speed: -10,
    });
    expect(speed(having(['grabbed'])).total).toBe(0);
  });

  test('penalties of one type do not add up, those of different types do', () => {
    const data = having(['frightened', 1], ['sickened', 3], ['prone'], ['grabbed']);
    const ac = armorClass(data);
    expect(ac.change).toBe(-3 - 2);
    expect(
      ac.parts.filter(({ temporary }) => temporary).map(({ value, counts }) => [value, counts]),
    ).toEqual([
      [-1, false],
      [-3, true],
      [-2, true],
    ]);
  });

  test('follow from Hit Points, Bulk and other conditions', () => {
    const keys = (data: PathfinderSheetData) => activeConditions(data).map(({ key }) => key);
    const down = hero();
    down.hp = { ...down.hp, max: 40, current: 0 };
    expect(keys(down)).toEqual(['unconscious', 'blinded', 'offGuard']);
    expect(armorClass(down).change).toBe(-4 - 2);
    const laden = hero();
    laden.held = [{ name: 'Anvil', bulk: '10' }];
    expect(keys(laden)).toEqual(['encumbered', 'clumsy']);
    expect(activeConditions(having(['clumsy', 3], ['encumbered']))[0]).toEqual({
      key: 'clumsy',
      value: 3,
    });
  });

  test("the player's own notes change nothing", () => {
    expect(changes(having(['Persistent damage', 5]))).toEqual(none);
  });
});

describe('effects', () => {
  test('change what they are for', () => {
    const data = { ...hero(), effects: [effect({}), effect({ target: 'damage', value: 2 })] };
    expect(changes(data)).toEqual({
      ...none,
      melee: 1,
      ranged: 1,
      spellAttack: 1,
      meleeDamage: 2,
      rangedDamage: 2,
    });
  });

  test('a bonus and a penalty of one type both count', () => {
    const data = { ...having(['frightened', 2]), effects: [effect({})] };
    expect(strikeAttack(data, BLANK.meleeStrikes).change).toBe(-1);
  });

  test('untyped parts always add up', () => {
    const part = (value: number, type: Part['type']): Part => ({
      label: { text: '' },
      value,
      type,
    });
    expect(breakdown([part(1, 'item'), part(2, 'item')]).total).toBe(2);
    expect(breakdown([part(1, 'untyped'), part(2, 'untyped')]).total).toBe(3);
  });
});
