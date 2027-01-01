import './keycap.css';

export function Keycap({ children }: { children: string | number }) {
  return <kbd className="shortcut-keycap">{children}</kbd>;
}
