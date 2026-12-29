import type { RecognizeButton } from './recognize-sets';

function seededOrder(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** A stable, compact answer set with the correct shape included. */
export function recognitionChoices(
  allButtons: readonly RecognizeButton[],
  currentName: string,
  count = 6,
  related?: (name: string) => boolean,
): RecognizeButton[] {
  const correct = allButtons.find((button) => button.value === currentName);
  if (!correct || allButtons.length <= count) return [...allButtons];

  const ranked = allButtons
    .filter((button) => button.value !== currentName)
    .map((button) => ({ button, order: seededOrder(`${currentName}\u0000${button.value}`) }))
    .sort((a, b) => a.order - b.order || a.button.value.localeCompare(b.button.value))
    .map(({ button }) => button);
  const near = related ? ranked.filter(button => related(button.value)).slice(0, count - 1) : [];
  const candidates = [...near, ...ranked.filter(button => !near.includes(button))].slice(0, count - 1);

  return [correct, ...candidates]
    .map((button) => ({ button, order: seededOrder(`${currentName}\u0001${button.value}`) }))
    .sort((a, b) => a.order - b.order || a.button.value.localeCompare(b.button.value))
    .map(({ button }) => button);
}
