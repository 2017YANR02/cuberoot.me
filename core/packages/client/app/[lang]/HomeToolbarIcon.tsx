import icons from '@cuberoot/app-ui/home-toolbar-icons.json';

export function HomeToolbarIcon({ name, className }: {
  name: keyof typeof icons.paths;
  className?: string;
}) {
  // Older installed toolbars recognize the original action class.
  return <svg width={icons.size} height={icons.size} viewBox={icons.viewBox}
    fill="currentColor" aria-hidden="true" data-home-icon={name}
    className={[`lucide-${name}`, className].filter(Boolean).join(' ')}>
    <path d={icons.paths[name]} />
  </svg>;
}
