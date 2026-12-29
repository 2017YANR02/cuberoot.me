import { block, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-marina-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { wireNet } from './space-shanghai-tennis';
import { Members } from './space-shanghai-tower-members';

// East lock at rest. DQ's first three East Basin photographs show the
// inner gate below the red bridge, the bridge rail infill and the separate
// pale river gate with a yellow-capped inspection walkway and side slots.
// https://www.meipian.cn/38h9ihm0
// https://www.why.com.cn/wx/article/2020/01/29/15802629171305233928.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214190/439103
// Pixels 40–51 along the centre of the chamber locate the river gate.
// Its height, end seats, panel pitch and submerged draft are estimates.
// The water, route, signal pair, abutment lamps and existing bridge remain
// owned by the city, huishanEast, bankN01 and bankAB05.
const sides = [-1,1];
const origin: Point = [906,205];
const slope = Math.atan2(.6,46.1);
const gate = localFace(905.421-origin[0], 217.18-origin[1], slope);
const deck = 1.946;
type Paint = Record<'concrete'|'plate'|'steel'|'rubber'|'yellow'|'net', Members>;

// Rotate the metre coordinates, not the panel. The same filtered mesh as
// the city's sports enclosures keeps the diagonal wire visible up close.
function screen(m: Members, f: Face, l: number, r: number, low: number, high: number, d: number) {
  const uv = (x:number,y:number):Point => [(x+y)*Math.SQRT1_2,(y-x)*Math.SQRT1_2];
  const a=f(l,low,d), b=f(r,low,d), c=f(r,high,d), e=f(l,high,d);
  m.triangle(a,b,c,...uv(l,low),...uv(r,low),...uv(r,high));
  m.triangle(a,c,e,...uv(l,low),...uv(r,high),...uv(l,high));
}

function riverGate(m: Paint) {
  // Seven welded sections. The darker continuous backing is exposed in
  // the joints and at the waterline, well behind the upper rail.
  box(m.rubber, [14.34,2.078,2.217], [0,.819,0], gate);
  box(m.plate, [14.33,.109,2.314], [0,deck-.0545,0], gate);
  for (const side of sides) {
    for (let j=0; j<7; j++) {
      box(m.plate, [2.037,1.548,.072], [(j-3)*2.05,1.074,side*1.119], gate);
    }
    const z=side*.997;
    for (const y of [.143,.463,.78,1.036])
      box(m.steel, [14.298,.061,.061], [0,deck+y,z], gate);
    m.yellow.strut(gate(-7.146,deck+1.101,z), gate(7.146,deck+1.101,z), .092, 8);
    for (const end of sides) {
      box(m.steel, [.08,.107,.109], [end*7.145,deck+1.101,z], gate);
    }
    screen(m.net, gate, -7.129,7.129,deck+.132,deck+1.031,z);
    for (let j=0; j<=12; j++) {
      const x=(j-6)*1.175;
      box(m.steel, [.097,1.108,.098], [x,deck+.536,z], gate);
      box(m.steel, [.179,.062,.177], [x,deck+.021,z], gate);
      for (const h of [.238,.838]) {
        box(m.rubber, [.036,.039,.02], [x,deck+h,z+side*.052], gate);
      }
    }
  }
}

function receivers(m: Paint) {
  // Leave the old tide gauge west of the coping clear. The upright
  // guides sit in front of the original rubber stops at ±7.31 m.
  for (const side of sides) {
    const x=side*7.623;
    box(m.concrete, [.768,1.215,3.214], [x,1.324,0], gate);
    box(m.rubber, [.103,2.128,2.393], [side*7.2,.858,0], gate);
    // Seat the compression seals against the two wet faces, behind the
    // gate and north of the east wall lamp. The guide itself stands off.
    box(m.rubber, [.257,.963,.313], [side*7.352,.253,-.814], gate);
    for (const end of sides) {
      box(m.concrete, [.797,.466,.894], [x,2.153,end*1.158], gate);
      box(m.plate, [.886,.509,.722], [x,2.051,end*1.179], gate);
      box(m.steel, [.109,2.234,.143], [side*7.173,.933,end*1.225], gate);
    }
  }
  // Short steps to the landing on the control-room side, not a second
  // walkable bridge. All work stays south of way 1322937147.
  box(m.concrete, [2.506,1.674,3.453], [9.252,1.549,0], gate);
  box(m.concrete, [2.138,.733,3.361], [9.414,.365,0], gate);
  for (let j=0; j<3; j++) {
    const h=.151*(j+1);
    box(m.plate, [.278,h+.028,1.417], [7.32+j*.273,deck+h/2-.025,0], gate);
    box(m.steel, [.054,.042,1.39], [7.203+j*.273,deck+h-.023,0], gate);
  }
  for (const end of sides) {
    const z=end*1.282;
    for (const x of [7.544,8.893,10.256]) {
      box(m.steel, [.081,1.088,.085], [x,2.903,z], gate);
    }
    for (const h of [2.558,3.012,3.424]) {
      box(m.steel, [2.802,.057,.061], [8.898,h,z], gate);
    }
    box(m.steel, [.074,.762,.076], [-7.565,2.723,end*.998], gate);
    box(m.yellow, [.478,.072,.084], [-7.368,deck+1.098,end*.998], gate);
    box(m.yellow, [.085,1.104,.082], [10.164,2.913,end*1.198], gate);
    for (const [a,b] of [[.143,2.558],[.463,3.012],[1.101,3.424]]) {
      m.steel.strut(gate(7.112,deck+a,end*.997),gate(7.544,b,z),.066,4);
    }
  }
  for (const h of [2.968,3.429]) box(m.yellow,[.072,.069,2.416],[10.164,h,0],gate);
}

// Bolt-faced buffers along the two projecting cheeks. The river photograph
// shows the dark vertical returns under the pale curved coping. Follow the
// exact bay cuts in bankN01 and leave every existing opal lens unobstructed.
function apron(m: Paint, a: Point, b: Point, start: number, stop: number, offset: number) {
  const f=localFace(a[0]-origin[0],a[1]-origin[1],Math.atan2(b[1]-a[1],b[0]-a[0]));
  const bays=Math.max(1,Math.round((stop-start)/6.57)), pitch=(stop-start)/bays;
  const washer=(u:number,y:number,z:number) => {
    const p=f(u,y,z);
    let v=f(u+.025,y,z-.007);
    for (let i=1; i<=6; i++) {
      const t=i*Math.PI/3;
      const w=f(u+.025*Math.cos(t),y+.025*Math.sin(t),z-.007);
      m.steel.triangle(p,v,w);
      v=w;
    }
  };
  for (let i=0; i<bays; i++) {
    const u=start+pitch*i+Math.min(.6,pitch/3);
    for (const side of sides) {
      const x=u+side*.182;
      box(m.rubber,[.085,.651,.167],[x,.407,offset+.379],f);
      for (const y of [.379,.649]) washer(x,y,offset+.466);
    }
    box(m.rubber,[.429,.145,.174],[u,.204,offset+.383],f);
    box(m.steel,[.436,.024,.188],[u,.261,offset+.389],f);
    // The intermediate shoes terminate 16 mm below the champagne strip.
    const n=Math.round(pitch/1.93);
    for (let j=1; j<n; j++) {
      const x=u+pitch*j/n;
      box(m.rubber,[.291,.344,.222],[x,.236,offset+.347],f);
      box(m.steel,[.299,.034,.264],[x,.255,offset+.337],f);
      for (const side of sides) washer(x+side*.086,.348,offset+.462);
    }
  }
}

function buffers(m: Paint) {
  const k=Math.hypot(5,15.4)/5;
  apron(m,[913.2,222.7],[918.2,238.1],.18*k,4.88*k,.351);
  const bend: Point[] = [[877.18,236.38],[881.86,235.97],[886.05,234.84],[889.91,232.93],
    [892.97,230.52],[895.21,227.59],[896.66,224.27],[896.93,222.58]];
  for (let i=1; i<bend.length; i++) {
    const a=bend[i-1], b=bend[i];
    apron(m,a,b,0,Math.hypot(b[0]-a[0],b[1]-a[1]),-.074);
  }
}

function chamber(m: Paint) {
  // The two 46 m wall runs are skipped by the original continuous
  // railing to leave a crossing for the bridge. Return the rails to the
  // stone on either side without crossing the pivots or service stairs.
  for (const side of sides) {
    const x=side*7.643;
    for (const [left,right,count] of [[-28.02,-1.839,16],[1.838,4.421,2]]) {
      for (const height of [.884,1.108,1.421,1.805]) {
        const width=height>1.7 ? .079 : .036;
        box(m.steel, [width,width,right-left], [x,height,(left+right)/2], gate);
      }
      for (let j=0; j<=count; j++) {
        const d=left+(right-left)*j/count;
        box(m.steel, [.079,1.103,.082], [x,1.268,d], gate);
        box(m.rubber, [.163,.083,.174], [x,.762,d], gate);
      }
    }
  }
}

function innerGate(m: Paint) {
  // At mid-span the existing timber soffit is .536 above the local base.
  // Leave the amber stringers on both sides of it fully exposed.
  // The surveyed chamber centre lies 122 mm west of the lifting seam.
  // Step both seals below the height of the original recessed lamps.
  const f=localFace(905.828-origin[0],185.862-origin[1],Math.atan2(.26,18.8));
  box(m.rubber,[14.707,.719,.526],[0,.184,0],f);
  for (const side of sides) {
    box(m.rubber,[.154,.731,.574],[side*7.408,.1625,0],f);
    for (let j=-2; j<=2; j++) {
      box(m.plate,[2.908,.408,.056],[j*2.926,.324,side*.272],f);
    }
  }
  // Clip the mesh to the existing red deck's three slopes. The narrow
  // opening at centre follows the seam of the two lifting girders.
  const nodes = [
    [888.1,.035,185.62],[896.3,.814,185.73],
    [915.1,.814,185.99],[923.7,.035,186.11],
  ];
  for (let i=1; i<nodes.length; i++) {
    const [x,y,z]=nodes[i-1], [end,top,far]=nodes[i], width=end-x;
    const onDeck: Face=(u,h,d=0)=>[x+u-origin[0], y+h+(top-y)*u/width, z+d+(far-z)*u/width-origin[1]];
    for (const side of sides) {
      const d=side*2.15;
      const span = (l:number,r:number) => screen(m.net,onDeck,l,r,.202,.998,d);
      if (i===2) {
        span(.031,905.916-x);
        span(905.984-x,width-.031);
      } else {
        span(.031,width-.031);
      }
    }
  }
}

export const lock26: ShanghaiSite = {
  key: 'huishanEastLock26',
  ways: [],
  requires: [1322937147],
  build(lots, material) {
    const {g,finish,group}=block('Huishan East lock gates',origin,lots,material);
    const m: Paint = {
      concrete: new Members(g,exteriorFinish(finish('Weathered shoulders',0xb4a99a,.037,.766,.079),'dash')),
      plate: new Members(g,finish('Pale steel plating',0xc0c7c6,.29,.529,.123)),
      steel: new Members(g,finish('Galvanised rails',0x889799,.51,.398,.092)),
      rubber: new Members(g,finish('Gate rub strips',0x343b37,.095,.713,.028)),
      yellow: new Members(g,finish('Safety yellow cap',0xd9a733,.19,.486,.187)),
      net: new Members(g,wireNet(finish('Woven safety screen',0x6f7d7e,.43,.517,.102))),
    };
    // These transparent panels are single sheets with no rear volume.
    m.net.material.forceSinglePass=true;
    riverGate(m);
    receivers(m);
    chamber(m);
    buffers(m);
    innerGate(m);
    for (const batch of Object.values(m)) batch.flush();
    const root=group();
    for (const mesh of root.children) if (mesh.name===m.net.material.name) mesh.castShadow=false;
    return root;
  },
};
