import { NumberInput, patchAt, signed, TextInput, useLocalize } from '@fumblevtt/sdk';

import { ATTRIBUTES, XP_PER_LEVEL } from '../../rules';
import type { AttributeKey, PathfinderSheetData } from '../../schema';
import {
  Empty,
  Fact,
  hasText,
  joined,
  Labeled,
  NumberField,
  Section,
  type TabProps,
  TextField,
  TextFields,
  ToggleField,
} from '../fields';
import { PortraitField } from '../Portrait';

/** Origins in reading order: the name, then what belongs to it. */
const ORIGINS = [
  { key: 'ancestry', name: 'ancestry', details: ['heritage', 'size'] },
  { key: 'background', name: 'background', details: ['backgroundNotes'] },
  { key: 'class', name: 'className', details: ['classNotes'] },
] as const;
const FACTS = ['senses', 'languages', 'specialMovement'] as const;
/** Levels 2 to 20 have a row each; every fifth level brings boosts. */
const BOOST_ROWS = [3, 8, 13, 18] as const;

function Origin({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  if (editing) {
    return (
      <Section title={t('section.character')}>
        <PortraitField tab={tab} />
        <div className="pf-form">
          <TextFields
            tab={tab}
            names={['name', 'player']}
          />
          <NumberField
            label={t('header.level')}
            min={1}
            max={20}
            value={data.level}
            onChange={(level) => onChange((sheet) => ({ ...sheet, level }))}
          />
          <NumberField
            label={t('header.xp')}
            max={99999}
            value={data.xp}
            onChange={(xp) => onChange((sheet) => ({ ...sheet, xp }))}
          />
        </div>
        {ORIGINS.map(({ key, name, details }) => (
          <div
            key={key}
            className="pf-form"
          >
            <TextField
              tab={tab}
              name={name}
            />
            <TextFields
              tab={tab}
              names={details}
            />
          </div>
        ))}
      </Section>
    );
  }
  return (
    <Section title={t('section.origin')}>
      <ul className="pf-list">
        {ORIGINS.map(({ key, name, details }) => (
          <li
            key={key}
            className="pf-origin"
          >
            <span className="pf-label">{t(`section.${key}`)}</span>
            <b>{data[name].trim() || '–'}</b>
            <span className="pf-muted">{joined(details.map((detail) => data[detail]))}</span>
          </li>
        ))}
      </ul>
      <div className="pf-xp">
        <b>{t('header.experience')}</b>
        <span>{`${data.xp} / ${XP_PER_LEVEL} ${t('header.xp')}`}</span>
        <progress
          aria-label={t('header.experience')}
          max={XP_PER_LEVEL}
          value={Math.min(data.xp, XP_PER_LEVEL)}
        />
      </div>
    </Section>
  );
}

function Boosts({ tab: { data, onChange, editing } }: { tab: TabProps }) {
  const t = useLocalize();
  return (
    <details
      className="pf-details"
      open={editing}
    >
      <summary>{t('attribute.history')}</summary>
      <div className="pf-form">
        {BOOST_ROWS.map((index) => {
          const label = t('advancement.level', { level: index + 2 });
          const boosts = data.advancement[index]?.boosts ?? '';
          return editing ? (
            <Labeled
              key={index}
              label={label}
            >
              <TextInput
                value={boosts}
                onChange={(value) =>
                  onChange((sheet) => ({
                    ...sheet,
                    advancement: patchAt(sheet.advancement, index, { boosts: value }),
                  }))
                }
              />
            </Labeled>
          ) : (
            <Fact
              key={index}
              label={label}
            >
              {boosts.trim() || '–'}
            </Fact>
          );
        })}
      </div>
    </details>
  );
}

function Attributes({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  const setAttribute = (
    key: AttributeKey,
    patch: Partial<PathfinderSheetData['attributes'][AttributeKey]>,
  ) =>
    onChange((sheet) => ({
      ...sheet,
      attributes: { ...sheet.attributes, [key]: { ...sheet.attributes[key], ...patch } },
    }));
  return (
    <Section title={t('section.attributes')}>
      <ul className="pf-list">
        {ATTRIBUTES.map((key) => {
          const { modifier, partial } = data.attributes[key];
          const name = t(`attribute.${key}`);
          return (
            <li
              key={key}
              className="pf-attribute"
            >
              <b>{name}</b>
              {editing ? (
                <>
                  <ToggleField
                    label={t('attribute.partial')}
                    hint={t('attribute.partialHint')}
                    value={partial}
                    onChange={(value) => setAttribute(key, { partial: value })}
                  />
                  <NumberInput
                    min={-5}
                    max={10}
                    value={modifier}
                    label={name}
                    onChange={(value) => setAttribute(key, { modifier: value })}
                  />
                </>
              ) : (
                <>
                  <span
                    className="pf-muted"
                    title={t('attribute.partialHint')}
                  >
                    {partial && t('attribute.partial')}
                  </span>
                  <span className="pf-number">{signed(modifier)}</span>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <Boosts tab={tab} />
    </Section>
  );
}

export function Character({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, editing } = tab;
  return (
    <>
      <div className="pf-columns">
        <Origin tab={tab} />
        <Attributes tab={tab} />
      </div>
      <Section title={t('section.traits')}>
        {!editing && !hasText(data, FACTS) && <Empty>{t('list.empty')}</Empty>}
        <div className="pf-form">
          <TextFields
            tab={tab}
            names={FACTS}
          />
        </div>
      </Section>
    </>
  );
}
