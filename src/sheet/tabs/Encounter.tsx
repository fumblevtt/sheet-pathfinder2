import { type ReactNode, useState } from 'react';
import { NumberInput, TextInput, useLocalize } from '@fumblevtt/sdk';

import {
  ARMOR_CATEGORIES,
  armorClass,
  classDc,
  MAX_DYING,
  MAX_TURN_ACTIONS,
  MAX_WOUNDED,
  recoveryDc,
  SAVE_KEYS,
  SAVES,
  statistic,
  WEAPON_CATEGORIES,
} from '../../rules';
import type { PathfinderSheetData } from '../../schema';
import { type ActionEntry, useActions } from '../actions';
import { type CheckRow, CheckTable } from '../CheckTable';
import { Conditions } from '../Conditions';
import {
  AttributeSelect,
  CheckButton,
  Choice,
  hasText,
  Labeled,
  NumberField,
  Pips,
  RankName,
  RankPicker,
  Section,
  type StartCheck,
  Stepper,
  type TabProps,
  TextFields,
  ToggleField,
} from '../fields';
import { HitPointsDialog } from '../HitPointsDialog';
import { Icon, type IconName } from '../Icon';
import { type RollDamage, Strikes } from '../Strikes';

function Stat({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="pf-stat">
      <Icon name={icon} />
      <span className="pf-label">{label}</span>
      <div className="pf-stat__value">{children}</div>
    </div>
  );
}

function Overview({ tab, startCheck }: { tab: TabProps; startCheck: StartCheck }) {
  const t = useLocalize();
  const [changing, setChanging] = useState(false);
  const { data, onChange, readOnly } = tab;
  const { hp } = data;
  return (
    <div className="pf-overview">
      <button
        type="button"
        className="pf-hp"
        disabled={readOnly}
        title={t('hp.change')}
        onClick={() => setChanging(true)}
      >
        <span className="pf-label">{t('section.hitPoints')}</span>
        <span className="pf-label">{`${t('hp.temporary')} ${hp.temporary}`}</span>
        <b>{`${hp.current} / ${hp.max}`}</b>
        <progress
          aria-label={t('section.hitPoints')}
          max={Math.max(hp.max, 1)}
          value={Math.min(hp.current, hp.max)}
        />
      </button>
      <Stat
        icon="shield"
        label={t('defense.armorClass')}
      >
        {armorClass(data)}
      </Stat>
      <Stat
        icon="boot"
        label={t('movement.speed')}
      >
        {t('movement.feet', { speed: data.speed })}
      </Stat>
      <Stat
        icon="eye"
        label={t('section.perception')}
      >
        <CheckButton
          icon={false}
          check={{
            label: t('section.perception'),
            modifier: statistic(data, 'wis', data.perception),
          }}
          startCheck={startCheck}
          disabled={readOnly}
        />
      </Stat>
      <Stat
        icon="star"
        label={t('section.classDc')}
      >
        {classDc(data)}
      </Stat>
      {changing && (
        <HitPointsDialog
          onChange={onChange}
          onClose={() => setChanging(false)}
        />
      )}
    </div>
  );
}

function OverviewForm({ tab, startCheck }: { tab: TabProps; startCheck: StartCheck }) {
  const t = useLocalize();
  const { data, onChange } = tab;
  const { hp, armor } = data;
  const setHp = (patch: Partial<PathfinderSheetData['hp']>) =>
    onChange((sheet) => ({ ...sheet, hp: { ...sheet.hp, ...patch } }));
  const setArmor = (patch: Partial<PathfinderSheetData['armor']>) =>
    onChange((sheet) => ({ ...sheet, armor: { ...sheet.armor, ...patch } }));
  const rows: CheckRow[] = [
    {
      key: 'perception',
      name: t('section.perception'),
      attribute: 'wis',
      proficiency: data.perception,
      modifier: statistic(data, 'wis', data.perception),
      onChange: (patch) =>
        onChange((sheet) => ({ ...sheet, perception: { ...sheet.perception, ...patch } })),
    },
    {
      key: 'classDc',
      name: t('section.classDc'),
      attribute: data.classDc.attribute,
      proficiency: data.classDc,
      dc: classDc(data),
      onChange: (patch) =>
        onChange((sheet) => ({ ...sheet, classDc: { ...sheet.classDc, ...patch } })),
    },
  ];
  return (
    <div className="pf-columns">
      <Section title={t('section.hitPoints')}>
        <div className="pf-form">
          {(['current', 'max', 'temporary'] as const).map((key) => (
            <NumberField
              key={key}
              label={t(`hp.${key}`)}
              max={999}
              value={hp[key]}
              onChange={(value) => setHp({ [key]: value })}
            />
          ))}
          <NumberField
            label={t('movement.speedFeet')}
            max={999}
            value={data.speed}
            onChange={(speed) => onChange((sheet) => ({ ...sheet, speed }))}
          />
        </div>
        <CheckTable
          rows={rows}
          tab={tab}
          startCheck={startCheck}
          compact
        />
        <div className="pf-form">
          <Labeled label={t('classDc.attribute')}>
            <AttributeSelect
              value={data.classDc.attribute}
              label={t('classDc.attribute')}
              onChange={(attribute) =>
                onChange((sheet) => ({ ...sheet, classDc: { ...sheet.classDc, attribute } }))
              }
            />
          </Labeled>
        </div>
      </Section>
      <Section
        title={t('defense.armorClass')}
        action={<b className="pf-number">{armorClass(data)}</b>}
      >
        <div className="pf-form">
          <Labeled label={t('defense.worn')}>
            <Choice
              value={armor.worn}
              options={ARMOR_CATEGORIES}
              name={(category) => t(`armor.${category}`)}
              label={t('defense.worn')}
              onChange={(worn) => setArmor({ worn })}
            />
          </Labeled>
          <Labeled label={t('column.itemBonus')}>
            <NumberInput
              min={-20}
              max={20}
              value={armor.item}
              onChange={(item) => setArmor({ item })}
            />
          </Labeled>
          <Labeled label={t('defense.dexCap')}>
            <TextInput
              value={armor.dexCap}
              placeholder="–"
              onChange={(dexCap) => setArmor({ dexCap })}
            />
          </Labeled>
          <NumberField
            label={t('defense.checkPenalty')}
            max={10}
            value={armor.checkPenalty}
            onChange={(checkPenalty) => setArmor({ checkPenalty })}
          />
        </div>
      </Section>
    </div>
  );
}

function Saves({ tab, startCheck }: { tab: TabProps; startCheck: StartCheck }) {
  const t = useLocalize();
  const { data, onChange } = tab;
  return (
    <Section title={t('section.saves')}>
      <CheckTable
        compact
        tab={tab}
        startCheck={startCheck}
        rows={SAVE_KEYS.map((key) => ({
          key,
          name: t(`save.${key}`),
          attribute: SAVES[key],
          proficiency: data.saves[key],
          modifier: statistic(data, SAVES[key], data.saves[key]),
          onChange: (patch) =>
            onChange((sheet) => ({
              ...sheet,
              saves: { ...sheet.saves, [key]: { ...sheet.saves[key], ...patch } },
            })),
        }))}
      />
    </Section>
  );
}

function Dying({ tab, rollRecovery }: { tab: TabProps; rollRecovery: () => void }) {
  const t = useLocalize();
  const { data, onChange, readOnly } = tab;
  const { dying, wounded } = data.hp;
  return (
    <div className="pf-dying">
      {(
        [
          ['dying', dying, MAX_DYING],
          ['wounded', wounded, MAX_WOUNDED],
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
      <button
        type="button"
        className="pf-button"
        disabled={readOnly || dying === 0 || dying === MAX_DYING}
        title={t('hp.recoveryHint')}
        onClick={rollRecovery}
      >
        {dying === MAX_DYING
          ? t('hp.dead')
          : dying === 0
            ? t('hp.recovery')
            : t('hp.recoveryButton', { dc: recoveryDc(dying) })}
      </button>
    </div>
  );
}

function Turn({
  tab: { data, onChange, readOnly },
  showAction,
}: {
  tab: TabProps;
  showAction: (id: string) => void;
}) {
  const t = useLocalize();
  const pinned = useActions(data).filter((entry: ActionEntry) => entry.pinned);
  const { turn } = data;
  const setTurn = (patch: Partial<PathfinderSheetData['turn']>) =>
    onChange((sheet) => ({ ...sheet, turn: { ...sheet.turn, ...patch } }));
  return (
    <Section title={t('section.turn')}>
      <div className="pf-turn">
        <Pips
          name={t('turn.actions')}
          value={turn.actions}
          max={MAX_TURN_ACTIONS}
          disabled={readOnly}
          onChange={(actions) => setTurn({ actions })}
        />
        <ToggleField
          label={t('turn.reaction')}
          value={turn.reaction}
          disabled={readOnly}
          onChange={(reaction) => setTurn({ reaction })}
        />
        <button
          type="button"
          className="pf-button"
          disabled={readOnly}
          onClick={() => setTurn({ actions: MAX_TURN_ACTIONS, reaction: true })}
        >
          {t('turn.reset')}
        </button>
      </div>
      {pinned.length > 0 && (
        <ul
          className="pf-chips"
          aria-label={t('action.pinned')}
        >
          {pinned.map(({ id, name, cost }) => (
            <li key={id}>
              <button
                type="button"
                className="pf-chip pf-chip--button"
                onClick={() => showAction(id)}
              >
                {name}
                <small>{t(`action.cost.${cost}`)}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Shield({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing, readOnly } = tab;
  const { shield } = data;
  const equipped = shield.bonus > 0 || shield.maxHp > 0;
  const setShield = (patch: Partial<PathfinderSheetData['shield']>) =>
    onChange((sheet) => ({ ...sheet, shield: { ...sheet.shield, ...patch } }));
  return (
    <details
      className="pf-details"
      open={editing || equipped}
    >
      <summary>
        {t('section.shield')}
        <span className="pf-muted">
          {equipped
            ? t('shield.summary', {
                bonus: shield.bonus,
                hardness: shield.hardness,
                threshold: shield.brokenThreshold,
              })
            : t('shield.none')}
        </span>
      </summary>
      {editing ? (
        <div className="pf-form">
          {(
            [
              ['bonus', 10],
              ['hardness', 99],
              ['maxHp', 999],
              ['brokenThreshold', 999],
              ['hp', 999],
            ] as const
          ).map(([key, max]) => (
            <NumberField
              key={key}
              label={t(`shield.${key}`)}
              max={max}
              value={shield[key]}
              onChange={(value) => setShield({ [key]: value })}
            />
          ))}
        </div>
      ) : (
        equipped && (
          <div className="pf-turn">
            <ToggleField
              label={t('shield.raised')}
              value={shield.raised}
              disabled={readOnly}
              onChange={(raised) => setShield({ raised })}
            />
            <Stepper
              label={t('shield.hp')}
              value={shield.hp}
              max={shield.maxHp}
              disabled={readOnly}
              onChange={(hp) => setShield({ hp })}
            />
          </div>
        )
      )}
    </details>
  );
}

const DEFENSE_TEXTS = ['resistances', 'defenseNotes'] as const;
const WEAPON_TEXTS = ['otherWeapons', 'criticalSpecializations'] as const;

function Proficiencies({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  const ranks = [
    ...WEAPON_CATEGORIES.map((key) => ({
      key,
      name: t(`weapon.${key}`),
      rank: data.weaponRanks[key],
      onChange: (rank: number) =>
        onChange((sheet) => ({ ...sheet, weaponRanks: { ...sheet.weaponRanks, [key]: rank } })),
    })),
    ...ARMOR_CATEGORIES.map((key) => ({
      key,
      name: t(`armor.${key}`),
      rank: data.armor.ranks[key],
      onChange: (rank: number) =>
        onChange((sheet) => ({
          ...sheet,
          armor: { ...sheet.armor, ranks: { ...sheet.armor.ranks, [key]: rank } },
        })),
    })),
  ];
  return (
    <details
      className="pf-details"
      open={editing}
    >
      <summary>{t('section.proficiencies')}</summary>
      <ul className="pf-ranks-grid">
        {ranks.map(({ key, name, rank, onChange: setRank }) => (
          <li key={key}>
            <span>{name}</span>
            {editing ? (
              <RankPicker
                name={name}
                rank={rank}
                onChange={setRank}
              />
            ) : (
              <RankName rank={rank} />
            )}
          </li>
        ))}
      </ul>
      <div className="pf-form">
        <TextFields
          tab={tab}
          names={WEAPON_TEXTS}
        />
      </div>
    </details>
  );
}

export function Encounter({
  tab,
  startCheck,
  rollDamage,
  rollRecovery,
  showAction,
}: {
  tab: TabProps;
  startCheck: StartCheck;
  rollDamage: RollDamage;
  rollRecovery: () => void;
  showAction: (id: string) => void;
}) {
  const t = useLocalize();
  const { data, editing } = tab;
  const Top = editing ? OverviewForm : Overview;
  return (
    <>
      <Top
        tab={tab}
        startCheck={startCheck}
      />
      <div className={`pf-columns ${editing ? 'pf-columns--even' : 'pf-columns--encounter'}`}>
        <div className="pf-stack">
          <Saves
            tab={tab}
            startCheck={startCheck}
          />
          <Conditions tab={tab} />
          <Dying
            tab={tab}
            rollRecovery={rollRecovery}
          />
        </div>
        <div className="pf-stack">
          <Strikes
            tab={tab}
            startCheck={startCheck}
            rollDamage={rollDamage}
          />
          <Turn
            tab={tab}
            showAction={showAction}
          />
        </div>
      </div>
      <div>
        <Shield tab={tab} />
        {(editing || hasText(data, DEFENSE_TEXTS)) && (
          <details
            className="pf-details"
            open
          >
            <summary>{t('section.resistances')}</summary>
            <div className="pf-form">
              <TextFields
                tab={tab}
                names={DEFENSE_TEXTS}
              />
            </div>
          </details>
        )}
        <Proficiencies tab={tab} />
      </div>
    </>
  );
}
