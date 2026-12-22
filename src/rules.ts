import { clamp, formulaConstant, wholeNumber } from '@fumblevtt/sdk';

import type {
  ArmorCategory,
  AttributeKey,
  PathfinderSheetData,
  SaveKey,
  SkillKey,
  Strike,
  WeaponCategory,
} from './schema';

export const ATTRIBUTES = [
  'str',
  'dex',
  'con',
  'int',
  'wis',
  'cha',
] as const satisfies readonly AttributeKey[];

export const SAVES = {
  fortitude: 'con',
  reflex: 'dex',
  will: 'wis',
} as const satisfies Record<SaveKey, AttributeKey>;
export const SAVE_KEYS = ['fortitude', 'reflex', 'will'] as const satisfies readonly SaveKey[];

type Skill = { key: SkillKey; attribute: AttributeKey; armorPenalty?: true };
export const SKILLS: readonly Skill[] = [
  { key: 'acrobatics', attribute: 'dex', armorPenalty: true },
  { key: 'arcana', attribute: 'int' },
  { key: 'athletics', attribute: 'str', armorPenalty: true },
  { key: 'crafting', attribute: 'int' },
  { key: 'deception', attribute: 'cha' },
  { key: 'diplomacy', attribute: 'cha' },
  { key: 'intimidation', attribute: 'cha' },
  { key: 'medicine', attribute: 'wis' },
  { key: 'nature', attribute: 'wis' },
  { key: 'occultism', attribute: 'int' },
  { key: 'performance', attribute: 'cha' },
  { key: 'religion', attribute: 'wis' },
  { key: 'society', attribute: 'int' },
  { key: 'stealth', attribute: 'dex', armorPenalty: true },
  { key: 'survival', attribute: 'wis' },
  { key: 'thievery', attribute: 'dex', armorPenalty: true },
];

export const ARMOR_CATEGORIES = [
  'unarmored',
  'light',
  'medium',
  'heavy',
] as const satisfies readonly ArmorCategory[];
export const WEAPON_CATEGORIES = [
  'unarmed',
  'simple',
  'martial',
  'advanced',
  'other',
] as const satisfies readonly WeaponCategory[];

export const RANKS = ['trained', 'expert', 'master', 'legendary'] as const;

export const MAX_HERO_POINTS = 3;
export const MAX_FOCUS_POINTS = 3;
export const MAX_INVESTED = 10;
export const MAX_DYING = 4;
const BASE_DC = 10;

export const proficiency = (level: number, rank: number) => (rank === 0 ? 0 : level + 2 * rank);

type Proficiency = { rank: number; item: number };

export const statistic = (
  data: PathfinderSheetData,
  attribute: AttributeKey,
  { rank, item }: Proficiency,
) => data.attributes[attribute].modifier + proficiency(data.level, rank) + item;

export const skillModifier = (data: PathfinderSheetData, skill: Skill) =>
  statistic(data, skill.attribute, data.skills[skill.key]) -
  (skill.armorPenalty ? data.armor.checkPenalty : 0);

export const cappedDex = ({ armor, attributes }: PathfinderSheetData) =>
  armor.dexCap.trim()
    ? Math.min(attributes.dex.modifier, wholeNumber(armor.dexCap))
    : attributes.dex.modifier;

export const armorClass = (data: PathfinderSheetData) =>
  BASE_DC +
  cappedDex(data) +
  proficiency(data.level, data.armor.ranks[data.armor.worn]) +
  data.armor.item +
  (data.shield.raised ? data.shield.bonus : 0);

export const classDc = (data: PathfinderSheetData) =>
  BASE_DC + statistic(data, data.classDc.attribute, data.classDc);

export const spellAttack = (data: PathfinderSheetData) =>
  statistic(data, data.spellcasting.attribute, { rank: data.spellcasting.attackRank, item: 0 });

export const spellDc = (data: PathfinderSheetData) =>
  BASE_DC +
  statistic(data, data.spellcasting.attribute, { rank: data.spellcasting.dcRank, item: 0 });

/** The rank of cantrips and focus spells. */
export const automaticSpellRank = (level: number) => Math.ceil(level / 2);

export const strikeModifier = (data: PathfinderSheetData, strike: Strike) =>
  statistic(data, strike.attribute, { rank: data.weaponRanks[strike.category], item: strike.item });

/** For the first, second and any later attack of a turn. */
export const attackPenalties = (agile: boolean) => (agile ? [0, -4, -8] : [0, -5, -10]);

export type Degree = 'criticalSuccess' | 'success' | 'failure' | 'criticalFailure';
const DEGREES: readonly Degree[] = ['criticalFailure', 'failure', 'success', 'criticalSuccess'];

export function degreeOfSuccess(die: number, total: number, dc: number): Degree {
  const margin = total - dc;
  const degree = margin >= 10 ? 3 : margin >= 0 ? 2 : margin > -10 ? 1 : 0;
  const shift = die === 20 ? 1 : die === 1 ? -1 : 0;
  return DEGREES[clamp(degree + shift, 0, 3)] ?? 'failure';
}

export type CheckRollData = {
  kind: 'check';
  modifier: number;
  dc?: number;
  /** Rolled again with a Hero Point. */
  hero?: true;
};
export type DamageRollData = { kind: 'damage'; critical: boolean; types: DamageType[] };
export type RecoveryRollData = { kind: 'recovery'; dc: number };

export const DAMAGE_TYPES = ['bludgeoning', 'piercing', 'slashing'] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

export const checkFormula = (modifier: number) => `1d20${formulaConstant(modifier)}`;

const DAMAGE = /^\d+(?:d\d+)?(?:[+-]\d+(?:d\d+)?)*$/i;

/** The damage field as a formula: "d8 + 4" is 1d8+4. Null for anything else, like "1d8 fire". */
export function damageFormula(text: string): string | null {
  const formula = text.replace(/\s+/g, '').replace(/(^|[+-])d/gi, '$11d');
  return DAMAGE.test(formula) ? formula : null;
}

export const recoveryDc = (dying: number) => BASE_DC + dying;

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
  const dying = clamp(hp.dying + RECOVERY[degree], 0, MAX_DYING);
  return { ...data, hp: { ...hp, dying, wounded: hp.wounded + (dying === 0 ? 1 : 0) } };
}

export const spendHeroPoint = (data: PathfinderSheetData): PathfinderSheetData => ({
  ...data,
  heroPoints: Math.max(0, data.heroPoints - 1),
});

const LIGHT = /^(\d*)\s*l$/i;
const LIGHT_PER_BULK = 10;

/** Items list their Bulk as a number or as L for light; "3L" is three light items. */
export function totalBulk({ held, consumables, worn, gems }: PathfinderSheetData): number {
  let bulk = 0;
  let light = 0;
  for (const item of [...held, ...consumables, ...worn, ...gems]) {
    const entry = item.bulk.trim();
    const lightItems = LIGHT.exec(entry);
    if (lightItems) light += Number(lightItems[1] || 1);
    else bulk += wholeNumber(entry, 0);
  }
  return bulk + Math.floor(light / LIGHT_PER_BULK);
}

export const bulkLimits = (data: PathfinderSheetData) => {
  const strength = data.attributes.str.modifier;
  return { encumbered: 5 + strength, max: 10 + strength };
};

export type FeatKind = 'ancestry' | 'general' | 'skill';

/** What a character gains at a level above 1, as printed on the sheet. */
export function advancementAt(level: number): {
  feat: FeatKind;
  classGain: 'feat' | 'feature';
  boosts: boolean;
} {
  const even = level % 2 === 0;
  return {
    feat: even ? 'skill' : level % 4 === 3 ? 'general' : 'ancestry',
    classGain: even ? 'feat' : 'feature',
    boosts: level % 5 === 0,
  };
}
