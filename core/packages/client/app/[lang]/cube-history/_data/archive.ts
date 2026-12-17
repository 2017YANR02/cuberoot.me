import { EVENT_DISPLAY_ZH, EVENT_DISPLAY_EN, EVENT_PROSE_EN } from '@cuberoot/shared/wca-events';
import { constructionName, coats } from '@/lib/wca-hardware/appearance';
import { products } from '@/lib/wca-hardware/catalog';
import { historyId, localized } from '@/lib/wca-hardware/events';
import type { Edition, Mechanism, Product } from '@/lib/wca-hardware/wca-types';
import { addEarlyRecords } from './early-records';
import { applyArchiveReview, archiveAliases } from './archive-review';
import { chapters } from './event-history';
import { CUBES as three, SOURCES as previous, resolveCubeId as resolveCatalogId } from './catalog';
import { getCubeModelId, getCubeVersionPreference } from './models';
import { RELEASE_LABELS } from './labels';
import type { Cube, LocalizedText, Source } from './types';

const byUrl = new Map(previous.map(s => [s.url, s]));
const additions: Source[] = [];
const byId = new Map(three.map(c => [c.id, c]));
const officialHosts = /(^|\.)(gancube\.com|moyucube\.com|theqiyi\.com|youngjoecube\.com|yjcube\.com|v-cubes\.com|rubiks\.com|mefferts\.com|dianshengcube\.com)$/;
const retailHosts = /(^|\.)(thecubicle\.com|thecubicle\.us|cubenationshop\.com|cubershop\.com|ziicube\.com|cubezz\.com|cuboss\.com|speedcubeshop\.com|tribox\.com|strefa-kostek\.pl|maru\.tw|kewbz\.co\.uk|cuberspace\.shop)$/;
function includeSource(source: Source): string {
  const seen = byUrl.get(source.url);
  if (seen) return seen.id;
  additions.push(source);
  byUrl.set(source.url, source);
  return source.id;
}
addEarlyRecords(byId, includeSource);

function registerSource(url: string, product: Product, key: string): string {
  const seen = byUrl.get(url);
  if (seen) return seen.id;
  const host = new URL(url).hostname.replace(/^www\./, '');
  const yjAsset = product.brand === 'YJ' && /^https:\/\/c(?:3|14)\.hongcdn\.com\/uploads-yj\//.test(url);
  const kind = officialHosts.test(host) || yjAsset ? 'official' : retailHosts.test(host) ? 'retailer'
    : /youtube\.com|youtu\.be|bilibili\.com/.test(host) ? 'review' : 'archive';
  const source: Source = { id: 'wca-' + product.id + '-' + key, title: product.brand + ' ' + product.name[1] + ' / ' + host, url, publisher: host, kind };
  return includeSource(source);
}
const mechanisms: Record<Mechanism, string[]> = {
  plain: ['non-magnetic'], magnetic: ['magnet'], core: ['core-magnets'],
  repelling: ['core-magnets', 'edge-repulsion'], maglev: ['maglev'],
  'maglev-core': ['maglev', 'core-magnets'], 'maglev-repelling': ['maglev', 'core-magnets', 'edge-repulsion'],
  magdrive: ['magdrive', 'core-magnets'], unknown: [],
};
const evidence = (p: Product): LocalizedText => {
  if (p.year === null) return { zh: '有产品资料，首发年份待核。', en: 'The product is documented. Its launch year is unconfirmed.' };
  if (p.basis === 'official') return { zh: '年份见品牌资料，具体批次见各版本来源。', en: 'Year from the brand. See the individual sources for production runs.' };
  return {
    zh: RELEASE_LABELS[p.basis].zh + '。这里记录该型号的资料年份，具体版本可能更晚上市。',
    en: RELEASE_LABELS[p.basis].en + '. The year applies to the model. Individual versions may have appeared later.',
  };
};

function describeDials(product: Product, edition?: Edition): LocalizedText | null {
  const dials = { ...product.controls, ...edition?.controls };
  if (product.id === 'clock-estar') return {
    zh: '每轮中齿 / 边齿磁铁数可配成 4 / 2、6 / 2（出厂）、8 / 2 或 6 / 3。',
    en: 'Center / edge magnets per gear can be set to 4 / 2, 6 / 2 (stock), 8 / 2 or 6 / 3.',
  };
  const feet = product.id === '333-mgc3-beta' || product.id === '333-meta3';
  const names = {
    travel: ['轴距', 'travel'], tension: ['弹力', 'compression'], magnet: ['磁力', 'magnet strength'],
    edge: ['棱磁', 'edge magnets'], cap: product.id === 'pyram-bell-v2' ? ['尖角磁力', 'tip magnet']
      : product.id === '333-vin3' ? ['离心调节', 'centrifugal weight'] : ['中心盖磁力', 'cap magnet'],
  };
  const entries = (Object.keys(names) as (keyof typeof names)[]).filter(k => dials[k]);
  if (!entries.length && !dials.screw) return null;
  const screw = dials.screw;
  return {
    zh: [...entries.map(k => k === 'cap' && feet ? '可换斥磁或无磁棱脚' : names[k][0] + ' ' + dials[k] + ' 档'), ...(screw ? ['螺丝调节'] : [])].join('，'),
    en: [...entries.map(k => k === 'cap' && feet ? 'repelling or nonmagnetic edge feet' : dials[k] + ' ' + names[k][1] + ' settings'), ...(screw ? ['screw adjustment'] : [])].join(', '),
  };
}

// Match only explicit version IDs. Keep dated records, image credits, price evidence
// and old public deep links even when newer sources describe the same hardware.
for (const product of products) {
  const { brand, event, basis, year, name: pair, smart, role } = product;
  const modelName = localized(pair);
  const refs = product.sources.map((url, index) => registerSource(url, product, String(index + 1)));
  const editions: (Edition | undefined)[] = product.editions?.length ? product.editions : [undefined];
  const prior = editions.map(ed => ed?.catalogId && byId.get(ed.catalogId)).find((c): c is Cube => !!c);
  const groupId = prior ? getCubeModelId(prior) : product.id;
  editions.forEach((edition, preference) => {
    const version = edition ? localized(edition.name) : modelName;
    const id = historyId(product, edition);
    const previousRecord = byId.get(id);
    const editionSource = edition?.source && registerSource(edition.source, product, 'v-' + edition.id);
    const alignment = edition?.alignment ?? product.alignment;
    const alignmentId = alignment && registerSource(alignment.source, product, 'align-' + (edition?.id ?? 'base'));
    const skin = edition?.surface ?? product.surface;
    const faceSource = skin?.source && registerSource(skin.source, product, 'surface-' + (edition?.id ?? 'base'));
    const flip = edition?.sliceAlignment ?? product.sliceAlignment;
    const flipId = flip && registerSource(flip.source, product, 'slice-' + (edition?.id ?? 'base'));
    const sourceIds = [...new Set([editionSource, ...refs, alignmentId, faceSource, flipId].filter((id): id is string => !!id))];
    const tags = [event, EVENT_DISPLAY_ZH[event] ?? event, EVENT_DISPLAY_EN[event] ?? event, EVENT_PROSE_EN[event] ?? event,
      ...pair, ...(edition?.name ?? []), ...(brand === 'X-Man Design' ? ['奇艺', 'QiYi'] : [])];
    const highlights = [localized(product.info)];
    if (edition?.note) highlights.push(localized(edition.note));
    if (alignment) highlights.push(alignment.note ? localized(alignment.note) : {
      zh: '资料标注的磁力自动回正角为 ' + alignment.degrees + '°，实际表现随调校变化。',
      en: 'The listed self-alignment angle is ' + alignment.degrees + '°. Actual alignment depends on setup.',
    });
    if (flip?.note) highlights.push(localized(flip.note));
    if (skin?.note) highlights.push(localized(skin.note));
    const adjustment = describeDials(product, edition);
    if (edition?.magnets != null && edition.suspensionMagnets) {
      const total = edition.magnets + edition.suspensionMagnets;
      highlights.push({
        zh: `${edition.magnets} 颗定位磁铁，加上 ${edition.suspensionMagnets} 枚悬浮磁环，共 ${total} 磁。`,
        en: `${total} magnets including ${edition.magnets} positioning magnets and ${edition.suspensionMagnets} suspension rings.`,
      });
    } else if (edition?.magnets != null) highlights.push({
      zh: '该版本标注 ' + edition.magnets + ' 颗磁铁。', en: 'Listed magnet count for this version is ' + edition.magnets + '.',
    });
    const spec = [...mechanisms[edition?.mechanism ?? 'unknown']];
    const finish = skin?.coat ?? edition?.finish;
    if (finish && finish !== 'unknown') spec.push(finish);
    if (skin && skin.form !== 'unknown') {
      const name = constructionName(skin);
      tags.push(name.zh, name.en);
      if (skin.coat) tags.push(coats[skin.coat].zh, coats[skin.coat].en);
      const shape = skin.form === 'tile' ? 'tiled' : skin.form;
      if (!spec.includes(shape)) spec.push(shape);
      if (skin.splitEdges && !spec.includes('split')) spec.push('split');
    }
    if (previousRecord) {
      byId.set(id, {
        ...previousRecord, event,
        ...(year && (id === 'alpha-i' || id === 'vin3-nova' || (previousRecord.year == null && basis === 'documented')) && {
          year,
          release: {
            date: String(year), precision: 'year' as const, basis,
            sourceIds: [...new Set([...refs, ...previousRecord.release.sourceIds])],
            note: id === 'vin3-nova' ? {
              zh: '2025 年 11 月已有 Nova 实拍和评测。原记录的 2026 年 1 月为店铺上架时间，原链接仍保留。',
              en: 'Footage and reviews show the Nova in November 2025. The January 2026 store listing remains linked.',
            } : id === 'alpha-i' ? {
              zh: '回顾资料把首版追溯到 2006 年。原档案的 2008 年是玩家讨论的日期，原链接仍保留。',
              en: 'Historical accounts place the first version in 2006. The earlier archive dated a 2008 discussion, which remains linked.',
            } : evidence(product),
          },
        }),
        specs: {
          ...previousRecord.specs,
          size: previousRecord.specs.size ?? (edition?.mm ? edition.mm + ' mm' : null),
          weight: previousRecord.specs.weight ?? (edition?.grams ? edition.grams + ' g' : null),
          adjustment: adjustment ?? previousRecord.specs.adjustment,
          mechanism: [...new Set([...previousRecord.specs.mechanism, ...spec])],
        },
        tier: role === 'flagship' ? 'flagship' : previousRecord.tier,
        tags: [...new Set([...previousRecord.tags, ...tags])],
        sourceIds: [...new Set([...previousRecord.sourceIds, ...sourceIds])],
        highlights: [...highlights, ...previousRecord.highlights],
      });
      return;
    }
    const name = edition ? { zh: pair[0] + ' ' + version.zh, en: pair[1] + ' ' + version.en } : modelName;
    const url = edition?.image ?? product.image;
    const sharedPhoto = editions.length > 1 && !edition?.image;
    const photoSource = (edition?.image && editionSource) || refs[0];
    const note = sharedPhoto
      ? { zh: '同型号共用图片，版本差异见配置和来源。', en: 'Shared model photograph. Consult the specifications for version differences.' }
      : { zh: '图片见所链接的产品资料。', en: 'Photograph from the linked product source.' };
    byId.set(id, {
      id, event, name, brand, year,
      series: { id: groupId, name: modelName, version, preference },
      tier: role === 'flagship' ? 'flagship' : role === 'alternative' ? 'mainstream' : 'unknown',
      image: url && photoSource ? { url, alt: sharedPhoto ? modelName : name, sourceId: photoSource, match: sharedPhoto ? 'family' : 'exact', note } : null,
      release: { date: year == null ? null : String(year), precision: year == null ? 'unknown' : 'year', basis, note: evidence(product), sourceIds: refs },
      prices: [],
      specs: {
        size: edition?.mm ? edition.mm + ' mm' : null, weight: edition?.grams ? edition.grams + ' g' : null,
        mechanism: spec, adjustment,
      },
      highlights,
      assessment: { basis: 'editorial', summary: highlights[0], tradeoffs: evidence(product), sourceIds },
      variants: [], sourceIds, tags,
      status: role === 'announced' ? 'announced' : 'released',
      category: smart ? 'smart' : role === 'milestone' || role === 'historic' ? 'classic' : 'speed',
    });
  });
}
applyArchiveReview(byId, includeSource);
for (const [event, chapter] of Object.entries(chapters)) {
  for (const [i, entry] of chapter.entries.entries()) {
    for (const [j, url] of entry.sources.entries()) {
      if (byUrl.has(url)) continue;
      const publisher = new URL(url).hostname.replace(/^www\./, '');
      const source: Source = {
        id: 'timeline-' + event + '-' + i + '-' + j, url, publisher,
        title: entry.title[0] + ' / ' + entry.title[1],
        kind: publisher === 'worldcubeassociation.org' || publisher === 'patents.google.com' ? 'official' : 'archive',
      };
      byUrl.set(url, source);
      additions.push(source);
    }
  }
}
export const CUBES = [...byId.values()];
// Some model names have no standalone edition. Resolve those links to the
// preferred stock version, without ever redirecting an existing edition ID.
const defaults = new Map<string, Cube>();
for (const cube of CUBES) {
  const model = getCubeModelId(cube);
  if (byId.has(model)) continue;
  const existing = defaults.get(model);
  if (!existing || getCubeVersionPreference(cube) < getCubeVersionPreference(existing)
      || (getCubeVersionPreference(cube) === getCubeVersionPreference(existing) && cube.id.localeCompare(existing.id, 'en') < 0)) {
    defaults.set(model, cube);
  }
}

export function resolveCubeId(id: string): string {
  const catalogId = resolveCatalogId(id);
  return archiveAliases.get(catalogId) ?? defaults.get(catalogId)?.id ?? catalogId;
}

export const SOURCES = [...previous, ...additions];
export const SOURCE_BY_ID = new Map(SOURCES.map((source, index) => [source.id, { ...source, number: index + 1 }]));
