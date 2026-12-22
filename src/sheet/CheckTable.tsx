import type { ReactNode } from 'react';
import { NumberInput, useLocalize } from '@fumblevtt/sdk';

import type { AttributeKey } from '../schema';
import {
  CheckButton,
  IconButton,
  RankName,
  RankPicker,
  type StartCheck,
  type TabProps,
} from './fields';

type Proficiency = { rank: number; item: number };

export type CheckRow = {
  key: string;
  name: string;
  /** Shown instead of the name, e.g. to edit it. */
  title?: ReactNode;
  attribute: AttributeKey;
  proficiency: Proficiency;
  onChange: (patch: Partial<Proficiency>) => void;
  onRemove?: () => void;
} & ({ modifier: number } | { dc: number });

/** Checks and DCs. `compact` shows only names and values until edited. */
export function CheckTable({
  rows,
  tab: { editing, readOnly },
  startCheck,
  compact = false,
  withItem = true,
}: {
  rows: readonly CheckRow[];
  tab: TabProps;
  startCheck: StartCheck;
  compact?: boolean;
  withItem?: boolean;
}) {
  const t = useLocalize();
  const ranks = editing || !compact;
  const attributes = !editing && !compact;
  const items = editing && withItem;
  return (
    <table className={`pf-table ${editing ? '' : 'pf-table--read'}`}>
      <thead className={ranks ? undefined : 'pf-sr-only'}>
        <tr>
          <th scope="col">{t('column.name')}</th>
          {attributes && <th scope="col">{t('column.attribute')}</th>}
          {ranks && <th scope="col">{t('column.proficiency')}</th>}
          {items && <th scope="col">{t('column.item')}</th>}
          <th
            scope="col"
            className="pf-end"
          >
            {t('column.value')}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <th scope="row">{row.title || row.name}</th>
            {attributes && (
              <td
                className="pf-muted"
                title={t(`attribute.${row.attribute}`)}
              >
                {t(`attribute.short.${row.attribute}`)}
              </td>
            )}
            {ranks && (
              <td>
                {editing ? (
                  <RankPicker
                    name={row.name}
                    rank={row.proficiency.rank}
                    onChange={(rank) => row.onChange({ rank })}
                  />
                ) : (
                  <RankName rank={row.proficiency.rank} />
                )}
              </td>
            )}
            {items && (
              <td className="pf-cell-number">
                <NumberInput
                  min={-20}
                  max={20}
                  value={row.proficiency.item}
                  label={t('part.itemLabel', { name: row.name })}
                  onChange={(item) => row.onChange({ item })}
                />
              </td>
            )}
            <td className="pf-end">
              <span className="pf-row-end">
                {'dc' in row ? (
                  <b className="pf-number">{row.dc}</b>
                ) : (
                  <CheckButton
                    check={{ label: row.name, modifier: row.modifier }}
                    startCheck={startCheck}
                    disabled={readOnly}
                  />
                )}
                {editing && row.onRemove && (
                  <IconButton
                    icon="close"
                    label={t('list.remove', { name: row.name })}
                    onClick={row.onRemove}
                  />
                )}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
