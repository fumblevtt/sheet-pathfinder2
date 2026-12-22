import { useId, useState } from 'react';
import { ModalDialog, signed, useLocalize, wholeNumber } from '@fumblevtt/sdk';

import type { Breakdown, Part } from '../breakdown';
import { type ActionCost, attackCount } from '../rules';
import type { actionBlock } from '../turn';
import { type CheckRequest, Segments, ToggleField } from './fields';

export type CheckOptions = {
  modifier: number;
  dc?: number;
  /** For attacks: uses up the action or reaction. */
  spending: boolean;
};

function PartName({ part }: { part: Part }) {
  const t = useLocalize();
  return (
    <span>
      {'key' in part.label ? t(part.label.key) : part.label.text}
      {part.via && <small>{t('part.via', { source: t(part.via) })}</small>}
    </span>
  );
}

/** Where a number comes from. Struck parts lose to a stronger one of their type. */
function BreakdownList({ breakdown, isDc }: { breakdown: Breakdown; isDc: boolean }) {
  const t = useLocalize();
  return (
    <ul className="pf-breakdown">
      {breakdown.parts.map((part, index) => (
        <li
          key={index}
          data-temporary={part.temporary}
          data-ignored={!part.counts}
          title={part.counts ? undefined : t('part.ignored')}
        >
          <PartName part={part} />
          <small>{part.type !== 'untyped' && t(`bonus.${part.type}`)}</small>
          {part.counts ? <b>{signed(part.value)}</b> : <s>{signed(part.value)}</s>}
        </li>
      ))}
      <li className="pf-breakdown__total">
        <span>{t('part.total')}</span>
        <b>{isDc ? breakdown.total : signed(breakdown.total)}</b>
      </li>
    </ul>
  );
}

export function ExplainDialog({
  label,
  breakdown,
  onClose,
}: {
  label: string;
  breakdown: Breakdown;
  onClose: () => void;
}) {
  const t = useLocalize();
  const titleId = useId();
  return (
    <ModalDialog
      className="pf-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <h2 id={titleId}>{label}</h2>
      <BreakdownList
        breakdown={breakdown}
        isDc
      />
      <div className="pf-dialog__actions">
        <button
          type="button"
          className="pf-button"
          onClick={onClose}
        >
          {t('dialog.close')}
        </button>
      </div>
    </ModalDialog>
  );
}

export function CheckDialog({
  check,
  attack,
  readOnly,
  onRoll,
  onCancel,
}: {
  check: CheckRequest;
  /** What an attack costs right now, and how many came before it this turn. */
  attack: { earlier: number; cost: ActionCost; block: ReturnType<typeof actionBlock> };
  readOnly: boolean;
  onRoll: (options: CheckOptions) => void;
  onCancel: () => void;
}) {
  const t = useLocalize();
  const titleId = useId();
  const [situational, setSituational] = useState('');
  const [dc, setDc] = useState('');
  const [earlier, setEarlier] = useState(() => attackCount(attack.earlier));
  const [spending, setSpending] = useState(attack.block === null);
  const breakdown = check.attack ? check.attack(earlier) : check.breakdown;
  const modifier = breakdown.total + wholeNumber(situational);

  return (
    <ModalDialog
      className="pf-dialog"
      aria-labelledby={titleId}
      onClose={onCancel}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onRoll({ modifier, spending, ...(dc.trim() && { dc: wholeNumber(dc) }) });
        }}
      >
        <h2 id={titleId}>{check.label}</h2>
        {check.attack && (
          <div className="pf-dialog__attack">
            <Segments
              label={t('turn.attack')}
              options={['0', '1', '2']}
              value={String(earlier)}
              name={(option) => t(`strike.attack.${Number(option) + 1}`)}
              onChange={(option) => setEarlier(Number(option))}
            />
            <ToggleField
              label={t(attack.cost === 'reaction' ? 'turn.spendReaction' : 'turn.spendAction')}
              value={spending}
              disabled={attack.block !== null}
              onChange={setSpending}
            />
            {attack.block && <p className="pf-notice">{t(`turn.${attack.block}`)}</p>}
          </div>
        )}
        <BreakdownList
          breakdown={breakdown}
          isDc={false}
        />
        {!readOnly && (
          <div className="pf-dialog__fields">
            <label className="pf-labeled">
              <span className="pf-label">{t('dialog.situational')}</span>
              <input
                type="number"
                inputMode="numeric"
                step={1}
                value={situational}
                onChange={(event) => setSituational(event.currentTarget.value)}
              />
            </label>
            <label className="pf-labeled">
              <span className="pf-label">{t('dialog.dc')}</span>
              <input
                type="number"
                inputMode="numeric"
                step={1}
                placeholder={t('dialog.dcPlaceholder')}
                value={dc}
                onChange={(event) => setDc(event.currentTarget.value)}
              />
            </label>
          </div>
        )}
        <div className="pf-dialog__actions">
          <button
            type="button"
            className="pf-button"
            onClick={onCancel}
          >
            {t(readOnly ? 'dialog.close' : 'dialog.cancel')}
          </button>
          {!readOnly && (
            <button
              type="submit"
              className="pf-button pf-button--primary"
            >
              {t('dialog.roll', { modifier: signed(modifier) })}
            </button>
          )}
        </div>
      </form>
    </ModalDialog>
  );
}
