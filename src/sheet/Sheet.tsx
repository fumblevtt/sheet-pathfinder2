import { type ReactNode, useState } from 'react';
import { type SheetProps, useLocalize } from '@fumblevtt/sdk';

import {
  checkFormula,
  type CheckRollData,
  type DamageRollData,
  degreeOfSuccess,
  MAX_HERO_POINTS,
  recover,
  recoveryDc,
  type RecoveryRollData,
} from '../rules';
import { dropBlankRows, type PathfinderSheetData } from '../schema';
import { CheckDialog, type CheckOptions } from './CheckDialog';
import { type CheckRequest, joined, Pips, type StartCheck, type TabProps } from './fields';
import { Icon } from './Icon';
import type { RollDamage } from './Strikes';
import { Tabs } from './Tabs';
import { Actions } from './tabs/Actions';
import { Character } from './tabs/Character';
import { Encounter } from './tabs/Encounter';
import { Feats } from './tabs/Feats';
import { Inventory } from './tabs/Inventory';
import { Journal } from './tabs/Journal';
import { Skills } from './tabs/Skills';
import { Spells } from './tabs/Spells';

const TABS = [
  'character',
  'encounter',
  'actions',
  'skills',
  'feats',
  'inventory',
  'spells',
  'journal',
] as const;
type Tab = (typeof TABS)[number];

const isNew = (data: PathfinderSheetData) => !joined([data.ancestry, data.className]);

export function PathfinderSheet({
  data,
  onChange,
  roll,
  readOnly,
}: SheetProps<PathfinderSheetData>) {
  const t = useLocalize();
  /** A new character opens ready to be filled in, any other ready to play. */
  const [tab, setTab] = useState<Tab>(() => (isNew(data) ? 'character' : 'encounter'));
  const [edited, setEdited] = useState<readonly Tab[]>(() => (isNew(data) ? ['character'] : []));
  const [action, setAction] = useState<string | null>(null);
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

  const editing = !readOnly && edited.includes(tab);
  const toggleEditing = () => {
    if (editing) onChange(dropBlankRows);
    setEdited(editing ? edited.filter((key) => key !== tab) : [...edited, tab]);
  };
  const props: TabProps = { data, onChange, readOnly, editing };

  const content: Record<Tab, () => ReactNode> = {
    character: () => <Character tab={props} />,
    encounter: () => (
      <Encounter
        tab={props}
        startCheck={startCheck}
        rollDamage={rollDamage}
        rollRecovery={rollRecovery}
        showAction={(id) => {
          setAction(id);
          setTab('actions');
        }}
      />
    ),
    actions: () => (
      <Actions
        tab={props}
        selected={action}
        onSelect={setAction}
      />
    ),
    skills: () => (
      <Skills
        tab={props}
        startCheck={startCheck}
      />
    ),
    feats: () => <Feats tab={props} />,
    inventory: () => <Inventory tab={props} />,
    spells: () => (
      <Spells
        tab={props}
        startCheck={startCheck}
      />
    ),
    journal: () => <Journal tab={props} />,
  };

  return (
    <div className="pf-sheet">
      <header className="pf-header">
        <h1>{data.name}</h1>
        <p>
          {joined([
            data.heritage || data.ancestry,
            data.className,
            t('advancement.level', { level: data.level }),
          ])}
        </p>
        <div
          className="pf-header__points"
          title={t('header.heroPointsHint')}
        >
          <span className="pf-label">{t('header.heroPoints')}</span>
          <Pips
            name={t('header.heroPoints')}
            value={data.heroPoints}
            max={MAX_HERO_POINTS}
            disabled={readOnly}
            onChange={(heroPoints) => onChange((sheet) => ({ ...sheet, heroPoints }))}
          />
        </div>
      </header>
      <Tabs
        label={t('tab.label')}
        tabs={TABS}
        active={tab}
        name={(key) => t(`tab.${key}`)}
        onChange={setTab}
        action={
          !readOnly && (
            <button
              type="button"
              className="pf-button pf-edit"
              aria-pressed={editing}
              title={t('edit.hint', { tab: t(`tab.${tab}`) })}
              onClick={toggleEditing}
            >
              <Icon name={editing ? 'check' : 'edit'} />
              {t(editing ? 'edit.done' : 'edit.start')}
            </button>
          )
        }
      >
        {content[tab]()}
      </Tabs>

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
