import type { Static, TSchema } from '@sinclair/typebox';
import * as Type from '@sinclair/typebox';
import * as Value from '@sinclair/typebox/value';

import { withConditionList } from './conditionText';

const text = () => Type.String({ default: '' });
const flag = () => Type.Boolean({ default: false });
const integer = (minimum: number, maximum: number, fallback = 0) =>
  Type.Integer({ minimum, maximum, default: fallback });
/** Untrained, trained, expert, master, legendary. */
const rank = () => integer(0, 4);
const itemBonus = () => integer(-20, 20);
/** One row per level or spell rank. */
const fixedRows = <T extends TSchema>(item: T, length: number) =>
  Type.Array(item, {
    minItems: length,
    maxItems: length,
    default: Array.from({ length }, () => Value.Create(item)),
  });

const list = <T extends TSchema>(item: T) => Type.Array(item, { default: [] });

const attributeKey = (fallback: 'str' | 'dex' | 'int') =>
  Type.Union(
    [
      Type.Literal('str'),
      Type.Literal('dex'),
      Type.Literal('con'),
      Type.Literal('int'),
      Type.Literal('wis'),
      Type.Literal('cha'),
    ],
    { default: fallback },
  );
const AttributeSchema = Type.Object({ modifier: integer(-5, 10), partial: flag() });
const ProficiencySchema = Type.Object({ rank: rank(), item: itemBonus() });

const strike = (attribute: 'str' | 'dex') =>
  Type.Object({
    name: text(),
    attribute: attributeKey(attribute),
    category: Type.Union(
      [
        Type.Literal('unarmed'),
        Type.Literal('simple'),
        Type.Literal('martial'),
        Type.Literal('advanced'),
        Type.Literal('other'),
      ],
      { default: 'simple' },
    ),
    item: itemBonus(),
    agile: flag(),
    damage: text(),
    bludgeoning: flag(),
    piercing: flag(),
    slashing: flag(),
    notes: text(),
  });

const LoreSchema = Type.Object({ name: text(), rank: rank(), item: itemBonus(), pinned: flag() });
const ItemSchema = Type.Object({ name: text(), bulk: text() });
const WornSchema = Type.Object({ name: text(), bulk: text(), invested: flag() });
const GemSchema = Type.Object({ name: text(), bulk: text(), price: text() });
const ActionSchema = Type.Object({
  name: text(),
  cost: Type.Union([Type.Literal('1'), Type.Literal('2'), Type.Literal('3')], { default: '1' }),
  traits: text(),
  page: text(),
  effects: text(),
  pinned: flag(),
});
const ReactionSchema = Type.Object({
  name: text(),
  cost: Type.Union([Type.Literal('free'), Type.Literal('reaction')], { default: 'reaction' }),
  traits: text(),
  page: text(),
  trigger: text(),
  effects: text(),
  pinned: flag(),
});
const spell = {
  name: text(),
  actions: text(),
  /** What the spell is rolled against: its attack roll or a save against the spell DC. */
  defense: Type.Union(
    [
      Type.Literal(''),
      Type.Literal('attack'),
      Type.Literal('fortitude'),
      Type.Literal('reflex'),
      Type.Literal('will'),
    ],
    { default: '' },
  ),
  damage: text(),
  effects: text(),
  pinned: flag(),
};
const CantripSchema = Type.Object({ ...spell, prepared: flag() });
const SpellSchema = Type.Object({ ...spell, rank: text(), prepared: flag(), expended: flag() });
const FocusSpellSchema = Type.Object(spell);
const InnateSpellSchema = Type.Object({
  ...spell,
  frequency: text(),
  /** Uses since the last daily preparations. */
  used: integer(0, 99),
});
const RitualSchema = Type.Object({ name: text(), rank: text(), cost: text() });

/** `name` is a condition's key, like "offGuard", or the player's own note. */
const ConditionSchema = Type.Object({ name: text(), value: integer(0, 99) });
const EffectSchema = Type.Object({
  name: text(),
  target: Type.Union(
    [
      Type.Literal('all'),
      Type.Literal('attack'),
      Type.Literal('damage'),
      Type.Literal('ac'),
      Type.Literal('saves'),
      Type.Literal('skills'),
      Type.Literal('perception'),
      Type.Literal('speed'),
    ],
    { default: 'all' },
  ),
  type: Type.Union(
    [
      Type.Literal('status'),
      Type.Literal('circumstance'),
      Type.Literal('item'),
      Type.Literal('untyped'),
    ],
    { default: 'status' },
  ),
  value: integer(-99, 99),
  /** Of the character's own turn. */
  until: Type.Union([Type.Literal('turnStart'), Type.Literal('turnEnd'), Type.Literal('removed')], {
    default: 'turnStart',
  }),
});

/** A new row of each list that grows. */
export const BLANK = {
  lores: Value.Create(LoreSchema),
  meleeStrikes: Value.Create(strike('str')),
  rangedStrikes: Value.Create(strike('dex')),
  held: Value.Create(ItemSchema),
  consumables: Value.Create(ItemSchema),
  worn: Value.Create(WornSchema),
  gems: Value.Create(GemSchema),
  actions: Value.Create(ActionSchema),
  reactions: Value.Create(ReactionSchema),
  cantrips: Value.Create(CantripSchema),
  spells: Value.Create(SpellSchema),
  focusSpells: Value.Create(FocusSpellSchema),
  innateSpells: Value.Create(InnateSpellSchema),
  rituals: Value.Create(RitualSchema),
  effects: Value.Create(EffectSchema),
};

export const PathfinderSchema = Type.Object({
  name: text(),
  player: text(),
  /** A small image, kept in the character so that exports include it. */
  portrait: Type.String({
    pattern: '^(data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)?$',
    maxLength: 100_000,
    default: '',
  }),
  level: integer(1, 20, 1),
  xp: integer(0, 99999),
  heroPoints: integer(0, 3, 1),
  ancestry: text(),
  heritage: text(),
  size: text(),
  background: text(),
  backgroundNotes: text(),
  className: text(),
  classNotes: text(),

  attributes: Type.Object({
    str: AttributeSchema,
    dex: AttributeSchema,
    con: AttributeSchema,
    int: AttributeSchema,
    wis: AttributeSchema,
    cha: AttributeSchema,
  }),

  armor: Type.Object({
    worn: Type.Union(
      [
        Type.Literal('unarmored'),
        Type.Literal('light'),
        Type.Literal('medium'),
        Type.Literal('heavy'),
      ],
      { default: 'unarmored' },
    ),
    /** Empty: no cap. */
    dexCap: text(),
    item: itemBonus(),
    checkPenalty: integer(0, 10),
    ranks: Type.Object({ unarmored: rank(), light: rank(), medium: rank(), heavy: rank() }),
  }),
  shield: Type.Object({
    bonus: integer(0, 10),
    raised: flag(),
    hardness: integer(0, 99),
    maxHp: integer(0, 999),
    brokenThreshold: integer(0, 999),
    hp: integer(0, 999),
  }),
  saves: Type.Object({
    fortitude: ProficiencySchema,
    reflex: ProficiencySchema,
    will: ProficiencySchema,
  }),
  defenseNotes: text(),
  hp: Type.Object({
    max: integer(0, 999),
    current: integer(0, 999),
    temporary: integer(0, 999),
    dying: integer(0, 4),
    wounded: integer(0, 9),
  }),
  resistances: text(),
  conditions: list(ConditionSchema),
  effects: list(EffectSchema),

  skills: Type.Object({
    acrobatics: ProficiencySchema,
    arcana: ProficiencySchema,
    athletics: ProficiencySchema,
    crafting: ProficiencySchema,
    deception: ProficiencySchema,
    diplomacy: ProficiencySchema,
    intimidation: ProficiencySchema,
    medicine: ProficiencySchema,
    nature: ProficiencySchema,
    occultism: ProficiencySchema,
    performance: ProficiencySchema,
    religion: ProficiencySchema,
    society: ProficiencySchema,
    stealth: ProficiencySchema,
    survival: ProficiencySchema,
    thievery: ProficiencySchema,
  }),
  lores: list(LoreSchema),
  /** Keys of the skills shown on the encounter tab. */
  pinnedSkills: Type.Array(Type.String(), { default: [] }),
  skillNotes: text(),
  languages: text(),
  perception: ProficiencySchema,
  senses: text(),
  speed: integer(0, 999, 25),
  specialMovement: text(),

  meleeStrikes: list(strike('str')),
  rangedStrikes: list(strike('dex')),
  weaponRanks: Type.Object({
    unarmed: rank(),
    simple: rank(),
    martial: rank(),
    advanced: rank(),
    other: rank(),
  }),
  otherWeapons: text(),
  criticalSpecializations: text(),
  classDc: Type.Object({ attribute: attributeKey('str'), rank: rank(), item: itemBonus() }),

  heritageAbilities: text(),
  ancestryFeat: text(),
  backgroundFeat: text(),
  classFeats: text(),
  /** Levels 2 to 20. */
  advancement: fixedRows(Type.Object({ feat: text(), classFeat: text(), boosts: text() }), 19),
  held: list(ItemSchema),
  consumables: list(ItemSchema),
  worn: list(WornSchema),
  gems: list(GemSchema),
  wealth: Type.Object({
    cp: integer(0, 999999),
    sp: integer(0, 999999),
    gp: integer(0, 999999),
    pp: integer(0, 999999),
  }),

  ethnicity: text(),
  nationality: text(),
  birthplace: text(),
  age: text(),
  gender: text(),
  height: text(),
  weight: text(),
  appearance: text(),
  attitude: text(),
  deity: text(),
  edicts: text(),
  anathema: text(),
  likes: text(),
  dislikes: text(),
  catchphrases: text(),
  notes: text(),
  allies: text(),
  enemies: text(),
  organizations: text(),
  actions: list(ActionSchema),
  reactions: list(ReactionSchema),
  /** Keys of the basic actions shown on the encounter tab. */
  pinnedBasics: Type.Array(Type.String(), { default: [] }),
  turn: Type.Object({
    /** Between two turns, only reactions and free actions are possible. */
    own: Type.Boolean({ default: true }),
    actions: integer(0, 4, 3),
    reaction: Type.Boolean({ default: true }),
    /** Made this turn, for the multiple attack penalty. */
    attacks: integer(0, 99),
  }),

  tradition: Type.Union(
    [
      Type.Literal(''),
      Type.Literal('arcane'),
      Type.Literal('divine'),
      Type.Literal('occult'),
      Type.Literal('primal'),
    ],
    { default: '' },
  ),
  casting: Type.Union([Type.Literal(''), Type.Literal('prepared'), Type.Literal('spontaneous')], {
    default: '',
  }),
  spellcasting: Type.Object({ attribute: attributeKey('int'), attackRank: rank(), dcRank: rank() }),
  cantripsPerDay: integer(0, 20),
  cantrips: list(CantripSchema),
  /** Ranks 1 to 10. */
  spellSlots: fixedRows(Type.Object({ perDay: integer(0, 20), left: integer(0, 20) }), 10),
  spells: list(SpellSchema),
  focus: Type.Object({ max: integer(0, 3), current: integer(0, 3) }),
  focusSpells: list(FocusSpellSchema),
  innateSpells: list(InnateSpellSchema),
  rituals: list(RitualSchema),
});

export type PathfinderSheetData = Static<typeof PathfinderSchema>;
export type AttributeKey = keyof PathfinderSheetData['attributes'];
export type SaveKey = keyof PathfinderSheetData['saves'];
export type SkillKey = keyof PathfinderSheetData['skills'];
export type ArmorCategory = keyof PathfinderSheetData['armor']['ranks'];
export type WeaponCategory = keyof PathfinderSheetData['weaponRanks'];
export type Strike = PathfinderSheetData['meleeStrikes'][number];
export type StrikeList = 'meleeStrikes' | 'rangedStrikes';
export type ActionList = 'actions' | 'reactions';
export type SpellList = 'cantrips' | 'spells' | 'focusSpells' | 'innateSpells';
export type Spell = PathfinderSheetData[SpellList][number];
export type Effect = PathfinderSheetData['effects'][number];
export type EffectTarget = Effect['target'];

export const parse = (raw: unknown): PathfinderSheetData =>
  Value.Cast(PathfinderSchema, withConditionList(raw ?? {}));

export function createData(name: string): PathfinderSheetData {
  return { ...parse({}), name };
}

export const getName = (data: PathfinderSheetData) => data.name;

export const isBlank = <T>(row: T, blank: T) => Value.Equal(row, blank);

const filled = <T>(rows: readonly T[], blank: T) => rows.filter((row) => !isBlank(row, blank));

/** Without the rows that were added but never filled in. */
export const dropBlankRows = (data: PathfinderSheetData): PathfinderSheetData => ({
  ...data,
  lores: filled(data.lores, BLANK.lores),
  meleeStrikes: filled(data.meleeStrikes, BLANK.meleeStrikes),
  rangedStrikes: filled(data.rangedStrikes, BLANK.rangedStrikes),
  held: filled(data.held, BLANK.held),
  consumables: filled(data.consumables, BLANK.consumables),
  worn: filled(data.worn, BLANK.worn),
  gems: filled(data.gems, BLANK.gems),
  actions: filled(data.actions, BLANK.actions),
  reactions: filled(data.reactions, BLANK.reactions),
  cantrips: filled(data.cantrips, BLANK.cantrips),
  spells: filled(data.spells, BLANK.spells),
  focusSpells: filled(data.focusSpells, BLANK.focusSpells),
  innateSpells: filled(data.innateSpells, BLANK.innateSpells),
  rituals: filled(data.rituals, BLANK.rituals),
});
