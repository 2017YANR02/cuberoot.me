import { validMilestoneSelection, type CompetitionMilestone } from '@cuberoot/shared/competition-notifications';
import { CONTINENT_TO_ISO2S, expandCountrySelection } from '@cuberoot/shared/continent';

const KEY = 'guest-competition-preferences';
export const guestCompetitionChange = 'guest-competition-change';
export interface GuestCompetitionSettings { enabled: boolean; regions: string[] | null; milestones?: CompetitionMilestone[] }

// The settings screen and the native push controller must observe the same
// choice, including when the WebView cannot persist a change.
let unsaved: GuestCompetitionSettings | null = null;
export let guestCompetitionRevision = 0;

export function guestCompetitionSettings(): { settings: GuestCompetitionSettings | null; pending: boolean } {
  if (unsaved) return { settings: unsaved, pending: true };
  let raw: string | null;
  try {
    raw = typeof window === 'undefined' ? null : window.localStorage.getItem(KEY);
  } catch {
    // A blocked read is not permission to enable notifications by default.
    return { settings: null, pending: false };
  }
  if (raw === null) return { settings: { enabled: true, regions: null }, pending: false };
  try {
    const value = JSON.parse(raw);
    if (typeof value.enabled === 'boolean' && (value.regions === null ||
      (Array.isArray(value.regions) && value.regions.every((r: unknown) => typeof r === 'string')))) {
      return { settings: {
        enabled: value.enabled, regions: value.regions,
        milestones: validMilestoneSelection(value.milestones) ? value.milestones : ['comp_registration_open'],
      }, pending: false };
    }
  } catch { /* Allow replacing damaged preferences without enabling push. */ }
  return { settings: { enabled: false, regions: null }, pending: false };
}

export function saveGuestCompetitionSettings(settings: GuestCompetitionSettings) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(settings));
    unsaved = null;
  } catch {
    unsaved = settings;
  }
  guestCompetitionRevision++;
  window.dispatchEvent(new Event(guestCompetitionChange));
  return { settings, pending: unsaved !== null };
}

export function guestCountries(regions: string[] | null) {
  if (regions === null) return null;
  const tokens = regions.length ? regions : Object.values(CONTINENT_TO_ISO2S).flat().map(code => code.toLowerCase());
  return [...expandCountrySelection(tokens)].sort();
}
