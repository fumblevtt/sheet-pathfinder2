import {
  formulaConstant,
  NumberInput,
  patchAt,
  signed,
  TextInput,
  useLocalize,
} from '@fumblevtt/sdk';

import { attackCount, DAMAGE_TYPES, damageFormula, proficiency, WEAPON_CATEGORIES } from '../rules';
import { BLANK, isBlank, type Strike, type StrikeList } from '../schema';
import { damageChange, strikeAttack } from '../statistics';
import { earlierAttacks } from '../turn';
import {
  AddButton,
  AttributeSelect,
  CheckButton,
  Choice,
  DamageButton,
  Empty,
  IconButton,
  Labeled,
  Section,
  type TabProps,
  ToggleField,
} from './fields';

type Entry = { list: StrikeList; index: number; strike: Strike; name: string };

const LISTS = ['meleeStrikes', 'rangedStrikes'] as const satisfies readonly StrikeList[];

function StrikeRow({ entry: { list, strike, name }, tab }: { entry: Entry; tab: TabProps }) {
  const t = useLocalize();
  const { data } = tab;
  const earlier = attackCount(earlierAttacks(data));
  const at = (attacks: number) => strikeAttack(data, strike, attacks);
  const change = damageChange(data, strike, list).total;
  const written = damageFormula(strike.damage);
  const formula = written && `${written}${formulaConstant(change)}`;
  const types = DAMAGE_TYPES.filter((type) => strike[type]);
  const damageText = joinDamage(
    formula ?? strike.damage,
    types.map((type) => t(`damage.short.${type}`)),
  );
  return (
    <li className="pf-strike">
      <div className="pf-strike__name">
        <b>{name}</b>
        {strike.notes.trim() && <small>{strike.notes}</small>}
      </div>
      <div className="pf-strike__attack">
        <CheckButton
          check={{
            label: earlier ? t('roll.attackNumber', { name, n: earlier + 1 }) : name,
            breakdown: at(earlier),
            attack: at,
          }}
          tab={tab}
        />
        <small title={t('strike.penalties')}>
          {[0, 1, 2].map((attacks) => (
            <span
              key={attacks}
              data-current={attacks === earlier}
            >
              {signed(at(attacks).total)}
            </span>
          ))}
        </small>
      </div>
      <div
        className="pf-strike__damage"
        data-trend={change < 0 ? 'down' : change > 0 ? 'up' : undefined}
      >
        {formula ? (
          <>
            <DamageButton
              tab={tab}
              damage={{ label: t('roll.damage', { name }), formula, critical: false, types }}
            >
              {damageText}
            </DamageButton>
            <DamageButton
              minor
              tab={tab}
              damage={{ label: t('roll.criticalDamage', { name }), formula, critical: true, types }}
            >
              {t('strike.critical')}
            </DamageButton>
          </>
        ) : (
          damageText
        )}
      </div>
    </li>
  );
}

const joinDamage = (damage: string, types: readonly string[]) =>
  `${damage.trim()} ${types.join('/')}`.trim();

function StrikeForm({
  entry: { list, index, strike, name },
  tab: { data, onChange },
}: {
  entry: Entry;
  tab: TabProps;
}) {
  const t = useLocalize();
  const setStrike = (patch: Partial<Strike>) =>
    onChange((sheet) => ({ ...sheet, [list]: patchAt(sheet[list], index, patch) }));
  return (
    <li className="pf-card">
      <div className="pf-card__row">
        <Labeled
          label={t(`strike.${list}`)}
          className="pf-grow"
        >
          <TextInput
            value={strike.name}
            onChange={(value) => setStrike({ name: value })}
          />
        </Labeled>
        <b className="pf-number">{signed(strikeAttack(data, strike).total)}</b>
        <IconButton
          icon="close"
          label={t('list.remove', { name })}
          onClick={() =>
            onChange((sheet) => ({
              ...sheet,
              [list]: sheet[list].filter((_, at) => at !== index),
            }))
          }
        />
      </div>
      <div className="pf-form">
        <Labeled label={t('strike.category')}>
          <Choice
            value={strike.category}
            options={WEAPON_CATEGORIES}
            name={(category) =>
              `${t(`weapon.${category}`)} (${signed(proficiency(data.level, data.weaponRanks[category]))})`
            }
            label={t('strike.category')}
            onChange={(category) => setStrike({ category })}
          />
        </Labeled>
        <Labeled label={t('column.attribute')}>
          <AttributeSelect
            value={strike.attribute}
            label={t('column.attribute')}
            onChange={(attribute) => setStrike({ attribute })}
          />
        </Labeled>
        <Labeled label={t('column.itemBonus')}>
          <NumberInput
            min={-20}
            max={20}
            value={strike.item}
            onChange={(item) => setStrike({ item })}
          />
        </Labeled>
        <Labeled label={t('strike.damage')}>
          <TextInput
            value={strike.damage}
            placeholder="1d8+4"
            onChange={(damage) => setStrike({ damage })}
          />
        </Labeled>
      </div>
      <div className="pf-card__row">
        {DAMAGE_TYPES.map((type) => (
          <ToggleField
            key={type}
            label={t(`damage.${type}`)}
            value={strike[type]}
            onChange={(value) => setStrike({ [type]: value })}
          />
        ))}
        <ToggleField
          label={t('strike.agile')}
          hint={t('strike.agileHint')}
          value={strike.agile}
          onChange={(agile) => setStrike({ agile })}
        />
      </div>
      <Labeled label={t('strike.notes')}>
        <TextInput
          value={strike.notes}
          onChange={(notes) => setStrike({ notes })}
        />
      </Labeled>
    </li>
  );
}

export function Strikes({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  const entries: Entry[] = LISTS.flatMap((list) =>
    data[list]
      .map((strike, index) => ({
        list,
        index,
        strike,
        name: strike.name.trim() || t(`strike.default.${list}`, { n: index + 1 }),
      }))
      .filter(({ strike }) => editing || !isBlank(strike, BLANK[list])),
  );
  const keyOf = ({ list, index }: Entry) => `${list}:${index}`;

  return (
    <Section title={t('section.strikes')}>
      {entries.length === 0 && <Empty>{t('strike.empty')}</Empty>}
      {!editing && (
        <ul className="pf-strikes">
          {entries.map((entry) => (
            <StrikeRow
              key={keyOf(entry)}
              entry={entry}
              tab={tab}
            />
          ))}
        </ul>
      )}
      {editing && (
        <>
          <ul className="pf-cards">
            {entries.map((entry) => (
              <StrikeForm
                key={keyOf(entry)}
                entry={entry}
                tab={tab}
              />
            ))}
          </ul>
          <div className="pf-card__row">
            {LISTS.map((list) => (
              <AddButton
                key={list}
                label={t(`strike.add.${list}`)}
                onClick={() =>
                  onChange((sheet) => ({ ...sheet, [list]: [...sheet[list], BLANK[list]] }))
                }
              />
            ))}
          </div>
        </>
      )}
    </Section>
  );
}
