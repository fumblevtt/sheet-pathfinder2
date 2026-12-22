import { useId, useState } from 'react';
import { ModalDialog, TextInput, useLocalize, wholeNumber } from '@fumblevtt/sdk';

import { addCondition, type Condition, parseConditions, stepCondition } from '../rules';
import { Empty, IconButton, Section, type TabProps } from './fields';

const SUGGESTIONS = [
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

function ConditionDialog({
  onAdd,
  onClose,
}: {
  onAdd: (condition: Condition) => void;
  onClose: () => void;
}) {
  const t = useLocalize();
  const id = useId();
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  return (
    <ModalDialog
      className="pf-dialog"
      aria-labelledby={`${id}-title`}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const amount = wholeNumber(value, 0, 99);
          onAdd({ name: name.trim(), value: amount || null });
          onClose();
        }}
      >
        <h2 id={`${id}-title`}>{t('condition.add')}</h2>
        <div className="pf-dialog__fields">
          <label className="pf-labeled">
            <span className="pf-label">{t('condition.name')}</span>
            <input
              type="text"
              list={`${id}-names`}
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
            />
          </label>
          <label className="pf-labeled">
            <span className="pf-label">{t('condition.value')}</span>
            <TextInput
              value={value}
              placeholder="–"
              onChange={setValue}
            />
          </label>
          <datalist id={`${id}-names`}>
            {SUGGESTIONS.map((key) => (
              <option
                key={key}
                value={t(`condition.${key}`)}
              />
            ))}
          </datalist>
        </div>
        <div className="pf-dialog__actions">
          <button
            type="button"
            className="pf-button"
            onClick={onClose}
          >
            {t('dialog.cancel')}
          </button>
          <button
            type="submit"
            className="pf-button pf-button--primary"
            disabled={!name.trim()}
          >
            {t('condition.confirm')}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

export function Conditions({ tab: { data, onChange, readOnly } }: { tab: TabProps }) {
  const t = useLocalize();
  const [adding, setAdding] = useState(false);
  const conditions = parseConditions(data.conditions);
  const step = (index: number, by: 1 | -1) =>
    onChange((sheet) => ({ ...sheet, conditions: stepCondition(sheet.conditions, index, by) }));
  return (
    <Section
      title={t('field.conditions')}
      action={
        !readOnly && (
          <IconButton
            icon="plus"
            label={t('condition.add')}
            onClick={() => setAdding(true)}
          />
        )
      }
    >
      {conditions.length === 0 ? (
        <Empty>{t('condition.none')}</Empty>
      ) : (
        <ul className="pf-chips">
          {conditions.map(({ name, value }, index) => (
            <li
              key={index}
              className="pf-chip"
            >
              {value !== null && !readOnly && (
                <IconButton
                  icon="minus"
                  label={t('stepper.less', { name })}
                  onClick={() => step(index, -1)}
                />
              )}
              <span>{value === null ? name : `${name} ${value}`}</span>
              {!readOnly && (
                <IconButton
                  icon={value === null ? 'close' : 'plus'}
                  label={t(value === null ? 'list.remove' : 'stepper.more', { name })}
                  onClick={() => step(index, value === null ? -1 : 1)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {adding && (
        <ConditionDialog
          onAdd={(condition) =>
            onChange((sheet) => ({
              ...sheet,
              conditions: addCondition(sheet.conditions, condition),
            }))
          }
          onClose={() => setAdding(false)}
        />
      )}
    </Section>
  );
}
