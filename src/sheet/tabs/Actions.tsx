import { useRef, useState } from 'react';
import { patchAt, TextArea, TextInput, useLocalize } from '@fumblevtt/sdk';

import { BLANK, type PathfinderSheetData } from '../../schema';
import { type ActionEntry, actionId, useActions } from '../actions';
import {
  AddButton,
  Choice,
  Empty,
  Fact,
  IconButton,
  joined,
  Labeled,
  Section,
  type TabProps,
} from '../fields';

type Action = PathfinderSheetData['actions'][number];
type Reaction = PathfinderSheetData['reactions'][number];

const GROUPS = ['actions', 'reactions', 'basic'] as const;

function ActionForm({
  entry,
  onChange,
}: {
  entry: Exclude<ActionEntry, { kind: 'basic' }>;
  onChange: TabProps['onChange'];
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
      <div className="pf-form">
        <Labeled label={t('action.name')}>
          <TextInput
            value={row.name}
            onChange={(name) => setText({ name })}
          />
        </Labeled>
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

function ActionText({ entry }: { entry: ActionEntry }) {
  const t = useLocalize();
  if (entry.kind === 'basic') return <p className="pf-text">{t(`basic.${entry.key}.text`)}</p>;
  const { row } = entry;
  return (
    <>
      {entry.kind === 'reactions' && entry.row.trigger.trim() && (
        <Fact label={t('action.trigger')}>{entry.row.trigger}</Fact>
      )}
      {row.effects.trim() && <p className="pf-text">{row.effects}</p>}
      {row.page.trim() && <p className="pf-muted">{`${t('action.page')} ${row.page}`}</p>}
    </>
  );
}

function ActionDetail({
  entry,
  tab: { onChange, editing, readOnly },
}: {
  entry: ActionEntry;
  tab: TabProps;
}) {
  const t = useLocalize();
  const pinned = !entry.pinned;
  const togglePin = () =>
    onChange((sheet) => {
      if (entry.kind === 'basic') {
        const others = sheet.pinnedBasics.filter((key) => key !== entry.key);
        return { ...sheet, pinnedBasics: pinned ? [...others, entry.key] : others };
      }
      return entry.kind === 'actions'
        ? { ...sheet, actions: patchAt(sheet.actions, entry.index, { pinned }) }
        : { ...sheet, reactions: patchAt(sheet.reactions, entry.index, { pinned }) };
    });
  return (
    <Section
      title={entry.name}
      action={
        editing &&
        entry.kind !== 'basic' && (
          <IconButton
            icon="close"
            label={t('list.remove', { name: entry.name })}
            onClick={() =>
              onChange((sheet) =>
                entry.kind === 'actions'
                  ? { ...sheet, actions: sheet.actions.filter((_, at) => at !== entry.index) }
                  : { ...sheet, reactions: sheet.reactions.filter((_, at) => at !== entry.index) },
              )
            }
          />
        )
      }
    >
      {editing && entry.kind !== 'basic' ? (
        <ActionForm
          key={entry.id}
          entry={entry}
          onChange={onChange}
        />
      ) : (
        <>
          <p className="pf-muted">
            {joined([
              t(`action.cost.${entry.cost}`),
              entry.kind === 'basic' ? t('action.group.basic') : entry.row.traits,
            ])}
          </p>
          <ActionText entry={entry} />
        </>
      )}
      <button
        type="button"
        className="pf-button pf-pin"
        disabled={readOnly}
        aria-pressed={entry.pinned}
        onClick={togglePin}
      >
        {t(entry.pinned ? 'action.unpin' : 'action.pin')}
      </button>
    </Section>
  );
}

export function Actions({
  tab,
  selected,
  onSelect,
}: {
  tab: TabProps;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const t = useLocalize();
  const [query, setQuery] = useState('');
  const detail = useRef<HTMLDivElement>(null);
  const { data, onChange, editing } = tab;
  const entries = useActions(data, editing);
  const search = query.trim().toLowerCase();
  const found = entries.filter(({ name }) => name.toLowerCase().includes(search));
  const current = entries.find(({ id }) => id === selected) ?? entries[0];
  const add = (list: 'actions' | 'reactions') => {
    setQuery('');
    onSelect(actionId(list, data[list].length));
    onChange((sheet) =>
      list === 'actions'
        ? { ...sheet, actions: [...sheet.actions, BLANK.actions] }
        : { ...sheet, reactions: [...sheet.reactions, BLANK.reactions] },
    );
  };
  return (
    <div className="pf-columns">
      <Section
        title={t('section.actions')}
        action={
          <input
            type="search"
            className="pf-search"
            aria-label={t('action.search')}
            placeholder={t('action.search')}
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        }
      >
        {found.length === 0 && <Empty>{t('search.empty')}</Empty>}
        {GROUPS.map((group) => {
          const inGroup = found.filter(({ kind }) => kind === group);
          if (inGroup.length === 0 && (!editing || group === 'basic')) return null;
          return (
            <div key={group}>
              <h3>{t(`action.group.${group}`)}</h3>
              <ul className="pf-list">
                {inGroup.map(({ id, name, cost, pinned }) => (
                  <li key={id}>
                    <button
                      type="button"
                      className="pf-option"
                      aria-current={id === current?.id}
                      onClick={() => {
                        onSelect(id);
                        detail.current?.scrollIntoView({ block: 'nearest' });
                      }}
                    >
                      <b>{name}</b>
                      {pinned && <span className="pf-tag">{t('action.pinned')}</span>}
                      <span className="pf-muted">{t(`action.cost.${cost}`)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {editing && group !== 'basic' && (
                <AddButton
                  label={t(`action.add.${group}`)}
                  onClick={() => add(group)}
                />
              )}
            </div>
          );
        })}
      </Section>
      {current && (
        <div
          ref={detail}
          className="pf-detail"
        >
          <ActionDetail
            entry={current}
            tab={tab}
          />
        </div>
      )}
    </div>
  );
}
