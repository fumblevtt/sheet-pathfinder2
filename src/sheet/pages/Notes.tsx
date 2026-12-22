import { patchAt, TextArea, TextInput, useLocalize } from '@fumblevtt/sdk';

import type { PathfinderSheetData } from '../../schema';
import { Choice, Labeled, Section, type SectionProps, TextField } from '../fields';

const ORIGIN = [
  'ethnicity',
  'nationality',
  'birthplace',
  'age',
  'gender',
  'height',
  'weight',
] as const;
const PERSONALITY = ['edicts', 'anathema', 'likes', 'dislikes'] as const;

type Action = PathfinderSheetData['actions'][number];
type Reaction = PathfinderSheetData['reactions'][number];

function Actions({ section: { data, onChange, readOnly } }: { section: SectionProps }) {
  const t = useLocalize();
  return (
    <Section title={t('section.actions')}>
      {data.actions.map((action, index) => {
        const setAction = (patch: Partial<Action>) =>
          onChange((sheet) => ({ ...sheet, actions: patchAt(sheet.actions, index, patch) }));
        return (
          <div
            key={index}
            className="pf-action"
          >
            <Labeled label={t('action.name')}>
              <TextInput
                value={action.name}
                disabled={readOnly}
                onChange={(name) => setAction({ name })}
              />
            </Labeled>
            <Labeled label={t('action.cost')}>
              <Choice
                value={action.cost}
                options={['1', '2', '3']}
                name={(cost) => t(`action.cost.${cost}`)}
                label={t('action.cost')}
                disabled={readOnly}
                onChange={(cost) => setAction({ cost })}
              />
            </Labeled>
            <Labeled label={t('action.traits')}>
              <TextInput
                value={action.traits}
                disabled={readOnly}
                onChange={(traits) => setAction({ traits })}
              />
            </Labeled>
            <Labeled label={t('action.page')}>
              <TextInput
                value={action.page}
                disabled={readOnly}
                onChange={(page) => setAction({ page })}
              />
            </Labeled>
            <Labeled
              label={t('action.effects')}
              className="pf-action__wide"
            >
              <TextArea
                value={action.effects}
                disabled={readOnly}
                onChange={(effects) => setAction({ effects })}
              />
            </Labeled>
          </div>
        );
      })}
    </Section>
  );
}

function Reactions({ section: { data, onChange, readOnly } }: { section: SectionProps }) {
  const t = useLocalize();
  return (
    <Section title={t('section.reactions')}>
      {data.reactions.map((reaction, index) => {
        const setReaction = (patch: Partial<Reaction>) =>
          onChange((sheet) => ({ ...sheet, reactions: patchAt(sheet.reactions, index, patch) }));
        return (
          <div
            key={index}
            className="pf-action"
          >
            <Labeled label={t('action.name')}>
              <TextInput
                value={reaction.name}
                disabled={readOnly}
                onChange={(name) => setReaction({ name })}
              />
            </Labeled>
            <Labeled label={t('action.cost')}>
              <Choice
                value={reaction.cost}
                options={['reaction', 'free']}
                name={(cost) => t(`action.cost.${cost}`)}
                label={t('action.cost')}
                disabled={readOnly}
                onChange={(cost) => setReaction({ cost })}
              />
            </Labeled>
            <Labeled label={t('action.traits')}>
              <TextInput
                value={reaction.traits}
                disabled={readOnly}
                onChange={(traits) => setReaction({ traits })}
              />
            </Labeled>
            <Labeled label={t('action.page')}>
              <TextInput
                value={reaction.page}
                disabled={readOnly}
                onChange={(page) => setReaction({ page })}
              />
            </Labeled>
            <Labeled
              label={t('action.trigger')}
              className="pf-action__wide"
            >
              <TextInput
                value={reaction.trigger}
                disabled={readOnly}
                onChange={(trigger) => setReaction({ trigger })}
              />
            </Labeled>
            <Labeled
              label={t('action.effects')}
              className="pf-action__wide"
            >
              <TextArea
                value={reaction.effects}
                disabled={readOnly}
                onChange={(effects) => setReaction({ effects })}
              />
            </Labeled>
          </div>
        );
      })}
    </Section>
  );
}

export function Notes({ section }: { section: SectionProps }) {
  const t = useLocalize();
  return (
    <article
      className="pf-page"
      aria-label={t('page.notes')}
    >
      <Section title={t('section.origin')}>
        <div className="pf-origin">
          {ORIGIN.map((name) => (
            <TextField
              key={name}
              section={section}
              name={name}
            />
          ))}
        </div>
        <TextField
          section={section}
          name="appearance"
          multiline
        />
      </Section>
      <Section title={t('section.personality')}>
        <div className="pf-split">
          <TextField
            section={section}
            name="attitude"
          />
          <TextField
            section={section}
            name="deity"
          />
          {PERSONALITY.map((name) => (
            <TextField
              key={name}
              section={section}
              name={name}
              multiline
            />
          ))}
        </div>
        <TextField
          section={section}
          name="catchphrases"
        />
      </Section>
      <Section title={t('section.campaign')}>
        <div className="pf-split">
          <TextField
            section={section}
            name="notes"
            multiline
          />
          <div className="pf-stack">
            {(['allies', 'enemies', 'organizations'] as const).map((name) => (
              <TextField
                key={name}
                section={section}
                name={name}
                multiline
              />
            ))}
          </div>
        </div>
      </Section>
      <div className="pf-split">
        <Actions section={section} />
        <Reactions section={section} />
      </div>
    </article>
  );
}
