import { useState } from 'react';
import { patchAt, TextArea, TextInput, useLocalize, wholeNumber } from '@fumblevtt/sdk';

import {
  castable,
  innateUses,
  restoreSpells,
  SPELL_LISTS,
  type SpellRef,
  spellRefs,
} from '../../casting';
import { automaticSpellRank, MAX_FOCUS_POINTS, MAX_SPELL_RANK } from '../../rules';
import { BLANK, isBlank, type PathfinderSheetData, type Spell, type SpellList } from '../../schema';
import { spellAttack, spellDc } from '../../statistics';
import { earlierAttacks } from '../../turn';
import { type CheckRow, CheckTable } from '../CheckTable';
import {
  AddButton,
  AttributeSelect,
  CheckButton,
  Choice,
  Empty,
  IconButton,
  joined,
  Labeled,
  NumberField,
  Pips,
  SearchField,
  Section,
  Segments,
  type TabProps,
  ValueButton,
} from '../fields';
import { costColumn, nameColumn, rankColumn, RowTable } from '../RowTable';
import { setSpell, SpellRow } from '../SpellRow';

const TRADITIONS = ['', 'arcane', 'divine', 'occult', 'primal'] as const;
const CASTING = ['', 'prepared', 'spontaneous'] as const;

function Spellcasting({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing, play } = tab;
  const { spellcasting } = data;
  const setSpellcasting = (patch: Partial<PathfinderSheetData['spellcasting']>) =>
    onChange((sheet) => ({ ...sheet, spellcasting: { ...sheet.spellcasting, ...patch } }));
  const row = (key: 'attack' | 'dc', rankKey: 'attackRank' | 'dcRank') => ({
    key,
    name: t(`spell.${key}`),
    attribute: spellcasting.attribute,
    proficiency: { rank: spellcasting[rankKey], item: 0 },
    onChange: ({ rank }: { rank?: number }) => {
      if (rank !== undefined) setSpellcasting({ [rankKey]: rank });
    },
  });
  const rows: CheckRow[] = [
    {
      ...row('attack', 'attackRank'),
      kind: 'check',
      breakdown: spellAttack(data, earlierAttacks(data)),
    },
    { ...row('dc', 'dcRank'), kind: 'dc', breakdown: spellDc(data) },
  ];
  return (
    <Section title={t('section.spellStatistics')}>
      {editing ? (
        <>
          <div className="pf-form">
            <Labeled label={t('spell.tradition')}>
              <Choice
                value={data.tradition}
                options={TRADITIONS}
                name={(tradition) => (tradition ? t(`tradition.${tradition}`) : '–')}
                label={t('spell.tradition')}
                onChange={(tradition) => onChange((sheet) => ({ ...sheet, tradition }))}
              />
            </Labeled>
            <Labeled label={t('spell.casting')}>
              <Choice
                value={data.casting}
                options={CASTING}
                name={(casting) => (casting ? t(`casting.${casting}`) : '–')}
                label={t('spell.casting')}
                onChange={(casting) => onChange((sheet) => ({ ...sheet, casting }))}
              />
            </Labeled>
            <Labeled label={t('classDc.attribute')}>
              <AttributeSelect
                value={spellcasting.attribute}
                label={t('classDc.attribute')}
                onChange={(attribute) => setSpellcasting({ attribute })}
              />
            </Labeled>
          </div>
          <CheckTable
            rows={rows}
            tab={tab}
            withItem={false}
          />
        </>
      ) : (
        <div className="pf-turn">
          <p className="pf-muted">
            {joined([
              data.tradition && t(`tradition.${data.tradition}`),
              data.casting && t(`casting.${data.casting}`),
              t('spell.automaticRank', { rank: automaticSpellRank(data.level) }),
            ])}
          </p>

          <span className="pf-inline">
            {t('spell.attack')}
            <CheckButton
              check={{
                label: t('spell.attack'),
                breakdown: spellAttack(data, earlierAttacks(data)),
                attack: (earlier) => spellAttack(data, earlier),
              }}
              tab={tab}
            />
          </span>
          <span className="pf-inline">
            {t('spell.dc')}
            <ValueButton
              label={t('spell.dc')}
              breakdown={spellDc(data)}
              play={play}
            />
          </span>
        </div>
      )}
    </Section>
  );
}

function SlotsForm({ tab: { data, onChange } }: { tab: TabProps }) {
  const t = useLocalize();
  const { focus } = data;
  return (
    <Section title={t('section.spellSlots')}>
      <div className="pf-slots">
        {data.spellSlots.map(({ perDay }, index) => (
          <NumberField
            key={index}
            label={t('spell.rankNumber', { rank: index + 1 })}
            max={20}
            value={perDay}
            onChange={(value) =>
              onChange((sheet) => ({
                ...sheet,
                spellSlots: patchAt(sheet.spellSlots, index, { perDay: value, left: value }),
              }))
            }
          />
        ))}
        <NumberField
          label={t('spell.focusPool')}
          max={MAX_FOCUS_POINTS}
          value={focus.max}
          onChange={(max) => onChange((sheet) => ({ ...sheet, focus: { max, current: max } }))}
        />
        <NumberField
          label={t('spell.cantripsPerDay')}
          max={20}
          value={data.cantripsPerDay}
          onChange={(cantripsPerDay) => onChange((sheet) => ({ ...sheet, cantripsPerDay }))}
        />
      </div>
    </Section>
  );
}

const DEFENSES = [
  '',
  'attack',
  'fortitude',
  'reflex',
  'will',
] as const satisfies readonly Spell['defense'][];

function SpellForm({ spell, tab: { onChange } }: { spell: SpellRef; tab: TabProps }) {
  const t = useLocalize();
  const { row, list, index } = spell;
  const set = (patch: Partial<SpellRef['row']>) =>
    onChange((sheet) => setSpell(sheet, spell, patch));
  return (
    <li className="pf-card">
      <div className="pf-card__row">
        <Labeled
          label={t('column.name')}
          className="pf-grow"
        >
          <TextInput
            value={row.name}
            onChange={(name) => set({ name })}
          />
        </Labeled>
        <IconButton
          icon="close"
          label={t('list.remove', { name: row.name || t('action.unnamed') })}
          onClick={() =>
            onChange((sheet) => ({ ...sheet, [list]: sheet[list].filter((_, at) => at !== index) }))
          }
        />
      </div>
      <div className="pf-form">
        {spell.list === 'spells' && (
          <Labeled label={t('column.rank')}>
            <TextInput
              value={spell.row.rank}
              onChange={(rank) => set({ rank })}
            />
          </Labeled>
        )}
        {spell.list === 'innateSpells' && (
          <Labeled label={t('column.frequency')}>
            <TextInput
              value={spell.row.frequency}
              placeholder={t('spell.frequencyExample')}
              onChange={(frequency) => set({ frequency })}
            />
          </Labeled>
        )}
        <Labeled label={t('column.actions')}>
          <TextInput
            value={row.actions}
            placeholder="2"
            onChange={(actions) => set({ actions })}
          />
        </Labeled>
        <Labeled label={t('spell.defense')}>
          <Choice
            value={row.defense}
            options={DEFENSES}
            name={(defense) =>
              defense === '' ? '–' : defense === 'attack' ? t('spell.attack') : t(`save.${defense}`)
            }
            label={t('spell.defense')}
            onChange={(defense) => set({ defense })}
          />
        </Labeled>
        <Labeled label={t('strike.damage')}>
          <TextInput
            value={row.damage}
            placeholder="2d6"
            onChange={(damage) => set({ damage })}
          />
        </Labeled>
      </div>
      <Labeled label={t('action.effects')}>
        <TextArea
          value={row.effects}
          onChange={(effects) => set({ effects })}
        />
      </Labeled>
    </li>
  );
}

function SpellForms({ list, tab }: { list: SpellList; tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange } = tab;
  return (
    <Section title={t(`section.${list}`)}>
      <ul className="pf-cards">
        {spellRefs(data)
          .filter((spell) => spell.list === list)
          .map((spell) => (
            <SpellForm
              key={spell.index}
              spell={spell}
              tab={tab}
            />
          ))}
      </ul>
      <AddButton
        label={t('list.add', { title: t(`section.${list}`) })}
        onClick={() => onChange((sheet) => ({ ...sheet, [list]: [...sheet[list], BLANK[list]] }))}
      />
    </Section>
  );
}

/** "3" is spell rank 3, "0" a spell whose rank is not filled in. */
type Group = 'cantrips' | 'focusSpells' | 'innateSpells' | `${number}`;

const groupOf = (spell: SpellRef): Group =>
  spell.list === 'spells' ? `${wholeNumber(spell.row.rank, 0, MAX_SPELL_RANK)}` : spell.list;

const byName = (a: SpellRef, b: SpellRef) => a.row.name.localeCompare(b.row.name);

/** The groups the character has spells, slots or points for. */
function groupsOf(data: PathfinderSheetData, spells: readonly SpellRef[]): Group[] {
  const used = new Set(spells.map(groupOf));
  const ranks = Array.from({ length: MAX_SPELL_RANK + 1 }, (_, rank) => rank);
  return [
    ...(used.has('cantrips') ? (['cantrips'] as const) : []),
    ...(used.has('focusSpells') || data.focus.max > 0 ? (['focusSpells'] as const) : []),
    ...ranks.flatMap((rank) =>
      used.has(`${rank}`) || (data.spellSlots[rank - 1]?.perDay ?? 0) > 0
        ? [`${rank}` as const]
        : [],
    ),
    ...(used.has('innateSpells') ? (['innateSpells'] as const) : []),
  ];
}

function GroupResource({ group, tab }: { group: Group; tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, readOnly } = tab;
  if (group === 'focusSpells') {
    return (
      <Pips
        name={t('spell.focusPoints')}
        value={data.focus.current}
        max={data.focus.max}
        disabled={readOnly}
        onChange={(current) =>
          onChange((sheet) => ({ ...sheet, focus: { ...sheet.focus, current } }))
        }
      />
    );
  }
  const index = Number(group) - 1;
  const slot = data.spellSlots[index];
  if (!slot) {
    return group === 'cantrips' && data.cantripsPerDay > 0 ? (
      <span className="pf-muted">{t('spell.cantripCount', { count: data.cantripsPerDay })}</span>
    ) : null;
  }
  return (
    <Pips
      name={t('spell.rankNumber', { rank: group })}
      value={slot.left}
      max={slot.perDay}
      disabled={readOnly}
      onChange={(left) =>
        onChange((sheet) => ({ ...sheet, spellSlots: patchAt(sheet.spellSlots, index, { left }) }))
      }
    />
  );
}

/** Every spell under the slots or points it is cast from. */
function Spellbook({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Group | 'all' | 'ready'>('all');
  const { data, onChange, readOnly } = tab;
  const spells = spellRefs(data).filter(({ list, row }) => !isBlank(row, BLANK[list]));
  const groups = groupsOf(data, spells);
  const search = query.trim().toLowerCase();
  const name = (group: Group) =>
    group === '0'
      ? t('spell.blocked.noRank')
      : Number(group) > 0
        ? t('spell.rankNumber', { rank: group })
        : t(`section.${group}`);
  const shown = groups
    .filter((group) => filter === 'all' || filter === 'ready' || group === filter)
    .map((group) => ({
      group,
      spells: spells
        .filter(
          (spell) =>
            groupOf(spell) === group &&
            spell.row.name.toLowerCase().includes(search) &&
            (filter !== 'ready' || 'ranks' in castable(data, spell)),
        )
        .toSorted(byName),
    }))
    .filter((entry) => entry.spells.length > 0 || (search === '' && filter !== 'ready'));
  const isRested =
    data.focus.current === data.focus.max &&
    data.spellSlots.every(({ left, perDay }) => left === perDay) &&
    data.spells.every(({ expended }) => !expended) &&
    data.innateSpells.every(({ used, frequency }) => used === 0 || innateUses(frequency) === null);
  return (
    <>
      <div className="pf-toolbar">
        <SearchField
          label={t('spell.search')}
          value={query}
          onChange={setQuery}
        />
        <Segments
          label={t('spell.filter')}
          options={['all', 'ready', ...groups]}
          value={filter}
          name={(option) =>
            option === 'all' || option === 'ready' ? t(`spell.filter.${option}`) : name(option)
          }
          onChange={setFilter}
        />
        <button
          type="button"
          className="pf-button"
          disabled={readOnly || isRested}
          title={t('spell.refreshHint')}
          onClick={() => onChange(restoreSpells)}
        >
          {t('spell.refresh')}
        </button>
      </div>
      {shown.length === 0 && (
        <Empty>{t(spells.length === 0 ? 'spell.empty' : 'search.empty')}</Empty>
      )}
      <div className="pf-groups">
        {shown.map((entry) => (
          <Section
            key={entry.group}
            title={name(entry.group)}
            action={
              <GroupResource
                group={entry.group}
                tab={tab}
              />
            }
          >
            {entry.spells.length === 0 && <Empty>{t('list.empty')}</Empty>}
            <ul className="pf-entries">
              {entry.spells.map((spell) => (
                <SpellRow
                  key={`${spell.list}:${spell.index}`}
                  spell={spell}
                  tab={tab}
                />
              ))}
            </ul>
          </Section>
        ))}
      </div>
    </>
  );
}

export function Spells({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  const rituals = (editing || data.rituals.length > 0) && (
    <Section title={t('section.rituals')}>
      <RowTable
        title={t('section.rituals')}
        rows={data.rituals}
        blank={BLANK.rituals}
        tab={tab}
        columns={[nameColumn, rankColumn, costColumn]}
        onChange={(update) => onChange((sheet) => ({ ...sheet, rituals: update(sheet.rituals) }))}
      />
    </Section>
  );
  if (!editing) {
    return (
      <>
        <Spellcasting tab={tab} />
        <Spellbook tab={tab} />
        {rituals}
      </>
    );
  }
  return (
    <div className="pf-columns pf-columns--even">
      <Spellcasting tab={tab} />
      <SlotsForm tab={tab} />
      {SPELL_LISTS.map((list) => (
        <SpellForms
          key={list}
          list={list}
          tab={tab}
        />
      ))}
      {rituals}
    </div>
  );
}
