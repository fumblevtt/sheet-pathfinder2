import { CheckBox, NumberInput, useLocalize } from '@fumblevtt/sdk';

import { ATTRIBUTES, MAX_HERO_POINTS } from '../rules';
import type { AttributeKey, PathfinderSheetData } from '../schema';
import { Labeled, Pips, Section, type SectionProps, TextField } from './fields';

export function Header({ section }: { section: SectionProps }) {
  const t = useLocalize();
  const { data, onChange, readOnly } = section;
  return (
    <header className="pf-header">
      <TextField
        section={section}
        name="name"
        className="pf-name"
      />
      <TextField
        section={section}
        name="player"
      />
      <Labeled label={t('header.level')}>
        <NumberInput
          className="pf-level"
          min={1}
          max={20}
          value={data.level}
          disabled={readOnly}
          onChange={(level) => onChange((sheet) => ({ ...sheet, level }))}
        />
      </Labeled>
      <Labeled label={t('header.xp')}>
        <NumberInput
          max={99999}
          value={data.xp}
          disabled={readOnly}
          onChange={(xp) => onChange((sheet) => ({ ...sheet, xp }))}
        />
      </Labeled>
      <div
        className="pf-labeled"
        title={t('header.heroPointsHint')}
      >
        <span className="pf-label">{t('header.heroPoints')}</span>
        <Pips
          name={t('header.heroPoints')}
          value={data.heroPoints}
          max={MAX_HERO_POINTS}
          disabled={readOnly}
          onChange={(heroPoints) => onChange((sheet) => ({ ...sheet, heroPoints }))}
        />
      </div>
    </header>
  );
}

export function Identity({ section }: { section: SectionProps }) {
  const t = useLocalize();
  return (
    <div className="pf-thirds">
      <Section title={t('section.ancestry')}>
        <TextField
          section={section}
          name="ancestry"
        />
        <div className="pf-split pf-split--wide">
          <TextField
            section={section}
            name="heritage"
          />
          <TextField
            section={section}
            name="size"
          />
        </div>
      </Section>
      <Section title={t('section.background')}>
        <TextField
          section={section}
          name="background"
        />
        <TextField
          section={section}
          name="backgroundNotes"
        />
      </Section>
      <Section title={t('section.class')}>
        <TextField
          section={section}
          name="className"
        />
        <TextField
          section={section}
          name="classNotes"
        />
      </Section>
    </div>
  );
}

export function Attributes({ section: { data, onChange, readOnly } }: { section: SectionProps }) {
  const t = useLocalize();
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
      <div className="pf-attributes">
        {ATTRIBUTES.map((key) => {
          const name = t(`attribute.${key}`);
          return (
            <div
              key={key}
              className="pf-attribute"
            >
              <NumberInput
                className="pf-value"
                min={-5}
                max={10}
                value={data.attributes[key].modifier}
                disabled={readOnly}
                label={name}
                onChange={(modifier) => setAttribute(key, { modifier })}
              />
              <b>{name}</b>
              <label title={t('attribute.partialHint')}>
                <CheckBox
                  value={data.attributes[key].partial}
                  disabled={readOnly}
                  label={t('attribute.partialLabel', { name })}
                  onChange={(partial) => setAttribute(key, { partial })}
                />
                {t('attribute.partial')}
              </label>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
