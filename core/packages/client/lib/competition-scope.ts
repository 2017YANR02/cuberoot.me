import { CONTINENT_CODES, CONTINENT_NAMES, isContinentCode, expandCountrySelection } from '@cuberoot/shared/continent';
import { canonicalCountryNamesByIso2, countryToIso2 } from '@cuberoot/shared/country-flag';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import type { AssistantSource } from '@cuberoot/shared/site-assistant';
import { COUNTRY_TO_CONTINENT } from './country-continents';

type Count = NonNullable<NonNullable<AssistantSource['statistics']>['competitionCount']>;

// The catalog uses a half-open interval. The two pickers use inclusive bounds.
// Keep exact days for partial months instead of rounding to a different scope.
export function competitionViewQuery(count: Count) {
  if (!count.host || !isValidIsoDate(count.from) || !isValidIsoDate(count.before) || count.from >= count.before) return '';
  const continent = CONTINENT_CODES.find(code => '_'+CONTINENT_NAMES[code].en === count.host);
  const params = new URLSearchParams();
  if (continent) {
    params.set('country', continent);
    params.set('basis', 'wca');
  } else if (count.host !== 'world') {
    if (!/^[A-Z]{2}$/.test(count.host) || !canonicalCountryNamesByIso2()[count.host.toLowerCase()]) return '';
    params.set('country', count.host.toLowerCase());
  }
  const end = new Date(count.before + 'T00:00:00Z');
  end.setUTCDate(end.getUTCDate()-1);
  const last = end.toISOString().slice(0,10);
  params.set('from', count.from.endsWith('-01') ? count.from.slice(0,7) : count.from);
  params.set('to', count.before.endsWith('-01') ? last.slice(0,7) : last);
  return '&'+params.toString();
}

// WCA country IDs whose spelling is absent from the general flag dictionary.
const hostAliases: Record<string, string> = {
  'Guinea Bissau': 'GW', 'Sao Tome and Principe': 'ST',
  'Democratic People_s Republic of Korea': 'KP', 'Vatican City': 'VA',
  'Federated States of Micronesia': 'FM',
};

// WCA classifies several transcontinental hosts differently from the general
// country picker. Only opt in when reconstructing an official WCA query.
export function competitionCountries(tokens: string[], wca: boolean) {
  const result = new Set<string>();
  for (const token of tokens) {
    if (wca && isContinentCode(token)) {
      for (const [name, continent] of Object.entries(COUNTRY_TO_CONTINENT)) {
        if (continent !== CONTINENT_NAMES[token].en) continue;
        const iso = hostAliases[name] ?? countryToIso2(name);
        if (iso) result.add(iso.toUpperCase());
      }
    } else {
      for (const iso of expandCountrySelection([token])) result.add(iso.toUpperCase());
    }
  }
  return result;
}

export function competitionBound(value: string) {
  return /^(?:19|20)\d\d-(?:0[1-9]|1[0-2])$/.test(value) || isValidIsoDate(value) ? value : '';
}

export function competitionInRange(date: string, from: string, to: string) {
  return (!from || date.slice(0,from.length)>=from) && (!to || date.slice(0,to.length)<=to);
}
