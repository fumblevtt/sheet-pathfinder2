import { useLocalize } from '@fumblevtt/sdk';

import { bulkLimits, MAX_INVESTED, totalBulk } from '../../rules';
import { BLANK } from '../../schema';
import { Fact, NumberField, Section, type TabProps } from '../fields';
import { bulkColumn, investedColumn, nameColumn, priceColumn, RowTable } from '../RowTable';

const COINS = ['pp', 'gp', 'sp', 'cp'] as const;

function Load({ tab: { data } }: { tab: TabProps }) {
  const t = useLocalize();
  const bulk = totalBulk(data);
  const { encumbered, max } = bulkLimits(data);
  const state = bulk > max ? 'over' : bulk > encumbered ? 'encumbered' : null;
  return (
    <div className="pf-load">
      <b>{t('bulk.total')}</b>
      <span>{`${bulk} / ${max}`}</span>
      <progress
        className={state ? 'pf-danger' : undefined}
        aria-label={t('bulk.total')}
        max={Math.max(max, 1)}
        value={Math.min(bulk, max)}
      />
      <span className={state ? 'pf-danger' : 'pf-muted'}>
        {state ? t(`bulk.state.${state}`) : t('bulk.encumbered', { bulk: encumbered })}
      </span>
      <span className="pf-muted">
        {t('bulk.invested', {
          count: data.worn.filter((item) => item.invested).length,
          max: MAX_INVESTED,
        })}
      </span>
    </div>
  );
}

function Coins({ tab: { data, onChange, editing } }: { tab: TabProps }) {
  const t = useLocalize();
  return (
    <div className="pf-coins">
      {COINS.map((coin) =>
        editing ? (
          <NumberField
            key={coin}
            label={t(`coin.${coin}`)}
            max={999999}
            value={data.wealth[coin]}
            onChange={(value) =>
              onChange((sheet) => ({ ...sheet, wealth: { ...sheet.wealth, [coin]: value } }))
            }
          />
        ) : (
          <Fact
            key={coin}
            label={t(`coin.${coin}`)}
          >
            <b className="pf-number">{data.wealth[coin]}</b>
          </Fact>
        ),
      )}
    </div>
  );
}

export function Inventory({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  return (
    <>
      <div className="pf-columns pf-columns--even">
        <Load tab={tab} />
        <Coins tab={tab} />
      </div>
      {editing && <p className="pf-muted">{t('bulk.hint')}</p>}
      <div className="pf-columns pf-columns--even">
        <div className="pf-stack">
          {(['held', 'consumables'] as const).map((list) => (
            <Section
              key={list}
              title={t(`inventory.${list}`)}
            >
              <RowTable
                title={t(`inventory.${list}`)}
                rows={data[list]}
                blank={BLANK[list]}
                tab={tab}
                columns={[nameColumn, bulkColumn]}
                onChange={(update) =>
                  onChange((sheet) => ({ ...sheet, [list]: update(sheet[list]) }))
                }
              />
            </Section>
          ))}
        </div>
        <div className="pf-stack">
          <Section title={t('inventory.worn')}>
            <RowTable
              title={t('inventory.worn')}
              rows={data.worn}
              blank={BLANK.worn}
              tab={tab}
              columns={[nameColumn, investedColumn, bulkColumn]}
              onChange={(update) => onChange((sheet) => ({ ...sheet, worn: update(sheet.worn) }))}
            />
          </Section>
          <Section title={t('inventory.gems')}>
            <RowTable
              title={t('inventory.gems')}
              rows={data.gems}
              blank={BLANK.gems}
              tab={tab}
              columns={[nameColumn, priceColumn, bulkColumn]}
              onChange={(update) => onChange((sheet) => ({ ...sheet, gems: update(sheet.gems) }))}
            />
          </Section>
        </div>
      </div>
    </>
  );
}
