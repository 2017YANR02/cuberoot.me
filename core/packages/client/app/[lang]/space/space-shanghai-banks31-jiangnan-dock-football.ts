import { localFace, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { wireNet } from './space-shanghai-tennis';
import type { Members } from './space-shanghai-tower-members';
import { dockFields, footballFences, footballGoals, footballKey, footballKiosk,
  footballLights } from './space-shanghai-banks31-jiangnan-dock-football-plan';
import { dockAngle, dockOrigin, dockRoofWay } from './space-shanghai-banks31-jiangnan-dock-plan';
import { footballGoal } from './space-shanghai-banks31-jiangnan-football';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Two wider fields to the east and a second pair to the west. The turf
// direction, box markings and the small centre circles follow the 2025
// opening photograph. The western pitch contains the OSM soccer point.
// https://www.openstreetmap.org/node/13464078213
function pitch(k: Landscape, white: Members, turf: Members, stripe: Members, field: typeof dockFields[number]) {
  const { left, right, top, bottom, halfWidth: a, halfDepth: b, x, z } = field;
  k.pad(turf, [[left,top],[right,top],[right,bottom],[left,bottom]], .017);
  const wide = a > 16;
  const n = wide ? 16 : 14;
  for (let j = 0; j < n; j += 2) {
    const l = top+(bottom-top)*j/n, r = top+(bottom-top)*(j+1)/n;
    k.fill(stripe, [[left,l],[right,l],[right,r],[left,r]], .026);
  }
  const line = (path: Plan, h = .044) => k.strip(white, path.map(([u,v]) => [x+u,z+v]), .102, h);
  const dot = (v: number) => k.post(white, x, z+v, .028, .052, .131, .131, 10);
  function arc(u: number, v: number, r: number, angle: number, reach: number, steps = 12) {
    line(Array.from({length:steps+1}, (_,i): Point => {
      const yaw = angle+reach*(2*i/steps-1);
      return [u+r*Math.cos(yaw),v+r*Math.sin(yaw)];
    }), .056);
  }
  line([[-a,-b],[a,-b],[a,b],[-a,b],[-a,-b]]);
  line([[-a,0],[a,0]], .05);
  dot(0);
  arc(0,0,wide ? 5.417 : 3.994,0,Math.PI,36);
  for (const s of signs) {
    const depth = wide ? 10.17 : 7.87, mark = wide ? 8.06 : 5.96;
    for (const [u,v] of [[wide ? 11.82 : 8.96,depth],[5.429,wide ? 4.168 : 3.112]])
      line([[-u,s*b],[-u,s*(b-v)],[u,s*(b-v)],[u,s*b]], .051);
    dot(s*(b-mark));
    const r = wide ? 4.22 : 3.27;
    arc(0,s*(b-mark),r,-s*Math.PI/2,Math.acos((depth-mark)/r));
    for (const t of signs) arc(t*a,s*b,.746,Math.atan2(-s,-t),Math.PI/4,7);
  }
}

function netting(k: Landscape, white: Members, posts: Members) {
  const { box, paint, steel } = k;
  const wire = paint('Pitch perimeter', 0x314b48, .136, .619, .043);
  const net = paint('White goal net', 0xd6d4c9, .065, .811, .105);
  wireNet(wire.material);
  wireNet(net.material);
  for (const {x,z,d,s} of footballGoals) {
    const frame=localFace(x,z-s*d/2,s<0 ? Math.PI : 0);
    footballGoal(white,net,frame,true);
  }
  const corners = new Map<string, { x:number, z:number, h:number }>();
  for (const {x,z,w,d,h} of footballFences) {
    const f = localFace(x,z,w>d ? 0 : Math.PI/2);
    const span = Math.max(w,d);
    const n = Math.ceil(span/3.763);
    sheet(wire,f,.081,h,-span/2,span/2,0,0,0,span,h);
    for (let i=0; i<=n; i++) {
      const u = span*(i/n-.5);
      const [x,,z] = f(u,0);
      const key = Math.round(x*1000)+'/'+Math.round(z*1000);
      if ((corners.get(key)?.h??0)<h) corners.set(key,{x,z,h});
    }
    for (const y of [.094,1.047,h*.62,h])
      posts.strut(f(-span/2,y),f(span/2,y),.074,5);
  }
  // A shared corner has a single upright, including where the lower
  // covered end screens terminate on the high lateral mesh.
  for (const {x,z,h} of corners.values()) {
    posts.strut([x,-.038,z],[x,h+.051,z],.096,6);
    box(steel,x,.214,z,.154,.418,.151);
    box(posts,x,h+.048,z,.116,.071,.114);
  }
  // Share the lane-side masts between adjacent pitches. Keep all
  // additional light boxes clear of the low western membrane edge.
  const led = paint('LED projectors', 0xfff3d8, .173, .366, 1.68);
  for (const {x,z} of footballLights) {
    const y = 10.457;
    k.post(steel,x,z,-.027,.563,.191,.184,8);
    k.post(white,x,z,.487,y,.113,.077,9);
    box(posts,x,y, z,.268,.194,2.287);
    for (const s of signs) {
      if ((s<0&&x<130)||(s>0&&x>165)) continue;
      for (let i=-1; i<=1; i++) {
        const v=z+i*.719;
        box(steel,x+s*.211,y+.017,v,.32,.748,.622);
        box(led,x+s*.387,y,v,.052,.611,.538);
        for (const t of signs) box(posts,x+s*.231,y+.142,v+t*.327,.444,.524,.049);
      }
    }
  }
}

// In the north-west corner the photograph shows a single, dark
// demountable cabin with a white door, two windows and a light roof.
function kiosk(k: Landscape, white: Members, posts: Members) {
  const {box,foundation,steel,granite} = k;
  const {x,z,w,d,h} = footballKiosk;
  const glass = k.paint('Kiosk glass', 0x456478, .339, .277, .061, 'glass');
  foundation(posts,x,h-.217,z,w,d);
  box(steel,x,h-.121,z,w+.246,.213,d+.209);
  box(white,x,h+.022,z,w+.312,.079,d+.277);
  for (let j=-6; j<=6; j++) box(white,x+j*.653,h+.071,z,.046,.047,d+.224);
  for (const s of signs) {
    const f = localFace(x,z+s*d/2,s>0 ? 0 : Math.PI);
    box(steel,0,.157,.038,w,.319,.142,f);
    for (const t of signs) {
      const u = t*2.518;
      box(steel,t*w/2,1.593,.073,.118,3.184,.152,f);
      box(white,u,1.728,.062,1.946,1.578,.149,f);
      for (const a of signs) sheet(glass,f,1.081,2.385,u+a*.451-.414,u+a*.451+.414,.156);
      box(white,u,.956,.174,2.128,.071,.328,f);
    }
    if (s>0) continue;
    box(white,0,1.322,.127,1.499,2.451,.143,f);
    sheet(glass,f,1.231,2.373,-.582,.582,.218);
    box(steel,-.584,1.137,.281,.187,.068,.145,f);
    box(white,0,2.771,.401,2.671,.136,.937,f);
    foundation(granite,0,.134,.419,2.231,.854,f);
  }
}

export const dockFootball: ShanghaiSite = {
  key: footballKey, ways: [], requires: [dockRoofWay,307448822],
  build(lots,material,_font,roads) {
    const k = landscape('Jiangnan No 68 Soccer Park',dockOrigin,dockAngle,lots,material,roads);
    const {paint,pad,granite,strip} = k;
    const white = paint('Pitch paint',0xe1e3db,.047,.671,.219);
    const posts = paint('Dark uprights',0x2c4441,.343,.592,.067);
    const turf = paint('Synthetic grass',0x497640,.037,.888,.081);
    const stripe = paint('Brushed stripes',0x659438,.042,.891,.09);
    bedding(turf.material);
    bedding(stripe.material);
    pad(granite,[[111.822,55.026],[191.921,55.026],[191.921,163.046],
      [177.271,166.064],[116.352,165.081],[111.822,160.216]],-.007);
    for (const field of dockFields) pitch(k,white,turf,stripe,field);
    // Drainage lines beside the transverse service path. The line ends
    // before the mast feet, preserving the route to all four pitches.
    for (const z of [111.742,113.319]) strip(posts,[[134.32,z],[191.913,z]],.147,.016);
    netting(k,white,posts);
    kiosk(k,white,posts);
    return k.build();
  },
};
