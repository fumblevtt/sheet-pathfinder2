import { useState } from 'react';
import { type ChatRollProps, type Roll, signed, useLocalize } from '@fumblevtt/sdk';
import type { Static, TSchema } from '@sinclair/typebox';
import * as Type from '@sinclair/typebox';
import * as Value from '@sinclair/typebox/value';

import {
  type CheckRollData,
  DAMAGE_TYPES,
  type Degree,
  degreeOfSuccess,
  spendHeroPoint,
} from './rules';
import type { PathfinderSheetData } from './schema';

/** `Roll.data` is opaque JSON; only rolls made by this sheet have it. */
const CheckData = Type.Object({
  kind: Type.Literal('check'),
  modifier: Type.Integer(),
  dc: Type.Optional(Type.Integer()),
  hero: Type.Optional(Type.Literal(true)),
});
const DamageData = Type.Object({
  kind: Type.Literal('damage'),
  critical: Type.Boolean(),
  types: Type.Array(Type.Union(DAMAGE_TYPES.map((type) => Type.Literal(type)))),
});
const RecoveryData = Type.Object({ kind: Type.Literal('recovery'), dc: Type.Integer() });

function dataOf<T extends TSchema>(schema: T, roll: Roll): Static<T> | null {
  const data: unknown = roll.data;
  return Value.Check(schema, data) ? data : null;
}

function DegreeBadge({ degree }: { degree: Degree }) {
  const t = useLocalize();
  return <p className={`pf-degree pf-degree--${degree}`}>{t(`degree.${degree}`)}</p>;
}

type Props = ChatRollProps<PathfinderSheetData>;

function Check({ roll, check, sheet }: Pick<Props, 'roll' | 'sheet'> & { check: CheckRollData }) {
  const t = useLocalize();
  /** Until the new roll arrives, so a second click spends nothing. */
  const [rerolling, setRerolling] = useState(false);
  const die = roll.dice[0] ?? 0;
  const natural = die === 20 ? 'high' : die === 1 ? 'low' : 'plain';
  return (
    <>
      <p className="pf-chat__result">
        <span className={`pf-die pf-die--${natural}`}>{die}</span>
        {check.modifier !== 0 && <span>{signed(check.modifier)}</span>}
        <span>=</span>
        <strong>{roll.total}</strong>
        {check.dc !== undefined && <span>{t('chat.dc', { dc: check.dc })}</span>}
      </p>
      {check.dc !== undefined && (
        <DegreeBadge degree={degreeOfSuccess(die, roll.total, check.dc)} />
      )}
      {sheet && !check.hero && sheet.data.heroPoints > 0 && (
        <button
          type="button"
          className="pf-button pf-chat__reroll"
          disabled={rerolling}
          onClick={() => {
            setRerolling(true);
            const data: CheckRollData = { ...check, hero: true };
            void sheet
              .roll({ formula: roll.formula, label: roll.label, data })
              .then(() => sheet.onChange(spendHeroPoint))
              .finally(() => setRerolling(false));
          }}
        >
          {t('chat.reroll', { left: sheet.data.heroPoints })}
        </button>
      )}
    </>
  );
}

function RollBody({ roll, sheet, children }: Pick<Props, 'roll' | 'sheet' | 'children'>) {
  const t = useLocalize();

  const check = dataOf(CheckData, roll);
  if (check) {
    return (
      <Check
        roll={roll}
        check={check}
        sheet={sheet}
      />
    );
  }

  const damage = dataOf(DamageData, roll);
  if (damage) {
    /** Penalties cannot lower the damage of a hit below 1. */
    const dealt = Math.max(1, roll.total);
    return (
      <p className="pf-chat__result">
        <span>
          {roll.formula}
          {damage.critical && ` = ${dealt} × 2`} =
        </span>
        <strong>{damage.critical ? dealt * 2 : dealt}</strong>
        <span>{damage.types.map((type) => t(`damage.${type}`)).join(' / ')}</span>
      </p>
    );
  }

  const recovery = dataOf(RecoveryData, roll);
  if (recovery) {
    return (
      <>
        <p className="pf-chat__result">
          <strong>{roll.total}</strong>
          <span>{t('chat.dc', { dc: recovery.dc })}</span>
        </p>
        <DegreeBadge degree={degreeOfSuccess(roll.total, roll.total, recovery.dc)} />
      </>
    );
  }

  return <p className="pf-chat__result">{children}</p>;
}

export function PathfinderChatRoll({ roll, sheet, children }: Props) {
  const t = useLocalize();
  return (
    <div className="pf-chat">
      <p className="pf-chat__label">
        {roll.label}
        {dataOf(CheckData, roll)?.hero && <span className="pf-tag">{t('chat.heroPoint')}</span>}
      </p>
      <RollBody
        roll={roll}
        sheet={sheet}
      >
        {children}
      </RollBody>
    </div>
  );
}
