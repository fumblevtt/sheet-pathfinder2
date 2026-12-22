import type { ReactNode } from 'react';
import {
  NumberInput,
  type SectionProps as SheetSectionProps,
  signed,
  TextArea,
  TextInput,
  useLocalize,
} from '@fumblevtt/sdk';

import { ATTRIBUTES, proficiency, RANKS } from '../rules';
import type { AttributeKey, PathfinderSheetData } from '../schema';

export type SectionProps = SheetSectionProps<PathfinderSheetData>;

export type CheckRequest = { label: string; modifier: number };
/** With options, a dialog asks for a situational modifier and a DC first. */
export type StartCheck = (check: CheckRequest, withOptions: boolean) => void;

export function Section({
  title,
  className = '',
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`pf-section ${className}`}>
      <h2 className="pf-section__title">{title}</h2>
      {children}
    </section>
  );
}

export function Labeled({
  label,
  className = '',
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`pf-labeled ${className}`}>
      <span className="pf-label">{label}</span>
      {children}
    </label>
  );
}

type TextKey = {
  [K in keyof PathfinderSheetData]: string extends PathfinderSheetData[K] ? K : never;
}[keyof PathfinderSheetData];

/** One of the sheet's own text fields, labelled `field.<name>`. */
export function TextField({
  section: { data, onChange, readOnly },
  name,
  multiline = false,
  className,
}: {
  section: SectionProps;
  name: TextKey;
  multiline?: boolean;
  className?: string;
}) {
  const t = useLocalize();
  const Input = multiline ? TextArea : TextInput;
  return (
    <Labeled
      label={t(`field.${name}`)}
      className={className}
    >
      <Input
        value={data[name]}
        disabled={readOnly}
        onChange={(value) => onChange((sheet) => ({ ...sheet, [name]: value }))}
      />
    </Labeled>
  );
}

type RankPickerProps = {
  name: string;
  rank: number;
  onChange: (rank: number) => void;
  disabled: boolean;
};

/** Clicking the current rank again takes it back by one. */
export function RankPicker({ name, rank, onChange, disabled }: RankPickerProps) {
  const t = useLocalize();
  return (
    <span
      className="pf-ranks"
      role="group"
      aria-label={t('rank.label', { name })}
    >
      {RANKS.map((key, index) => {
        const value = index + 1;
        return (
          <button
            key={key}
            type="button"
            className="pf-rank"
            disabled={disabled}
            aria-pressed={rank >= value}
            aria-label={t(`rank.${key}`)}
            title={t(`rank.${key}`)}
            onClick={() => onChange(rank === value ? value - 1 : value)}
          >
            {t(`rank.short.${key}`)}
          </button>
        );
      })}
    </span>
  );
}

export function CheckButton({
  check,
  startCheck,
  disabled,
  className = '',
}: {
  check: CheckRequest;
  startCheck: StartCheck;
  disabled: boolean;
  className?: string;
}) {
  const t = useLocalize();
  const title = t('roll.check', { label: check.label, modifier: signed(check.modifier) });
  return (
    <button
      type="button"
      className={`pf-value pf-value--roll ${className}`}
      disabled={disabled}
      aria-label={title}
      title={`${title}\n${t('roll.shift')}`}
      onClick={(event) => startCheck(check, event.shiftKey)}
    >
      {signed(check.modifier)}
    </button>
  );
}

export function ItemBonus({
  name,
  value,
  onChange,
  disabled,
}: {
  name: string;
  value: number;
  onChange: (value: number) => void;
  disabled: boolean;
}) {
  const t = useLocalize();
  return (
    <span className="pf-part">
      <NumberInput
        min={-20}
        max={20}
        value={value}
        disabled={disabled}
        label={t('part.itemLabel', { name })}
        onChange={onChange}
      />
      <small>{t('part.item')}</small>
    </span>
  );
}

export function Part({ value, label }: { value: string; label: string }) {
  return (
    <span className="pf-part">
      <b>{value}</b>
      <small>{label}</small>
    </span>
  );
}

/** What a value is made of: attribute, proficiency and item bonus, as the printed sheet shows it. */
export function Parts({
  data,
  attribute,
  rank,
  children,
}: {
  data: PathfinderSheetData;
  attribute: AttributeKey;
  rank: number;
  children?: ReactNode;
}) {
  const t = useLocalize();
  return (
    <span className="pf-parts">
      <Part
        value={signed(data.attributes[attribute].modifier)}
        label={t(`attribute.short.${attribute}`)}
      />
      <Part
        value={signed(proficiency(data.level, rank))}
        label={t('part.proficiency')}
      />
      {children}
    </span>
  );
}

export function AttributeSelect({
  value,
  label,
  onChange,
  disabled,
}: {
  value: AttributeKey;
  label: string;
  onChange: (value: AttributeKey) => void;
  disabled: boolean;
}) {
  const t = useLocalize();
  return (
    <Choice
      value={value}
      options={ATTRIBUTES}
      name={(key) => t(`attribute.short.${key}`)}
      label={label}
      onChange={onChange}
      disabled={disabled}
    />
  );
}

export function Choice<T extends string>({
  value,
  options,
  name,
  label,
  onChange,
  disabled,
}: {
  value: T;
  options: readonly T[];
  name: (option: T) => string;
  label: string;
  onChange: (value: T) => void;
  disabled: boolean;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      aria-label={label}
      onChange={(event) => {
        const chosen = options.find((option) => option === event.currentTarget.value);
        if (chosen !== undefined) onChange(chosen);
      }}
    >
      {options.map((option) => (
        <option
          key={option}
          value={option}
        >
          {name(option)}
        </option>
      ))}
    </select>
  );
}

/** Points shown as circles; clicking the last filled one empties it. */
export function Pips({
  name,
  value,
  max,
  onChange,
  disabled,
  className = '',
}: {
  name: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
  disabled: boolean;
  className?: string;
}) {
  return (
    <span
      className={`pf-pips ${className}`}
      role="group"
      aria-label={name}
    >
      {Array.from({ length: max }, (_, index) => (
        <button
          key={index}
          type="button"
          className="pf-pip"
          disabled={disabled}
          aria-label={`${name} ${index + 1}`}
          aria-pressed={index < value}
          onClick={() => onChange(value === index + 1 ? index : index + 1)}
        />
      ))}
    </span>
  );
}
