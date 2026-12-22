/** Bonuses and penalties of one type do not add up: only the highest and the lowest count. */
export type BonusType = 'status' | 'circumstance' | 'item' | 'untyped';
export const BONUS_TYPES = [
  'status',
  'circumstance',
  'item',
  'untyped',
] as const satisfies readonly BonusType[];

export type Part = {
  /** A language key, or the player's own text. */
  label: { key: string } | { text: string };
  value: number;
  type: BonusType;
  /** Language key of the condition that brought this one along. */
  via?: string;
  /** From a condition, an effect or a raised shield, rather than the character itself. */
  temporary?: true;
};

export type Breakdown = {
  total: number;
  parts: (Part & { counts: boolean })[];
  /** What the temporary parts change. */
  change: number;
};

const counting = (parts: readonly Part[]) => {
  const counted = new Set<Part>();
  for (const type of BONUS_TYPES) {
    const ofType = parts.filter((part) => part.type === type && part.value !== 0);
    if (type === 'untyped') {
      for (const part of ofType) counted.add(part);
      continue;
    }
    const bonus = ofType.reduce<Part | null>(
      (best, part) => (part.value > (best?.value ?? 0) ? part : best),
      null,
    );
    const penalty = ofType.reduce<Part | null>(
      (worst, part) => (part.value < (worst?.value ?? 0) ? part : worst),
      null,
    );
    if (bonus) counted.add(bonus);
    if (penalty) counted.add(penalty);
  }
  return counted;
};

const sum = (parts: Iterable<Part>) => [...parts].reduce((total, { value }) => total + value, 0);

export function breakdown(parts: readonly Part[]): Breakdown {
  const counted = counting(parts);
  const total = sum(counted);
  return {
    total,
    parts: parts
      .filter(({ value }) => value !== 0)
      .map((part) => ({ ...part, counts: counted.has(part) })),
    change: total - sum(counting(parts.filter(({ temporary }) => !temporary))),
  };
}
