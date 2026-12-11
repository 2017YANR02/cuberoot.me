import { validMilestoneSelection, type CompetitionMilestone } from '@cuberoot/shared/competition-notifications';
import { CONTINENT_TO_ISO2S, expandCountrySelection } from '@cuberoot/shared/continent';

const KEY = 'guest-competition-preferences';
export const guestCompetitionChange = 'guest-competition-change';
export interface GuestCompetitionSettings { enabled: boolean; regions: string[] | null; milestones?: CompetitionMilestone[] }

export function guestCompetitionSettings(): GuestCompetitionSettings {
  const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
  if (raw) {
    try {
      const value = JSON.parse(raw);
      if (typeof value.enabled === 'boolean' && (value.regions === null ||
        (Array.isArray(value.regions) && value.regions.every((r: unknown) => typeof r === 'string')))) return { ...value, milestones: validMilestoneSelection(value.milestones) ? value.milestones : ['comp_registration_open'] };
    } catch { /* Recover a damaged local preference. */ }
  }
  return { enabled: true, regions: null };
}

export function saveGuestCompetitionSettings(settings: GuestCompetitionSettings) {
  localStorage.setItem(KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event(guestCompetitionChange));
}

export function guestCountries(regions: string[] | null) {
  if (regions === null) return null;
  const tokens = regions.length ? regions : Object.values(CONTINENT_TO_ISO2S).flat().map(code => code.toLowerCase());
  return [...expandCountrySelection(tokens)].sort();
}
