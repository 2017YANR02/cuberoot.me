import { pinyin } from 'pinyin-pro';
import { query, type QueryRunner } from '../db/connection.js';
import { buildWcaPersonNameFilter, MAIN_NAME_SQL } from './wca_name_filter.js';

const compactName = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const compactSql = (value: string) => `LOWER(REGEXP_REPLACE(${value}, '[^a-zA-Z]', '', 'g'))`;
// Cheap superset filter before applying the full name regex to ~300k people.
// Either surname order is a rotation of the same compact name. Checking the
// doubled query keeps continuous pinyin ("mazhiyuan") searchable too.
const COARSE_NAME_SQL = `TRANSLATE(LOWER(SPLIT_PART(name, '(', 1)), ' -.’' || CHR(39) || CHR(9) || CHR(10) || CHR(13), '')`;
// WCA usually stores Chinese names as "Givenname Surname (本地名)".
// Compare both orders, ignoring spaces/case/tones, without rewriting the
// official name or trusting a model-generated transliteration/identity.
const PINYIN_NAME_SQL = `${compactSql(MAIN_NAME_SQL)} = ? OR ${compactSql(`REGEXP_REPLACE(${MAIN_NAME_SQL}, '^(.*)\\s+(\\S+)$', '\\2\\1')`)} = ?`;

/** Same imported public people and name matching used by the site's WCA pages. */
export async function findAssistantPeople(search: string, run: QueryRunner = query) {
  const input = search.trim();
  if (!input) return [];
  const filter = buildWcaPersonNameFilter(input, 'any');
  const exact = buildWcaPersonNameFilter(input, 'exact');
  const phonetic = compactName(pinyin(input, { toneType: 'none', surname: 'head', nonZh: 'consecutive' }));
  const phoneticSql = phonetic ? `(CASE WHEN LENGTH(${COARSE_NAME_SQL}) = ? AND POSITION(${COARSE_NAME_SQL} IN ?) > 0 THEN (${PINYIN_NAME_SQL}) ELSE FALSE END)` : 'FALSE';
  const phoneticParams = phonetic ? [phonetic.length, phonetic + phonetic, phonetic, phonetic] : [];
  const rows = await run<{ wcaId: string; name: string; country: string; matchRank: number }>(
    `SELECT wca_id AS "wcaId", name, country_id AS country,
       CASE WHEN wca_id = ? THEN 0 WHEN ${exact.sql} THEN 1
         WHEN ${phoneticSql} THEN 2 ELSE 3 END AS "matchRank"
     FROM wca_persons
     WHERE wca_id = ? OR (${filter.sql}) OR ${phoneticSql}
     ORDER BY "matchRank", name, wca_id LIMIT 10`,
    [input.toUpperCase(), ...exact.params, ...phoneticParams, input.toUpperCase(), ...filter.params, ...phoneticParams],
  );
  // Keep every equally strong match: homophones are candidates, not proof that
  // two records describe the same person. Exact names outrank phonetic matches.
  return rows.filter(row => row.matchRank === rows[0].matchRank).map(({ matchRank, ...person }) => ({
    ...person, match: (['id', 'exact', 'pinyin', 'partial'] as const)[matchRank],
  }));
}

// The same public export powers the site's competitor picker. Unlike its
// substring suggestions, identity resolution must retain every exact namesake.
export const publishedPeopleUrl='https://static.cuberoot.me/stats/persons_search.json.gz';
type ExactMatches=Awaited<ReturnType<typeof findAssistantPeople>>;
// Cached identities belong to a particular downloaded snapshot. Replacing the
// snapshot invalidates the name cache, including previously ambiguous names.
const exactNameCaches=new WeakMap<unknown[],Map<string,ExactMatches>>();
export function exactPublishedPeople(rows:unknown,input:string) {
  if (!Array.isArray(rows)) return [];
  const query=input.trim().normalize('NFC').toLowerCase();
  let cache=exactNameCaches.get(rows);
  if (!cache) { cache=new Map(); exactNameCaches.set(rows,cache); }
  const known=cache.get(query);
  if (known) return known.map(person=>({...person}));
  const matches:ExactMatches=[];
  for (const row of rows) {
    if (!Array.isArray(row) || typeof row[1]!=='string') continue;
    const [wcaId,name,country]=row;
    const lower=name.toLowerCase().normalize('NFC');
    if (lower!==query && !(lower.includes('(') && lower.split(/[()]/u).some(part=>part.trim()===query))) continue;
    if (/^\d{4}[A-Z]{4}\d{2}$/.test(wcaId) && typeof country==='string') {
      matches.push({wcaId,name,country:country.toUpperCase(),match:'exact'});
      if (matches.length===10) break;
    }
  }
  if (cache.size>=128) cache.delete(cache.keys().next().value!);
  cache.set(query,matches);
  return matches.map(person=>({...person}));
}

/** A public lookup when the local people mirror is unavailable. Keep exact
 * written names ahead of transliteration, and never resolve a partial hit. */
export async function findPublicAssistantPeople(input:string,read:(url:string)=>Promise<any>):ReturnType<typeof findAssistantPeople> {
  const search=async (q:string,match:'exact'|'pinyin')=>{
    const data=await read('https://www.worldcubeassociation.org/api/v0/search/persons?q='+encodeURIComponent(q));
    if (!Array.isArray(data?.result)) throw new Error('Invalid public person search');
    return data.result.filter((row:{name?:string;wca_id?:string})=>typeof row.name==='string' && /^\d{4}[A-Z]{4}\d{2}$/.test(row.wca_id ?? '')
      && row.name.split(/[()]/u).some(part=>part.trim().toLowerCase()===q.toLowerCase()))
      .map((row:{wca_id:string;name:string;country_iso2:string})=>({wcaId:row.wca_id,name:row.name,country:row.country_iso2,match}));
  };
  const exact=await search(input,'exact');
  if (exact.length || !/^[\p{Script=Han}]{2,4}$/u.test(input)) return exact;
  const [surname,...given]=pinyin(input,{surname:'head',toneType:'none',type:'array'});
  return search(given.join('')+' '+surname,'pinyin');
}

/** Cached index hits avoid a WCA search. On a cold download allow a second
 * exact-name source to make progress, without promoting a phonetic match. */
export async function resolveWinName(index:()=>ReturnType<typeof findAssistantPeople>,
    publicSearch:()=>ReturnType<typeof findAssistantPeople>, localSearch:()=>ReturnType<typeof findAssistantPeople>) {
  const published=index();
  let timer:ReturnType<typeof setTimeout>|undefined;
  const early=await Promise.race([published,new Promise<undefined>(resolve=>{timer=setTimeout(()=>resolve(undefined),300);})])
    .finally(()=>clearTimeout(timer));
  if (early?.length) return early;
  const official=publicSearch();
  const exact=async(pending:ReturnType<typeof findAssistantPeople>)=>{
    const rows=await pending;
    if (!rows.length || !rows.every(r=>r.match==='exact')) throw Error('No exact written name');
    return rows;
  };
  try { return await Promise.any([exact(published),exact(official)]); }
  catch {
    const local=await localSearch();
    return local.length ? local : official;
  }
}
