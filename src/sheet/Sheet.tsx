import { type ComponentType, useState } from 'react';
import { type SheetProps, useLocalize } from '@fumblevtt/sdk';

import type { Breakdown } from '../breakdown';
import { recover } from '../hitPoints';
import {
  checkFormula,
  type CheckRollData,
  type DamageRollData,
  degreeOfSuccess,
  MAX_HERO_POINTS,
  recoveryDc,
  type RecoveryRollData,
} from '../rules';
import { dropBlankRows, type PathfinderSheetData } from '../schema';
import { actionBlock, attackCost, earlierAttacks, spend } from '../turn';
import { CheckDialog, type CheckOptions, ExplainDialog } from './CheckDialog';
import { type CheckRequest, joined, Pips, type Play, type TabProps } from './fields';
import { Icon } from './Icon';
import { Portrait } from './Portrait';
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

const CONTENT: Record<Tab, ComponentType<{ tab: TabProps }>> = {
  character: Character,
  encounter: Encounter,
  actions: Actions,
  skills: Skills,
  feats: Feats,
  inventory: Inventory,
  spells: Spells,
  journal: Journal,
};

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
  const [pending, setPending] = useState<CheckRequest | null>(null);
  const [explained, setExplained] = useState<{ label: string; breakdown: Breakdown } | null>(null);
  const [rolling, setRolling] = useState(false);

  const cost = attackCost(data);
  const attack = { earlier: earlierAttacks(data), cost, block: actionBlock(data, cost) };

  const rollCheck = (
    { label, attack: isAttack, after }: CheckRequest,
    { modifier, dc, spending }: CheckOptions,
  ) => {
    const rollData: CheckRollData = { kind: 'check', modifier, ...(dc !== undefined && { dc }) };
    setRolling(true);
    void roll({ formula: checkFormula(modifier), label, data: rollData })
      .then(() => {
        if (isAttack) onChange((sheet) => spend(sheet, spending ? cost : null, 1));
        if (after) onChange(after);
      })
      .finally(() => setRolling(false));
  };

  const play: Play = {
    rolling,
    check: (check) => {
      // Rather than rolling an attack the character has no action for, the dialog says so.
      if (check.attack && attack.block) setPending(check);
      else rollCheck(check, { modifier: check.breakdown.total, spending: true });
    },
    options: setPending,
    explain: (label, breakdown) => setExplained({ label, breakdown }),
    damage: ({ label, formula, critical, types }) => {
      const rollData: DamageRollData = { kind: 'damage', critical, types };
      void roll({ formula, label, data: rollData });
    },
    recovery: () => {
      const rollData: RecoveryRollData = { kind: 'recovery', dc: recoveryDc(data.hp.dying) };
      setRolling(true);
      void roll({ formula: '1d20', label: t('hp.recovery'), data: rollData })
        .then(({ total }) =>
          onChange((sheet) => recover(sheet, degreeOfSuccess(total, total, rollData.dc))),
        )
        .finally(() => setRolling(false));
    },
  };

  const editing = !readOnly && edited.includes(tab);
  const toggleEditing = () => {
    if (editing) onChange(dropBlankRows);
    setEdited(editing ? edited.filter((key) => key !== tab) : [...edited, tab]);
  };
  const props: TabProps = { data, onChange, readOnly, editing, play };

  const Content = CONTENT[tab];

  return (
    <div className="pf-sheet">
      <header className="pf-header">
        <Portrait data={data} />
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
              className="pf-button pf-button--small pf-edit"
              aria-pressed={editing}
              title={t('edit.hint', { tab: t(`tab.${tab}`) })}
              onClick={toggleEditing}
            >
              <Icon name={editing ? 'check' : 'edit'} />
              <span>{t(editing ? 'edit.done' : 'edit.start')}</span>
            </button>
          )
        }
      >
        <Content tab={props} />
      </Tabs>

      {pending && (
        <CheckDialog
          check={pending}
          attack={attack}
          readOnly={readOnly}
          onRoll={(options) => {
            setPending(null);
            rollCheck(pending, options);
          }}
          onCancel={() => setPending(null)}
        />
      )}
      {explained && (
        <ExplainDialog
          {...explained}
          onClose={() => setExplained(null)}
        />
      )}
    </div>
  );
}
