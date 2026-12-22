import { useState } from 'react';
import { patchAt, TextArea, TextInput, useLocalize } from '@fumblevtt/sdk';

import { type ActionList as OwnList, BLANK, type PathfinderSheetData } from '../../schema';
import { ActionRow } from '../ActionRow';
import { type ActionEntry, useActions } from '../actions';
import {
  AddButton,
  Choice,
  Empty,
  IconButton,
  Labeled,
  SearchField,
  Section,
  type TabProps,
} from '../fields';

type Action = PathfinderSheetData['actions'][number];
type Reaction = PathfinderSheetData['reactions'][number];

type OwnAction = Exclude<ActionEntry, { kind: 'basic' }>;

function ActionForm({
  entry,
  onChange,
  onRemove,
}: {
  entry: OwnAction;
  onChange: TabProps['onChange'];
  onRemove: () => void;
}) {
  const t = useLocalize();
  const { row, index } = entry;
  const setText = (patch: Partial<Record<'name' | 'traits' | 'page' | 'effects', string>>) =>
    onChange((sheet) =>
      entry.kind === 'actions'
        ? { ...sheet, actions: patchAt<Action>(sheet.actions, index, patch) }
        : { ...sheet, reactions: patchAt<Reaction>(sheet.reactions, index, patch) },
    );
  const setReaction = (patch: Partial<Reaction>) =>
    onChange((sheet) => ({ ...sheet, reactions: patchAt(sheet.reactions, index, patch) }));
  return (
    <>
      <div className="pf-card__row">
        <Labeled
          label={t('action.name')}
          className="pf-grow"
        >
          <TextInput
            value={row.name}
            onChange={(name) => setText({ name })}
          />
        </Labeled>
        <IconButton
          icon="close"
          label={t('list.remove', { name: entry.name })}
          onClick={onRemove}
        />
      </div>
      <div className="pf-form">
        <Labeled label={t('action.cost')}>
          {entry.kind === 'actions' ? (
            <Choice
              value={entry.row.cost}
              options={['1', '2', '3']}
              name={(cost) => t(`action.cost.${cost}`)}
              label={t('action.cost')}
              onChange={(cost) =>
                onChange((sheet) => ({
                  ...sheet,
                  actions: patchAt(sheet.actions, index, { cost }),
                }))
              }
            />
          ) : (
            <Choice
              value={entry.row.cost}
              options={['reaction', 'free']}
              name={(cost) => t(`action.cost.${cost}`)}
              label={t('action.cost')}
              onChange={(cost) => setReaction({ cost })}
            />
          )}
        </Labeled>
        <Labeled label={t('action.traits')}>
          <TextInput
            value={row.traits}
            onChange={(traits) => setText({ traits })}
          />
        </Labeled>
        <Labeled label={t('action.page')}>
          <TextInput
            value={row.page}
            onChange={(page) => setText({ page })}
          />
        </Labeled>
      </div>
      {entry.kind === 'reactions' && (
        <Labeled label={t('action.trigger')}>
          <TextInput
            value={entry.row.trigger}
            onChange={(trigger) => setReaction({ trigger })}
          />
        </Labeled>
      )}
      <Labeled label={t('action.effects')}>
        <TextArea
          value={row.effects}
          onChange={(effects) => setText({ effects })}
        />
      </Labeled>
    </>
  );
}

const removeEntry = (data: PathfinderSheetData, { kind, index }: OwnAction) =>
  kind === 'actions'
    ? { ...data, actions: data.actions.filter((_, at) => at !== index) }
    : { ...data, reactions: data.reactions.filter((_, at) => at !== index) };

function OwnActions({
  list,
  entries,
  tab,
}: {
  list: OwnList;
  entries: readonly ActionEntry[];
  tab: TabProps;
}) {
  const t = useLocalize();
  const { onChange, editing } = tab;
  return (
    <Section title={t(`action.group.${list}`)}>
      {entries.length === 0 && <Empty>{t('list.empty')}</Empty>}
      {editing ? (
        <>
          <ul className="pf-cards">
            {entries.map(
              (entry) =>
                entry.kind !== 'basic' && (
                  <li
                    key={entry.id}
                    className="pf-card"
                  >
                    <ActionForm
                      entry={entry}
                      onChange={onChange}
                      onRemove={() => onChange((sheet) => removeEntry(sheet, entry))}
                    />
                  </li>
                ),
            )}
          </ul>
          <AddButton
            label={t(`action.add.${list}`)}
            onClick={() =>
              onChange((sheet) =>
                list === 'actions'
                  ? { ...sheet, actions: [...sheet.actions, BLANK.actions] }
                  : { ...sheet, reactions: [...sheet.reactions, BLANK.reactions] },
              )
            }
          />
        </>
      ) : (
        <ActionList
          entries={entries}
          tab={tab}
        />
      )}
    </Section>
  );
}

const ActionList = ({ entries, tab }: { entries: readonly ActionEntry[]; tab: TabProps }) => (
  <ul className="pf-entries">
    {entries.map((entry) => (
      <ActionRow
        key={entry.id}
        entry={entry}
        tab={tab}
      />
    ))}
  </ul>
);

export function Actions({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const [query, setQuery] = useState('');
  const { data, editing } = tab;
  const search = query.trim().toLowerCase();
  /** While editing, a new action without a name must not be filtered out. */
  const found = useActions(data, editing).filter(
    ({ name }) => editing || name.toLowerCase().includes(search),
  );
  const group = (kind: ActionEntry['kind']) => found.filter((entry) => entry.kind === kind);
  return (
    <>
      {!editing && (
        <SearchField
          label={t('action.search')}
          value={query}
          onChange={setQuery}
        />
      )}
      <div className="pf-columns pf-columns--even">
        <div className="pf-stack">
          {(['actions', 'reactions'] as const).map((list) => (
            <OwnActions
              key={list}
              list={list}
              entries={group(list)}
              tab={tab}
            />
          ))}
        </div>
        <Section title={t('action.group.basic')}>
          {group('basic').length === 0 && <Empty>{t('search.empty')}</Empty>}
          <ActionList
            entries={group('basic')}
            tab={tab}
          />
        </Section>
      </div>
    </>
  );
}
