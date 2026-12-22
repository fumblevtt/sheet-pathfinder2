import { type KeyboardEvent, type ReactNode, useId, useRef } from 'react';

/** `action` sits beside the tabs. The panel is the active tab's content. */
export function Tabs<T extends string>({
  label,
  tabs,
  active,
  name,
  onChange,
  action,
  children,
}: {
  label: string;
  tabs: readonly T[];
  active: T;
  name: (tab: T) => string;
  onChange: (tab: T) => void;
  action: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent) => {
    const at = tabs.indexOf(active);
    const target = {
      ArrowRight: (at + 1) % tabs.length,
      ArrowLeft: (at - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    const next = target === undefined ? undefined : tabs[target];
    if (target === undefined || next === undefined) return;
    event.preventDefault();
    onChange(next);
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[target]?.focus();
  };
  return (
    <>
      <div className="pf-tabs">
        <div
          ref={list}
          className="pf-tabs__list"
          role="tablist"
          aria-label={label}
          onKeyDown={onKeyDown}
        >
          {tabs.map((tab) => (
            <button
              key={tab}
              id={`${id}-${tab}`}
              type="button"
              role="tab"
              aria-selected={tab === active}
              aria-controls={`${id}-panel`}
              tabIndex={tab === active ? 0 : -1}
              onClick={() => onChange(tab)}
            >
              {name(tab)}
            </button>
          ))}
        </div>
        {action}
      </div>
      <div
        id={`${id}-panel`}
        className="pf-panel"
        role="tabpanel"
        aria-labelledby={`${id}-${active}`}
      >
        {children}
      </div>
    </>
  );
}
