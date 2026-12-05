interface Props<T extends string> {
  items: readonly { value: T; label: string; disabled?: boolean }[];
  active: T;
  onChange: (value: T) => void;
}

export function ProfileTabs<T extends string>({ items, active, onChange }: Props<T>) {
  return <div className="wp-tabs-bar">{items.map(({ value, label, disabled }) =>
    <button type="button" key={value} className={`wp-tab-btn ${active === value ? 'is-active' : ''} ${disabled ? 'wp-tab-btn--empty' : ''}`}
      aria-pressed={active === value} disabled={disabled} onClick={() => onChange(value)}>{label}</button>,
  )}</div>;
}
