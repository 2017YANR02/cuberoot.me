/** The directory APIs accept at most 100 IDs. Stop queuing pages on navigation
 * or failure and preserve response order for the editable directories. */
export async function loadRelationBatches<T>(
  ids: string[], load: (batch: string[]) => Promise<T>, cancelled: () => boolean,
): Promise<T[]> {
  const groups: T[] = [];
  for (let start = 0; start < ids.length && !cancelled(); start += 200) {
    const requests = [load(ids.slice(start, start + 100))];
    if (start + 100 < ids.length) requests.push(load(ids.slice(start + 100, start + 200)));
    groups.push(...await Promise.all(requests));
  }
  return groups;
}
