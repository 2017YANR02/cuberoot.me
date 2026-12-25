// Read just the launch preference in the route shell. Parsing and writing
// the actual layout, including recovery from invalid data, stays in SpacePage.
export const SPACE_KEY = 'cuberoot.space.v1';

export function opensInShanghai() {
  try {
    const saved = localStorage.getItem(SPACE_KEY);
    return !!saved && JSON.parse(saved)?.environment === 'shanghai';
  } catch {
    return false;
  }
}
