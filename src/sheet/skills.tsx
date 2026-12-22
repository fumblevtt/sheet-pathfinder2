import { patchAt, TextInput, useLocalize } from '@fumblevtt/sdk';

import { SKILLS } from '../rules';
import { BLANK, isBlank } from '../schema';
import { loreCheck, skillCheck } from '../statistics';
import type { CheckRow } from './CheckTable';
import type { TabProps } from './fields';

/** All skills, then the character's lores. */
export function useSkills({ data, onChange, editing }: TabProps): CheckRow[] {
  const t = useLocalize();
  const skills: CheckRow[] = SKILLS.map((skill) => ({
    key: skill.key,
    name: t(`skill.${skill.key}`),
    attribute: skill.attribute,
    proficiency: data.skills[skill.key],
    kind: 'check',
    breakdown: skillCheck(data, skill),
    pin: {
      pinned: data.pinnedSkills.includes(skill.key),
      onChange: (pinned) =>
        onChange((sheet) => {
          const others = sheet.pinnedSkills.filter((key) => key !== skill.key);
          return { ...sheet, pinnedSkills: pinned ? [...others, skill.key] : others };
        }),
    },
    onChange: (patch) =>
      onChange((sheet) => ({
        ...sheet,
        skills: { ...sheet.skills, [skill.key]: { ...sheet.skills[skill.key], ...patch } },
      })),
  }));
  const lores: CheckRow[] = data.lores.flatMap((lore, index) => {
    if (!editing && isBlank(lore, BLANK.lores)) return [];
    const setLore = (patch: Partial<typeof lore>) =>
      onChange((sheet) => ({ ...sheet, lores: patchAt(sheet.lores, index, patch) }));
    return {
      key: `lore:${index}`,
      name: lore.name.trim()
        ? t('skill.loreOf', { name: lore.name.trim() })
        : t('skill.loreNumber', { n: index + 1 }),
      title: editing && (
        <TextInput
          value={lore.name}
          placeholder={t('skill.lore')}
          label={t('skill.loreName', { n: index + 1 })}
          onChange={(name) => setLore({ name })}
        />
      ),
      attribute: 'int',
      proficiency: lore,
      kind: 'check',
      breakdown: loreCheck(data, lore),
      pin: { pinned: lore.pinned, onChange: (pinned) => setLore({ pinned }) },
      onChange: setLore,
      onRemove: () =>
        onChange((sheet) => ({ ...sheet, lores: sheet.lores.filter((_, at) => at !== index) })),
    };
  });
  return [...skills, ...lores];
}
