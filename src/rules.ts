import { clamp, formulaConstant, wholeNumber } from '@fumblevtt/sdk';

import type {
  ArmorCategory,
  AttributeKey,
  PathfinderSheetData,
  SaveKey,
  SkillKey,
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

export type Skill = { key: SkillKey; attribute: AttributeKey; armorPenalty?: true };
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
export const MAX_WOUNDED = 3;
export const MAX_TURN_ACTIONS = 3;
/** The third attack of a turn has the full penalty, and so has any after it. */
export const attackCount = (earlier: number) => clamp(earlier, 0, 2);
export const XP_PER_LEVEL = 1000;
export const BASE_DC = 10;
export const MAX_SPELL_RANK = 10;

export const proficiency = (level: number, rank: number) => (rank === 0 ? 0 : level + 2 * rank);

/** The rank of cantrips and focus spells. */
export const automaticSpellRank = (level: number) => Math.ceil(level / 2);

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

export type ActionCost = '1' | '2' | '3' | 'free' | 'reaction';

export const BASIC_ACTIONS = [
  { key: 'strike', cost: '1' },
  { key: 'stride', cost: '1' },
  { key: 'step', cost: '1' },
  { key: 'interact', cost: '1' },
  { key: 'seek', cost: '1' },
  { key: 'takeCover', cost: '1' },
  { key: 'raiseShield', cost: '1' },
  { key: 'stand', cost: '1' },
  { key: 'dropProne', cost: '1' },
  { key: 'crawl', cost: '1' },
  { key: 'leap', cost: '1' },
  { key: 'escape', cost: '1' },
  { key: 'senseMotive', cost: '1' },
  { key: 'ready', cost: '2' },
  { key: 'aid', cost: 'reaction' },
  { key: 'delay', cost: 'free' },
  { key: 'release', cost: 'free' },
] as const satisfies readonly { key: string; cost: ActionCost }[];
export type BasicActionKey = (typeof BASIC_ACTIONS)[number]['key'];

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
