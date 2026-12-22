import { useId, useState } from 'react';
import { ModalDialog, signed, TextInput, useLocalize } from '@fumblevtt/sdk';

import { BONUS_TYPES } from '../breakdown';
import {
  type ActiveCondition,
  activeConditions,
  CONDITION_KEYS,
  CONDITIONS,
  isConditionKey,
  type Tone,
} from '../conditions';
import { removeCondition, setCondition, stepCondition } from '../hitPoints';
import { BLANK, type Effect } from '../schema';
import {
  Choice,
  Empty,
  IconButton,
  Labeled,
  NumberField,
  SearchField,
  Section,
  Segments,
  type TabProps,
} from './fields';
import { Icon } from './Icon';

const TARGETS = [
  'all',
  'attack',
  'damage',
  'ac',
  'saves',
  'skills',
  'perception',
  'speed',
] as const satisfies readonly Effect['target'][];
const DURATIONS = ['turnStart', 'turnEnd', 'removed'] as const satisfies readonly Effect['until'][];

function ConditionPicker({ tab: { data, onChange }, onClose }: PickerProps) {
  const t = useLocalize();
  const [query, setQuery] = useState('');
  const text = query.trim();
  const listed = data.conditions.map(({ name }) => name);
  const found = CONDITION_KEYS.filter((key) =>
    t(`condition.${key}`).toLowerCase().includes(text.toLowerCase()),
  );
  const add = (name: string, value: number) => {
    onChange((sheet) => setCondition(sheet, name, value));
    onClose();
  };
  return (
    <>
      <SearchField
        label={t('condition.search')}
        value={query}
        onChange={setQuery}
      />
      <ul className="pf-picker">
        {found.map((key) => (
          <li key={key}>
            <button
              type="button"
              disabled={listed.includes(key)}
              onClick={() => add(key, CONDITIONS[key].valued ? 1 : 0)}
            >
              <b data-tone={CONDITIONS[key].tone}>{t(`condition.${key}`)}</b>
              <small>{t(`condition.${key}.text`)}</small>
            </button>
          </li>
        ))}
        {text && found.length === 0 && (
          <li>
            <button
              type="button"
              onClick={() => {
                const [, name = text, value = '0'] = /^(.*\S)\s+(\d{1,2})$/.exec(text) ?? [];
                add(name, Number(value));
              }}
            >
              <b>{t('condition.addNote', { text })}</b>
              <small>{t('condition.note')}</small>
            </button>
          </li>
        )}
      </ul>
    </>
  );
}

function EffectForm({ tab: { onChange }, onClose }: PickerProps) {
  const t = useLocalize();
  const [effect, setEffect] = useState<Effect>({ ...BLANK.effects, value: 1 });
  const set = (patch: Partial<Effect>) => setEffect({ ...effect, ...patch });
  return (
    <form
      className="pf-section"
      onSubmit={(event) => {
        event.preventDefault();
        onChange((sheet) => ({ ...sheet, effects: [...sheet.effects, effect] }));
        onClose();
      }}
    >
      <p className="pf-muted">{t('effect.hint')}</p>
      <Labeled label={t('column.name')}>
        <TextInput
          value={effect.name}
          onChange={(name) => set({ name })}
        />
      </Labeled>
      <div className="pf-dialog__fields">
        <NumberField
          label={t('column.value')}
          min={-99}
          max={99}
          value={effect.value}
          onChange={(value) => set({ value })}
        />
        <Labeled label={t('effect.type')}>
          <Choice
            value={effect.type}
            options={BONUS_TYPES}
            name={(type) => t(`bonus.${type}`)}
            label={t('effect.type')}
            onChange={(type) => set({ type })}
          />
        </Labeled>
        <Labeled label={t('effect.target')}>
          <Choice
            value={effect.target}
            options={TARGETS}
            name={(target) => t(`effect.target.${target}`)}
            label={t('effect.target')}
            onChange={(target) => set({ target })}
          />
        </Labeled>
        <Labeled label={t('effect.until')}>
          <Choice
            value={effect.until}
            options={DURATIONS}
            name={(until) => t(`effect.until.${until}`)}
            label={t('effect.until')}
            onChange={(until) => set({ until })}
          />
        </Labeled>
      </div>
      <div className="pf-dialog__actions">
        <button
          type="submit"
          className="pf-button pf-button--primary"
          disabled={effect.value === 0}
        >
          {t('condition.confirm')}
        </button>
      </div>
    </form>
  );
}

type PickerProps = { tab: TabProps; onClose: () => void };

const PICKERS = { condition: ConditionPicker, effect: EffectForm };

function AddDialog({ tab, onClose }: PickerProps) {
  const t = useLocalize();
  const titleId = useId();
  const [kind, setKind] = useState<keyof typeof PICKERS>('condition');
  const Picker = PICKERS[kind];
  return (
    <ModalDialog
      className="pf-dialog pf-dialog--picker"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <header className="pf-section__head">
        <h2 id={titleId}>{t('condition.add')}</h2>
        <IconButton
          icon="close"
          label={t('dialog.close')}
          onClick={onClose}
        />
      </header>
      <Segments
        label={t('condition.kind')}
        options={['condition', 'effect']}
        value={kind}
        name={(option) => t(`condition.kind.${option}`)}
        onChange={setKind}
      />
      <Picker
        tab={tab}
        onClose={onClose}
      />
    </ModalDialog>
  );
}

type Chip = {
  id: string;
  name: string;
  tone?: Tone;
  text: string;
  value: number;
  /** Follows from something else, so it goes away with that. */
  from?: ActiveCondition['from'];
  onStep?: (step: 1 | -1) => void;
  onRemove?: () => void;
};

function useChips({ data, onChange }: TabProps): Chip[] {
  const t = useLocalize();
  const listed = data.conditions.map(({ name }) => name);
  const controls = (name: string, value: number) =>
    value > 0
      ? { onStep: (step: 1 | -1) => onChange((sheet) => stepCondition(sheet, name, step)) }
      : { onRemove: () => onChange((sheet) => removeCondition(sheet, name)) };
  return [
    ...activeConditions(data).map(({ key, value, from }) => ({
      id: key,
      name: t(`condition.${key}`),
      tone: CONDITIONS[key].tone,
      text: t(`condition.${key}.text`),
      value,
      from,
      ...(listed.includes(key) && controls(key, value)),
    })),
    ...data.conditions
      .filter(({ name }) => !isConditionKey(name))
      .map(({ name, value }) => ({
        id: `note:${name}`,
        name,
        value,
        text: t('condition.note'),
        ...controls(name, value),
      })),
    ...data.effects.map((effect, index) => ({
      id: `effect:${index}`,
      name: `${effect.name.trim() || t('effect.unnamed')} ${signed(effect.value)}`,
      tone: effect.value > 0 ? ('good' as const) : ('warning' as const),
      value: 0,
      text: t('effect.text', {
        target: t(`effect.target.${effect.target}`),
        type: t(`bonus.${effect.type}`),
        until: t(`effect.until.${effect.until}`),
      }),
      onRemove: () =>
        onChange((sheet) => ({
          ...sheet,
          effects: sheet.effects.filter((_, at) => at !== index),
        })),
    })),
  ];
}

export function Conditions({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const [adding, setAdding] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  const { readOnly } = tab;
  const chips = useChips(tab);
  const explained = chips.find(({ id }) => id === shown);
  return (
    <Section
      className="pf-vital pf-vital--conditions"
      title={t('field.conditions')}
      action={
        !readOnly && (
          <button
            type="button"
            className="pf-button pf-button--small"
            onClick={() => setAdding(true)}
          >
            <Icon name="plus" />
            {t('condition.confirm')}
          </button>
        )
      }
    >
      {chips.length === 0 ? (
        <Empty>{t('condition.none')}</Empty>
      ) : (
        <ul className="pf-chips">
          {chips.map(({ id, name, tone, value, from, onStep, onRemove }) => (
            <li
              key={id}
              className="pf-chip"
              data-tone={tone}
              data-derived={from !== undefined && !onStep && !onRemove}
            >
              {onStep && !readOnly && (
                <IconButton
                  icon="minus"
                  label={t('stepper.less', { name })}
                  onClick={() => onStep(-1)}
                />
              )}
              <button
                type="button"
                className="pf-chip__name"
                aria-expanded={id === shown}
                onClick={() => setShown(id === shown ? null : id)}
              >
                {name}
                {value > 0 && <b>{value}</b>}
              </button>
              {onStep && !readOnly && (
                <IconButton
                  icon="plus"
                  label={t('stepper.more', { name })}
                  onClick={() => onStep(1)}
                />
              )}
              {onRemove && !readOnly && (
                <IconButton
                  icon="close"
                  label={t('list.remove', { name })}
                  onClick={onRemove}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {explained && (
        <p className="pf-chip-text">
          <b>{explained.name}: </b>
          {explained.text}
          {explained.from &&
            ` ${t('condition.from', { source: t(`condition.${explained.from}`) })}`}
        </p>
      )}
      {adding && (
        <AddDialog
          tab={tab}
          onClose={() => setAdding(false)}
        />
      )}
    </Section>
  );
}
