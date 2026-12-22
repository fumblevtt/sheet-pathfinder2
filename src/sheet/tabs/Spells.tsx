import { patchAt, useLocalize } from '@fumblevtt/sdk';

import { automaticSpellRank, MAX_FOCUS_POINTS, spellAttack, spellDc } from '../../rules';
import { BLANK, type PathfinderSheetData } from '../../schema';
import { type CheckRow, CheckTable } from '../CheckTable';
import {
  AttributeSelect,
  Choice,
  Empty,
  joined,
  Labeled,
  NumberField,
  Pips,
  Section,
  type StartCheck,
  type TabProps,
} from '../fields';
import {
  actionsColumn,
  costColumn,
  frequencyColumn,
  nameColumn,
  preparedColumn,
  rankColumn,
  RowTable,
} from '../RowTable';

const TRADITIONS = ['', 'arcane', 'divine', 'occult', 'primal'] as const;
const CASTING = ['', 'prepared', 'spontaneous'] as const;

function Spellcasting({ tab, startCheck }: { tab: TabProps; startCheck: StartCheck }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  const { spellcasting } = data;
  const setSpellcasting = (patch: Partial<PathfinderSheetData['spellcasting']>) =>
    onChange((sheet) => ({ ...sheet, spellcasting: { ...sheet.spellcasting, ...patch } }));
  const row = (key: 'attack' | 'dc', rankKey: 'attackRank' | 'dcRank') => ({
    key,
    name: t(`spell.${key}`),
    attribute: spellcasting.attribute,
    proficiency: { rank: spellcasting[rankKey], item: 0 },
    onChange: ({ rank }: { rank?: number }) => {
      if (rank !== undefined) setSpellcasting({ [rankKey]: rank });
    },
  });
  const rows: CheckRow[] = [
    { ...row('attack', 'attackRank'), modifier: spellAttack(data) },
    { ...row('dc', 'dcRank'), dc: spellDc(data) },
  ];
  return (
    <Section title={t('section.spellStatistics')}>
      {editing ? (
        <div className="pf-form">
          <Labeled label={t('spell.tradition')}>
            <Choice
              value={data.tradition}
              options={TRADITIONS}
              name={(tradition) => (tradition ? t(`tradition.${tradition}`) : '–')}
              label={t('spell.tradition')}
              onChange={(tradition) => onChange((sheet) => ({ ...sheet, tradition }))}
            />
          </Labeled>
          <Labeled label={t('spell.casting')}>
            <Choice
              value={data.casting}
              options={CASTING}
              name={(casting) => (casting ? t(`casting.${casting}`) : '–')}
              label={t('spell.casting')}
              onChange={(casting) => onChange((sheet) => ({ ...sheet, casting }))}
            />
          </Labeled>
          <Labeled label={t('classDc.attribute')}>
            <AttributeSelect
              value={spellcasting.attribute}
              label={t('classDc.attribute')}
              onChange={(attribute) => setSpellcasting({ attribute })}
            />
          </Labeled>
        </div>
      ) : (
        <p className="pf-muted">
          {joined([
            data.tradition && t(`tradition.${data.tradition}`),
            data.casting && t(`casting.${data.casting}`),
            t('spell.automaticRank', { rank: automaticSpellRank(data.level) }),
          ])}
        </p>
      )}
      <CheckTable
        rows={rows}
        tab={tab}
        startCheck={startCheck}
        withItem={false}
      />
    </Section>
  );
}

function Slots({ tab: { data, onChange, editing, readOnly } }: { tab: TabProps }) {
  const t = useLocalize();
  const slots = data.spellSlots
    .map((slot, index) => ({ ...slot, index }))
    .filter(({ perDay }) => editing || perDay > 0);
  const setSlot = (index: number, patch: Partial<PathfinderSheetData['spellSlots'][number]>) =>
    onChange((sheet) => ({ ...sheet, spellSlots: patchAt(sheet.spellSlots, index, patch) }));
  const { focus } = data;
  return (
    <Section
      title={t('section.spellSlots')}
      action={
        <button
          type="button"
          className="pf-button"
          disabled={readOnly || slots.length === 0}
          onClick={() =>
            onChange((sheet) => ({
              ...sheet,
              spellSlots: sheet.spellSlots.map((slot) => ({ ...slot, left: slot.perDay })),
            }))
          }
        >
          {t('spell.refresh')}
        </button>
      }
    >
      {editing ? (
        <div className="pf-slots">
          {slots.map(({ index, perDay }) => (
            <NumberField
              key={index}
              label={t('spell.rankNumber', { rank: index + 1 })}
              max={20}
              value={perDay}
              onChange={(value) => setSlot(index, { perDay: value, left: value })}
            />
          ))}
          <NumberField
            label={t('spell.focusPool')}
            max={MAX_FOCUS_POINTS}
            value={focus.max}
            onChange={(max) => onChange((sheet) => ({ ...sheet, focus: { max, current: max } }))}
          />
          <NumberField
            label={t('spell.cantripsPerDay')}
            max={20}
            value={data.cantripsPerDay}
            onChange={(cantripsPerDay) => onChange((sheet) => ({ ...sheet, cantripsPerDay }))}
          />
        </div>
      ) : (
        <ul className="pf-list">
          {slots.length === 0 && focus.max === 0 && (
            <li>
              <Empty>{t('list.empty')}</Empty>
            </li>
          )}
          {slots.map(({ index, perDay, left }) => {
            const name = t('spell.rankNumber', { rank: index + 1 });
            return (
              <li
                key={index}
                className="pf-slot"
              >
                <b>{name}</b>
                <Pips
                  name={name}
                  value={left}
                  max={perDay}
                  disabled={readOnly}
                  onChange={(value) => setSlot(index, { left: value })}
                />
              </li>
            );
          })}
          {focus.max > 0 && (
            <li className="pf-slot">
              <b>{t('spell.focusPoints')}</b>
              <Pips
                name={t('spell.focusPoints')}
                value={focus.current}
                max={focus.max}
                disabled={readOnly}
                onChange={(current) =>
                  onChange((sheet) => ({ ...sheet, focus: { ...sheet.focus, current } }))
                }
              />
            </li>
          )}
        </ul>
      )}
    </Section>
  );
}

export function Spells({ tab, startCheck }: { tab: TabProps; startCheck: StartCheck }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  const shown = (rows: readonly unknown[]) => editing || rows.length > 0;
  return (
    <>
      <div className="pf-columns pf-columns--even">
        <Spellcasting
          tab={tab}
          startCheck={startCheck}
        />
        <Slots tab={tab} />
      </div>
      <div className="pf-columns pf-columns--even">
        <Section title={t('section.spells')}>
          <RowTable
            title={t('section.spells')}
            rows={data.spells}
            blank={BLANK.spells}
            tab={tab}
            columns={[nameColumn, rankColumn, actionsColumn, preparedColumn]}
            onChange={(update) => onChange((sheet) => ({ ...sheet, spells: update(sheet.spells) }))}
          />
        </Section>
        <div className="pf-stack">
          <Section
            title={t('section.cantrips')}
            action={
              data.cantripsPerDay > 0 && (
                <span className="pf-muted">
                  {t('spell.cantripCount', { count: data.cantripsPerDay })}
                </span>
              )
            }
          >
            <RowTable
              title={t('section.cantrips')}
              rows={data.cantrips}
              blank={BLANK.cantrips}
              tab={tab}
              columns={[nameColumn, actionsColumn, preparedColumn]}
              onChange={(update) =>
                onChange((sheet) => ({ ...sheet, cantrips: update(sheet.cantrips) }))
              }
            />
          </Section>
          {shown(data.focusSpells) && (
            <Section title={t('section.focusSpells')}>
              <RowTable
                title={t('section.focusSpells')}
                rows={data.focusSpells}
                blank={BLANK.focusSpells}
                tab={tab}
                columns={[nameColumn, actionsColumn]}
                onChange={(update) =>
                  onChange((sheet) => ({ ...sheet, focusSpells: update(sheet.focusSpells) }))
                }
              />
            </Section>
          )}
          {shown(data.innateSpells) && (
            <Section title={t('section.innateSpells')}>
              <RowTable
                title={t('section.innateSpells')}
                rows={data.innateSpells}
                blank={BLANK.innateSpells}
                tab={tab}
                columns={[nameColumn, actionsColumn, frequencyColumn]}
                onChange={(update) =>
                  onChange((sheet) => ({ ...sheet, innateSpells: update(sheet.innateSpells) }))
                }
              />
            </Section>
          )}
          {shown(data.rituals) && (
            <Section title={t('section.rituals')}>
              <RowTable
                title={t('section.rituals')}
                rows={data.rituals}
                blank={BLANK.rituals}
                tab={tab}
                columns={[nameColumn, rankColumn, costColumn]}
                onChange={(update) =>
                  onChange((sheet) => ({ ...sheet, rituals: update(sheet.rituals) }))
                }
              />
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
