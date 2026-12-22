import type { ReactNode } from 'react';
import {
  CheckBox,
  NumberInput,
  type SectionProps as SheetSectionProps,
  signed,
  TextArea,
  TextInput,
  useLocalize,
} from '@fumblevtt/sdk';

import { ATTRIBUTES, RANKS } from '../rules';
import type { AttributeKey, PathfinderSheetData } from '../schema';
import { Icon, type IconName } from './Icon';

export type SectionProps = SheetSectionProps<PathfinderSheetData>;

export type CheckRequest = { label: string; modifier: number };
/** With options, a dialog asks for a situational modifier and a DC first. */
export type StartCheck = (check: CheckRequest, withOptions: boolean) => void;

/** In edit mode the values open up as inputs; `editing` is never set for a read-only sheet. */
export type TabProps = SectionProps & { editing: boolean };

export function Section({
  title,
  action,
  className = '',
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`pf-section ${className}`}>
      <header className="pf-section__head">
        <h2>{title}</h2>
        {action}
      </header>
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

/** One of the sheet's own text fields, labelled `field.<name>`. Left out while empty and not edited. */
export function TextField({
  tab: { data, onChange, editing },
  name,
  multiline = false,
}: {
  tab: TabProps;
  name: TextKey;
  multiline?: boolean;
}) {
  const t = useLocalize();
  const value = data[name];
  const label = t(`field.${name}`);
  if (!editing) return value.trim() ? <Fact label={label}>{value}</Fact> : null;
  const Input = multiline ? TextArea : TextInput;
  return (
    <Labeled label={label}>
      <Input
        value={value}
        onChange={(next) => onChange((sheet) => ({ ...sheet, [name]: next }))}
      />
    </Labeled>
  );
}

export function TextFields({
  tab,
  names,
  multiline,
}: {
  tab: TabProps;
  names: readonly TextKey[];
  multiline?: boolean;
}) {
  return names.map((name) => (
    <TextField
      key={name}
      tab={tab}
      name={name}
      multiline={multiline}
    />
  ));
}

export const hasText = (data: PathfinderSheetData, names: readonly TextKey[]) =>
  names.some((name) => data[name].trim());

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="pf-fact">
      <span className="pf-label">{label}</span>
      <p>{children}</p>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="pf-empty">{children}</p>;
}

/** Joins what is filled in: "Elf · Ranger · Level 5". */
export const joined = (parts: readonly string[]) =>
  parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' · ');

type RankPickerProps = {
  name: string;
  rank: number;
  onChange: (rank: number) => void;
};

/** Clicking the current rank again takes it back by one. */
export function RankPicker({ name, rank, onChange }: RankPickerProps) {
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

export function RankName({ rank }: { rank: number }) {
  const t = useLocalize();
  return (
    <span
      className={`pf-rank-name ${rank > 1 ? 'pf-rank-name--high' : ''}`}
      data-rank={rank}
    >
      {t(`rank.${RANKS[rank - 1] ?? 'untrained'}`)}
    </span>
  );
}

export function CheckButton({
  check,
  startCheck,
  disabled,
  icon = true,
}: {
  check: CheckRequest;
  startCheck: StartCheck;
  disabled: boolean;
  icon?: boolean;
}) {
  const t = useLocalize();
  const title = t('roll.check', { label: check.label, modifier: signed(check.modifier) });
  return (
    <button
      type="button"
      className="pf-roll"
      disabled={disabled}
      aria-label={title}
      title={`${title}\n${t('roll.shift')}`}
      onClick={(event) => startCheck(check, event.shiftKey)}
    >
      {icon && <Icon name="d20" />}
      <b>{signed(check.modifier)}</b>
    </button>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  disabled,
  pressed,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      className="pf-icon-button"
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="pf-add"
      onClick={onClick}
    >
      <Icon name="plus" />
      {label}
    </button>
  );
}

/** A number changed one by one while playing. */
export function Stepper({
  label,
  value,
  max,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
  disabled: boolean;
}) {
  const t = useLocalize();
  return (
    <span
      className="pf-stepper"
      role="group"
      aria-label={label}
    >
      <IconButton
        icon="minus"
        label={t('stepper.less', { name: label })}
        disabled={disabled || value <= 0}
        onClick={() => onChange(value - 1)}
      />
      <b>{`${value} / ${max}`}</b>
      <IconButton
        icon="plus"
        label={t('stepper.more', { name: label })}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      />
    </span>
  );
}

export function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <Labeled label={label}>
      <NumberInput
        min={min}
        max={max}
        value={value}
        onChange={onChange}
      />
    </Labeled>
  );
}

export function ToggleField({
  label,
  hint,
  value,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className="pf-toggle"
      title={hint}
    >
      <CheckBox
        value={value}
        disabled={disabled}
        onChange={onChange}
      />
      {label}
    </label>
  );
}

export function AttributeSelect({
  value,
  label,
  onChange,
}: {
  value: AttributeKey;
  label: string;
  onChange: (value: AttributeKey) => void;
}) {
  const t = useLocalize();
  return (
    <Choice
      value={value}
      options={ATTRIBUTES}
      name={(key) => t(`attribute.short.${key}`)}
      label={label}
      onChange={onChange}
    />
  );
}

export function Choice<T extends string>({
  value,
  options,
  name,
  label,
  onChange,
}: {
  value: T;
  options: readonly T[];
  name: (option: T) => string;
  label: string;
  onChange: (value: T) => void;
}) {
  return (
    <select
      value={value}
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

/** Points shown as diamonds; clicking the last filled one empties it. */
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
