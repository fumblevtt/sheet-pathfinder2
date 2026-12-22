import { useState } from 'react';
import { patchAt, TextInput, useLocalize } from '@fumblevtt/sdk';

import { SKILLS, skillModifier, statistic } from '../../rules';
import { BLANK, isBlank } from '../../schema';
import { type CheckRow, CheckTable } from '../CheckTable';
import { AddButton, Empty, type StartCheck, type TabProps, TextField } from '../fields';

const FILTERS = ['all', 'trained'] as const;

export function Skills({ tab, startCheck }: { tab: TabProps; startCheck: StartCheck }) {
  const t = useLocalize();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [query, setQuery] = useState('');
  const { data, onChange, editing } = tab;

  const skills: CheckRow[] = SKILLS.map((skill) => ({
    key: skill.key,
    name: t(`skill.${skill.key}`),
    attribute: skill.attribute,
    proficiency: data.skills[skill.key],
    modifier: skillModifier(data, skill),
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
      modifier: statistic(data, 'int', lore),
      onChange: setLore,
      onRemove: () =>
        onChange((sheet) => ({ ...sheet, lores: sheet.lores.filter((_, at) => at !== index) })),
    };
  });

  const search = query.trim().toLowerCase();
  const rows = [...skills, ...lores].filter(
    ({ name, proficiency }) =>
      (filter === 'all' || proficiency.rank > 0) && name.toLowerCase().includes(search),
  );
  const half = Math.ceil(rows.length / 2);

  return (
    <>
      <div className="pf-toolbar">
        <span
          className="pf-segments"
          role="group"
          aria-label={t('skill.filter')}
        >
          {FILTERS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {t(`skill.filter.${key}`)}
            </button>
          ))}
        </span>
        <input
          type="search"
          className="pf-search"
          aria-label={t('skill.search')}
          placeholder={t('skill.search')}
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </div>
      {rows.length === 0 && <Empty>{t('search.empty')}</Empty>}
      <div className="pf-columns pf-columns--even">
        {[rows.slice(0, half), rows.slice(half)].map(
          (part, index) =>
            part.length > 0 && (
              <CheckTable
                key={index}
                rows={part}
                tab={tab}
                startCheck={startCheck}
              />
            ),
        )}
      </div>
      {editing && (
        <AddButton
          label={t('skill.addLore')}
          onClick={() => onChange((sheet) => ({ ...sheet, lores: [...sheet.lores, BLANK.lores] }))}
        />
      )}
      <TextField
        tab={tab}
        name="skillNotes"
        multiline
      />
    </>
  );
}
