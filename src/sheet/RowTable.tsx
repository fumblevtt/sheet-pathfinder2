import type { ReactNode } from 'react';
import { CheckBox, patchAt, TextInput, useLocalize } from '@fumblevtt/sdk';

type Column<Row> = {
  key: string;
  narrow?: boolean;
  cell: (
    row: Row,
    change: (patch: Partial<Row>) => void,
    field: { label: string; disabled: boolean },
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
  cell: (row, change, field) => (
    <TextInput
      {...field}
      value={read(row)}
      onChange={(value) => change(write(value))}
    />
  ),
});

const checkColumn = <Row,>(
  key: string,
  read: (row: Row) => boolean,
  write: (value: boolean) => Partial<Row>,
): Column<Row> => ({
  key,
  narrow: true,
  cell: (row, change, field) => (
    <CheckBox
      {...field}
      value={read(row)}
      onChange={(value) => change(write(value))}
    />
  ),
});

export const itemColumn = textColumn<{ name: string }>(
  'item',
  (row) => row.name,
  (name) => ({ name }),
);
export const nameColumn: typeof itemColumn = { ...itemColumn, key: 'name' };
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

/** A printed table with a fixed number of rows. Its columns are labelled `column.<key>`. */
export function RowTable<Row extends object>({
  title,
  rows,
  columns,
  onChange,
  disabled,
}: {
  title: string;
  rows: readonly Row[];
  columns: readonly Column<NoInfer<Row>>[];
  onChange: (update: (rows: readonly NoInfer<Row>[]) => NoInfer<Row>[]) => void;
  disabled: boolean;
}) {
  const t = useLocalize();
  return (
    <table className="pf-table">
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
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            {columns.map(({ key, cell }) => (
              <td key={key}>
                {cell(row, (patch) => onChange((current) => patchAt(current, index, patch)), {
                  label: t('column.label', { title, n: index + 1, column: t(`column.${key}`) }),
                  disabled,
                })}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
