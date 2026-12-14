/** Never return a partial catalog: callers may only publish after the last page. */
export async function fetchCompetitionPages(
  fetchPage: (page: number) => Promise<unknown>,
  perPage = 100,
  maxPages = 20,
): Promise<Record<string, unknown>[]> {
  const rows = new Map<string, Record<string, unknown>>();
  for (let page = 1; page <= maxPages; page += 1) {
    const batch = await fetchPage(page);
    if (!Array.isArray(batch)) throw new Error(`WCA competition page ${page} failed; catalog not replaced`);
    const before = rows.size;
    for (const row of batch) {
      if (!row || typeof row.id !== 'string' || !row.id
        || typeof row.start_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.start_date)
        || typeof row.end_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.end_date)) {
        throw new Error(`Invalid competition on WCA page ${page}; catalog not replaced`);
      }
      rows.set(row.id, row);
    }
    if (batch.length > 0 && rows.size === before) {
      throw new Error(`WCA competition page ${page} repeated; catalog not replaced`);
    }
    if (batch.length < perPage) {
      if (!rows.size) throw new Error('Empty WCA catalog; catalog not replaced');
      return [...rows.values()];
    }
  }
  throw new Error(`WCA catalog exceeded ${maxPages} pages; catalog not replaced`);
}

interface VenueFields {
  venue_address?: string;
  venue_details?: string;
}

interface VenueIdentity {
  id: string;
  city?: string;
  country?: string;
  start_date?: string;
  end_date?: string;
  latitude_degrees: number;
  longitude_degrees: number;
}

/** Reuse the public detail already read for deadlines. Never publish the whole WCA response. */
export function applyCatalogVenue(comp: VenueIdentity & VenueFields, data?: Record<string, unknown>): void {
  if (!data) return;
  delete comp.venue_address;
  delete comp.venue_details;
  if (data.id !== comp.id || data.cancelled_at !== null || data.city !== comp.city
    || data.country_iso2 !== comp.country || data.start_date !== comp.start_date || data.end_date !== comp.end_date
    || Number(data.latitude_degrees) !== comp.latitude_degrees || Number(data.longitude_degrees) !== comp.longitude_degrees) return;
  for (const key of ['venue_address', 'venue_details'] as const) {
    const value = data[key];
    if (typeof value === 'string' && value.trim() && value.length <= 512) comp[key] = value;
  }
}

/** A catalog-only refresh changes official fields but retains existing enrichment. */
export function retainCatalogDetails<T extends VenueIdentity & VenueFields & { elevation?: number }>(fresh: T[], previous: T[]): T[] {
  const byId = new Map(previous.map((comp) => [comp.id, comp]));
  return fresh.map((comp) => {
    const old = byId.get(comp.id);
    const merged = { ...old, ...comp };
    if (old && (old.latitude_degrees !== comp.latitude_degrees
      || old.longitude_degrees !== comp.longitude_degrees)) delete merged.elevation;
    if (old && (old.latitude_degrees !== comp.latitude_degrees || old.longitude_degrees !== comp.longitude_degrees
      || old.start_date !== comp.start_date || old.end_date !== comp.end_date
      || old.city !== comp.city || old.country !== comp.country)) {
      delete merged.venue_address;
      delete merged.venue_details;
    }
    return merged;
  });
}

/** Absence is not cancellation. Retire only after explicit cancellation or history handoff. */
export function mergeSavedCatalog<T extends {
  id: string; latitude_degrees: number; longitude_degrees: number; elevation?: number;
  start_date: string; end_date: string;
}>(fresh: T[], previous: T[], archived: Set<string>, cancelled: Set<string>, today: string): T[] {
  const seen = new Set(fresh.map((comp) => comp.id));
  return [
    ...retainCatalogDetails(fresh, previous),
    ...previous.filter((comp) => !seen.has(comp.id)),
  ].filter((comp) => !cancelled.has(comp.id)
    && !(comp.end_date < today && archived.has(comp.id)))
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.id.localeCompare(b.id));
}
