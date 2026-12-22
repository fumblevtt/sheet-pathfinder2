import { describe, expect, test } from 'bun:test';

import { cast, castable, innateUses, restoreSpells, type SpellRef, spellCosts } from './casting';
import {
  deadlyDying,
  gainTemporary,
  heal,
  isDead,
  maxHp,
  recover,
  setCondition,
  shieldBlock,
  stepCondition,
  takeDamage,
} from './hitPoints';
import { BLANK, type PathfinderSheetData } from './schema';
import { hero } from './testHero';
import {
  actionBlock,
  attackCost,
  attacksByTraits,
  canAfford,
  canUseBasic,
  earlierAttacks,
  endTurn,
  performBasic,
  spend,
  startTurn,
} from './turn';

const withHp = (hp: Partial<PathfinderSheetData['hp']>) => {
  const data = hero();
  return { ...data, hp: { ...data.hp, max: 50, current: 20, ...hp } };
};
const names = (data: PathfinderSheetData) => data.conditions.map(({ name }) => name);

describe('Hit Points', () => {
  test('damage uses up temporary Hit Points first', () => {
    expect(takeDamage(withHp({ temporary: 5 }), 8).hp).toMatchObject({ temporary: 0, current: 17 });
    expect(takeDamage(withHp({ temporary: 5 }), 3).hp).toMatchObject({ temporary: 2, current: 20 });
    expect(takeDamage(withHp({}), 8).hp.dying).toBe(0);
  });

  test('at 0 a character falls prone and dies faster when wounded or critically hit', () => {
    const down = takeDamage(withHp({}), 25);
    expect(down.hp).toMatchObject({ current: 0, dying: 1 });
    expect(names(down)).toEqual(['prone']);
    expect(takeDamage(withHp({}), 25, true).hp.dying).toBe(2);
    expect(takeDamage(withHp({ wounded: 1 }), 25).hp.dying).toBe(2);
    expect(takeDamage(down, 1).hp.dying).toBe(2);
    expect(takeDamage(withHp({ temporary: 30, current: 0, dying: 1 }), 5).hp.dying).toBe(1);
  });

  test('damage of twice the maximum kills at once', () => {
    expect(isDead(takeDamage(withHp({}), 100))).toBe(true);
    expect(isDead(takeDamage(withHp({}), 99))).toBe(false);
  });

  test('a sheet without maximum Hit Points only counts down', () => {
    expect(takeDamage(withHp({ max: 0, current: 5 }), 9).hp).toMatchObject({
      current: 0,
      dying: 0,
    });
  });

  test('doomed lowers the deadly dying value', () => {
    const data = setCondition(withHp({}), 'doomed', 1);
    expect(deadlyDying(data)).toBe(3);
    expect(isDead(takeDamage({ ...data, hp: { ...data.hp, wounded: 1 } }, 30, true))).toBe(true);
  });

  test('drained costs the level in Hit Points per value, and does not give them back', () => {
    const drained = setCondition(withHp({}), 'drained', 2);
    expect([maxHp(drained), drained.hp.current]).toEqual([40, 10]);
    expect(heal(drained, 99).hp.current).toBe(40);
    const better = stepCondition(drained, 'drained', -1);
    expect([maxHp(better), better.hp.current]).toEqual([45, 10]);
  });

  test('healing stops at the maximum and never lowers Hit Points', () => {
    expect(heal(withHp({}), 10).hp.current).toBe(30);
    expect(heal(withHp({}), 99).hp.current).toBe(50);
    expect(heal(withHp({ current: 60 }), 5).hp.current).toBe(60);
  });

  test('healing ends dying and leaves the character wounded', () => {
    const dying = withHp({ current: 0, dying: 2, wounded: 1 });
    expect(heal(dying, 4).hp).toMatchObject({ current: 4, dying: 0, wounded: 2 });
    expect(heal(dying, 0)).toBe(dying);
    const dead = withHp({ current: 0, dying: 4 });
    expect(heal(dead, 10)).toBe(dead);
  });

  test('of two amounts of temporary Hit Points, the higher counts', () => {
    expect(gainTemporary(withHp({ temporary: 5 }), 3).hp.temporary).toBe(5);
    expect(gainTemporary(withHp({ temporary: 5 }), 8).hp.temporary).toBe(8);
  });

  test('a shield block costs the reaction and hurts shield and bearer alike', () => {
    const data = withHp({});
    data.shield = { bonus: 2, raised: true, hardness: 5, maxHp: 20, brokenThreshold: 10, hp: 20 };
    const blocked = shieldBlock(data, 12);
    expect([blocked.shield.hp, blocked.hp.current, blocked.turn.reaction]).toEqual([13, 13, false]);
    expect(shieldBlock(data, 4)).toMatchObject({ shield: { hp: 20 }, hp: { current: 20 } });
  });
});

describe('recovery', () => {
  const after = (hp: Partial<PathfinderSheetData['hp']>, degree: Parameters<typeof recover>[1]) => {
    const { dying, wounded } = recover(withHp({ current: 0, ...hp }), degree).hp;
    return [dying, wounded];
  };

  test('checks move the dying value', () => {
    expect(after({ dying: 3 }, 'criticalSuccess')).toEqual([1, 0]);
    expect(after({ dying: 3 }, 'success')).toEqual([2, 0]);
    expect(after({ dying: 1 }, 'failure')).toEqual([2, 0]);
    expect(after({ dying: 3 }, 'criticalFailure')).toEqual([4, 0]);
  });

  test('losing the dying condition adds a wound', () => {
    expect(after({ dying: 1 }, 'success')).toEqual([0, 1]);
    expect(after({ dying: 1, wounded: 1 }, 'criticalSuccess')).toEqual([0, 2]);
  });

  test('a character who is not dying anymore is left alone', () => {
    const data = withHp({});
    expect(recover(data, 'success')).toBe(data);
  });
});

describe('condition values', () => {
  test('are replaced, not added a second time, and end at 0', () => {
    const scared = setCondition(setCondition(hero(), 'frightened', 2), 'frightened', 1);
    expect(scared.conditions).toEqual([{ name: 'frightened', value: 1 }]);
    expect(stepCondition(scared, 'frightened', 1).conditions[0]?.value).toBe(2);
    expect(stepCondition(scared, 'frightened', -1).conditions).toEqual([]);
  });
});

describe('turns', () => {
  const having = (...conditions: [string, number][]) => ({
    ...hero(),
    conditions: conditions.map(([name, value]) => ({ name, value })),
  });

  test('strikes use up actions and build up the multiple attack penalty', () => {
    const once = spend(hero(), attackCost(hero()), 1);
    expect(once.turn).toMatchObject({ actions: 2, attacks: 1 });
    expect(earlierAttacks(once)).toBe(1);
    expect([canAfford(once, '2'), canAfford(once, '3'), canAfford(once, 'free')]).toEqual([
      true,
      false,
      true,
    ]);
  });

  test('outside the own turn, an attack is a reaction without penalty', () => {
    const waiting = endTurn(spend(hero(), '1', 1));
    expect(waiting.turn).toEqual({ own: false, actions: 0, reaction: true, attacks: 0 });
    expect(attackCost(waiting)).toBe('reaction');
    const reacted = spend(waiting, 'reaction', 1);
    expect([earlierAttacks(reacted), canAfford(reacted, 'reaction')]).toEqual([0, false]);
  });

  test('a new turn brings back actions and reaction and ends what lasted until then', () => {
    const data = endTurn(spend(spend(hero(), '3'), 'reaction'));
    data.shield.raised = true;
    const effect = { name: '', target: 'ac', type: 'status', value: 1 } as const;
    data.effects = [
      { ...effect, until: 'turnStart' },
      { ...effect, until: 'turnEnd' },
      { ...effect, until: 'removed' },
    ];
    const started = startTurn(data);
    expect(started.turn).toEqual({ own: true, actions: 3, reaction: true, attacks: 0 });
    expect(started.shield.raised).toBe(false);
    expect(started.effects.map(({ until }) => until)).toEqual(['turnEnd', 'removed']);
    expect(endTurn(started).effects.map(({ until }) => until)).toEqual(['removed']);
  });

  test('conditions change how many actions a turn has', () => {
    const actions = (...conditions: [string, number][]) =>
      startTurn(having(...conditions)).turn.actions;
    expect(actions(['quickened', 0])).toBe(4);
    expect(actions(['slowed', 1])).toBe(2);
    expect(actions(['paralyzed', 0])).toBe(0);
    expect(actions(['stunned', 1], ['slowed', 2])).toBe(1);
  });

  test('stunned is worked off by the actions it costs', () => {
    expect(startTurn(having(['stunned', 2]))).toMatchObject({
      conditions: [],
      turn: { actions: 1 },
    });
    const longer = startTurn(having(['stunned', 5]));
    expect(longer.conditions).toEqual([{ name: 'stunned', value: 2 }]);
    expect(longer.turn).toMatchObject({ actions: 0, reaction: false });
  });

  test('fear fades at the end of each turn', () => {
    expect(endTurn(having(['frightened', 2])).conditions[0]?.value).toBe(1);
    expect(endTurn(having(['frightened', 1])).conditions).toEqual([]);
  });

  test('a character who is down drops the shield and cannot act', () => {
    const data = withHp({});
    const down = takeDamage({ ...data, shield: { ...data.shield, raised: true } }, 25);
    expect(down.shield.raised).toBe(false);
    expect(actionBlock(down, '1')).toBe('helpless');
    expect(actionBlock(down, 'reaction')).toBe('helpless');
    expect(canAfford(heal(down, 5), '1')).toBe(true);
  });

  test('basic actions change the sheet', () => {
    const data = hero();
    expect(canUseBasic(data, 'raiseShield', '1')).toBe(false);
    data.shield.bonus = 2;
    expect(canUseBasic(data, 'raiseShield', '1')).toBe(true);
    expect(performBasic(data, 'raiseShield', '1')).toMatchObject({
      shield: { raised: true },
      turn: { actions: 2 },
    });
    const prone = performBasic(data, 'dropProne', '1');
    expect(names(prone)).toEqual(['prone']);
    expect(names(performBasic(prone, 'stand', '1'))).toEqual([]);
    expect(performBasic(data, 'escape', '1').turn.attacks).toBe(1);
  });

  test('the attack trait counts, in both languages', () => {
    expect(['Attack, Flourish', 'Angriff', 'Counterattacks', ''].map(attacksByTraits)).toEqual([
      1, 1, 0, 0,
    ]);
  });
});

describe('spells', () => {
  const caster = (casting: PathfinderSheetData['casting']) => {
    const data = hero();
    data.casting = casting;
    data.spellSlots = data.spellSlots.map((slot, index) =>
      index < 3 ? { perDay: 2, left: index === 1 ? 0 : 2 } : slot,
    );
    data.focus = { max: 1, current: 1 };
    return data;
  };
  const spell = (patch: Partial<PathfinderSheetData['spells'][number]>): SpellRef => ({
    list: 'spells',
    index: 0,
    row: { ...BLANK.spells, name: 'Fear', rank: '1', ...patch },
  });

  test('casting times', () => {
    const costs = (actions: string) => spellCosts({ actions });
    expect(costs('2')).toEqual(['2']);
    expect([costs('1–3'), costs('1 to 3')]).toEqual([
      ['1', '2', '3'],
      ['1', '2', '3'],
    ]);
    expect([costs('Reaction'), costs('free'), costs('10 minutes'), costs('')]).toEqual([
      ['reaction'],
      ['free'],
      [],
      [],
    ]);
    expect(['2 per day', 'Once per day', 'at will'].map(innateUses)).toEqual([2, 1, null]);
  });

  test('a prepared spell is expended together with its slot', () => {
    const data = caster('prepared');
    expect(castable(data, spell({}))).toEqual({ blocked: 'unprepared' });
    const prepared = spell({ prepared: true });
    data.spells = [{ ...BLANK.spells, name: 'Fear', rank: '1', prepared: true }];
    expect(castable(data, prepared)).toEqual({ ranks: [1] });
    const after = cast(data, prepared, 1, '2');
    expect(after.spells[0]?.expended).toBe(true);
    expect(after.spellSlots[0]?.left).toBe(1);
    expect(after.turn.actions).toBe(1);
    expect(castable(after, spell({ prepared: true, expended: true }))).toEqual({
      blocked: 'expended',
    });
    expect(restoreSpells(after)).toMatchObject({ spells: [{ expended: false }] });
    expect(restoreSpells(after).spellSlots[0]?.left).toBe(2);
  });

  test('a spontaneous spell takes any slot of its rank or higher that is left', () => {
    const data = caster('spontaneous');
    expect(castable(data, spell({}))).toEqual({ ranks: [1, 3] });
    expect(castable(data, spell({ rank: '4' }))).toEqual({ blocked: 'noSlot' });
    expect(castable(data, spell({ rank: '' }))).toEqual({ blocked: 'noRank' });
    expect(
      cast(data, spell({}), 3, null)
        .spellSlots.map(({ left }) => left)
        .slice(0, 3),
    ).toEqual([2, 0, 1]);
  });

  test('cantrips are free, focus and innate spells have their own uses', () => {
    const data = caster('prepared');
    const cantrip: SpellRef = { list: 'cantrips', index: 0, row: BLANK.cantrips };
    expect(castable(data, cantrip)).toEqual({ ranks: [3] });
    const focus: SpellRef = { list: 'focusSpells', index: 0, row: BLANK.focusSpells };
    expect(castable(cast(data, focus, 3, '1'), focus)).toEqual({ blocked: 'noFocus' });
    const row = { ...BLANK.innateSpells, frequency: 'once per day' };
    data.innateSpells = [row];
    const [used] = cast(data, { list: 'innateSpells', index: 0, row }, null, '2').innateSpells;
    expect(used?.used).toBe(1);
    expect(castable(data, { list: 'innateSpells', index: 0, row: { ...row, used: 1 } })).toEqual({
      blocked: 'noUses',
    });
  });

  test('a spell attack counts toward the multiple attack penalty', () => {
    const data = caster('prepared');
    const ray: SpellRef = {
      list: 'cantrips',
      index: 0,
      row: { ...BLANK.cantrips, defense: 'attack' },
    };
    expect(cast(data, ray, 3, '2').turn).toMatchObject({ actions: 1, attacks: 1 });
  });
});
