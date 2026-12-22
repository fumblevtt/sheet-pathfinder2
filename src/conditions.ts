import type { BonusType, Part } from './breakdown';
import { bulkLimits, totalBulk } from './rules';
import type { AttributeKey, Effect, EffectTarget, PathfinderSheetData } from './schema';

/** What a number on the sheet is, as far as conditions and effects care. */
export type Subject = {
  kind: 'ac' | 'save' | 'skill' | 'perception' | 'attack' | 'dc' | 'damage' | 'speed';
  attribute?: AttributeKey;
};

export const CONDITION_KEYS = [
  'blinded',
  'clumsy',
  'concealed',
  'confused',
  'controlled',
  'dazzled',
  'deafened',
  'doomed',
  'drained',
  'encumbered',
  'enfeebled',
  'fascinated',
  'fatigued',
  'fleeing',
  'frightened',
  'grabbed',
  'hidden',
  'immobilized',
  'invisible',
  'offGuard',
  'paralyzed',
  'petrified',
  'prone',
  'quickened',
  'restrained',
  'sickened',
  'slowed',
  'stunned',
  'stupefied',
  'unconscious',
  'undetected',
] as const;
export type ConditionKey = (typeof CONDITION_KEYS)[number];

export type Tone = 'danger' | 'warning' | 'good';

type Penalty = { amount: number; type: BonusType };
type Definition = {
  tone: Tone;
  valued?: true;
  penalty?: (subject: Subject, value: number) => Penalty | null;
  implies?: readonly ConditionKey[];
  /** The character cannot take actions. */
  helpless?: true;
};

const penalty =
  (type: BonusType, applies: (subject: Subject) => boolean, fixed?: number) =>
  (subject: Subject, value: number): Penalty | null =>
    applies(subject) ? { type, amount: fixed ?? value } : null;

const isCheckOrDc = ({ kind }: Subject) => kind !== 'damage' && kind !== 'speed';
const basedOn =
  (...attributes: AttributeKey[]) =>
  (subject: Subject) =>
    isCheckOrDc(subject) &&
    subject.attribute !== undefined &&
    attributes.includes(subject.attribute);

export const CONDITIONS: Record<ConditionKey, Definition> = {
  blinded: { tone: 'danger', penalty: penalty('status', ({ kind }) => kind === 'perception', 4) },
  clumsy: { tone: 'warning', valued: true, penalty: penalty('status', basedOn('dex')) },
  concealed: { tone: 'good' },
  confused: { tone: 'danger', implies: ['offGuard'] },
  controlled: { tone: 'danger' },
  dazzled: { tone: 'warning' },
  deafened: { tone: 'warning' },
  doomed: { tone: 'danger', valued: true },
  drained: { tone: 'danger', valued: true, penalty: penalty('status', basedOn('con')) },
  encumbered: {
    tone: 'warning',
    implies: ['clumsy'],
    penalty: penalty('untyped', ({ kind }) => kind === 'speed', 10),
  },
  enfeebled: {
    tone: 'warning',
    valued: true,
    penalty: penalty(
      'status',
      (subject) =>
        basedOn('str')(subject) || (subject.kind === 'damage' && subject.attribute === 'str'),
    ),
  },
  fascinated: {
    tone: 'warning',
    penalty: penalty('status', ({ kind }) => kind === 'perception' || kind === 'skill', 2),
  },
  fatigued: {
    tone: 'warning',
    penalty: penalty('status', ({ kind }) => kind === 'ac' || kind === 'save', 1),
  },
  fleeing: { tone: 'danger' },
  frightened: { tone: 'danger', valued: true, penalty: penalty('status', isCheckOrDc) },
  grabbed: { tone: 'warning', implies: ['offGuard', 'immobilized'] },
  hidden: { tone: 'good' },
  immobilized: { tone: 'warning' },
  invisible: { tone: 'good' },
  offGuard: {
    tone: 'warning',
    penalty: penalty('circumstance', ({ kind }) => kind === 'ac', 2),
  },
  paralyzed: { tone: 'danger', implies: ['offGuard'], helpless: true },
  petrified: { tone: 'danger', helpless: true },
  prone: {
    tone: 'warning',
    implies: ['offGuard'],
    penalty: penalty('circumstance', ({ kind }) => kind === 'attack', 2),
  },
  quickened: { tone: 'good' },
  restrained: { tone: 'danger', implies: ['offGuard', 'immobilized'] },
  sickened: { tone: 'warning', valued: true, penalty: penalty('status', isCheckOrDc) },
  slowed: { tone: 'warning', valued: true },
  stunned: { tone: 'danger', valued: true },
  stupefied: {
    tone: 'warning',
    valued: true,
    penalty: penalty('status', basedOn('int', 'wis', 'cha')),
  },
  unconscious: {
    tone: 'danger',
    implies: ['blinded', 'offGuard'],
    helpless: true,
    penalty: penalty(
      'status',
      ({ kind, attribute }) =>
        kind === 'ac' || kind === 'perception' || (kind === 'save' && attribute === 'dex'),
      4,
    ),
  },
  undetected: { tone: 'good' },
};

export const isConditionKey = (name: string): name is ConditionKey =>
  CONDITION_KEYS.some((key) => key === name);

export type ActiveCondition = {
  key: ConditionKey;
  value: number;
  /** Not listed by the player: it follows from another condition, Hit Points or Bulk. */
  from?: ConditionKey | 'hitPoints' | 'bulk';
};

const derived = (data: PathfinderSheetData): ActiveCondition[] => [
  ...(data.hp.dying > 0 || (data.hp.max > 0 && data.hp.current === 0)
    ? [{ key: 'unconscious', value: 0, from: 'hitPoints' } as const]
    : []),
  ...(totalBulk(data) > bulkLimits(data).encumbered
    ? [{ key: 'encumbered', value: 0, from: 'bulk' } as const]
    : []),
];

/** Everything that affects the character, each condition once with its highest value. */
export function activeConditions(data: PathfinderSheetData): ActiveCondition[] {
  const active = new Map<ConditionKey, ActiveCondition>();
  const add = (condition: ActiveCondition) => {
    const known = active.get(condition.key);
    if (known && known.value >= condition.value) return;
    active.set(condition.key, condition);
    for (const key of CONDITIONS[condition.key].implies ?? []) {
      add({ key, value: CONDITIONS[key].valued ? 1 : 0, from: condition.key });
    }
  };
  for (const { name, value } of data.conditions) {
    if (isConditionKey(name)) {
      add({ key: name, value: CONDITIONS[name].valued ? Math.max(1, value) : 0 });
    }
  }
  for (const condition of derived(data)) add(condition);
  return [...active.values()];
}

/** 0 for a condition the character does not have. */
export const conditionValue = (data: PathfinderSheetData, key: ConditionKey) =>
  activeConditions(data).find((condition) => condition.key === key)?.value ?? 0;

export const hasCondition = (data: PathfinderSheetData, key: ConditionKey) =>
  activeConditions(data).some((condition) => condition.key === key);

export const isHelpless = (data: PathfinderSheetData) =>
  activeConditions(data).some(({ key }) => CONDITIONS[key].helpless);

const TARGETS: Record<EffectTarget, (subject: Subject) => boolean> = {
  all: isCheckOrDc,
  attack: ({ kind }) => kind === 'attack',
  damage: ({ kind }) => kind === 'damage',
  ac: ({ kind }) => kind === 'ac',
  saves: ({ kind }) => kind === 'save',
  skills: ({ kind }) => kind === 'skill',
  perception: ({ kind }) => kind === 'perception',
  speed: ({ kind }) => kind === 'speed',
};

const effectPart = ({ name, value, type }: Effect): Part => ({
  label: name.trim() ? { text: name } : { key: 'effect.unnamed' },
  value,
  type,
  temporary: true,
});

/** What conditions and effects add to a number. */
export const temporaryParts = (data: PathfinderSheetData, subject: Subject): Part[] => [
  ...activeConditions(data).flatMap(({ key, value, from }): Part[] => {
    const found = CONDITIONS[key].penalty?.(subject, value);
    if (!found) return [];
    return [
      {
        label: { key: `condition.${key}` },
        value: -found.amount,
        type: found.type,
        temporary: true,
        ...(from && { via: `condition.${from}` }),
      },
    ];
  }),
  ...data.effects.filter(({ target }) => TARGETS[target](subject)).map(effectPart),
];
