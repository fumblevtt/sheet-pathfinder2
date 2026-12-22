import { clamp } from '@fumblevtt/sdk';

import { conditionValue, type ConditionKey, hasCondition } from './conditions';
import { type Degree, MAX_DYING } from './rules';
import type { PathfinderSheetData } from './schema';

const drainedHp = (level: number, drained: number) => Math.max(1, level) * drained;

/** The drained condition lowers it. */
export const maxHp = (data: PathfinderSheetData) =>
  Math.max(0, data.hp.max - drainedHp(data.level, conditionValue(data, 'drained')));

/** The dying value that kills. The doomed condition lowers it. */
export const deadlyDying = (data: PathfinderSheetData) =>
  Math.max(0, MAX_DYING - conditionValue(data, 'doomed'));

export const isDead = (data: PathfinderSheetData) => data.hp.dying >= deadlyDying(data);

/** At 0 Hit Points a character drops everything and starts dying, faster when wounded. */
function lose(data: PathfinderSheetData, amount: number, critical: boolean): PathfinderSheetData {
  if (amount <= 0) return data;
  const { hp } = data;
  const current = Math.max(0, hp.current - amount);
  if (current > 0 || maxHp(data) === 0) return { ...data, hp: { ...hp, current } };
  const deadly = deadlyDying(data);
  const massive = amount >= 2 * maxHp(data);
  const dying = massive ? deadly : Math.min(deadly, hp.dying + (critical ? 2 : 1) + hp.wounded);
  const shield = { ...data.shield, raised: false };
  return withCondition({ ...data, shield, hp: { ...hp, current, dying } }, 'prone');
}

/** Temporary Hit Points are lost first. */
export function takeDamage(
  data: PathfinderSheetData,
  amount: number,
  critical = false,
): PathfinderSheetData {
  const { hp } = data;
  const absorbed = Math.min(hp.temporary, amount);
  return lose(
    { ...data, hp: { ...hp, temporary: hp.temporary - absorbed } },
    amount - absorbed,
    critical,
  );
}

/** The shield's Hardness reduces the damage; what is left hurts both the shield and its bearer. */
export function shieldBlock(
  data: PathfinderSheetData,
  amount: number,
  critical = false,
): PathfinderSheetData {
  const { shield, turn } = data;
  const rest = Math.max(0, amount - shield.hardness);
  return takeDamage(
    {
      ...data,
      shield: { ...shield, hp: Math.max(0, shield.hp - rest) },
      turn: { ...turn, reaction: false },
    },
    rest,
    critical,
  );
}

/** Healing also ends the dying condition. */
export function heal(data: PathfinderSheetData, amount: number): PathfinderSheetData {
  const { hp } = data;
  if (amount <= 0 || isDead(data)) return data;
  return {
    ...data,
    hp: {
      ...hp,
      current: Math.max(hp.current, Math.min(maxHp(data), hp.current + amount)),
      dying: 0,
      wounded: hp.wounded + (hp.dying > 0 ? 1 : 0),
    },
  };
}

/** Temporary Hit Points do not add up; the higher number counts. */
export const gainTemporary = (data: PathfinderSheetData, amount: number): PathfinderSheetData => ({
  ...data,
  hp: { ...data.hp, temporary: Math.max(data.hp.temporary, amount) },
});

const RECOVERY: Record<Degree, number> = {
  criticalSuccess: -2,
  success: -1,
  failure: 1,
  criticalFailure: 2,
};

/** Losing the dying condition leaves the character wounded, or more so. */
export function recover(data: PathfinderSheetData, degree: Degree): PathfinderSheetData {
  const { hp } = data;
  if (hp.dying === 0) return data;
  const dying = clamp(hp.dying + RECOVERY[degree], 0, deadlyDying(data));
  return { ...data, hp: { ...hp, dying, wounded: hp.wounded + (dying === 0 ? 1 : 0) } };
}

/** Sets a condition or note the character may already have; 0 is for those without a value. */
export function setCondition(
  data: PathfinderSheetData,
  name: string,
  value: number,
): PathfinderSheetData {
  const known = data.conditions.some((condition) => condition.name === name);
  const conditions = known
    ? data.conditions.map((condition) =>
        condition.name === name ? { ...condition, value } : condition,
      )
    : [...data.conditions, { name, value }];
  const next = { ...data, conditions };
  if (name !== 'drained') return next;
  const added = value - conditionValue(data, 'drained');
  return lose(next, drainedHp(data.level, added), false);
}

export const removeCondition = (data: PathfinderSheetData, name: string): PathfinderSheetData => ({
  ...data,
  conditions: data.conditions.filter((condition) => condition.name !== name),
});

const withCondition = (data: PathfinderSheetData, key: ConditionKey) =>
  hasCondition(data, key) ? data : setCondition(data, key, 0);

/** A condition of its own value that reaches 0 ends. */
export const stepCondition = (data: PathfinderSheetData, name: string, step: 1 | -1) => {
  const value = (data.conditions.find((condition) => condition.name === name)?.value ?? 0) + step;
  return value > 0 ? setCondition(data, name, value) : removeCondition(data, name);
};
