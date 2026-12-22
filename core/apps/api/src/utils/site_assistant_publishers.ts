import type {parseHTML} from 'linkedom';

// Fixed publisher path grammars. Do not send arbitrary links, query strings,
// fragments, redirects, credentials or conversation text to a publisher.
const paths = [
  /^https:\/\/www\.nasa\.gov\/mission\/apollo-(?:[7-9]|1[0-7])\/$/,
  /^https:\/\/science\.nasa\.gov\/mission\/hubble\/observatory\/missions-to-hubble\/deployment\/$/,
  /^https:\/\/www\.iana\.org\/help\/example-domains$/,
  /^https:\/\/peps\.python\.org\/pep-\d{4}\/$/,
  /^https:\/\/www\.python\.org\/downloads\/release\/python-\d{3,6}\/$/,
  /^https:\/\/www\.rfc-editor\.org\/rfc\/rfc[1-9]\d{0,4}\.html$/,
  /^https:\/\/www\.w3\.org\/TR\/(?:\d{4}\/(?:REC|WD|CR|NOTE)-)?[a-zA-Z0-9-]{2,80}\/$/,
  /^https:\/\/www\.nobelprize\.org\/prizes\/(?:physics|chemistry|medicine|literature|peace|economic-sciences)\/\d{4}\/(?:summary|press-release|facts)\/$/,
  /^https:\/\/science\.nasa\.gov\/mission\/(?:[a-z0-9-]{1,60}\/){1,2}$/,
  /^https:\/\/pypi\.org\/project\/[a-zA-Z0-9_.-]{1,70}\/\d+(?:\.\d+){1,4}\/$/,
];
export const allowedDocument = (href:string)=>paths.some(r=>r.test(href)) && new URL(href).href===href;

export type HeaderKey='title'|'authors'|'published'|'category'|'created'|'status'|'version';
export type DocumentHeader=Partial<Record<HeaderKey,string>>;

// Only read the publisher's own header. References, examples and the first
// person named in the abstract cannot supply missing metadata.
export function documentHeader(doc:ReturnType<typeof parseHTML>['document'],href:string):DocumentHeader|null|undefined{
  const pep=/^https:\/\/peps\.python\.org\/pep-(\d+)\/$/.exec(href);
  const rfc=/^https:\/\/www\.rfc-editor\.org\/rfc\/rfc(\d+)\.html$/.exec(href);
  if(!pep && !rfc)return;
  // Whitespace may be split across inline tags. Preserve publisher
  // spelling and punctuation in names and verbatim titles.
  const fieldText=(text:string)=>text.replace(/\s+/g,' ').trim();
  const value=(selector:string)=>{
    const matches=doc.querySelectorAll(selector);
    if(matches.length===1)return fieldText(matches[0].textContent??'');
  };
  if(pep){
    const heading=/^PEP (\d+) [–-] (.+)$/.exec(value('h1.page-title')??'');
    if(!heading)return;
    if(Number(heading[1])!==Number(pep[1]))return null;
    const fields=new Map<string,string>();
    for(const key of doc.querySelectorAll('dl.rfc2822 > dt')){
      const label=fieldText(key.textContent??'').replace(/:$/,'');
      if(fields.has(label))return;
      if(key.nextElementSibling?.tagName==='DD')fields.set(label,fieldText(key.nextElementSibling.textContent??''));
    }
    const authors=fields.get('Author')?.replace(/\s*<[^<>]+>/g,'');
    return {title:heading[2],authors,status:fields.get('Status'),created:fields.get('Created'),version:fields.get('Python-Version')};
  }
  if(!rfc)return;
  const id=rfc[1];
  const number=value('h1#rfcnum'),identifier=value('dl#identifiers dd.rfc');
  if((number && number!=='RFC '+id) || (identifier && identifier!==id))return null;
  if(number && identifier){
    const names=[...doc.querySelectorAll('dl#identifiers dd.authors .author-name')].map(n=>fieldText(n.textContent??''));
    const complete=names.length===doc.querySelectorAll('dl#identifiers dd.authors .author').length && names.every(Boolean);
    return {title:value('h1#title'),authors:complete?names.join('、'):undefined,
      published:value('dl#identifiers dd.published time'),category:value('dl#identifiers dd.category')};
  }
  // Legacy RFCs use two aligned columns in a preformatted first page.
  const first=doc.querySelector('pre');
  const header=first?.textContent?.split(/\n\s*\n/)[0];
  const legacyId=header?.match(/^Request for Comments:\s*(\d+)\b/m)?.[1];
  if(!header || !legacyId)return;
  if(legacyId!==id)return null;
  const authors=[...header.matchAll(/ {3,}((?:\p{Lu}\. )+[\p{L}'-]+(?:, Ed\.)?) *$/gmu)];
  const columns=header.split('\n').map(line=>line.split(/ {3,}/).at(1)).filter(Boolean);
  const single=columns.length===3 && columns[0]===authors[0]?.[1] && !/\p{Lu}\. /u.test(columns[1]!);
  const date=/\b((?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}) *$/m.exec(header);
  return {title:fieldText(first?.querySelector('.h1')?.textContent??''),published:date?.[1],
    authors:single && authors.length===1 && authors[0].index!<header.indexOf('\n') ? authors[0][1]:undefined,
    category:header.match(/^Category: *([A-Za-z ]+?) *(?: {2,}.*)?$/m)?.[1]};
}
