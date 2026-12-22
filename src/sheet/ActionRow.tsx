import { patchAt, useLocalize } from '@fumblevtt/sdk';

import type { PathfinderSheetData } from '../schema';
import { actionBlock, attacksByTraits, canAfford, canUseBasic, performBasic, spend } from '../turn';
import type { ActionEntry } from './actions';
import { Cost, Empty, Entry, Fact, PinButton, type TabProps } from './fields';

const canUse = (data: PathfinderSheetData, entry: ActionEntry) =>
  entry.kind === 'basic' ? canUseBasic(data, entry.key, entry.cost) : canAfford(data, entry.cost);

const perform = (data: PathfinderSheetData, entry: ActionEntry) =>
  entry.kind === 'basic'
    ? performBasic(data, entry.key, entry.cost)
    : spend(data, entry.cost, attacksByTraits(entry.row.traits));

function setPinned(
  data: PathfinderSheetData,
  entry: ActionEntry,
  pinned: boolean,
): PathfinderSheetData {
  switch (entry.kind) {
    case 'basic': {
      const others = data.pinnedBasics.filter((key) => key !== entry.key);
      return { ...data, pinnedBasics: pinned ? [...others, entry.key] : others };
    }
    case 'actions':
      return { ...data, actions: patchAt(data.actions, entry.index, { pinned }) };
    case 'reactions':
      return { ...data, reactions: patchAt(data.reactions, entry.index, { pinned }) };
  }
}

function ActionText({ entry }: { entry: ActionEntry }) {
  const t = useLocalize();
  if (entry.kind === 'basic') return <p className="pf-text">{t(`basic.${entry.key}.text`)}</p>;
  const { row } = entry;
  const trigger = entry.kind === 'reactions' ? entry.row.trigger : '';
  if (![row.traits, row.effects, row.page, trigger].some((text) => text.trim())) {
    return <Empty>{t('list.empty')}</Empty>;
  }
  return (
    <>
      {row.traits.trim() && <p className="pf-muted">{row.traits}</p>}
      {trigger.trim() && <Fact label={t('action.trigger')}>{trigger}</Fact>}
      {row.effects.trim() && <p className="pf-text">{row.effects}</p>}
      {row.page.trim() && <p className="pf-muted">{`${t('action.page')} ${row.page}`}</p>}
    </>
  );
}

/** An action to read and to use, on the encounter tab and in the list of all actions. */
export function ActionRow({
  entry,
  tab: { data, onChange, readOnly },
}: {
  entry: ActionEntry;
  tab: TabProps;
}) {
  const t = useLocalize();
  const { name, cost, pinned } = entry;
  const usable = canUse(data, entry);
  const block = actionBlock(data, cost);
  return (
    <Entry
      name={name}
      meta={<Cost cost={cost} />}
      controls={
        !readOnly && (
          <>
            <button
              type="button"
              className="pf-button pf-button--small"
              disabled={!usable}
              title={t(block ? `action.${block}` : 'action.useHint', { name })}
              aria-label={t('action.useHint', { name })}
              onClick={() => onChange((sheet) => perform(sheet, entry))}
            >
              {t('action.use')}
            </button>
            <PinButton
              name={name}
              pinned={pinned}
              onChange={(next) => onChange((sheet) => setPinned(sheet, entry, next))}
            />
          </>
        )
      }
    >
      <ActionText entry={entry} />
    </Entry>
  );
}
