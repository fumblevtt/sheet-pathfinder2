import { CheckBox, patchAt, RollButton, signed, TextInput, useLocalize } from '@fumblevtt/sdk';

import {
  attackPenalties,
  classDc,
  DAMAGE_TYPES,
  damageFormula,
  type DamageRollData,
  proficiency,
  strikeModifier,
  WEAPON_CATEGORIES,
} from '../rules';
import type { PathfinderSheetData, Strike, StrikeList } from '../schema';
import {
  AttributeSelect,
  CheckButton,
  Choice,
  ItemBonus,
  Labeled,
  Part,
  Parts,
  RankPicker,
  Section,
  type SectionProps,
  type StartCheck,
  TextField,
} from './fields';

export type RollDamage = (
  damage: { label: string; formula: string } & Omit<DamageRollData, 'kind'>,
) => void;

type StrikeProps = { section: SectionProps; startCheck: StartCheck; rollDamage: RollDamage };

function StrikeCard({
  list,
  index,
  strike,
  section: { data, onChange, readOnly },
  startCheck,
  rollDamage,
}: StrikeProps & { list: StrikeList; index: number; strike: Strike }) {
  const t = useLocalize();
  const fallback = t(`strike.default.${list}`, { n: index + 1 });
  const name = strike.name.trim() || fallback;
  const setStrike = (patch: Partial<Strike>) =>
    onChange((sheet) => ({ ...sheet, [list]: patchAt(sheet[list], index, patch) }));
  const modifier = strikeModifier(data, strike);
  const formula = damageFormula(strike.damage);
  const damage = (critical: boolean) => {
    if (!formula) return;
    rollDamage({
      label: t(critical ? 'roll.criticalDamage' : 'roll.damage', { name }),
      formula,
      critical,
      types: DAMAGE_TYPES.filter((type) => strike[type]),
    });
  };

  return (
    <li className="pf-strike">
      <div className="pf-strike__row">
        <Labeled
          label={t('strike.weapon')}
          className="pf-grow"
        >
          <TextInput
            value={strike.name}
            placeholder={fallback}
            disabled={readOnly}
            onChange={(value) => setStrike({ name: value })}
          />
        </Labeled>
        <span className="pf-strike__attacks">
          {attackPenalties(strike.agile).map((penalty, attack) => (
            <CheckButton
              key={attack}
              check={{
                label: attack ? t('roll.attackNumber', { name, n: attack + 1 }) : name,
                modifier: modifier + penalty,
              }}
              startCheck={startCheck}
              disabled={readOnly}
            />
          ))}
        </span>
      </div>
      <div className="pf-strike__row">
        <Choice
          value={strike.category}
          options={WEAPON_CATEGORIES}
          name={(category) => t(`weapon.${category}`)}
          label={t('strike.category', { name })}
          disabled={readOnly}
          onChange={(category) => setStrike({ category })}
        />
        <span className="pf-parts">
          <span className="pf-part">
            <AttributeSelect
              value={strike.attribute}
              label={t('strike.attribute', { name })}
              disabled={readOnly}
              onChange={(attribute) => setStrike({ attribute })}
            />
            <small>{signed(data.attributes[strike.attribute].modifier)}</small>
          </span>
          <Part
            value={signed(proficiency(data.level, data.weaponRanks[strike.category]))}
            label={t('part.proficiency')}
          />
          <ItemBonus
            name={name}
            value={strike.item}
            disabled={readOnly}
            onChange={(item) => setStrike({ item })}
          />
        </span>
        <label
          className="pf-toggle"
          title={t('strike.agileHint')}
        >
          <CheckBox
            value={strike.agile}
            disabled={readOnly}
            onChange={(agile) => setStrike({ agile })}
          />
          {t('strike.agile')}
        </label>
      </div>
      <div className="pf-strike__row">
        <Labeled
          label={t('strike.damage')}
          className="pf-grow"
        >
          <TextInput
            value={strike.damage}
            placeholder="1d8+4"
            disabled={readOnly}
            onChange={(value) => setStrike({ damage: value })}
          />
        </Labeled>
        <span className="pf-strike__types">
          {DAMAGE_TYPES.map((type) => (
            <label
              key={type}
              title={t(`damage.${type}`)}
            >
              <CheckBox
                value={strike[type]}
                disabled={readOnly}
                label={t(`damage.${type}`)}
                onChange={(value) => setStrike({ [type]: value })}
              />
              <span aria-hidden="true">{t(`damage.short.${type}`)}</span>
            </label>
          ))}
        </span>
        <RollButton
          className="pf-roll"
          label={t('roll.damage', { name })}
          disabled={readOnly || !formula}
          onClick={() => damage(false)}
        />
        <button
          type="button"
          className="pf-button"
          disabled={readOnly || !formula}
          title={t('roll.criticalDamage', { name })}
          onClick={() => damage(true)}
        >
          {t('strike.critical')}
        </button>
      </div>
      <Labeled label={t('strike.notes')}>
        <TextInput
          value={strike.notes}
          disabled={readOnly}
          onChange={(notes) => setStrike({ notes })}
        />
      </Labeled>
    </li>
  );
}

export function Strikes(props: StrikeProps) {
  const t = useLocalize();
  const { data } = props.section;
  return (
    <Section title={t('section.strikes')}>
      {(['meleeStrikes', 'rangedStrikes'] as const).map((list) => (
        <div key={list}>
          <h3>{t(`strike.${list}`)}</h3>
          <ul className="pf-strikes">
            {data[list].map((strike, index) => (
              <StrikeCard
                key={index}
                {...props}
                list={list}
                index={index}
                strike={strike}
              />
            ))}
          </ul>
        </div>
      ))}
    </Section>
  );
}

export function WeaponProficiencies({ section }: { section: SectionProps }) {
  const t = useLocalize();
  const { data, onChange, readOnly } = section;
  return (
    <Section title={t('section.weaponProficiencies')}>
      <div className="pf-proficiencies">
        {WEAPON_CATEGORIES.map((category) => (
          <span key={category}>
            <span className="pf-label">{t(`weapon.${category}`)}</span>
            <RankPicker
              name={t(`weapon.${category}`)}
              rank={data.weaponRanks[category]}
              disabled={readOnly}
              onChange={(rank) =>
                onChange((sheet) => ({
                  ...sheet,
                  weaponRanks: { ...sheet.weaponRanks, [category]: rank },
                }))
              }
            />
          </span>
        ))}
      </div>
      <div className="pf-split">
        <TextField
          section={section}
          name="otherWeapons"
        />
        <TextField
          section={section}
          name="criticalSpecializations"
        />
      </div>
    </Section>
  );
}

export function ClassDc({ section: { data, onChange, readOnly } }: { section: SectionProps }) {
  const t = useLocalize();
  const name = t('section.classDc');
  const setClassDc = (patch: Partial<PathfinderSheetData['classDc']>) =>
    onChange((sheet) => ({ ...sheet, classDc: { ...sheet.classDc, ...patch } }));
  return (
    <Section title={name}>
      <div className="pf-dc">
        <output
          className="pf-value pf-value--large"
          aria-label={name}
        >
          {classDc(data)}
        </output>
        <RankPicker
          name={name}
          rank={data.classDc.rank}
          disabled={readOnly}
          onChange={(rank) => setClassDc({ rank })}
        />
        <Parts
          data={data}
          attribute={data.classDc.attribute}
          rank={data.classDc.rank}
        >
          <ItemBonus
            name={name}
            value={data.classDc.item}
            disabled={readOnly}
            onChange={(item) => setClassDc({ item })}
          />
        </Parts>
        <Labeled label={t('classDc.attribute')}>
          <AttributeSelect
            value={data.classDc.attribute}
            label={t('classDc.attribute')}
            disabled={readOnly}
            onChange={(attribute) => setClassDc({ attribute })}
          />
        </Labeled>
      </div>
    </Section>
  );
}
