import { useState } from 'react';
import { type SheetProps, useLocalize } from '@fumblevtt/sdk';

import {
  checkFormula,
  type CheckRollData,
  type DamageRollData,
  degreeOfSuccess,
  recover,
  recoveryDc,
  type RecoveryRollData,
} from '../rules';
import type { PathfinderSheetData } from '../schema';
import { CheckDialog, type CheckOptions } from './CheckDialog';
import type { CheckRequest, StartCheck } from './fields';
import { Abilities } from './pages/Abilities';
import { Notes } from './pages/Notes';
import { Spells } from './pages/Spells';
import { Statistics } from './pages/Statistics';
import type { RollDamage } from './Strikes';

export function PathfinderSheet({
  data,
  onChange,
  roll,
  readOnly,
}: SheetProps<PathfinderSheetData>) {
  const t = useLocalize();
  const [pending, setPending] = useState<CheckRequest | null>(null);

  const rollCheck = (label: string, options: CheckOptions) => {
    const rollData: CheckRollData = { kind: 'check', ...options };
    void roll({ formula: checkFormula(options.modifier), label, data: rollData });
  };

  const startCheck: StartCheck = (check, withOptions) => {
    if (withOptions) setPending(check);
    else rollCheck(check.label, { modifier: check.modifier });
  };

  const rollDamage: RollDamage = ({ label, formula, critical, types }) => {
    const rollData: DamageRollData = { kind: 'damage', critical, types };
    void roll({ formula, label, data: rollData });
  };

  const rollRecovery = () => {
    const rollData: RecoveryRollData = { kind: 'recovery', dc: recoveryDc(data.hp.dying) };
    void roll({ formula: '1d20', label: t('hp.recovery'), data: rollData }).then(({ total }) =>
      onChange((sheet) => recover(sheet, degreeOfSuccess(total, total, rollData.dc))),
    );
  };

  const section = { data, onChange, readOnly };

  return (
    <div className="pf-sheet">
      <Statistics
        section={section}
        startCheck={startCheck}
        rollDamage={rollDamage}
        rollRecovery={rollRecovery}
      />
      <Abilities section={section} />
      <Notes section={section} />
      <Spells
        section={section}
        startCheck={startCheck}
      />

      {pending && (
        <CheckDialog
          check={pending}
          onRoll={(options) => {
            setPending(null);
            rollCheck(pending.label, options);
          }}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}
