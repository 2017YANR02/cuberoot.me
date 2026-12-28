// Read just the launch preference in the route shell. Parsing and writing
// the actual layout, including recovery from invalid data, stays in SpacePage.
export const SPACE_KEY = 'cuberoot.space.v1';
export const SPACE_SESSION_KEY = 'cuberoot.space.session.v1';
export const SPACE_QUALITY_KEY = 'cuberoot.space.quality.v1';

export function opensInShanghai() {
  try {
    const saved = localStorage.getItem(SPACE_KEY);
    const layout = saved && JSON.parse(saved);
    return layout?.environment === 'shanghai' && layout.room !== 'company';
  } catch {
    return false;
  }
}
