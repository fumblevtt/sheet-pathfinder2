import { NumberInput, TextInput, useLocalize } from '@fumblevtt/sdk';

import { ARMOR_CATEGORIES, MAX_DYING } from '../../rules';
import type { PathfinderSheetData } from '../../schema';
import { armorClass, classDc, perception } from '../../statistics';
import { type CheckRow, CheckTable } from '../CheckTable';
import { AttributeSelect, Choice, Labeled, NumberField, Section, type TabProps } from '../fields';

export function EncounterForm({ tab }: { tab: TabProps }) {
  const t = useLocalize();
  const { data, onChange } = tab;
  const { hp, armor, shield } = data;
  const setHp = (patch: Partial<PathfinderSheetData['hp']>) =>
    onChange((sheet) => ({ ...sheet, hp: { ...sheet.hp, ...patch } }));
  const setShield = (patch: Partial<PathfinderSheetData['shield']>) =>
    onChange((sheet) => ({ ...sheet, shield: { ...sheet.shield, ...patch } }));
  const setArmor = (patch: Partial<PathfinderSheetData['armor']>) =>
    onChange((sheet) => ({ ...sheet, armor: { ...sheet.armor, ...patch } }));
  const rows: CheckRow[] = [
    {
      key: 'perception',
      name: t('section.perception'),
      attribute: 'wis',
      proficiency: data.perception,
      kind: 'check',
      breakdown: perception(data),
      onChange: (patch) =>
        onChange((sheet) => ({ ...sheet, perception: { ...sheet.perception, ...patch } })),
    },
    {
      key: 'classDc',
      name: t('section.classDc'),
      attribute: data.classDc.attribute,
      proficiency: data.classDc,
      kind: 'dc',
      breakdown: classDc(data),
      onChange: (patch) =>
        onChange((sheet) => ({ ...sheet, classDc: { ...sheet.classDc, ...patch } })),
    },
  ];
  return (
    <div className="pf-columns">
      <Section title={t('section.hitPoints')}>
        <div className="pf-form">
          {(
            [
              ['current', 999],
              ['max', 999],
              ['temporary', 999],
              ['dying', MAX_DYING],
              ['wounded', 9],
            ] as const
          ).map(([key, max]) => (
            <NumberField
              key={key}
              label={t(`hp.${key}`)}
              max={max}
              value={hp[key]}
              onChange={(value) => setHp({ [key]: value })}
            />
          ))}
          <NumberField
            label={t('movement.speedFeet')}
            max={999}
            value={data.speed}
            onChange={(speed) => onChange((sheet) => ({ ...sheet, speed }))}
          />
        </div>
        <CheckTable
          rows={rows}
          tab={tab}
          compact
        />
        <div className="pf-form">
          <Labeled label={t('classDc.attribute')}>
            <AttributeSelect
              value={data.classDc.attribute}
              label={t('classDc.attribute')}
              onChange={(attribute) =>
                onChange((sheet) => ({ ...sheet, classDc: { ...sheet.classDc, attribute } }))
              }
            />
          </Labeled>
        </div>
      </Section>
      <Section
        title={t('defense.armorClass')}
        action={<b className="pf-number">{armorClass(data).total}</b>}
      >
        <div className="pf-form">
          <Labeled label={t('defense.worn')}>
            <Choice
              value={armor.worn}
              options={ARMOR_CATEGORIES}
              name={(category) => t(`armor.${category}`)}
              label={t('defense.worn')}
              onChange={(worn) => setArmor({ worn })}
            />
          </Labeled>
          <Labeled label={t('column.itemBonus')}>
            <NumberInput
              min={-20}
              max={20}
              value={armor.item}
              onChange={(item) => setArmor({ item })}
            />
          </Labeled>
          <Labeled label={t('defense.dexCap')}>
            <TextInput
              value={armor.dexCap}
              placeholder="–"
              onChange={(dexCap) => setArmor({ dexCap })}
            />
          </Labeled>
          <NumberField
            label={t('defense.checkPenalty')}
            max={10}
            value={armor.checkPenalty}
            onChange={(checkPenalty) => setArmor({ checkPenalty })}
          />
        </div>
      </Section>
      <Section title={t('section.shield')}>
        <div className="pf-form">
          {(
            [
              ['bonus', 10],
              ['hardness', 99],
              ['maxHp', 999],
              ['brokenThreshold', 999],
              ['hp', 999],
            ] as const
          ).map(([key, max]) => (
            <NumberField
              key={key}
              label={t(`shield.${key}`)}
              max={max}
              value={shield[key]}
              onChange={(value) => setShield({ [key]: value })}
            />
          ))}
        </div>
      </Section>
    </div>
  );
}
