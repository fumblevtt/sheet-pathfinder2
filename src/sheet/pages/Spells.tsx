import { NumberInput, patchAt, useLocalize } from '@fumblevtt/sdk';

import { automaticSpellRank, MAX_FOCUS_POINTS, spellAttack, spellDc } from '../../rules';
import type { PathfinderSheetData } from '../../schema';
import {
  AttributeSelect,
  CheckButton,
  Choice,
  Labeled,
  Parts,
  Pips,
  RankPicker,
  Section,
  type SectionProps,
  type StartCheck,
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

function Spellcasting({
  section: { data, onChange, readOnly },
  startCheck,
}: {
  section: SectionProps;
  startCheck: StartCheck;
}) {
  const t = useLocalize();
  const { spellcasting } = data;
  const setSpellcasting = (patch: Partial<PathfinderSheetData['spellcasting']>) =>
    onChange((sheet) => ({ ...sheet, spellcasting: { ...sheet.spellcasting, ...patch } }));
  return (
    <Section title={t('section.spellStatistics')}>
      <div className="pf-thirds">
        <Labeled label={t('spell.tradition')}>
          <Choice
            value={data.tradition}
            options={TRADITIONS}
            name={(tradition) => (tradition ? t(`tradition.${tradition}`) : '–')}
            label={t('spell.tradition')}
            disabled={readOnly}
            onChange={(tradition) => onChange((sheet) => ({ ...sheet, tradition }))}
          />
        </Labeled>
        <Labeled label={t('spell.casting')}>
          <Choice
            value={data.casting}
            options={CASTING}
            name={(casting) => (casting ? t(`casting.${casting}`) : '–')}
            label={t('spell.casting')}
            disabled={readOnly}
            onChange={(casting) => onChange((sheet) => ({ ...sheet, casting }))}
          />
        </Labeled>
        <Labeled label={t('spell.attribute')}>
          <AttributeSelect
            value={spellcasting.attribute}
            label={t('spell.attribute')}
            disabled={readOnly}
            onChange={(attribute) => setSpellcasting({ attribute })}
          />
        </Labeled>
      </div>
      <div className="pf-split">
        <div className="pf-dc">
          <b>{t('spell.attack')}</b>
          <CheckButton
            className="pf-value--large"
            check={{ label: t('spell.attack'), modifier: spellAttack(data) }}
            startCheck={startCheck}
            disabled={readOnly}
          />
          <RankPicker
            name={t('spell.attack')}
            rank={spellcasting.attackRank}
            disabled={readOnly}
            onChange={(attackRank) => setSpellcasting({ attackRank })}
          />
          <Parts
            data={data}
            attribute={spellcasting.attribute}
            rank={spellcasting.attackRank}
          />
        </div>
        <div className="pf-dc">
          <b>{t('spell.dc')}</b>
          <output
            className="pf-value pf-value--large"
            aria-label={t('spell.dc')}
          >
            {spellDc(data)}
          </output>
          <RankPicker
            name={t('spell.dc')}
            rank={spellcasting.dcRank}
            disabled={readOnly}
            onChange={(dcRank) => setSpellcasting({ dcRank })}
          />
          <Parts
            data={data}
            attribute={spellcasting.attribute}
            rank={spellcasting.dcRank}
          />
        </div>
      </div>
    </Section>
  );
}

function Slots({ section: { data, onChange, readOnly } }: { section: SectionProps }) {
  const t = useLocalize();
  return (
    <Section title={t('section.spellSlots')}>
      <table className="pf-table pf-slots">
        <thead>
          <tr>
            <th scope="col">{t('spell.rank')}</th>
            {data.spellSlots.map((_, index) => (
              <th
                key={index}
                scope="col"
              >
                {index + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(['perDay', 'left'] as const).map((key) => (
            <tr key={key}>
              <th scope="row">{t(`spell.${key}`)}</th>
              {data.spellSlots.map((slot, index) => (
                <td key={index}>
                  <NumberInput
                    max={20}
                    value={slot[key]}
                    disabled={readOnly}
                    label={t('spell.slotLabel', { row: t(`spell.${key}`), rank: index + 1 })}
                    onChange={(value) =>
                      onChange((sheet) => ({
                        ...sheet,
                        spellSlots: patchAt(sheet.spellSlots, index, { [key]: value }),
                      }))
                    }
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <button
        type="button"
        className="pf-button"
        disabled={readOnly}
        onClick={() =>
          onChange((sheet) => ({
            ...sheet,
            spellSlots: sheet.spellSlots.map((slot) => ({ ...slot, left: slot.perDay })),
          }))
        }
      >
        {t('spell.refresh')}
      </button>
    </Section>
  );
}

function SpellLists({ section: { data, onChange, readOnly } }: { section: SectionProps }) {
  const t = useLocalize();
  const automaticRank = automaticSpellRank(data.level);
  return (
    <div className="pf-columns pf-columns--spells">
      <div className="pf-stack">
        <Section title={t('section.cantrips')}>
          <div className="pf-inline">
            <Labeled label={t('spell.cantripsPerDay')}>
              <NumberInput
                max={20}
                value={data.cantripsPerDay}
                disabled={readOnly}
                onChange={(cantripsPerDay) => onChange((sheet) => ({ ...sheet, cantripsPerDay }))}
              />
            </Labeled>
            <span title={t('spell.automaticRankHint')}>
              {t('spell.cantripRank')} <b>{automaticRank}</b>
            </span>
          </div>
          <RowTable
            title={t('section.cantrips')}
            rows={data.cantrips}
            disabled={readOnly}
            columns={[nameColumn, actionsColumn, preparedColumn]}
            onChange={(update) =>
              onChange((sheet) => ({ ...sheet, cantrips: update(sheet.cantrips) }))
            }
          />
        </Section>
        <Section title={t('section.focusSpells')}>
          <div className="pf-inline">
            <Labeled label={t('spell.focusPool')}>
              <NumberInput
                max={MAX_FOCUS_POINTS}
                value={data.focus.max}
                disabled={readOnly}
                onChange={(max) =>
                  onChange((sheet) => ({
                    ...sheet,
                    focus: { max, current: Math.min(max, sheet.focus.current) },
                  }))
                }
              />
            </Labeled>
            <Pips
              name={t('spell.focusPoints')}
              value={data.focus.current}
              max={data.focus.max}
              disabled={readOnly}
              onChange={(current) =>
                onChange((sheet) => ({ ...sheet, focus: { ...sheet.focus, current } }))
              }
            />
            <span title={t('spell.automaticRankHint')}>
              {t('spell.focusRank')} <b>{automaticRank}</b>
            </span>
          </div>
          <RowTable
            title={t('section.focusSpells')}
            rows={data.focusSpells}
            disabled={readOnly}
            columns={[nameColumn, actionsColumn]}
            onChange={(update) =>
              onChange((sheet) => ({ ...sheet, focusSpells: update(sheet.focusSpells) }))
            }
          />
        </Section>
        <Section title={t('section.innateSpells')}>
          <RowTable
            title={t('section.innateSpells')}
            rows={data.innateSpells}
            disabled={readOnly}
            columns={[nameColumn, actionsColumn, frequencyColumn]}
            onChange={(update) =>
              onChange((sheet) => ({ ...sheet, innateSpells: update(sheet.innateSpells) }))
            }
          />
        </Section>
        <Section title={t('section.rituals')}>
          <RowTable
            title={t('section.rituals')}
            rows={data.rituals}
            disabled={readOnly}
            columns={[nameColumn, rankColumn, costColumn]}
            onChange={(update) =>
              onChange((sheet) => ({ ...sheet, rituals: update(sheet.rituals) }))
            }
          />
        </Section>
      </div>
      <Section title={t('section.spells')}>
        <RowTable
          title={t('section.spells')}
          rows={data.spells}
          disabled={readOnly}
          columns={[nameColumn, actionsColumn, rankColumn, preparedColumn]}
          onChange={(update) => onChange((sheet) => ({ ...sheet, spells: update(sheet.spells) }))}
        />
      </Section>
    </div>
  );
}

export function Spells({ section, startCheck }: { section: SectionProps; startCheck: StartCheck }) {
  const t = useLocalize();
  return (
    <article
      className="pf-page"
      aria-label={t('page.spells')}
    >
      <Spellcasting
        section={section}
        startCheck={startCheck}
      />
      <Slots section={section} />
      <SpellLists section={section} />
    </article>
  );
}
