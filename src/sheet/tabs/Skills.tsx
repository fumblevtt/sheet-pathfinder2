import { useState } from 'react';
import { useLocalize } from '@fumblevtt/sdk';

import { BLANK } from '../../schema';
import { CheckTable } from '../CheckTable';
import { AddButton, Empty, SearchField, Segments, type TabProps, TextField } from '../fields';
import { useSkills } from '../skills';

const FILTERS = ['all', 'trained'] as const;

export function Skills({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [query, setQuery] = useState('');
  const { onChange, editing } = tab;

  const search = query.trim().toLowerCase();
  const rows = useSkills(tab).filter(
    ({ name, proficiency }) =>
      (filter === 'all' || proficiency.rank > 0) && name.toLowerCase().includes(search),
  );
  const half = Math.ceil(rows.length / 2);

  return (
    <>
      <div className="pf-toolbar">
        <Segments
          label={t('skill.filter')}
          options={FILTERS}
          value={filter}
          name={(key) => t(`skill.filter.${key}`)}
          onChange={setFilter}
        />
        <SearchField
          label={t('skill.search')}
          value={query}
          onChange={setQuery}
        />
      </div>
      {rows.length === 0 && <Empty>{t('search.empty')}</Empty>}
      <div className="pf-skills">
        {[rows.slice(0, half), rows.slice(half)].map(
          (part, index) =>
            part.length > 0 && (
              <CheckTable
                key={index}
                rows={part}
                tab={tab}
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
