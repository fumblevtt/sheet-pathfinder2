import { type ReactNode, useState } from 'react';
import {
  CheckBox,
  NumberInput,
  type SectionProps as SheetSectionProps,
  signed,
  TextArea,
  TextInput,
  useLocalize,
} from '@fumblevtt/sdk';

import type { Breakdown } from '../breakdown';
import { type ActionCost, ATTRIBUTES, type DamageRollData, RANKS } from '../rules';
import type { AttributeKey, PathfinderSheetData } from '../schema';
import { Icon, type IconName } from './Icon';

export type SectionProps = SheetSectionProps<PathfinderSheetData>;

export type CheckRequest = {
  label: string;
  breakdown: Breakdown;
  /** For attacks: the modifier after this many others in the same turn. */
  attack?: (earlier: number) => Breakdown;
  /** Applied once the roll was made. */
  after?: (sheet: PathfinderSheetData) => PathfinderSheetData;
};

export type DamageRequest = { label: string; formula: string } & Omit<DamageRollData, 'kind'>;

/** What the sheet does while playing. */
export type Play = {
  check: (check: CheckRequest) => void;
  /** Asks for a situational modifier and a DC first, and shows the breakdown. */
  options: (check: CheckRequest) => void;
  explain: (label: string, breakdown: Breakdown) => void;
  damage: (damage: DamageRequest) => void;
  recovery: () => void;
  /** A roll is on its way; a second attack would miss its penalty. */
  rolling: boolean;
};

/** In edit mode the values open up as inputs; `editing` is never set for a read-only sheet. */
export type TabProps = SectionProps & { editing: boolean; play: Play };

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

const trendOf = ({ change }: Breakdown) => (change > 0 ? 'up' : change < 0 ? 'down' : undefined);

/** Rolls at a click; the dots beside it open the breakdown and the options. */
export function CheckButton({
  check,
  tab: { play, readOnly },
}: {
  check: CheckRequest;
  tab: TabProps;
}) {
  const t = useLocalize();
  const { label, breakdown } = check;
  const title = t('roll.check', { label, modifier: signed(breakdown.total) });
  return (
    <span className="pf-roll">
      <button
        type="button"
        disabled={readOnly || play.rolling}
        aria-label={title}
        title={title}
        data-trend={trendOf(breakdown)}
        onClick={(event) => (event.shiftKey ? play.options(check) : play.check(check))}
      >
        <Icon name="d20" />
        <b>{signed(breakdown.total)}</b>
      </button>
      <button
        type="button"
        aria-label={t('roll.options', { label })}
        title={t('roll.options', { label })}
        onClick={() => play.options(check)}
      >
        <Icon name="more" />
      </button>
    </span>
  );
}

/** A calculated number that is not rolled; a click shows how it comes about. */
export function ValueButton({
  label,
  breakdown,
  play,
  children,
}: {
  label: string;
  breakdown: Breakdown;
  play: Play;
  children?: ReactNode;
}) {
  const t = useLocalize();
  return (
    <button
      type="button"
      className="pf-value"
      title={t('value.explain', { label })}
      data-trend={trendOf(breakdown)}
      onClick={() => play.explain(label, breakdown)}
    >
      {children ?? <b>{breakdown.total}</b>}
    </button>
  );
}

export function DamageButton({
  damage,
  children,
  tab: { play, readOnly },
  minor = false,
}: {
  damage: DamageRequest;
  children: ReactNode;
  tab: TabProps;
  minor?: boolean;
}) {
  return (
    <button
      type="button"
      className="pf-button pf-damage"
      disabled={readOnly}
      title={damage.label}
      onClick={() => play.damage(damage)}
    >
      {!minor && <Icon name="dice" />}
      {children}
    </button>
  );
}

const DIAMONDS = { '1': 1, '2': 2, '3': 3 } as const;

/** One small diamond per action; reactions and free actions in words. */
export function Cost({ cost }: { cost: ActionCost }) {
  const t = useLocalize();
  const name = t(`action.cost.${cost}`);
  if (cost === 'free' || cost === 'reaction') return <span className="pf-cost">{name}</span>;
  return (
    <span
      className="pf-cost"
      role="img"
      aria-label={name}
      title={name}
    >
      {Array.from({ length: DIAMONDS[cost] }, (_, index) => (
        <i key={index} />
      ))}
    </span>
  );
}

/** A row that opens its details in place. */
export function Entry({
  name,
  meta,
  controls,
  muted = false,
  children,
}: {
  name: string;
  meta?: ReactNode;
  controls?: ReactNode;
  muted?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`pf-entry ${muted ? 'pf-entry--muted' : ''}`}>
      <div className="pf-entry__row">
        <button
          type="button"
          className="pf-entry__name"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon name="chevron" />
          <b>{name}</b>
          {meta}
        </button>
        {controls}
      </div>
      {open && <div className="pf-entry__detail">{children}</div>}
    </li>
  );
}

export function PinButton({
  name,
  pinned,
  onChange,
}: {
  name: string;
  pinned: boolean;
  onChange: (pinned: boolean) => void;
}) {
  const t = useLocalize();
  return (
    <IconButton
      icon="pin"
      label={t(pinned ? 'pin.remove' : 'pin.add', { name })}
      pressed={pinned}
      onClick={() => onChange(!pinned)}
    />
  );
}

/** A few options side by side, one of them chosen. */
export function Segments<T extends string>({
  label,
  options,
  value,
  name,
  onChange,
  disabled,
}: {
  label: string;
  options: readonly T[];
  value: T;
  name: (option: T) => string;
  onChange: (option: T) => void;
  disabled?: boolean;
}) {
  return (
    <span
      className="pf-segments"
      role="group"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          disabled={disabled}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {name(option)}
        </button>
      ))}
    </span>
  );
}

export function SearchField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      type="search"
      className="pf-search"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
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

/** Points shown as diamonds; clicking the last filled one empties it. None left shows as depleted. */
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
      data-empty={value === 0}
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
