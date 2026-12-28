import type { Face } from './space-shanghai-block';
import { clearRoomHeight, servicePier } from './space-shanghai-expo-exhibition-rooms';
import { bridge, eastDoors, ends, flanks, ground, portalHead as head, sides, valley, westDoors, type Pavilion } from './space-shanghai-expo-exhibition-kit';

// Ground-floor plan. H1-3 is at the north end of the west wall; H2-4
// is opposite it, with a second pair of portals towards the centre.
// https://www.dlg-expo.com/upload/dlg.pdf#page=3
// https://totalenergies.com/sites/g/files/nytnzq121/files/atoms/files/kiosk_locations_exhibition.pdf
export function foyerWalls(kit: Pavilion) {
  const { m, box, floor, vertical, label } = kit;
  for (const west of [true,false]) {
    const x = west ? 0 : 36;
    const left = west ? -9 : 36, right = left+9;
    const entrances = west ? westDoors : eastDoors;
    const f = flanks(west?1:-1,x,0);
    const along = (z: number) => west ? -z : z;
    const number = west ? 1 : 2;
    // Black base, tunnel soffits and full depth solid piers.
    let cursor = -90;
    function pier(a: number, b: number) {
      if (!west && (a===-90 || b===90)) {
        desk(kit,a<0 ? -1 : 1,f);
      } else if (west) servicePier(kit,a,b,false);
      else box(m.dark,left,right,a,b,ground,head);
    }
    for (const [index,[z,w]] of entrances.entries()) {
      pier(cursor,z-w);
      cursor = z+w;
      const u = along(z);
      const code = 'H'+number+'-'+(entrances.length-index);
      for (const sign of sides) {
        const y = z+w*sign;
        vertical(m.ice,ends(-sign,(left+right)/2,y),-4.5,4.5,ground,head,.013);
        box(m.steel,left+.01,right-.01,y-.042,y+.042,ground,ground+.185);
        const zz = y-sign*.73;
        box(m.graphite,left+.412,right-.412,zz-.235,zz+.235,head-.134,head-.025);
        for (let j=0;j<5;j++) {
          const xx = left+1.1+j*1.69;
          floor(m.lamp,xx-.212,xx+.212,zz-.12,zz+.12,head-.141);
        }
      }
      label(m.ice,f,code,u+w+1.39,ground+4.193,.045,2.4,1.033);
      const returnFace = flanks(west?-1:1,west?-9:45,z);
      vertical(m.graphite,returnFace,-w,w,head+.13,head+1.8,.146);
      label(m.ice,returnFace,code,0,head+.961,.173,3.12,1.106);
      const z1 = z-w+.29;
      box(m.steel,left+.22,right-.22,z1-.072,z1+.072,head-.362,head-.096);
      // Fully raised roller shutter. The coiled header and guides do
      // not touch the walking surface in the centre of the opening.
      const at = west ? -7.47 : 43.47;
      box(m.louvre,at-.28,at+.28,z-w,z+w,head-.651,head-.015);
      box(m.steel,at-.313,at+.313,z-w,z+w,head-.72,head-.641);
    }
    pier(cursor,90);
    if (west) box(m.ivory,left,right,-90,90,head,valley-.11);
    else {
      // A flush threshold extends from each side of the escalators
      // into Hall 3. Leave the meeting rooms between these openings.
      box(m.ivory,left,right,-90,90,head,bridge);
      box(m.ivory,left,right,-90,90,bridge+clearRoomHeight,valley-.11);
      let last = -90;
      for (const [z] of eastDoors) {
        servicePier(kit,last,z-3.391,true);
        box(m.ivory,left,right,z-3.391,z+3.391,bridge+3.226,bridge+clearRoomHeight);
        box(m.louvre,36.82,37.3,z-3.387,z+3.387,bridge+2.868,bridge+3.226);
        box(m.steel,36.8,37.32,z-3.389,z+3.389,bridge+2.821,bridge+2.875);
        for (const s of sides) {
          const y = z+s*3.337;
          box(m.steel,36.88,37.25,y-.057,y+.057,bridge,bridge+2.865);
          floor(m.lamp,38.12,44.37,z+s*2.121-.081,z+s*2.121+.081,bridge+3.211);
        }
        last = z+3.391;
      }
      servicePier(kit,last,90,true);
    }
    vertical(m.graphite,f,-90,90,head-.21,head,.025);
    for (const z of [-45,45]) {
      const u = along(z);
      vertical(m.steel,f,u-3.72,u+3.72,head+1.22,head+5.32,.062);
      vertical(m.dark,f,u-3.54,u+3.54,head+1.391,head+5.149,.077);
    }
    // Square metal offcuts create a wave of dark recesses above the
    // H1 openings. A lighter band continues over the gallery to H3.
    for (let j=0;j<98;j++) {
      const z = (j-48.5)*1.35, u = along(z);
      for (let k=0;k<12;k++) {
        const y = head + .747 + k*1.395;
        if (Math.abs(Math.abs(z)-45)<4.2 && y<head+5.69) continue;
        if (!west && y < bridge+4.62 && y>bridge-.27) continue;
        if (west && y>bridge-.31 && y<bridge+4.26 && Math.abs(Math.abs(z)-26.5)<3.08) continue;
        const phase = 4.43 + 2.36*Math.sin(.115*z) - 1.49*Math.sin(.076*z+.84);
        const d = .094+.279*Math.exp(-.097*(k-phase)**2)*(.65+.35*Math.cos(.109*z));
        vertical(k<2||k>10 ? m.soffit : m.graphite,f,u-d,u+d,y-d,y+d,.023);
      }
    }
    // The west side has closed service doors at the bridge heads.
    // All four public portals in the east wall are open.
    const rooms = west ? [-26.5,26.5] : eastDoors.map(([z])=>z);
    for (const [index,z] of rooms.entries()) {
      const u = along(z), w = west?2.65:3.55;
      vertical(m.graphite,f,u-w,u+w,bridge+3.21,bridge+4.186,.073);
      for (const side of sides) {
        const a = u+side*w;
        vertical(m.graphite,f,a,a-side*.176,bridge,bridge+3.21,.073);
      }
      if (west) {
        vertical(m.louvre,f,u-w+.176,u+w-.176,bridge,bridge+3.212,.099);
        m.steel.strut(f(u,bridge,.131),f(u,bridge+3.2,.131),.063);
      }
      label(m.ice,f,west?'2F':'H3-'+(4-index),u,bridge+3.7,.112,west?.92:1.65,.528);
    }
  }
}

function desk({ m, box, vertical, label }: Pavilion, end: number, f: Face) {
  const z = end*76.3;
  const near = Math.min(90*end,62.8*end), far = Math.max(90*end,62.8*end);
  box(m.dark,37.4,45,near,far,ground,head);
  box(m.dark,36,37.4,near,far,ground+2.994,head);
  box(m.dark,36,37.4,near,far,ground,ground+1.064);
  for (const [l,r] of [[near,z-10.61],[z-.57,z+.57],[z+10.61,far]])
    box(m.dark,36,37.4,l,r,ground+1.064,ground+2.994);
  for (const side of sides) {
    const u = z+side*5.59;
    box(m.graphite,35.68,37.37,u-5.11,u+5.11,ground+1.066,ground+1.132);
    label(m.jade,f,end<0?'北服务台':'南服务台',u,ground+4.176,.062,3.94,.859);
    m.lamp.strut(f(u-4.226,ground+2.953,-.48),f(u+4.226,ground+2.953,-.48),.094);
    for (let j=-1; j<=1; j++) {
      const centre = u+2.85*j;
      box(m.dark,36.39,36.52,centre-.293,centre+.293,ground+1.314,ground+1.728);
      box(m.graphite,36.425,36.499,centre-.062,centre+.062,ground+1.13,ground+1.39);
      vertical(m.steel,f,centre-.034,centre+.034,ground+1.453,ground+1.485,-.381);
    }
  }
  const edge = z-end*11.71;
  vertical(m.lamp,f,edge-.461,edge+.461,ground+1.41,ground+1.969,.059);
}
