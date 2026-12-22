import { useLocalize } from '@fumblevtt/sdk';

import { Empty, hasText, Section, type TabProps, TextFields } from '../fields';

const GROUPS = [
  { key: 'campaign', short: [], long: ['notes', 'allies', 'enemies', 'organizations'] },
  {
    key: 'personality',
    short: ['attitude', 'deity', 'catchphrases'],
    long: ['edicts', 'anathema', 'likes', 'dislikes'],
  },
  {
    key: 'appearance',
    short: ['ethnicity', 'nationality', 'birthplace', 'age', 'gender', 'height', 'weight'],
    long: ['appearance'],
  },
] as const;

export function Journal({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  return GROUPS.map(({ key, short, long }) => (
    <Section
      key={key}
      title={t(`section.${key}`)}
    >
      {!tab.editing && !hasText(tab.data, [...short, ...long]) && <Empty>{t('list.empty')}</Empty>}
      <div className="pf-form">
        <TextFields
          tab={tab}
          names={short}
        />
      </div>
      <div className="pf-form pf-form--wide">
        <TextFields
          tab={tab}
          names={long}
          multiline
        />
      </div>
    </Section>
  ));
}
