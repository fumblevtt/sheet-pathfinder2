import { useId, useState } from 'react';
import { ModalDialog, signed, useLocalize, wholeNumber } from '@fumblevtt/sdk';

import type { CheckRequest } from './fields';

export type CheckOptions = { modifier: number; dc?: number };

export function CheckDialog({
  check,
  onRoll,
  onCancel,
}: {
  check: CheckRequest;
  onRoll: (options: CheckOptions) => void;
  onCancel: () => void;
}) {
  const t = useLocalize();
  const titleId = useId();
  const [situational, setSituational] = useState('');
  const [dc, setDc] = useState('');
  const modifier = check.modifier + wholeNumber(situational);

  return (
    <ModalDialog
      className="pf-dialog"
      aria-labelledby={titleId}
      onClose={onCancel}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onRoll({ modifier, ...(dc.trim() && { dc: wholeNumber(dc) }) });
        }}
      >
        <h2 id={titleId}>{check.label}</h2>
        <div className="pf-dialog__fields">
          <label>
            {t('dialog.situational')}
            <input
              type="number"
              inputMode="numeric"
              step={1}
              value={situational}
              onChange={(event) => setSituational(event.currentTarget.value)}
            />
          </label>
          <label>
            {t('dialog.dc')}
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
        <div className="pf-dialog__actions">
          <button
            type="button"
            className="pf-button"
            onClick={onCancel}
          >
            {t('dialog.cancel')}
          </button>
          <button
            type="submit"
            className="pf-button pf-button--primary"
          >
            {t('dialog.roll', { modifier: signed(modifier) })}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
