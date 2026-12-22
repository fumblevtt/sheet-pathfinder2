import { NumberInput, patchAt, signed, TextInput, useLocalize } from '@fumblevtt/sdk';

import {
  attackPenalties,
  DAMAGE_TYPES,
  damageFormula,
  type DamageRollData,
  proficiency,
  strikeModifier,
  WEAPON_CATEGORIES,
} from '../rules';
import { BLANK, isBlank, type Strike, type StrikeList } from '../schema';
import {
  AddButton,
  AttributeSelect,
  CheckButton,
  Choice,
  Empty,
  IconButton,
  Labeled,
  Section,
  type StartCheck,
  type TabProps,
  ToggleField,
} from './fields';

export type RollDamage = (
  damage: { label: string; formula: string } & Omit<DamageRollData, 'kind'>,
) => void;

type Entry = { list: StrikeList; index: number; strike: Strike; name: string };

const LISTS = ['meleeStrikes', 'rangedStrikes'] as const satisfies readonly StrikeList[];

function StrikeRow({
  entry: { strike, name },
  tab: { data, readOnly },
  startCheck,
  rollDamage,
}: {
  entry: Entry;
  tab: TabProps;
  startCheck: StartCheck;
  rollDamage: RollDamage;
}) {
  const t = useLocalize();
  const modifier = strikeModifier(data, strike);
  const formula = damageFormula(strike.damage);
  const types = DAMAGE_TYPES.filter((type) => strike[type]);
  const damage = joinDamage(
    strike.damage,
    types.map((type) => t(`damage.short.${type}`)),
  );
  const roll = (critical: boolean) => {
    if (!formula) return;
    const label = t(critical ? 'roll.criticalDamage' : 'roll.damage', { name });
    rollDamage({ label, formula, critical, types });
  };
  return (
    <tr>
      <th scope="row">
        {name}
        {strike.notes.trim() && <small>{strike.notes}</small>}
      </th>
      {attackPenalties(strike.agile).map((penalty, attack) => (
        <td key={attack}>
          <CheckButton
            icon={attack === 0}
            check={{
              label: attack ? t('roll.attackNumber', { name, n: attack + 1 }) : name,
              modifier: modifier + penalty,
            }}
            startCheck={startCheck}
            disabled={readOnly}
          />
        </td>
      ))}
      <td className="pf-end">
        {formula ? (
          <span className="pf-row-end">
            <button
              type="button"
              className="pf-roll"
              disabled={readOnly}
              title={t('roll.damage', { name })}
              onClick={() => roll(false)}
            >
              <b>{damage}</b>
            </button>
            <button
              type="button"
              className="pf-button pf-button--small"
              disabled={readOnly}
              title={t('roll.criticalDamage', { name })}
              onClick={() => roll(true)}
            >
              {t('strike.critical')}
            </button>
          </span>
        ) : (
          damage
        )}
      </td>
    </tr>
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
        <b className="pf-number">{signed(strikeModifier(data, strike))}</b>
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

export function Strikes({
  tab,
  startCheck,
  rollDamage,
}: {
  tab: TabProps;
  startCheck: StartCheck;
  rollDamage: RollDamage;
}) {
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
      {!editing && entries.length > 0 && (
        <table className="pf-table pf-table--read pf-strikes">
          <thead>
            <tr>
              <th scope="col">{t('strike.weapon')}</th>
              {['1', '2', '3'].map((attack) => (
                <th
                  key={attack}
                  scope="col"
                >
                  {t(`strike.attack.${attack}`)}
                </th>
              ))}
              <th
                scope="col"
                className="pf-end"
              >
                {t('strike.damage')}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <StrikeRow
                key={keyOf(entry)}
                entry={entry}
                tab={tab}
                startCheck={startCheck}
                rollDamage={rollDamage}
              />
            ))}
          </tbody>
        </table>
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
