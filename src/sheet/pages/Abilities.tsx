import { NumberInput, patchAt, TextInput, useLocalize } from '@fumblevtt/sdk';

import { advancementAt, bulkLimits, MAX_INVESTED, totalBulk } from '../../rules';
import type { PathfinderSheetData } from '../../schema';
import { Labeled, Section, type SectionProps, TextField } from '../fields';
import { bulkColumn, investedColumn, itemColumn, priceColumn, RowTable } from '../RowTable';

const COINS = ['cp', 'sp', 'gp', 'pp'] as const;

function Advancement({ section }: { section: SectionProps }) {
  const t = useLocalize();
  const { data, onChange, readOnly } = section;
  return (
    <Section title={t('section.feats')}>
      <div className="pf-split">
        <div className="pf-stack">
          <TextField
            section={section}
            name="heritageAbilities"
            multiline
          />
          <TextField
            section={section}
            name="ancestryFeat"
          />
          <TextField
            section={section}
            name="backgroundFeat"
          />
        </div>
        <TextField
          section={section}
          name="classFeats"
          multiline
        />
      </div>
      <ol className="pf-advancement">
        {data.advancement.map((entry, index) => {
          const level = index + 2;
          const { feat, classGain, boosts } = advancementAt(level);
          const setEntry = (patch: Partial<typeof entry>) =>
            onChange((sheet) => ({
              ...sheet,
              advancement: patchAt(sheet.advancement, index, patch),
            }));
          return (
            <li
              key={level}
              className={data.level < level ? 'pf-advancement__ahead' : undefined}
            >
              <b
                className="pf-advancement__level"
                aria-label={t('advancement.level', { level })}
              >
                {level}
              </b>
              <Labeled label={t(`advancement.${feat}`)}>
                <TextInput
                  value={entry.feat}
                  disabled={readOnly}
                  onChange={(value) => setEntry({ feat: value })}
                />
              </Labeled>
              <Labeled label={t(`advancement.class.${classGain}`)}>
                <TextInput
                  value={entry.classFeat}
                  disabled={readOnly}
                  onChange={(classFeat) => setEntry({ classFeat })}
                />
              </Labeled>
              {boosts && (
                <Labeled label={t('advancement.boosts')}>
                  <TextInput
                    value={entry.boosts}
                    disabled={readOnly}
                    onChange={(value) => setEntry({ boosts: value })}
                  />
                </Labeled>
              )}
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

function Load({ data }: { data: PathfinderSheetData }) {
  const t = useLocalize();
  const bulk = totalBulk(data);
  const { encumbered, max } = bulkLimits(data);
  const invested = data.worn.filter((item) => item.invested).length;
  const state = bulk > max ? 'over' : bulk > encumbered ? 'encumbered' : 'fine';
  return (
    <p className={`pf-load pf-load--${state}`}>
      <span>
        {t('bulk.total')} <b>{bulk}</b>
      </span>
      <span>
        {t('bulk.encumbered')} <b>{encumbered}</b>
      </span>
      <span>
        {t('bulk.max')} <b>{max}</b>
      </span>
      <span>
        {t('bulk.invested')} <b>{`${invested} / ${MAX_INVESTED}`}</b>
      </span>
      {state !== 'fine' && <strong>{t(`bulk.state.${state}`)}</strong>}
    </p>
  );
}

function Inventory({ section: { data, onChange, readOnly } }: { section: SectionProps }) {
  const t = useLocalize();
  return (
    <Section title={t('section.inventory')}>
      {(['held', 'consumables'] as const).map((list) => (
        <div key={list}>
          <h3>{t(`inventory.${list}`)}</h3>
          <RowTable
            title={t(`inventory.${list}`)}
            rows={data[list]}
            disabled={readOnly}
            columns={[itemColumn, bulkColumn]}
            onChange={(update) => onChange((sheet) => ({ ...sheet, [list]: update(sheet[list]) }))}
          />
        </div>
      ))}
      <h3>{t('inventory.worn')}</h3>
      <RowTable
        title={t('inventory.worn')}
        rows={data.worn}
        disabled={readOnly}
        columns={[itemColumn, investedColumn, bulkColumn]}
        onChange={(update) => onChange((sheet) => ({ ...sheet, worn: update(sheet.worn) }))}
      />
      <h3>{t('inventory.gems')}</h3>
      <RowTable
        title={t('inventory.gems')}
        rows={data.gems}
        disabled={readOnly}
        columns={[itemColumn, priceColumn, bulkColumn]}
        onChange={(update) => onChange((sheet) => ({ ...sheet, gems: update(sheet.gems) }))}
      />
      <Load data={data} />
      <p className="pf-hint">{t('bulk.hint')}</p>
      <div className="pf-coins">
        {COINS.map((coin) => (
          <Labeled
            key={coin}
            label={t(`coin.${coin}`)}
          >
            <NumberInput
              max={999999}
              value={data.wealth[coin]}
              disabled={readOnly}
              onChange={(value) =>
                onChange((sheet) => ({ ...sheet, wealth: { ...sheet.wealth, [coin]: value } }))
              }
            />
          </Labeled>
        ))}
      </div>
    </Section>
  );
}

export function Abilities({ section }: { section: SectionProps }) {
  const t = useLocalize();
  return (
    <article
      className="pf-page"
      aria-label={t('page.abilities')}
    >
      <div className="pf-columns pf-columns--abilities">
        <Advancement section={section} />
        <Inventory section={section} />
      </div>
    </article>
  );
}
