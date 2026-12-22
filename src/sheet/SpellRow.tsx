import { useId, useState } from 'react';
import { ModalDialog, patchAt, useLocalize } from '@fumblevtt/sdk';

import { cast, castable, spellCosts, type SpellRef } from '../casting';
import { conditionValue } from '../conditions';
import { type ActionCost, damageFormula } from '../rules';
import type { PathfinderSheetData } from '../schema';
import { spellAttack, spellDc } from '../statistics';
import { actionBlock, canAfford, earlierAttacks } from '../turn';
import {
  Cost,
  DamageButton,
  Empty,
  Entry,
  Fact,
  IconButton,
  Labeled,
  PinButton,
  Segments,
  type TabProps,
  ToggleField,
  ValueButton,
} from './fields';
import { Icon } from './Icon';

export const setSpell = (
  data: PathfinderSheetData,
  { list, index }: Pick<SpellRef, 'list' | 'index'>,
  patch: Partial<SpellRef['row']>,
): PathfinderSheetData => ({ ...data, [list]: patchAt<SpellRef['row']>(data[list], index, patch) });

type Casting = { rank: number | null; cost: ActionCost | null };

function CastDialog({
  name,
  ranks,
  costs,
  data,
  onCast,
  onClose,
}: {
  name: string;
  ranks: readonly (number | null)[];
  costs: readonly ActionCost[];
  data: PathfinderSheetData;
  onCast: (casting: Casting) => void;
  onClose: () => void;
}) {
  const t = useLocalize();
  const titleId = useId();
  const [rank, setRank] = useState(ranks[0] ?? null);
  const [cost, setCost] = useState(costs[0] ?? null);
  const [tracking, setTracking] = useState(true);
  const block = cost === null ? null : actionBlock(data, cost);
  const affordable = block === null;
  const spending = tracking && affordable;
  const left = rank === null ? 0 : (data.spellSlots[rank - 1]?.left ?? 0);
  return (
    <ModalDialog
      className="pf-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <form
        className="pf-section"
        onSubmit={(event) => {
          event.preventDefault();
          onCast({ rank, cost: spending ? cost : null });
        }}
      >
        <h2 id={titleId}>{t('spell.castName', { name })}</h2>
        {ranks.length > 1 && (
          <Labeled label={t('spell.castRank')}>
            <select
              value={rank ?? ''}
              onChange={(event) => setRank(Number(event.currentTarget.value))}
            >
              {ranks.map((option) => (
                <option
                  key={option}
                  value={option ?? ''}
                >
                  {t('spell.rankLeft', {
                    rank: option ?? 0,
                    left: data.spellSlots[(option ?? 0) - 1]?.left ?? 0,
                  })}
                </option>
              ))}
            </select>
          </Labeled>
        )}
        {ranks.length === 1 && left > 0 && (
          <p className="pf-muted">{t('spell.rankLeft', { rank: rank ?? 0, left })}</p>
        )}
        {cost !== null && (
          <>
            {costs.length > 1 && (
              <Segments
                label={t('action.cost')}
                options={costs}
                value={cost}
                name={(option) => t(`action.cost.${option}`)}
                onChange={setCost}
              />
            )}
            <ToggleField
              label={t('spell.spend', { cost: t(`action.cost.${cost}`) })}
              value={spending}
              disabled={!affordable}
              onChange={setTracking}
            />
            {block && <p className="pf-notice">{t(`action.${block}`)}</p>}
          </>
        )}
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
          >
            {t('spell.cast')}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

function SpellDetail({ spell, name, tab }: { spell: SpellRef; name: string; tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, play, readOnly } = tab;
  const { row } = spell;
  const formula = damageFormula(row.damage);
  const save = row.defense !== '' && row.defense !== 'attack' ? row.defense : null;
  const stupefied = conditionValue(data, 'stupefied');
  const hasPrepared =
    (spell.list === 'spells' || spell.list === 'cantrips') && data.casting === 'prepared';
  const hasFrequency = spell.list === 'innateSpells' && spell.row.frequency.trim() !== '';
  const canRestore = spell.list === 'spells' && spell.row.expended && !readOnly;
  const hasDetails =
    row.effects.trim() ||
    row.damage.trim() ||
    save ||
    hasPrepared ||
    hasFrequency ||
    canRestore ||
    stupefied > 0;
  if (!hasDetails) return <Empty>{t('list.empty')}</Empty>;
  return (
    <>
      {row.effects.trim() && <p className="pf-text">{row.effects}</p>}
      {hasFrequency && <Fact label={t('column.frequency')}>{spell.row.frequency}</Fact>}
      {stupefied > 0 && <p className="pf-notice">{t('spell.stupefied', { dc: 5 + stupefied })}</p>}
      <div className="pf-turn">
        {save && (
          <span className="pf-inline">
            {t(`save.${save}`)}
            <ValueButton
              label={t('spell.dc')}
              breakdown={spellDc(data)}
              play={play}
            >
              <b>{t('spell.dcValue', { dc: spellDc(data).total })}</b>
            </ValueButton>
          </span>
        )}
        {formula ? (
          <DamageButton
            tab={tab}
            damage={{ label: t('roll.damage', { name }), formula, critical: false, types: [] }}
          >
            {formula}
          </DamageButton>
        ) : (
          row.damage
        )}
        {hasPrepared && (
          <ToggleField
            label={t('casting.prepared')}
            value={spell.row.prepared}
            disabled={readOnly}
            onChange={(prepared) => onChange((sheet) => setSpell(sheet, spell, { prepared }))}
          />
        )}
        {canRestore && (
          <button
            type="button"
            className="pf-button pf-button--small"
            onClick={() => onChange((sheet) => setSpell(sheet, spell, { expended: false }))}
          >
            {t('spell.unexpend')}
          </button>
        )}
      </div>
    </>
  );
}

/** A spell to read and to cast, on the encounter tab and in the list of all spells. */
export function SpellRow({ spell, tab }: { spell: SpellRef; tab: TabProps }) {
  const t = useLocalize();
  const [choosing, setChoosing] = useState(false);
  const { data, onChange, play, readOnly } = tab;
  const { row } = spell;
  const name = row.name.trim() || t('action.unnamed');
  const costs = spellCosts(row);
  const state = castable(data, spell);
  const blocked = 'blocked' in state ? state.blocked : null;
  const ranks = 'ranks' in state ? state.ranks : [];

  const castNow = ({ rank, cost }: Casting) => {
    const after = (sheet: PathfinderSheetData) => cast(sheet, spell, rank, cost);
    if (row.defense === 'attack') {
      play.check({
        label: t('spell.attackOf', { name }),
        breakdown: spellAttack(data, earlierAttacks(data)),
        after,
      });
    } else {
      onChange(after);
    }
  };
  const start = () => {
    const [cost = null] = costs;
    const obvious = ranks.length === 1 && costs.length <= 1;
    if (obvious && (cost === null || canAfford(data, cost))) {
      castNow({ rank: ranks[0] ?? null, cost });
    } else setChoosing(true);
  };

  return (
    <Entry
      name={name}
      muted={blocked !== null}
      meta={
        <>
          {costs.length === 1 && costs[0] ? (
            <Cost cost={costs[0]} />
          ) : (
            <span className="pf-cost">
              {costs.length > 1 ? t('spell.actions', { actions: row.actions }) : row.actions}
            </span>
          )}
          {blocked && blocked !== 'unprepared' && (
            <span className="pf-tag pf-tag--spent">{t(`spell.blocked.${blocked}`)}</span>
          )}
        </>
      }
      controls={
        !readOnly && (
          <>
            {blocked === 'unprepared' ? (
              <button
                type="button"
                className="pf-button pf-button--small"
                onClick={() => onChange((sheet) => setSpell(sheet, spell, { prepared: true }))}
              >
                {t('spell.prepare')}
              </button>
            ) : (
              <span className="pf-split">
                <button
                  type="button"
                  className="pf-button pf-button--small"
                  disabled={blocked !== null || play.rolling}
                  aria-label={t('spell.castName', { name })}
                  onClick={start}
                >
                  {row.defense === 'attack' && <Icon name="d20" />}
                  {t('spell.cast')}
                </button>
                <IconButton
                  icon="more"
                  label={t('roll.options', { label: name })}
                  disabled={blocked !== null}
                  onClick={() => setChoosing(true)}
                />
              </span>
            )}
            <PinButton
              name={name}
              pinned={row.pinned}
              onChange={(pinned) => onChange((sheet) => setSpell(sheet, spell, { pinned }))}
            />
            {choosing && (
              <CastDialog
                name={name}
                ranks={ranks}
                costs={costs}
                data={data}
                onCast={(casting) => {
                  setChoosing(false);
                  castNow(casting);
                }}
                onClose={() => setChoosing(false)}
              />
            )}
          </>
        )
      }
    >
      <SpellDetail
        spell={spell}
        name={name}
        tab={tab}
      />
    </Entry>
  );
}
