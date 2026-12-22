import { useLocalize } from '@fumblevtt/sdk';

import { ARMOR_CATEGORIES, WEAPON_CATEGORIES } from '../../rules';
import { RankName, RankPicker, type TabProps, TextFields } from '../fields';

const WEAPON_TEXTS = ['otherWeapons', 'criticalSpecializations'] as const;

export function Proficiencies({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange, editing } = tab;
  const ranks = [
    ...WEAPON_CATEGORIES.map((key) => ({
      key,
      name: t(`weapon.${key}`),
      rank: data.weaponRanks[key],
      onChange: (rank: number) =>
        onChange((sheet) => ({ ...sheet, weaponRanks: { ...sheet.weaponRanks, [key]: rank } })),
    })),
    ...ARMOR_CATEGORIES.map((key) => ({
      key,
      name: t(`armor.${key}`),
      rank: data.armor.ranks[key],
      onChange: (rank: number) =>
        onChange((sheet) => ({
          ...sheet,
          armor: { ...sheet.armor, ranks: { ...sheet.armor.ranks, [key]: rank } },
        })),
    })),
  ];
  return (
    <details
      className="pf-details"
      open={editing}
    >
      <summary>{t('section.proficiencies')}</summary>
      <ul className="pf-ranks-grid">
        {ranks.map(({ key, name, rank, onChange: setRank }) => (
          <li key={key}>
            <span>{name}</span>
            {editing ? (
              <RankPicker
                name={name}
                rank={rank}
                onChange={setRank}
              />
            ) : (
              <RankName rank={rank} />
            )}
          </li>
        ))}
      </ul>
      <div className="pf-form">
        <TextFields
          tab={tab}
          names={WEAPON_TEXTS}
        />
      </div>
    </details>
  );
}
