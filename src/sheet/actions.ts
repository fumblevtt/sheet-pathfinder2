import { useLocalize } from '@fumblevtt/sdk';

import { type ActionCost, BASIC_ACTIONS, type BasicActionKey } from '../rules';
import { type ActionList, BLANK, isBlank, type PathfinderSheetData } from '../schema';

type Action = PathfinderSheetData['actions'][number];
type Reaction = PathfinderSheetData['reactions'][number];

export type ActionEntry = { id: string; name: string; cost: ActionCost; pinned: boolean } & (
  | { kind: 'basic'; key: BasicActionKey }
  | { kind: 'actions'; index: number; row: Action }
  | { kind: 'reactions'; index: number; row: Reaction }
);

const actionId = (list: ActionList, index: number) => `${list}:${index}`;

/** The character's own actions, then the basic ones everybody has. */
export function useActions(data: PathfinderSheetData, withBlank = false): ActionEntry[] {
  const t = useLocalize();
  const own = (list: ActionList, row: Action | Reaction, index: number) => ({
    id: actionId(list, index),
    index,
    name: row.name.trim() || t('action.unnamed'),
    cost: row.cost,
    pinned: row.pinned,
  });
  return [
    ...data.actions
      .map((row, index) => ({ ...own('actions', row, index), kind: 'actions' as const, row }))
      .filter(({ row }) => withBlank || !isBlank(row, BLANK.actions)),
    ...data.reactions
      .map((row, index) => ({ ...own('reactions', row, index), kind: 'reactions' as const, row }))
      .filter(({ row }) => withBlank || !isBlank(row, BLANK.reactions)),
    ...BASIC_ACTIONS.map(({ key, cost }) => ({
      id: `basic:${key}`,
      kind: 'basic' as const,
      key,
      name: t(`basic.${key}`),
      cost,
      pinned: data.pinnedBasics.includes(key),
    })),
  ];
}
