import type { ReactNode } from 'react';
import { CheckBox, patchAt, TextInput, useLocalize } from '@fumblevtt/sdk';

import { isBlank } from '../schema';
import { AddButton, Empty, IconButton, type TabProps } from './fields';

type Column<Row> = {
  key: string;
  narrow?: boolean;
  cell: (
    row: Row,
    change: (patch: Partial<Row>) => void,
    field: { label: string; editing: boolean; readOnly: boolean },
  ) => ReactNode;
};

const textColumn = <Row,>(
  key: string,
  read: (row: Row) => string,
  write: (value: string) => Partial<Row>,
  narrow = false,
): Column<Row> => ({
  key,
  narrow,
  cell: (row, change, { label, editing }) =>
    editing ? (
      <TextInput
        label={label}
        value={read(row)}
        onChange={(value) => change(write(value))}
      />
    ) : (
      read(row)
    ),
});

/** Ticked while playing, so it does not need edit mode. */
const checkColumn = <Row,>(
  key: string,
  read: (row: Row) => boolean,
  write: (value: boolean) => Partial<Row>,
): Column<Row> => ({
  key,
  narrow: true,
  cell: (row, change, { label, readOnly }) => (
    <CheckBox
      label={label}
      disabled={readOnly}
      value={read(row)}
      onChange={(value) => change(write(value))}
    />
  ),
});

export const nameColumn = textColumn<{ name: string }>(
  'name',
  (row) => row.name,
  (name) => ({ name }),
);
export const actionsColumn = textColumn<{ actions: string }>(
  'actions',
  (row) => row.actions,
  (actions) => ({ actions }),
  true,
);
export const bulkColumn = textColumn<{ bulk: string }>(
  'bulk',
  (row) => row.bulk,
  (bulk) => ({ bulk }),
  true,
);
export const costColumn = textColumn<{ cost: string }>(
  'cost',
  (row) => row.cost,
  (cost) => ({ cost }),
  true,
);
export const frequencyColumn = textColumn<{ frequency: string }>(
  'frequency',
  (row) => row.frequency,
  (frequency) => ({ frequency }),
  true,
);
export const priceColumn = textColumn<{ price: string }>(
  'price',
  (row) => row.price,
  (price) => ({ price }),
  true,
);
export const rankColumn = textColumn<{ rank: string }>(
  'rank',
  (row) => row.rank,
  (rank) => ({ rank }),
  true,
);
export const investedColumn = checkColumn<{ invested: boolean }>(
  'invested',
  (row) => row.invested,
  (invested) => ({ invested }),
);
export const preparedColumn = checkColumn<{ prepared: boolean }>(
  'prepared',
  (row) => row.prepared,
  (prepared) => ({ prepared }),
);

/** A list that grows in edit mode. Its columns are labelled `column.<key>`. */
export function RowTable<Row extends { name: string }>({
  title,
  rows,
  blank,
  columns,
  onChange,
  tab: { editing, readOnly },
}: {
  title: string;
  rows: readonly Row[];
  blank: NoInfer<Row>;
  columns: readonly Column<NoInfer<Row>>[];
  onChange: (update: (rows: readonly NoInfer<Row>[]) => NoInfer<Row>[]) => void;
  tab: TabProps;
}) {
  const t = useLocalize();
  const shown = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => editing || !isBlank(row, blank));
  return (
    <>
      {shown.length === 0 ? (
        <Empty>{t('list.empty')}</Empty>
      ) : (
        <table className={`pf-table ${editing ? '' : 'pf-table--read'}`}>
          <thead>
            <tr>
              {columns.map(({ key, narrow }) => (
                <th
                  key={key}
                  scope="col"
                  className={narrow ? 'pf-narrow' : undefined}
                >
                  {t(`column.${key}`)}
                </th>
              ))}
              {editing && <td className="pf-cell-remove" />}
            </tr>
          </thead>
          <tbody>
            {shown.map(({ row, index }) => (
              <tr key={index}>
                {columns.map(({ key, cell }) => (
                  <td key={key}>
                    {cell(row, (patch) => onChange((current) => patchAt(current, index, patch)), {
                      label: t('column.label', { title, n: index + 1, column: t(`column.${key}`) }),
                      editing,
                      readOnly,
                    })}
                  </td>
                ))}
                {editing && (
                  <td>
                    <IconButton
                      icon="close"
                      label={t('list.remove', { name: row.name || `${title} ${index + 1}` })}
                      onClick={() => onChange((current) => current.filter((_, at) => at !== index))}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {editing && (
        <AddButton
          label={t('list.add', { title })}
          onClick={() => onChange((current) => [...current, blank])}
        />
      )}
    </>
  );
}
