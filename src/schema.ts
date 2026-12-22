import type { Static, TSchema } from '@sinclair/typebox';
import * as Type from '@sinclair/typebox';
import * as Value from '@sinclair/typebox/value';

const text = () => Type.String({ default: '' });
const flag = () => Type.Boolean({ default: false });
const integer = (minimum: number, maximum: number, fallback = 0) =>
  Type.Integer({ minimum, maximum, default: fallback });
/** Untrained, trained, expert, master, legendary. */
const rank = () => integer(0, 4);
const itemBonus = () => integer(-20, 20);
/** Fixed-length rows, as printed on the sheet. */
const rows = <T extends TSchema>(item: T, length: number) =>
  Type.Array(item, {
    minItems: length,
    maxItems: length,
    default: Array.from({ length }, () => Value.Create(item)),
  });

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

const ItemSchema = Type.Object({ name: text(), bulk: text() });

export const PathfinderSchema = Type.Object({
  name: text(),
  player: text(),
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
  conditions: text(),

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
  lores: rows(Type.Object({ name: text(), rank: rank(), item: itemBonus() }), 2),
  skillNotes: text(),
  languages: text(),
  perception: ProficiencySchema,
  senses: text(),
  speed: integer(0, 999, 25),
  specialMovement: text(),

  meleeStrikes: rows(strike('str'), 3),
  rangedStrikes: rows(strike('dex'), 2),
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
  advancement: rows(Type.Object({ feat: text(), classFeat: text(), boosts: text() }), 19),
  held: rows(ItemSchema, 6),
  consumables: rows(ItemSchema, 6),
  worn: rows(Type.Object({ name: text(), bulk: text(), invested: flag() }), 10),
  gems: rows(Type.Object({ name: text(), bulk: text(), price: text() }), 3),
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
  actions: rows(
    Type.Object({
      name: text(),
      cost: Type.Union([Type.Literal('1'), Type.Literal('2'), Type.Literal('3')], { default: '1' }),
      traits: text(),
      page: text(),
      effects: text(),
    }),
    4,
  ),
  reactions: rows(
    Type.Object({
      name: text(),
      cost: Type.Union([Type.Literal('free'), Type.Literal('reaction')], { default: 'reaction' }),
      traits: text(),
      page: text(),
      trigger: text(),
      effects: text(),
    }),
    4,
  ),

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
  cantrips: rows(Type.Object({ name: text(), actions: text(), prepared: flag() }), 8),
  /** Ranks 1 to 10. */
  spellSlots: rows(Type.Object({ perDay: integer(0, 20), left: integer(0, 20) }), 10),
  spells: rows(Type.Object({ name: text(), actions: text(), rank: text(), prepared: flag() }), 24),
  focus: Type.Object({ max: integer(0, 3), current: integer(0, 3) }),
  focusSpells: rows(Type.Object({ name: text(), actions: text() }), 4),
  innateSpells: rows(Type.Object({ name: text(), actions: text(), frequency: text() }), 4),
  rituals: rows(Type.Object({ name: text(), rank: text(), cost: text() }), 4),
});

export type PathfinderSheetData = Static<typeof PathfinderSchema>;
export type AttributeKey = keyof PathfinderSheetData['attributes'];
export type SaveKey = keyof PathfinderSheetData['saves'];
export type SkillKey = keyof PathfinderSheetData['skills'];
export type ArmorCategory = keyof PathfinderSheetData['armor']['ranks'];
export type WeaponCategory = keyof PathfinderSheetData['weaponRanks'];
export type Strike = PathfinderSheetData['meleeStrikes'][number];
export type StrikeList = 'meleeStrikes' | 'rangedStrikes';

export const parse = (raw: unknown): PathfinderSheetData => Value.Cast(PathfinderSchema, raw ?? {});

export function createData(name: string): PathfinderSheetData {
  return { ...parse({}), name };
}

export const getName = (data: PathfinderSheetData) => data.name;
