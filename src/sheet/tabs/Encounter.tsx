import { useLocalize } from '@fumblevtt/sdk';

import { SAVE_KEYS, SAVES } from '../../rules';
import { classDc, perception, save, speed, spellDc } from '../../statistics';
import { CheckTable } from '../CheckTable';
import { EncounterForm } from '../encounter/EncounterForm';
import { Pinned } from '../encounter/Pinned';
import { Proficiencies } from '../encounter/Proficiencies';
import { TurnBar } from '../encounter/TurnBar';
import { Vitals } from '../encounter/Vitals';
import { CheckButton, hasText, Section, type TabProps, TextFields, ValueButton } from '../fields';
import { Strikes } from '../Strikes';

const DEFENSE_TEXTS = ['resistances', 'defenseNotes'] as const;

function SavesForm({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange } = tab;
  return (
    <Section title={t('section.saves')}>
      <CheckTable
        tab={tab}
        rows={SAVE_KEYS.map((key) => ({
          key,
          kind: 'check',
          name: t(`save.${key}`),
          attribute: SAVES[key],
          proficiency: data.saves[key],
          breakdown: save(data, key),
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

/** Everything else a fight asks for: what is rolled, then what others roll against. */
function Statistics({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, play } = tab;
  const checks = [
    ...SAVE_KEYS.map((key) => ({ label: t(`save.${key}`), breakdown: save(data, key) })),
    { label: t('section.perception'), breakdown: perception(data) },
  ];
  const isCaster = data.tradition !== '' || data.casting !== '';
  const values = [
    { label: t('movement.speed'), breakdown: speed(data), unit: true },
    { label: t('section.classDc'), breakdown: classDc(data), unit: false },
    ...(isCaster ? [{ label: t('spell.dc'), breakdown: spellDc(data), unit: false }] : []),
  ];
  return (
    <Section title={t('section.savesAndSenses')}>
      <ul className="pf-statistics">
        {checks.map((check) => (
          <li key={check.label}>
            <b>{check.label}</b>
            <CheckButton
              check={check}
              tab={tab}
            />
          </li>
        ))}
        {values.map(({ label, breakdown, unit }) => (
          <li key={label}>
            <span>{label}</span>
            <ValueButton
              label={label}
              breakdown={breakdown}
              play={play}
            >
              <b>{unit ? t('movement.feet', { speed: breakdown.total }) : breakdown.total}</b>
            </ValueButton>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Encounter({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, editing } = tab;
  return (
    <>
      {editing ? (
        <EncounterForm tab={tab} />
      ) : (
        <>
          <Vitals tab={tab} />
          <TurnBar tab={tab} />
        </>
      )}
      <div className={`pf-columns ${editing ? 'pf-columns--even' : 'pf-columns--encounter'}`}>
        {editing ? <SavesForm tab={tab} /> : <Statistics tab={tab} />}
        <div className="pf-stack">
          <Strikes tab={tab} />
          {!editing && <Pinned tab={tab} />}
        </div>
      </div>
      <div>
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
