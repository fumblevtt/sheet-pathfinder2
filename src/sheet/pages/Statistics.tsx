import { NumberInput, useLocalize } from '@fumblevtt/sdk';

import { statistic } from '../../rules';
import type { PathfinderSheetData } from '../../schema';
import { Defenses } from '../Defenses';
import {
  CheckButton,
  ItemBonus,
  Labeled,
  Parts,
  RankPicker,
  Section,
  type SectionProps,
  type StartCheck,
  TextField,
} from '../fields';
import { Attributes, Header, Identity } from '../Header';
import { Skills } from '../Skills';
import { ClassDc, type RollDamage, Strikes, WeaponProficiencies } from '../Strikes';

function Perception({ section, startCheck }: { section: SectionProps; startCheck: StartCheck }) {
  const t = useLocalize();
  const { data, onChange, readOnly } = section;
  const name = t('section.perception');
  const setPerception = (patch: Partial<PathfinderSheetData['perception']>) =>
    onChange((sheet) => ({ ...sheet, perception: { ...sheet.perception, ...patch } }));
  return (
    <Section title={name}>
      <div className="pf-dc">
        <CheckButton
          className="pf-value--large"
          check={{ label: name, modifier: statistic(data, 'wis', data.perception) }}
          startCheck={startCheck}
          disabled={readOnly}
        />
        <RankPicker
          name={name}
          rank={data.perception.rank}
          disabled={readOnly}
          onChange={(rank) => setPerception({ rank })}
        />
        <Parts
          data={data}
          attribute="wis"
          rank={data.perception.rank}
        >
          <ItemBonus
            name={name}
            value={data.perception.item}
            disabled={readOnly}
            onChange={(item) => setPerception({ item })}
          />
        </Parts>
      </div>
      <TextField
        section={section}
        name="senses"
      />
    </Section>
  );
}

export function Statistics({
  section,
  startCheck,
  rollDamage,
  rollRecovery,
}: {
  section: SectionProps;
  startCheck: StartCheck;
  rollDamage: RollDamage;
  rollRecovery: () => void;
}) {
  const t = useLocalize();
  const { data, onChange, readOnly } = section;
  return (
    <article
      className="pf-page"
      aria-label={t('page.statistics')}
    >
      <Header section={section} />
      <Identity section={section} />
      <Attributes section={section} />
      <Defenses
        section={section}
        startCheck={startCheck}
        rollRecovery={rollRecovery}
      />
      <div className="pf-columns">
        <div className="pf-stack">
          <Skills
            section={section}
            startCheck={startCheck}
          />
          <WeaponProficiencies section={section} />
          <ClassDc section={section} />
          <TextField
            section={section}
            name="skillNotes"
            multiline
            className="pf-grow"
          />
        </div>
        <div className="pf-stack">
          <div className="pf-split">
            <Perception
              section={section}
              startCheck={startCheck}
            />
            <Section title={t('section.movement')}>
              <Labeled label={t('movement.speed')}>
                <NumberInput
                  max={999}
                  value={data.speed}
                  disabled={readOnly}
                  onChange={(speed) => onChange((sheet) => ({ ...sheet, speed }))}
                />
              </Labeled>
              <TextField
                section={section}
                name="specialMovement"
              />
              <TextField
                section={section}
                name="languages"
              />
            </Section>
          </div>
          <Strikes
            section={section}
            startCheck={startCheck}
            rollDamage={rollDamage}
          />
        </div>
      </div>
    </article>
  );
}
