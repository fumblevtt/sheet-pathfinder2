import { useLocalize } from '@fumblevtt/sdk';

import { spellRefs } from '../../casting';
import { ActionRow } from '../ActionRow';
import { useActions } from '../actions';
import { CheckButton, Empty, PinButton, Section, type TabProps } from '../fields';
import { useSkills } from '../skills';
import { SpellRow } from '../SpellRow';

/** What the player wants at hand in a fight, from the actions, spells and skills tabs. */
export function Pinned({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, readOnly } = tab;
  const actions = useActions(data).filter(({ pinned }) => pinned);
  const spells = spellRefs(data).filter(({ row }) => row.pinned);
  const skills = useSkills(tab).filter(({ pin }) => pin?.pinned);
  const isEmpty = actions.length + spells.length + skills.length === 0;
  return (
    <Section title={t('section.pinned')}>
      {isEmpty && <Empty>{t('pin.empty')}</Empty>}
      <ul className="pf-entries">
        {actions.map((entry) => (
          <ActionRow
            key={entry.id}
            entry={entry}
            tab={tab}
          />
        ))}
        {spells.map((spell) => (
          <SpellRow
            key={`${spell.list}:${spell.index}`}
            spell={spell}
            tab={tab}
          />
        ))}
        {skills.map(({ key, name, breakdown, pin }) => (
          <li
            key={key}
            className="pf-entry"
          >
            <div className="pf-entry__row">
              <b className="pf-entry__name">{name}</b>
              <CheckButton
                check={{ label: name, breakdown }}
                tab={tab}
              />
              {pin && !readOnly && (
                <PinButton
                  name={name}
                  pinned={pin.pinned}
                  onChange={pin.onChange}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
