import { useId, useState } from 'react';
import { signed, useLocalize, wholeNumber } from '@fumblevtt/sdk';

import {
  deadlyDying,
  gainTemporary,
  heal,
  isDead,
  maxHp,
  shieldBlock,
  takeDamage,
} from '../../hitPoints';
import { MAX_WOUNDED, recoveryDc } from '../../rules';
import type { PathfinderSheetData } from '../../schema';
import { armorClass, canRaiseShield, isShieldBroken } from '../../statistics';
import { actionBlock, performBasic } from '../../turn';
import { Conditions } from '../Conditions';
import { Cost, Pips, Stepper, type TabProps, ToggleField, ValueButton } from '../fields';

/** How worried to look. */
const hpState = (data: PathfinderSheetData) => {
  const max = maxHp(data);
  if (max === 0) return 'fine';
  if (isDead(data)) return 'dead';
  if (data.hp.dying > 0) return 'down';
  const share = data.hp.current / max;
  return share === 0 ? 'down' : share <= 0.25 ? 'critical' : share <= 0.5 ? 'low' : 'fine';
};

function ChangeHitPoints({ tab: { data, onChange } }: { tab: TabProps }) {
  const t = useLocalize();
  const [text, setText] = useState('');
  const [critical, setCritical] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const amount = wholeNumber(text, 0, 999);
  const canBlock = data.shield.raised && canRaiseShield(data) && data.turn.reaction;
  const apply = (change: (sheet: PathfinderSheetData) => PathfinderSheetData) => {
    onChange(change);
    setText('');
    setCritical(false);
    setBlocking(false);
  };
  return (
    <form
      className="pf-hp__change"
      onSubmit={(event) => {
        event.preventDefault();
        if (amount === 0) return;
        const hurt = blocking && canBlock ? shieldBlock : takeDamage;
        apply((sheet) => hurt(sheet, amount, critical));
      }}
    >
      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        aria-label={t('hp.amount')}
        placeholder={t('hp.amount')}
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <button
        type="submit"
        className="pf-button"
        disabled={amount === 0}
      >
        {t('hp.damage')}
      </button>
      <button
        type="button"
        className="pf-button"
        disabled={amount === 0}
        onClick={() => apply((sheet) => heal(sheet, amount))}
      >
        {t('hp.heal')}
      </button>
      <button
        type="button"
        className="pf-button"
        disabled={amount === 0}
        title={t('hp.temporaryHint')}
        onClick={() => apply((sheet) => gainTemporary(sheet, amount))}
      >
        {t('hp.temporaryShort')}
      </button>
      <span className="pf-hp__options">
        <ToggleField
          label={t('hp.critical')}
          hint={t('hp.criticalHint')}
          value={critical}
          onChange={setCritical}
        />
        {data.shield.bonus > 0 && (
          <ToggleField
            label={t('shield.block')}
            hint={t('shield.blockHint', { hardness: data.shield.hardness })}
            value={blocking && canBlock}
            disabled={!canBlock}
            onChange={setBlocking}
          />
        )}
      </span>
    </form>
  );
}

function Dying({ tab: { data, onChange, readOnly, play } }: { tab: TabProps }) {
  const t = useLocalize();
  const { dying, wounded } = data.hp;
  return (
    <div className="pf-dying">
      {(
        [
          ['dying', dying, deadlyDying(data)],
          ['wounded', wounded, Math.max(MAX_WOUNDED, wounded)],
        ] as const
      ).map(([key, value, max]) => (
        <div key={key}>
          <span className="pf-label">{t(`hp.${key}`)}</span>
          <Pips
            className="pf-pips--danger"
            name={t(`hp.${key}`)}
            value={value}
            max={max}
            disabled={readOnly}
            onChange={(next) =>
              onChange((sheet) => ({ ...sheet, hp: { ...sheet.hp, [key]: next } }))
            }
          />
        </div>
      ))}
      {dying > 0 && !isDead(data) && (
        <button
          type="button"
          className="pf-button pf-button--primary"
          disabled={readOnly || play.rolling}
          title={t('hp.recoveryHint')}
          onClick={play.recovery}
        >
          {t('hp.recoveryButton', { dc: recoveryDc(dying) })}
        </button>
      )}
    </div>
  );
}

function HitPoints({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, readOnly } = tab;
  const { hp } = data;
  const max = maxHp(data);
  const state = hpState(data);
  return (
    <section
      className="pf-vital pf-hp"
      data-state={state}
      aria-label={t('section.hitPoints')}
    >
      <header className="pf-section__head">
        <h2>{t('section.hitPoints')}</h2>
        {state !== 'fine' && <span className="pf-state">{t(`hp.state.${state}`)}</span>}
      </header>
      <p className="pf-hp__numbers">
        <strong>{hp.current}</strong>
        <span>{`/ ${max}`}</span>
        {hp.temporary > 0 && (
          <span className="pf-hp__temporary">{t('hp.temporaryPlus', { value: hp.temporary })}</span>
        )}
      </p>
      <progress
        aria-label={t('section.hitPoints')}
        max={Math.max(max, 1)}
        value={Math.min(hp.current, max)}
      />
      {max < hp.max && (
        <p className="pf-notice">{t('hp.drained', { lost: hp.max - max, max: hp.max })}</p>
      )}
      {!readOnly && <ChangeHitPoints tab={tab} />}
      {(hp.dying > 0 || hp.wounded > 0 || state === 'dead') && <Dying tab={tab} />}
    </section>
  );
}

function Shield({ tab: { data, onChange, readOnly } }: { tab: TabProps }) {
  const t = useLocalize();
  const { shield } = data;
  const broken = isShieldBroken(data);
  const destroyed = shield.maxHp > 0 && shield.hp === 0;
  const raised = shield.raised && !broken;
  const block = actionBlock(data, '1');
  return (
    <div
      className="pf-shield"
      data-state={destroyed ? 'dead' : broken ? 'critical' : 'fine'}
    >
      <button
        type="button"
        className="pf-button"
        aria-pressed={raised}
        disabled={readOnly || !canRaiseShield(data) || (!raised && block !== null)}
        title={t(raised || !block ? 'shield.raiseHint' : `action.${block}`)}
        onClick={() =>
          onChange((sheet) =>
            raised
              ? { ...sheet, shield: { ...sheet.shield, raised: false } }
              : performBasic(sheet, 'raiseShield', '1'),
          )
        }
      >
        {t(raised ? 'shield.raised' : 'basic.raiseShield')}
        {raised ? ` ${signed(shield.bonus)}` : <Cost cost="1" />}
      </button>
      {shield.maxHp > 0 && (
        <span className="pf-shield__hp">
          <span className="pf-label">
            {broken
              ? t(destroyed ? 'shield.destroyed' : 'shield.broken')
              : t('shield.stats', { hardness: shield.hardness, threshold: shield.brokenThreshold })}
          </span>
          <Stepper
            label={t('shield.hp')}
            value={shield.hp}
            max={shield.maxHp}
            disabled={readOnly}
            onChange={(hp) => onChange((sheet) => ({ ...sheet, shield: { ...sheet.shield, hp } }))}
          />
        </span>
      )}
    </div>
  );
}

function ArmorClass({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const titleId = useId();
  const { data, play } = tab;
  const armor = armorClass(data);
  const label = t('defense.armorClass');
  return (
    <section
      className="pf-vital pf-ac"
      aria-labelledby={titleId}
    >
      <h2 id={titleId}>{label}</h2>
      <ValueButton
        label={label}
        breakdown={armor}
        play={play}
      >
        <svg
          viewBox="0 0 100 110"
          aria-hidden="true"
        >
          <path d="M50 3 L95 17 V55 C95 82 74 98 50 107 C26 98 5 82 5 55 V17 Z" />
          <path d="M50 11 L88 23 V55 C88 77 70 91 50 99 C30 91 12 77 12 55 V23 Z" />
        </svg>
        <strong>{armor.total}</strong>
      </ValueButton>
      {data.shield.bonus > 0 && <Shield tab={tab} />}
    </section>
  );
}

/** What decides a fight, larger than anything else on the tab. */
export function Vitals({ tab }: { tab: TabProps }) {
  return (
    <div className="pf-vitals">
      <HitPoints tab={tab} />
      <ArmorClass tab={tab} />
      <Conditions tab={tab} />
    </div>
  );
}
