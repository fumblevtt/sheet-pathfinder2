import { useId, useState } from 'react';
import { ModalDialog, useLocalize, wholeNumber } from '@fumblevtt/sdk';

import { gainTemporary, heal, takeDamage } from '../rules';
import type { SectionProps } from './fields';

const CHANGES = { damage: takeDamage, heal, temporary: gainTemporary };

export function HitPointsDialog({
  onChange,
  onClose,
}: {
  onChange: SectionProps['onChange'];
  onClose: () => void;
}) {
  const t = useLocalize();
  const titleId = useId();
  const [text, setText] = useState('');
  const amount = wholeNumber(text, 0, 999);
  const apply = (change: keyof typeof CHANGES) => {
    onChange((sheet) => CHANGES[change](sheet, amount));
    onClose();
  };
  return (
    <ModalDialog
      className="pf-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (amount > 0) apply('damage');
        }}
      >
        <h2 id={titleId}>{t('hp.change')}</h2>
        <label className="pf-labeled">
          <span className="pf-label">{t('hp.amount')}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
          />
        </label>
        <div className="pf-dialog__actions">
          <button
            type="submit"
            className="pf-button pf-button--primary"
            disabled={amount === 0}
          >
            {t('hp.damage')}
          </button>
          {(['heal', 'temporary'] as const).map((change) => (
            <button
              key={change}
              type="button"
              className="pf-button"
              disabled={amount === 0}
              onClick={() => apply(change)}
            >
              {t(`hp.${change}`)}
            </button>
          ))}
          <button
            type="button"
            className="pf-button"
            onClick={onClose}
          >
            {t('dialog.cancel')}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
