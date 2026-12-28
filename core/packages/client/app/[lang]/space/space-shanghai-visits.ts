import cameras from './space-shanghai-cameras.json';
import interiors from './space-shanghai-interiors.json';
import type { SHANGHAI_VIEWS, ShanghaiView } from './space-shanghai';

type Landing = { height: number; views: ShanghaiView[] };
type Visit = { door: ShanghaiView; outside?: ShanghaiView; levels: Landing[] };
const views = cameras as typeof SHANGHAI_VIEWS;
const buildings = new Map<string, Visit>();
const interiorOwners: Readonly<Record<string, string>> = interiors;
// The original skyline views predate the walkable floors. Assign the
// exterior explicitly so an arbitrary roof detail is never the launch point.
const exterior: Record<string, ShanghaiView> = {
  hotelPodium: 'grandTower', conference: 'conferenceGlobe', ifcSouth: 'ifc',
  kempinski: 'grandKempinski', swfc: 'swfc', jinmao: 'jinmao', shanghaiTower: 'shanghaiTower',
};
const exteriorOwner = new Map(Object.entries(exterior).map(([owner, view]) => [view, owner]));
const skyEntrances: Record<string, ShanghaiView> = {
  ifcSouth: 'ritzLobby', swfc: 'swfcSkyLobby', jinmao: 'jinmaoSuiteGallery', shanghaiTower: 'jhotelSky',
};

// Only the first site owns a camera. Other walk sites can be the street
// under the door, a neighbouring lobby or a separately authored interior.
function building(view: ShanghaiView) {
  const preset = views[view];
  const owner = preset?.walkSites?.[0] ?? preset?.subject;
  if (owner) return interiorOwners[owner] ?? owner;
  return exteriorOwner.get(view);
}

const entrances = new Set<ShanghaiView>([
  'whiteMagnoliaEntrance', 'wShanghaiStreet', 'magnoliaMallDoor', 'mandarinDoor',
  'bundWestinGate', 'bundCentreCourt', 'bundPostDoor', 'bundHyattDoor', 'bundPortDoor',
  'regentDoor', 'pudongRegentDoor', 'bellagioDoor', 'qiantanWaldorfDoor', 'bundNewAsiaDoor',
  'bundStRegisDoor', 'bundIndigoDoor', 'bundTerminalDoor', 'bundJiushiEntrance', 'bundBfcEntry',
  'sseTowerEntry', 'insuranceTowerEntrance', 'hangSengEntry', 'cdbTowerDoor',
  'kempinskiLobbyDoor', 'shangriLobbyDoor', 'bundPeninsulaDoor', 'conferenceLobbyEntrance',
]);

function directory() {
  const bySite = new Map<string, ShanghaiView[]>();
  for (const key of Object.keys(views) as ShanghaiView[]) {
    const id = building(key);
    if (!id) continue;
    const keys = bySite.get(id) ?? [];
    keys.push(key);
    bySite.set(id, keys);
  }
  for (const [id, keys] of bySite) {
    const starts = keys.filter(key => views[key].walkSites?.length);
    if (!starts.length || !starts.some(key => views[key].inside)) continue;
    const ground = starts.filter(key => Math.abs(views[key].camera[1] - 1.65) < 2.25);
    const door = ground.find(key => entrances.has(key)) ??
      ground.find(key => !views[key].inside && /(Door|Entry|Entrance|Gate)$/.test(key)) ??
      ground.find(key => !views[key].inside) ?? ground[0] ?? skyEntrances[id];
    if (!door) continue;
    const outside = exterior[id] ??
      keys.find(key => !views[key].walkSites && !views[key].inside && views[key].camera[1] >= 19);
    const levels: Landing[] = [];
    for (const key of starts.sort((a,b) => views[a].camera[1] - views[b].camera[1])) {
      // Heights are measured at the floor. Two mezzanines need not belong to
      // different numbered storeys, so keep their actual elevations.
      const elevation = views[key].camera[1] - 1.65;
      const height = Math.abs(elevation) < 2.25 ? 0 : Math.round(elevation);
      const level = levels.find(l => Math.abs(l.height - height) < 2);
      if (level) level.views.push(key);
      else levels.push({ height, views: [key] });
    }
    buildings.set(id, {door, outside, levels});
  }
}
directory();

export function visitForView(key?: ShanghaiView | null) {
  const id = key && building(key);
  return id ? buildings.get(id) : undefined;
}

export function walkEntrance(key: ShanghaiView) {
  return views[key]?.walkSites?.length ? key : visitForView(key)?.door ?? key;
}
