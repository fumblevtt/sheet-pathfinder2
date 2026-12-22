import { CheckBox, NumberInput, signed, TextInput, useLocalize } from '@fumblevtt/sdk';

import {
  ARMOR_CATEGORIES,
  armorClass,
  cappedDex,
  MAX_DYING,
  proficiency,
  recoveryDc,
  SAVE_KEYS,
  SAVES,
  statistic,
} from '../rules';
import type { PathfinderSheetData, SaveKey } from '../schema';
import {
  CheckButton,
  Choice,
  ItemBonus,
  Labeled,
  Part,
  Parts,
  Pips,
  RankPicker,
  Section,
  type SectionProps,
  type StartCheck,
  TextField,
} from './fields';

const SHIELD_NUMBERS = [
  ['hardness', 99],
  ['maxHp', 999],
  ['brokenThreshold', 999],
  ['hp', 999],
] as const;

function Armor({ data, onChange, readOnly }: SectionProps) {
  const t = useLocalize();
  const { armor, shield } = data;
  const setArmor = (patch: Partial<PathfinderSheetData['armor']>) =>
    onChange((sheet) => ({ ...sheet, armor: { ...sheet.armor, ...patch } }));
  const setShield = (patch: Partial<PathfinderSheetData['shield']>) =>
    onChange((sheet) => ({ ...sheet, shield: { ...sheet.shield, ...patch } }));
  const armorClassName = t('defense.armorClass');

  return (
    <>
      <div className="pf-armor">
        <div className="pf-armor__class">
          <span className="pf-label">{armorClassName}</span>
          <output
            className="pf-value pf-value--large"
            aria-label={armorClassName}
          >
            {armorClass(data)}
          </output>
          <span className="pf-parts">
            <Part
              value="10"
              label={t('part.base')}
            />
            <Part
              value={signed(cappedDex(data))}
              label={t('attribute.short.dex')}
            />
            <Part
              value={signed(proficiency(data.level, armor.ranks[armor.worn]))}
              label={t('part.proficiency')}
            />
            <ItemBonus
              name={armorClassName}
              value={armor.item}
              disabled={readOnly}
              onChange={(item) => setArmor({ item })}
            />
          </span>
        </div>
        <div className="pf-armor__worn">
          <Labeled label={t('defense.worn')}>
            <Choice
              value={armor.worn}
              options={ARMOR_CATEGORIES}
              name={(category) => t(`armor.${category}`)}
              label={t('defense.worn')}
              disabled={readOnly}
              onChange={(worn) => setArmor({ worn })}
            />
          </Labeled>
          <Labeled label={t('defense.dexCap')}>
            <TextInput
              value={armor.dexCap}
              placeholder="–"
              disabled={readOnly}
              onChange={(dexCap) => setArmor({ dexCap })}
            />
          </Labeled>
          <Labeled label={t('defense.checkPenalty')}>
            <NumberInput
              max={10}
              value={armor.checkPenalty}
              disabled={readOnly}
              onChange={(checkPenalty) => setArmor({ checkPenalty })}
            />
          </Labeled>
        </div>
      </div>
      <div className="pf-proficiencies">
        {ARMOR_CATEGORIES.map((category) => (
          <span key={category}>
            <span className="pf-label">{t(`armor.${category}`)}</span>
            <RankPicker
              name={t(`armor.${category}`)}
              rank={armor.ranks[category]}
              disabled={readOnly}
              onChange={(rank) =>
                onChange((sheet) => ({
                  ...sheet,
                  armor: { ...sheet.armor, ranks: { ...sheet.armor.ranks, [category]: rank } },
                }))
              }
            />
          </span>
        ))}
      </div>
      <div className="pf-shield">
        <Labeled label={t('shield.bonus')}>
          <NumberInput
            max={10}
            value={shield.bonus}
            disabled={readOnly}
            onChange={(bonus) => setShield({ bonus })}
          />
        </Labeled>
        {SHIELD_NUMBERS.map(([key, max]) => (
          <Labeled
            key={key}
            label={t(`shield.${key}`)}
          >
            <NumberInput
              max={max}
              value={shield[key]}
              disabled={readOnly}
              onChange={(value) => setShield({ [key]: value })}
            />
          </Labeled>
        ))}
        <label className="pf-toggle">
          <CheckBox
            value={shield.raised}
            disabled={readOnly}
            onChange={(raised) => setShield({ raised })}
          />
          {t('shield.raised')}
        </label>
      </div>
    </>
  );
}

function Save({
  save,
  section: { data, onChange, readOnly },
  startCheck,
}: {
  save: SaveKey;
  section: SectionProps;
  startCheck: StartCheck;
}) {
  const t = useLocalize();
  const name = t(`save.${save}`);
  const value = data.saves[save];
  const setSave = (patch: Partial<typeof value>) =>
    onChange((sheet) => ({
      ...sheet,
      saves: { ...sheet.saves, [save]: { ...sheet.saves[save], ...patch } },
    }));
  return (
    <div className="pf-save">
      <b>{name}</b>
      <CheckButton
        className="pf-value--large"
        check={{ label: name, modifier: statistic(data, SAVES[save], value) }}
        startCheck={startCheck}
        disabled={readOnly}
      />
      <RankPicker
        name={name}
        rank={value.rank}
        disabled={readOnly}
        onChange={(rank) => setSave({ rank })}
      />
      <Parts
        data={data}
        attribute={SAVES[save]}
        rank={value.rank}
      >
        <ItemBonus
          name={name}
          value={value.item}
          disabled={readOnly}
          onChange={(item) => setSave({ item })}
        />
      </Parts>
    </div>
  );
}

function HitPoints({ section, rollRecovery }: { section: SectionProps; rollRecovery: () => void }) {
  const t = useLocalize();
  const { data, onChange, readOnly } = section;
  const { hp } = data;
  const setHp = (patch: Partial<PathfinderSheetData['hp']>) =>
    onChange((sheet) => ({ ...sheet, hp: { ...sheet.hp, ...patch } }));
  return (
    <Section
      title={t('section.hitPoints')}
      className="pf-hp"
    >
      <div className="pf-hp__points">
        {(['current', 'max', 'temporary'] as const).map((key) => (
          <Labeled
            key={key}
            label={t(`hp.${key}`)}
          >
            <NumberInput
              className={key === 'temporary' ? undefined : 'pf-value pf-value--large'}
              max={999}
              value={hp[key]}
              disabled={readOnly}
              onChange={(value) => setHp({ [key]: value })}
            />
          </Labeled>
        ))}
      </div>
      <div className="pf-hp__dying">
        <span className="pf-label">{t('hp.dying')}</span>
        <Pips
          className="pf-pips--dying"
          name={t('hp.dying')}
          value={hp.dying}
          max={MAX_DYING}
          disabled={readOnly}
          onChange={(dying) => setHp({ dying })}
        />
        <button
          type="button"
          className="pf-button"
          disabled={readOnly || hp.dying === 0 || hp.dying === MAX_DYING}
          title={t('hp.recoveryHint')}
          onClick={rollRecovery}
        >
          {hp.dying === MAX_DYING
            ? t('hp.dead')
            : t('hp.recoveryButton', { dc: recoveryDc(hp.dying) })}
        </button>
        <label className="pf-toggle">
          {t('hp.wounded')}
          <NumberInput
            max={9}
            value={hp.wounded}
            disabled={readOnly}
            onChange={(wounded) => setHp({ wounded })}
          />
        </label>
      </div>
      <TextField
        section={section}
        name="resistances"
      />
      <TextField
        section={section}
        name="conditions"
        multiline
        className="pf-grow"
      />
    </Section>
  );
}

export function Defenses({
  section,
  startCheck,
  rollRecovery,
}: {
  section: SectionProps;
  startCheck: StartCheck;
  rollRecovery: () => void;
}) {
  const t = useLocalize();
  return (
    <div className="pf-defenses">
      <Section title={t('section.defenses')}>
        <div className="pf-split">
          <div className="pf-stack">
            <Armor {...section} />
          </div>
          <div className="pf-stack">
            <div className="pf-saves">
              {SAVE_KEYS.map((save) => (
                <Save
                  key={save}
                  save={save}
                  section={section}
                  startCheck={startCheck}
                />
              ))}
            </div>
            <TextField
              section={section}
              name="defenseNotes"
              multiline
              className="pf-grow"
            />
          </div>
        </div>
      </Section>
      <HitPoints
        section={section}
        rollRecovery={rollRecovery}
      />
    </div>
  );
}
