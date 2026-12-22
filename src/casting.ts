import { patchAt, wholeNumber } from '@fumblevtt/sdk';

import { type ActionCost, automaticSpellRank, MAX_SPELL_RANK } from './rules';
import type { PathfinderSheetData, Spell, SpellList } from './schema';
import { spend } from './turn';

export type SpellRef =
  | { list: 'cantrips'; row: PathfinderSheetData['cantrips'][number]; index: number }
  | { list: 'spells'; row: PathfinderSheetData['spells'][number]; index: number }
  | { list: 'focusSpells'; row: PathfinderSheetData['focusSpells'][number]; index: number }
  | { list: 'innateSpells'; row: PathfinderSheetData['innateSpells'][number]; index: number };

export const SPELL_LISTS = [
  'cantrips',
  'spells',
  'focusSpells',
  'innateSpells',
] as const satisfies readonly SpellList[];

export const spellRefs = (data: PathfinderSheetData): SpellRef[] => [
  ...data.cantrips.map((row, index) => ({ list: 'cantrips' as const, row, index })),
  ...data.spells.map((row, index) => ({ list: 'spells' as const, row, index })),
  ...data.focusSpells.map((row, index) => ({ list: 'focusSpells' as const, row, index })),
  ...data.innateSpells.map((row, index) => ({ list: 'innateSpells' as const, row, index })),
];

const RANGE = /^([1-3])\s*(?:[-–]|to|bis|or|oder)\s*([1-3])$/i;

/** What the "Actions" field offers: "2", "1–3" or "reaction". Empty for longer casting times. */
export function spellCosts({ actions }: Pick<Spell, 'actions'>): ActionCost[] {
  const text = actions.trim();
  const [, from, to] = RANGE.exec(text) ?? [];
  const numbers = ['1', '2', '3'] as const;
  if (from && to) return numbers.filter((cost) => cost >= from && cost <= to);
  if (/^r/i.test(text)) return ['reaction'];
  if (/^f/i.test(text)) return ['free'];
  return numbers.filter((cost) => cost === text);
}

/** The uses in "2 per day" or "once per day"; null without a limit, like "at will". */
export function innateUses(frequency: string): number | null {
  const [count] = /\d+/.exec(frequency) ?? [];
  if (count) return Number(count);
  return /\b(once|einmal)\b/i.test(frequency) ? 1 : null;
}

export type CastBlock = 'unprepared' | 'expended' | 'noRank' | 'noSlot' | 'noFocus' | 'noUses';
/** The ranks a spell can be cast at right now, or why it cannot. */
export type Castable = { ranks: readonly (number | null)[] } | { blocked: CastBlock };

const slotsLeft = (data: PathfinderSheetData, rank: number) => data.spellSlots[rank - 1]?.left ?? 0;

export function castable(data: PathfinderSheetData, spell: SpellRef): Castable {
  switch (spell.list) {
    case 'cantrips':
      return { ranks: [automaticSpellRank(data.level)] };
    case 'focusSpells':
      return data.focus.current > 0
        ? { ranks: [automaticSpellRank(data.level)] }
        : { blocked: 'noFocus' };
    case 'innateSpells': {
      const uses = innateUses(spell.row.frequency);
      return uses === null || spell.row.used < uses ? { ranks: [null] } : { blocked: 'noUses' };
    }
    case 'spells': {
      const rank = wholeNumber(spell.row.rank, 0, MAX_SPELL_RANK);
      if (rank === 0) return { blocked: 'noRank' };
      if (data.casting === 'prepared') {
        if (!spell.row.prepared) return { blocked: 'unprepared' };
        if (spell.row.expended) return { blocked: 'expended' };
        return slotsLeft(data, rank) > 0 ? { ranks: [rank] } : { blocked: 'noSlot' };
      }
      const ranks = data.spellSlots.flatMap(({ left }, index) =>
        index + 1 >= rank && left > 0 ? [index + 1] : [],
      );
      return ranks.length > 0 ? { ranks } : { blocked: 'noSlot' };
    }
  }
}

/** Uses up the actions and the slot, Focus Point or daily use. */
export function cast(
  data: PathfinderSheetData,
  spell: SpellRef,
  rank: number | null,
  cost: ActionCost | null,
): PathfinderSheetData {
  const next = spend(data, cost, spell.row.defense === 'attack' ? 1 : 0);
  switch (spell.list) {
    case 'cantrips':
      return next;
    case 'focusSpells':
      return { ...next, focus: { ...next.focus, current: Math.max(0, next.focus.current - 1) } };
    case 'innateSpells':
      return {
        ...next,
        innateSpells: patchAt(next.innateSpells, spell.index, { used: spell.row.used + 1 }),
      };
    case 'spells':
      return {
        ...next,
        spellSlots:
          rank === null
            ? next.spellSlots
            : patchAt(next.spellSlots, rank - 1, { left: Math.max(0, slotsLeft(next, rank) - 1) }),
        spells:
          next.casting === 'prepared'
            ? patchAt(next.spells, spell.index, { expended: true })
            : next.spells,
      };
  }
}

/** Daily preparations: slots, Focus Points, prepared spells and innate spells are back. */
export const restoreSpells = (data: PathfinderSheetData): PathfinderSheetData => ({
  ...data,
  spellSlots: data.spellSlots.map((slot) => ({ ...slot, left: slot.perDay })),
  focus: { ...data.focus, current: data.focus.max },
  spells: data.spells.map((spell) => ({ ...spell, expended: false })),
  innateSpells: data.innateSpells.map((spell) => ({ ...spell, used: 0 })),
});
