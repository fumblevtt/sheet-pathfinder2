import type { ReactNode } from 'react';
import { patchAt, TextInput, useLocalize } from '@fumblevtt/sdk';

import { SKILLS, skillModifier, statistic } from '../rules';
import type { AttributeKey, PathfinderSheetData } from '../schema';
import {
  CheckButton,
  ItemBonus,
  Part,
  Parts,
  RankPicker,
  Section,
  type SectionProps,
  type StartCheck,
} from './fields';

type Proficiency = { rank: number; item: number };

function SkillRow({
  name,
  title,
  data,
  attribute,
  modifier,
  proficiency,
  armorPenalty = false,
  onChange,
  startCheck,
  readOnly,
}: {
  name: string;
  title: ReactNode;
  data: PathfinderSheetData;
  attribute: AttributeKey;
  modifier: number;
  proficiency: Proficiency;
  armorPenalty?: boolean;
  onChange: (patch: Partial<Proficiency>) => void;
  startCheck: StartCheck;
  readOnly: boolean;
}) {
  const t = useLocalize();
  return (
    <li className="pf-skill">
      {title}
      <CheckButton
        check={{ label: name, modifier }}
        startCheck={startCheck}
        disabled={readOnly}
      />
      <RankPicker
        name={name}
        rank={proficiency.rank}
        disabled={readOnly}
        onChange={(rank) => onChange({ rank })}
      />
      <Parts
        data={data}
        attribute={attribute}
        rank={proficiency.rank}
      >
        <ItemBonus
          name={name}
          value={proficiency.item}
          disabled={readOnly}
          onChange={(item) => onChange({ item })}
        />
        {armorPenalty && (
          <Part
            value={`−${data.armor.checkPenalty}`}
            label={t('part.armor')}
          />
        )}
      </Parts>
    </li>
  );
}

export function Skills({ section, startCheck }: { section: SectionProps; startCheck: StartCheck }) {
  const t = useLocalize();
  const { data, onChange, readOnly } = section;
  const row = { data, startCheck, readOnly };
  return (
    <Section title={t('section.skills')}>
      <ul>
        {SKILLS.map((skill) => {
          const { key, attribute, armorPenalty } = skill;
          const name = t(`skill.${key}`);
          return (
            <SkillRow
              key={key}
              {...row}
              name={name}
              title={<b>{name}</b>}
              attribute={attribute}
              armorPenalty={armorPenalty}
              modifier={skillModifier(data, skill)}
              proficiency={data.skills[key]}
              onChange={(patch) =>
                onChange((sheet) => ({
                  ...sheet,
                  skills: { ...sheet.skills, [key]: { ...sheet.skills[key], ...patch } },
                }))
              }
            />
          );
        })}
        {data.lores.map((lore, index) => {
          const setLore = (patch: Partial<typeof lore>) =>
            onChange((sheet) => ({ ...sheet, lores: patchAt(sheet.lores, index, patch) }));
          return (
            <SkillRow
              key={index}
              {...row}
              name={
                lore.name.trim()
                  ? t('skill.loreOf', { name: lore.name.trim() })
                  : t('skill.loreNumber', { n: index + 1 })
              }
              title={
                <span className="pf-skill__lore">
                  <TextInput
                    value={lore.name}
                    disabled={readOnly}
                    label={t('skill.loreName', { n: index + 1 })}
                    onChange={(name) => setLore({ name })}
                  />
                  <b>{t('skill.lore')}</b>
                </span>
              }
              attribute="int"
              modifier={statistic(data, 'int', lore)}
              proficiency={lore}
              onChange={setLore}
            />
          );
        })}
      </ul>
    </Section>
  );
}
