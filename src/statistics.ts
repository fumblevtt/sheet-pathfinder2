import { wholeNumber } from '@fumblevtt/sdk';

import { type Breakdown, breakdown, type Part } from './breakdown';
import { hasCondition, type Subject, temporaryParts } from './conditions';
import { attackCount, BASE_DC, proficiency, SAVES, type Skill } from './rules';
import type { AttributeKey, PathfinderSheetData, SaveKey, Strike, StrikeList } from './schema';

type Proficiency = { rank: number; item: number };

const attributePart = (data: PathfinderSheetData, attribute: AttributeKey): Part => ({
  label: { key: `attribute.${attribute}` },
  value: data.attributes[attribute].modifier,
  type: 'untyped',
});
const proficiencyPart = (data: PathfinderSheetData, rank: number): Part => ({
  label: { key: 'part.proficiency' },
  value: proficiency(data.level, rank),
  type: 'untyped',
});
const itemPart = (value: number): Part => ({ label: { key: 'part.item' }, value, type: 'item' });
const base: Part = { label: { key: 'part.base' }, value: BASE_DC, type: 'untyped' };

const statistic = (
  data: PathfinderSheetData,
  subject: Subject & { attribute: AttributeKey },
  { rank, item }: Proficiency,
  extra: readonly Part[] = [],
) =>
  breakdown([
    ...extra,
    attributePart(data, subject.attribute),
    proficiencyPart(data, rank),
    itemPart(item),
    ...temporaryParts(data, subject),
  ]);

export const save = (data: PathfinderSheetData, key: SaveKey) =>
  statistic(data, { kind: 'save', attribute: SAVES[key] }, data.saves[key]);

export const perception = (data: PathfinderSheetData) =>
  statistic(data, { kind: 'perception', attribute: 'wis' }, data.perception);

export const skillCheck = (data: PathfinderSheetData, skill: Skill) =>
  statistic(
    data,
    { kind: 'skill', attribute: skill.attribute },
    data.skills[skill.key],
    skill.armorPenalty
      ? [
          {
            label: { key: 'defense.checkPenalty' },
            value: -data.armor.checkPenalty,
            type: 'untyped',
          },
        ]
      : [],
  );

export const loreCheck = (data: PathfinderSheetData, lore: Proficiency) =>
  statistic(data, { kind: 'skill', attribute: 'int' }, lore);

export const classDc = (data: PathfinderSheetData) =>
  statistic(data, { kind: 'dc', attribute: data.classDc.attribute }, data.classDc, [base]);

export const spellDc = (data: PathfinderSheetData) =>
  statistic(
    data,
    { kind: 'dc', attribute: data.spellcasting.attribute },
    { rank: data.spellcasting.dcRank, item: 0 },
    [base],
  );

/** A shield without Hit Points on the sheet, like one made by a spell, never breaks. */
export const isShieldBroken = ({ shield }: PathfinderSheetData) =>
  shield.maxHp > 0 && shield.hp <= shield.brokenThreshold;

export const canRaiseShield = (data: PathfinderSheetData) =>
  data.shield.bonus > 0 && !isShieldBroken(data);

export function armorClass(data: PathfinderSheetData): Breakdown {
  const { armor, attributes, shield } = data;
  const dex = attributes.dex.modifier;
  return breakdown([
    base,
    {
      ...attributePart(data, 'dex'),
      value: armor.dexCap.trim() ? Math.min(dex, wholeNumber(armor.dexCap)) : dex,
    },
    proficiencyPart(data, armor.ranks[armor.worn]),
    itemPart(armor.item),
    {
      label: { key: 'part.shield' },
      value: shield.raised && canRaiseShield(data) ? shield.bonus : 0,
      type: 'circumstance',
      temporary: true,
    },
    ...temporaryParts(data, { kind: 'ac', attribute: 'dex' }),
  ]);
}

/** For the first, second and any later attack of a turn. */
export const attackPenalties = (agile: boolean) => (agile ? [0, -4, -8] : [0, -5, -10]);

/** `earlier` counts the attacks already made this turn. */
const attackPenalty = (agile: boolean, earlier: number): Part => ({
  label: { key: 'part.multipleAttack' },
  value: attackPenalties(agile)[attackCount(earlier)] ?? 0,
  type: 'untyped',
});

export const strikeAttack = (data: PathfinderSheetData, strike: Strike, earlier = 0) =>
  statistic(
    data,
    { kind: 'attack', attribute: strike.attribute },
    { rank: data.weaponRanks[strike.category], item: strike.item },
    [attackPenalty(strike.agile, earlier)],
  );

export const spellAttack = (data: PathfinderSheetData, earlier = 0) =>
  statistic(
    data,
    { kind: 'attack', attribute: data.spellcasting.attribute },
    { rank: data.spellcasting.attackRank, item: 0 },
    [attackPenalty(false, earlier)],
  );

const THROWN = /\bthrown\b|\bwurf/i;

/** What conditions and effects change on top of the damage written on the sheet. */
export const damageChange = (data: PathfinderSheetData, strike: Strike, list: StrikeList) =>
  breakdown(
    temporaryParts(data, {
      kind: 'damage',
      ...((list === 'meleeStrikes' || THROWN.test(strike.notes)) && { attribute: 'str' }),
    }),
  );

const MINIMUM_SPEED = 5;

export function speed(data: PathfinderSheetData): Breakdown {
  const moving = breakdown([
    { label: { key: 'part.speed' }, value: data.speed, type: 'untyped' },
    ...temporaryParts(data, { kind: 'speed' }),
  ]);
  const total = hasCondition(data, 'immobilized')
    ? 0
    : Math.max(moving.total, Math.min(data.speed, MINIMUM_SPEED));
  return {
    ...moving,
    total,
    change: total - data.speed,
    parts: hasCondition(data, 'immobilized')
      ? [
          ...moving.parts,
          {
            label: { key: 'condition.immobilized' },
            value: -moving.total,
            type: 'untyped',
            temporary: true,
            counts: true,
          },
        ]
      : moving.parts,
  };
}
