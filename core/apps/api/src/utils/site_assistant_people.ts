import { RANK_EVENTS } from './person_page.js';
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
  const id = input.toUpperCase();
  if (/^\d{4}[A-Z]{4}\d{2}$/.test(id)) {
    const rows = await run<{wcaId:string; name:string; country:string; worldRank:number | null}>(
      `SELECT p.wca_id AS "wcaId", p.name, p.country_id AS country,
        NULLIF(r.ranks_world[${RANK_EVENTS.indexOf('333') + 1}], 0) AS "worldRank"
       FROM wca_persons p LEFT JOIN wca_person_ranks r ON r.wca_id = p.wca_id AND r.is_avg
       WHERE p.wca_id = ?`, [id]);
    return rows.map(person => ({...person, match:'id' as const}));
  }
  const filter = buildWcaPersonNameFilter(input, 'any');
  const exact = buildWcaPersonNameFilter(input, 'exact');
  const phonetic = compactName(pinyin(input, { toneType: 'none', surname: 'head', nonZh: 'consecutive' }));
  const phoneticSql = phonetic ? `(CASE WHEN LENGTH(${COARSE_NAME_SQL}) = ? AND POSITION(${COARSE_NAME_SQL} IN ?) > 0 THEN (${PINYIN_NAME_SQL}) ELSE FALSE END)` : 'FALSE';
  const phoneticParams = phonetic ? [phonetic.length, phonetic + phonetic, phonetic, phonetic] : [];
  const hasChineseName = /^[\p{Script=Han}]{2,6}$/u.test(input);
  const rows = await run<{ wcaId: string; name: string; country: string; worldRank?: number | null; matchRank: number }>(
    `SELECT candidates.*, NULLIF(r.ranks_world[${RANK_EVENTS.indexOf('333') + 1}], 0) AS "worldRank"
     FROM (SELECT wca_id AS "wcaId", name, country_id AS country,
       CASE WHEN wca_id = ? THEN 0 WHEN ${exact.sql} THEN 1
         WHEN ${phoneticSql} THEN 2 ELSE 3 END AS "matchRank"
     FROM wca_persons
     WHERE wca_id = ? OR (${filter.sql}) OR ${phoneticSql}
      ) candidates LEFT JOIN wca_person_ranks r ON r.wca_id = candidates."wcaId" AND r.is_avg
     ORDER BY CASE WHEN "matchRank" IN (1,2) THEN 1 ELSE "matchRank" END, "worldRank" NULLS LAST, "matchRank", name, "wcaId" LIMIT ${hasChineseName ? 30 : 10}`,
    [input.toUpperCase(), ...exact.params, ...phoneticParams, input.toUpperCase(), ...filter.params, ...phoneticParams],
  );
  // Keep every equally strong match: homophones are candidates, not proof that
  // two records describe the same person. Include exact names and homophones when a name was supplied.
  const candidates = rows.filter(row => {
    // Joined Latin names can coincide despite different surname boundaries.
    // Compare the recorded native name in spoken order where it is available.
    if (row.matchRank !== 2 || !hasChineseName) return true;
    const native = row.name.match(/[(（]([\p{Script=Han}]{2,6})[)）]$/u)?.[1];
    return !native || compactName(pinyin(native,{toneType:'none',surname:'head'})) === phonetic;
  });
  return candidates.filter(row => row.matchRank === candidates[0].matchRank || ([1, 2].includes(candidates[0].matchRank) && [1, 2].includes(row.matchRank))).slice(0,10).map(({ matchRank, ...person }) => ({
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
export function exactPublishedPeople(rows:unknown,input:string,includePhonetic=false) {
  if (!Array.isArray(rows)) return [];
  const query=input.trim().normalize('NFC').toLowerCase();
  let cache=exactNameCaches.get(rows);
  if (!cache) { cache=new Map(); exactNameCaches.set(rows,cache); }
  const key = includePhonetic ? 'spoken:' + query : query;
  const known=cache.get(key);
  if (known) return known.map(person=>({...person}));
  const matches:ExactMatches=[];
  const roman = includePhonetic && /^[\p{Script=Han}]{2,4}$/u.test(input)
    ? pinyin(input,{surname:'head',toneType:'none',type:'array'}) : [];
  const spoken = roman.length ? compactName(roman.slice(1).join('') + roman[0]) : '';
  for (const row of rows) {
    if (!Array.isArray(row) || typeof row[1]!=='string') continue;
    const [wcaId,name,country]=row;
    const lower=name.toLowerCase().normalize('NFC');
    const sameId = wcaId === query.toUpperCase();
    const exact = lower === query || (lower.includes('(') && lower.split(/[()]/u).some(part=>part.trim()===query));
    if (!sameId && !exact && !(spoken && lower.includes('(') && compactName(lower.split('(',1)[0])===spoken)) continue;
    if (/^\d{4}[A-Z]{4}\d{2}$/.test(wcaId) && typeof country==='string') {
      matches.push({wcaId,name,country:country.toUpperCase(),match:sameId?'id':exact?'exact':'pinyin'});
      if (matches.length===10) break;
    }
  }
  if (cache.size>=128) cache.delete(cache.keys().next().value!);
  cache.set(key,matches);
  return matches.map(person=>({...person}));
}

// Directory suggestions may use a whole given name. A partial name always
// needs confirmation, even when the export has only one candidate.
export function givenNameMatches(rows:unknown,subject:string):ExactMatches {
  if(!Array.isArray(rows) || !/^[a-z]{3,32}$/i.test(subject))return [];
  const matches:ExactMatches=[];
  for(const row of rows){
    if(!Array.isArray(row) || typeof row[1]!=='string' || typeof row[2]!=='string' || !/^\d{4}[A-Z]{4}\d{2}$/.test(row[0]))continue;
    if(row[1].split(' (')[0].toLowerCase().split(/[- ]/)[0]!==subject.toLowerCase())continue;
    matches.push({wcaId:row[0],name:row[1],country:row[2].toUpperCase(),match:'partial'});
    if(matches.length===10)break;
  }
  return matches;
}

/** A public lookup when the local people mirror is unavailable. Keep exact
 * written names ahead of transliteration, and never resolve a partial hit. */
export async function findPublicAssistantPeople(input:string,read:(url:string)=>Promise<any>, requireBothSpellings=false, preferWritten=false):ReturnType<typeof findAssistantPeople> {
  const search=async (q:string,match:'exact'|'pinyin'): Promise<ExactMatches>=>{
    const data=await read('https://www.worldcubeassociation.org/api/v0/search/persons?q='+encodeURIComponent(q));
    if (!Array.isArray(data?.result)) throw new Error('Invalid public person search');
    return data.result.filter((row:{name?:string;wca_id?:string})=>typeof row.name==='string' && /^\d{4}[A-Z]{4}\d{2}$/.test(row.wca_id ?? '')
      && (row.wca_id===q.toUpperCase() || row.name.split(/[()]/u).some(part=>part.trim().toLowerCase()===q.toLowerCase())))
      .map((row:{wca_id:string;name:string;country_iso2:string})=>({wcaId:row.wca_id,name:row.name,country:row.country_iso2,match:row.wca_id===q.toUpperCase()?'id':match}));
  };
  const exactSearch = search(input,'exact');
  if (!/^[\p{Script=Han}]{2,4}$/u.test(input)) return exactSearch;
  if(preferWritten && !requireBothSpellings){
    const matches=await exactSearch.catch(()=>[]);
    if(matches.length)return matches;
  }
  const [surname,...given]=pinyin(input,{surname:'head',toneType:'none',type:'array'});
  const [written, spoken] = await Promise.allSettled([exactSearch, search(given.join('')+' '+surname,'pinyin')]);
  if (written.status === 'rejected' && (requireBothSpellings || spoken.status === 'rejected')) throw written.reason;
  if (requireBothSpellings && spoken.status === 'rejected') throw spoken.reason;
  const exact = written.status === 'fulfilled' ? written.value : [];
  const phonetic = spoken.status === 'fulfilled' ? spoken.value : [];
  return [...exact, ...phonetic.filter(person=>!exact.some(other=>other.wcaId===person.wcaId))];
}

/** The directory displays a choice, so a complete written + phonetic list is
 * usable immediately. A slow index must not delay it, and an empty or
 * incomplete search must not displace a successful snapshot. */
export async function resolveDirectoryPeople(index: () => Promise<ExactMatches>, official: () => Promise<ExactMatches>) {
  const nonempty = async (lookup: () => Promise<ExactMatches>) => {
    const rows = await lookup();
    if (!rows.length) throw new Error('No candidate names');
    return rows;
  };
  try { return await Promise.any([nonempty(index), nonempty(official)]); }
  catch { return []; }
}

/** Ranking for the chooser only. Give WCA its entire deadline, but overlap a
 * slow lookup with the mirror so a timeout does not start another full wait. */
export async function preferOfficialRank(official: () => Promise<number | null>,
    mirror: () => Promise<number | null>, signal: AbortSignal) {
  signal.throwIfAborted();
  let backup: Promise<number | null> | undefined;
  const startBackup = () => {
    if (!signal.aborted && !backup) {
      backup = mirror();
      // The official response may succeed after this one fails.
      void backup.catch(() => {});
    }
  };
  const timer = setTimeout(startBackup, 600);
  try {
    return await official();
  } catch {
    signal.throwIfAborted();
    startBackup();
    return await backup!;
  } finally {
    clearTimeout(timer);
  }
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
    if (!rows.length || !rows.every(r=>r.match==='exact' || r.match==='id')) throw Error('No exact written name');
    return rows;
  };
  try { return await Promise.any([exact(published),exact(official)]); }
  catch {
    const local=await localSearch();
    if (local.length) return local;
    const snapshot = await published;
    return snapshot.length ? snapshot : official;
  }
}
