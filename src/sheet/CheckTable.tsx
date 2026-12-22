import type { ReactNode } from 'react';
import { NumberInput, useLocalize } from '@fumblevtt/sdk';

import type { Breakdown } from '../breakdown';
import type { AttributeKey } from '../schema';
import {
  CheckButton,
  IconButton,
  PinButton,
  RankName,
  RankPicker,
  type TabProps,
  ValueButton,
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
  /** Rolled as a check, or a DC others roll against. */
  kind: 'check' | 'dc';
  breakdown: Breakdown;
  pin?: { pinned: boolean; onChange: (pinned: boolean) => void };
};

/** Checks and DCs. `compact` shows only names and values until edited. */
export function CheckTable({
  rows,
  tab,
  compact = false,
  withItem = true,
}: {
  rows: readonly CheckRow[];
  tab: TabProps;
  compact?: boolean;
  withItem?: boolean;
}) {
  const t = useLocalize();
  const { editing, play, readOnly } = tab;
  const ranks = editing || !compact;
  const attributes = !editing && !compact;
  const items = editing && withItem;
  return (
    <div className="pf-check-table">
      <table className={`pf-table pf-table--${editing ? 'edit' : 'read'}`}>
        <thead className={ranks ? undefined : 'pf-sr-only'}>
          <tr>
            <th scope="col">{t('column.name')}</th>
            {attributes && (
              <th
                scope="col"
                className="pf-cell-attribute"
              >
                {t('column.attribute')}
              </th>
            )}
            {ranks && (
              <th
                scope="col"
                className="pf-cell-rank"
              >
                {t('column.proficiency')}
              </th>
            )}
            {items && (
              <th
                scope="col"
                className="pf-cell-number"
              >
                {t('column.item')}
              </th>
            )}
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
                  className="pf-cell-attribute pf-muted"
                  title={t(`attribute.${row.attribute}`)}
                >
                  {t(`attribute.short.${row.attribute}`)}
                </td>
              )}
              {ranks && (
                <td className="pf-cell-rank">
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
                  {row.kind === 'dc' ? (
                    <ValueButton
                      label={row.name}
                      breakdown={row.breakdown}
                      play={play}
                    />
                  ) : (
                    <CheckButton
                      check={{ label: row.name, breakdown: row.breakdown }}
                      tab={tab}
                    />
                  )}
                  {!editing && !readOnly && row.pin && (
                    <PinButton
                      name={row.name}
                      pinned={row.pin.pinned}
                      onChange={row.pin.onChange}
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
    </div>
  );
}
