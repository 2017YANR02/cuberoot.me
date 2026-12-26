import type { Comp } from '@/lib/comp-search';

export type GeoComp = Comp & { latitude_degrees: number; longitude_degrees: number };

/** Exclude missing, non-finite, and (0, 0) Null Island sentinel coordinates (matches CompetitionList). */
export function filterValidGeoComps(comps: readonly Comp[]): GeoComp[] {
  return comps.filter((c): c is GeoComp =>
    c.latitude_degrees != null
    && c.longitude_degrees != null
    && Number.isFinite(c.latitude_degrees)
    && Number.isFinite(c.longitude_degrees)
    && !(c.latitude_degrees === 0 && c.longitude_degrees === 0),
  );
}
