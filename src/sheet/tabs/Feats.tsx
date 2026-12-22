import { patchAt, TextInput, useLocalize } from '@fumblevtt/sdk';

import { advancementAt } from '../../rules';
import { Empty, hasText, joined, Labeled, Section, type TabProps, TextFields } from '../fields';

const SHORT = ['ancestryFeat', 'backgroundFeat'] as const;
const LONG = ['heritageAbilities', 'classFeats'] as const;

function Level({ tab: { data, onChange }, index }: { tab: TabProps; index: number }) {
  const t = useLocalize();
  const { feat, classGain } = advancementAt(index + 2);
  const entry = data.advancement[index];
  const setEntry = (patch: { feat: string } | { classFeat: string }) =>
    onChange((sheet) => ({ ...sheet, advancement: patchAt(sheet.advancement, index, patch) }));
  return (
    <li className="pf-level">
      <b className="pf-muted">{t('advancement.level', { level: index + 2 })}</b>
      <Labeled label={t(`advancement.${feat}`)}>
        <TextInput
          value={entry?.feat ?? ''}
          onChange={(value) => setEntry({ feat: value })}
        />
      </Labeled>
      <Labeled label={t(`advancement.class.${classGain}`)}>
        <TextInput
          value={entry?.classFeat ?? ''}
          onChange={(value) => setEntry({ classFeat: value })}
        />
      </Labeled>
    </li>
  );
}

function LevelForms({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const levels = tab.data.advancement.map((_, index) => index);
  const form = (index: number) => (
    <Level
      key={index}
      tab={tab}
      index={index}
    />
  );
  const reached = tab.data.level - 1;
  return (
    <>
      <ol className="pf-list">{levels.slice(0, reached).map(form)}</ol>
      {reached < levels.length && (
        <details className="pf-details">
          <summary>{t('advancement.later')}</summary>
          <ol className="pf-list">{levels.slice(reached).map(form)}</ol>
        </details>
      )}
    </>
  );
}

export function Feats({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, editing } = tab;
  const gains = data.advancement
    .map((entry, index) => ({ level: index + 2, ...entry }))
    .filter(({ feat, classFeat }) => joined([feat, classFeat]));
  return (
    <div className="pf-columns pf-columns--even">
      <Section title={t('section.abilities')}>
        {!editing && !hasText(data, [...SHORT, ...LONG]) && <Empty>{t('list.empty')}</Empty>}
        <TextFields
          tab={tab}
          names={SHORT}
        />
        <TextFields
          tab={tab}
          names={LONG}
          multiline
        />
      </Section>
      <Section title={t('section.feats')}>
        {editing ? (
          <LevelForms tab={tab} />
        ) : gains.length === 0 ? (
          <Empty>{t('list.empty')}</Empty>
        ) : (
          <ol className="pf-list">
            {gains.map(({ level, feat, classFeat }) => {
              const kinds = advancementAt(level);
              return (
                <li
                  key={level}
                  className="pf-level"
                >
                  <b className="pf-muted">{t('advancement.level', { level })}</b>
                  {(
                    [
                      [feat, `advancement.${kinds.feat}`],
                      [classFeat, `advancement.class.${kinds.classGain}`],
                    ] as const
                  ).map(([name, kind]) => (
                    <span
                      key={kind}
                      className="pf-gain"
                    >
                      <b>{name.trim() || '–'}</b>
                      <small>{t(kind)}</small>
                    </span>
                  ))}
                </li>
              );
            })}
          </ol>
        )}
      </Section>
    </div>
  );
}
