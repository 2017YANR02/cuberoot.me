/** Form labels are localized independently of the single copy value the user edits. */
export function hasFormCopy(value: unknown): boolean {
  return typeof value === 'string' ? Boolean(value.trim()) : Array.isArray(value) && value.length > 0;
}

export function editableCopyKey<Key extends string>(record: Partial<Record<NoInfer<Key>, unknown>>, preferred: Key, other: Key): Key {
  return hasFormCopy(record[preferred]) || !hasFormCopy(record[other]) ? preferred : other;
}

/** Keep genuinely different older copies and update aliases of the edited value together. */
export function updatedCopyPair<Key extends string, Value>(
  record: Partial<Record<NoInfer<Key>, unknown>>,
  key: Key,
  other: Key,
  value: Value,
): Partial<Record<Key, Value>> {
  const updates: Partial<Record<Key, Value>> = {};
  updates[key] = value;
  if (!hasFormCopy(record[other]) || JSON.stringify(record[key]) === JSON.stringify(record[other])) updates[other] = value;
  return updates;
}
