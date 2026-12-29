import * as THREE from 'three';
import { both, newsKit, shift, type NewsKit } from './space-bund-news-kit';
import type { Face, Plan } from './space-shanghai-block';
import inscriptions from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Suicasmo, 1 May 2025, CC0. Estimate the two door reveals, bronze
// ornaments and projector fittings against the existing 2.112 m openings.
// https://commons.wikimedia.org/wiki/File:North_China_Daily_News_Building_20250501.jpg
const way = 1196704497;

function leafDetails(k: NewsKit, leaf: Face) {
  const { m, shape, oval, box } = k;
  // The key bands run between the brass stiles on the moving leaves.
  // They are separate from the stone meander surrounding the number.
  const fret: Plan = [[0,0],[0,.083],[.129,.083],[.129,.021],[.046,.021],
    [.046,.055],[.061,.055],[.061,.036],[.114,.036],[.114,.068],[.015,.068],[.015,0]];
  for (const side of both) {
    const start = side>0 ? 2.389 : .765;
    for (let i=0; i<4; i++) {
      shape(leaf,fret.map(([a,b])=>[a-.288+i*.149,start+b]),.068,.078,m.copper);
    }
    const x = side*.127;
    shape(leaf,[[x-.019,2.056],[x+.019,2.056],[x+.021,1.875],
      [x,1.831],[x-.021,1.875]],.044,.093,m.gold);
    oval(leaf,x,1.875,.091,.023,.048,.019,m.gold);
  }
  // Small gilded drop inside the swag, and two collars on its lower stem.
  shape(leaf,[[0,2.063],[.05,2.005],[0,1.962],[-.05,2.005]],.091,.102,m.gold);
  oval(leaf,0,2.007,.105,.021,.025,.013,m.gold);
  for (const y of [1.351,1.465]) box(leaf,0,y,.111,.104,.014,.043,m.gold);
}

function entry(k: NewsKit, opening: Face, south: boolean) {
  const { m, box, shape, place, rod } = k;
  const frame = shift(opening,0,-1.331);
  box(frame,0,2.765,.072,1.012,.026,.052,m.copper);
  box(frame,0,2.644,.063,2.014,.018,.038,m.gold);
  for (const side of both) {
    // Raised returns of the rusticated courses, visible obliquely from
    // the street. Leave over two metres clear between their inner faces.
    const reveal: Face = (u,y,d=0)=>opening(side*(1.056-d),y,-.396+side*u);
    for (let i=0; i<4; i++) {
      const y = 1.032+.5*i;
      box(reveal,0,y,.022,.391,.298,.036,m.trim);
      box(reveal,0,y,.037,.356,.269,.021,m.trim);
    }

    // The scrolls sit on the fixed transom above the swinging south doors.
    place(frame,new THREE.TorusGeometry(.051,.013,4,10).translate(side*.464,2.824,.064),m.copper);
    const scroll: Plan = [[.483,2.774],[.568,2.674],[.661,2.659],[.751,2.707],
      [.77,2.799],[.731,2.88],[.646,2.887],[.593,2.835],[.608,2.773],[.663,2.763]];
    for (let i=1; i<scroll.length; i++) {
      const [u,y] = scroll[i-1], [v,h] = scroll[i];
      rod(frame,[side*u,y,.072],[side*v,h,.072],.024,m.copper,.035);
    }
    shape(frame,[[side*.013,2.693],[side*.057,2.745],[side*.115,2.876],
      [side*.193,2.902],[side*.146,2.817]],.037,.084,m.copper);
    k.oval(frame,side*.063,2.676,.087,.025,.034,.021,m.gold,side*.52);

    // Match the pin and 78 degree swing in space-bund-news-portico.
    // Local u=0 is the middle of each 944 mm leaf.
    const angle = south ? side*78*Math.PI/180 : 0;
    const cs = Math.cos(angle), sn = Math.sin(angle);
    leafDetails(k,(u,y,d=0)=>{
      const offset = u-side*.472;
      return frame(side*.956+cs*offset-sn*d,y,sn*offset+cs*d);
    });
  }
}

function projector(k: NewsKit, north: Face) {
  // Retain the two existing brackets and housings. The outer lamp shows
  // its glazed front, the inner one presents its ribbed back to the street.
  const { box, rod, m } = k;
  for (const side of both) {
    const f = shift(north,side*1.741+.057);
    for (const end of both) {
      box(f,end*.089,2.366,.49,.017,.145,.052,m.metal);
      box(f,0,2.366+end*.065,.488,.171,.014,.057,m.metal);
      rod(f,[end*.082,2.188,.292],[end*.103,2.363,.399],.021,m.metal);
      box(f,end*.102,2.359,.414,.021,.033,.046,m.copper);
    }
    if (side>0) {
      box(f,0,2.363,.485,.143,.08,.009,m.bulb);
      box(f,0,2.366,.497,.009,.087,.021,m.metal);
    } else {
      for (let i=-3; i<=3; i++) box(f,i*.019,2.363,.496,.009,.083,.02,m.copper);
    }
  }
}

export const newsStreet: ShanghaiSite = {
  key: 'newsPortalMetalwork',
  ways: [],
  requires: [way],
  build(lots,material,font) {
    const k = newsKit(lots,material,font);
    k.g.group.name = 'Bund 17 street portals';
    const axis = (4.012+k.half)/2;
    entry(k,shift(k.east,-axis),true);
    const north = shift(k.east,axis);
    entry(k,north,false);
    projector(k,north);
    // Retain the empty north signboard. Only the six-character heading
    // is inferred from the standard city plaque and the south plinth photo.
    // Seat the lettering 2 mm into the plate's 333 mm finished face.
    k.type(k.east,inscriptions.bundHistoricBuilding.slice(3),-1.842,1.457,.331,.338,.04,k.m.metal,.004);
    return k.group();
  },
};
