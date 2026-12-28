import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { between, block, front, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// East side of Yaojiang Road, between Yaohua and Deheng roads.
// https://www.openstreetmap.org/way/862247039
// https://www.openstreetmap.org/way/862247051
// Vantor 2025-04-07. Retain the break in the old continuous bar, its
// short transverse roofs and the aqua parking court visible from above.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107165/219522
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// The earlier street views show two-storey white panels, grey battens,
// blue fascias, three-light windows and the white and blue perimeter.
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001011402230035O&pos=1_3&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122012031115380317I&pos=1_7&z=4
// Module heights, access, window occupancy, vehicles and trees are inferred.
const row = 862247039, hut = 862247051;
const level = 3.04, floor = .165, eave = floor+2*level;

function finishes({g, finish}: ReturnType<typeof block>) {
  return {
    concrete: new Members(g, exteriorFinish(finish('Weathered paving', 0x999e9d, .04, .86, .013), 'tarmac')),
    coat: new Members(g, finish('Green parking court', 0x55877e, .05, .81, .012)),
    panel: new Members(g, finish('Ivory sheet', 0xe0dfd8, .18, .63, .027)),
    blue: new Members(g, finish('Cobalt flashing', 0x396689, .37, .46, .031)),
    dark: new Members(g, finish('Deep recess', 0x25373e, .13, .57, .012)),
    glass: new Members(g, regentGlass(finish('Sliding glass', 0x87a7b6, .16, .22))),
    amber: new Members(g, finish('Ochre curtain', 0xd8b06b, .03, .67, .23)),
    lit: new Members(g, finish('Occupied room', 0xffe6bf, .03, .47, 1.07)),
    privet: new Members(g, finish('Evergreen hedge', 0x405939, .01, .92, .012)),
    foliage: new Members(g, plantMaterial(finish('Tree canopy', 0x789358, .015, .93))),
  };
}
type Palette = ReturnType<typeof finishes>;

function sheet(m: Members, f: Face, l: number, r: number, b: number, t: number, d = 0) {
  m.quad(f(l,b,d),f(r,b,d),f(r,t,d),f(l,t,d),0,0,t-b,r-l);
}

// The white skin stops at the jambs. Set the three leaves on staggered
// tracks in front of a shadow box deep enough to see the side reveals.
function moduleBay(m: Palette, f: Face, x: number, pitch: number, y: number, key: number, door: boolean) {
  const w = door ? 1.06 : Math.min(pitch*.61, 1.87);
  const l = x-w/2, r = x+w/2, top = y+2.235, low = y+(door ? .038 : .993);
  const a = x-pitch/2, b = x+pitch/2;
  sheet(m.panel,f,a,l,y,y+level);
  sheet(m.panel,f,r,b,y,y+level);
  sheet(m.panel,f,l,r,y,low);
  sheet(m.panel,f,l,r,top,y+level);
  const deep = door ? -.208 : -.91;
  const state = (key*key*20+key*17+Math.floor(key/3)*7)%29;
  const light = state < 9 ? m.lit : m.dark;
  sheet(light,f,l,r,low,top,deep);
  m.concrete.quad(f(l,low,deep),f(l,top,deep),f(l,top,0),f(l,low,0));
  m.concrete.quad(f(r,low,0),f(r,top,0),f(r,top,deep),f(r,low,deep));
  m.concrete.quad(f(l,low,0),f(r,low,0),f(r,low,deep),f(l,low,deep));
  light.quad(f(l,top,deep),f(r,top,deep),f(r,top,0),f(l,top,0));
  for (const u of [l,r]) m.concrete.strut(f(u,low,-.039),f(u,top,-.039),.073,4,.158);
  for (const v of [low,top]) m.concrete.strut(f(l-.041,v,-.035),f(r+.041,v,-.035),.158,4,.082);
  if (door) {
    sheet(key%3 === 0 ? m.blue : m.concrete,f,l,r,low,y+1.57,-.076);
    sheet(m.glass,f,l,r,y+1.57,top,-.084);
    m.dark.strut(f(l,y+1.57,-.053),f(r,y+1.57,-.053),.076);
    solid(m.dark,f,[r-.17,y+1.065,-.011],[.169,.037,.117]);
  } else {
    const drop = state>=9 && state<16 ? 1.188 : state<3 ? .42 : .152;
    if (state<16) sheet(state===3 ? m.panel : m.amber,f,l,r,top-drop,top,-.204);
    if (light===m.lit && state%2) {
      sheet(m.dark,f,x-.51,x-.13,low,low+.319,-.59);
      m.concrete.strut(f(l,low+.081,-.487),f(r,low+.081,-.487),.087);
    }
    for (let i=0; i<3; i++) {
      const u = l+i*w/3;
      sheet(m.glass,f,u,u+w/3,low,top,i===1 ? -.092 : -.053);
      if (i) {
        sheet(m.dark,f,u-.023,u+.023,low,top,-.017);
        const edge = i===1 ? u+.023 : u-.023;
        const from = i===1 ? -.104 : -.017, to = i===1 ? -.017 : -.104;
        m.dark.quad(f(edge,low,from),f(edge,top,from),f(edge,top,to),f(edge,low,to));
      }
    }
    const lip = low-.035;
    m.panel.quad(f(l-.06,lip,.156),f(r+.06,lip,.156),f(r+.06,lip,-.061),f(l-.06,lip,-.061));
    sheet(m.panel,f,l-.06,r+.06,lip-.046,lip,.156);
  }
}

function cap(m: Palette, f: Face, start: number, end: number, back: number, lip: number, h: number, rise: number) {
  const left = start-.13, right = end+.13, rear = back-.19, front = lip+.17, ridge = (lip+back)/2;
  const point = (u: number, d: number) => f(u,h+(d===ridge ? rise : 0),d);
  for (const [a,b] of [[rear,ridge],[ridge,front]]) {
    m.panel.quad(point(left,a),point(left,b),point(right,b),point(right,a));
  }
  for (const u of [left,right]) {
    const a = point(u,rear), b = point(u,ridge), c = point(u,front);
    if (u===left) m.panel.triangle(c,b,a);
    else m.panel.triangle(a,b,c);
    m.blue.chain([a,b,c],.091);
  }
  for (const d of [rear,front]) solid(m.blue,f,[(left+right)/2,h-.071,d],[right-left,.164,.081]);
  m.panel.strut(point(left,ridge),point(right,ridge),.106);
  const seams = Math.ceil((right-left)/1.25);
  for (let i=1; i<seams; i++) {
    const u = left+(right-left)*i/seams;
    m.panel.chain([point(u,rear),point(u,ridge),point(u,front)],.042,4,false,.055);
  }
}

function range(m: Palette, axis: Face, a: number, b: number, rear: number, lip: number, count: number) {
  const pitch = (b-a)/count, mid = (a+b)/2, depth = lip-rear;
  const face: Face = (u,y,d=0) => axis(u,y,lip-1.18+d);
  const east: Face = (u,y,d=0) => axis(-u,y,rear-d);
  solid(m.concrete,axis,[mid,-.07,(lip+rear)/2],[b-a+.18,.47,depth+.23]);
  solid(m.panel,axis,[mid,floor+level-.089,(lip+rear)/2],[b-a,.178,depth]);
  solid(m.panel,axis,[mid,eave-.065,(lip+rear)/2],[b-a,.128,depth]);
  for (const f of [face,east]) {
    for (let i=0; i<=count; i++) {
      const u = (f===face ? a : -b)+i*pitch;
      m.concrete.strut(f(u,floor,.021),f(u,eave,.021),.074);
      if (i===count) break;
      for (let j=0; j<2; j++) {
        const key = (a<0 ? 13 : 37) + (f===east ? 19 : 0) + i*5+j*11;
        const door = f===face && (i%3===1 || (a<0 ? i===count-1 : i===0));
        moduleBay(m,f,u+pitch/2,pitch,floor+j*level,key,door);
      }
    }
    m.concrete.strut(f(f===face ? a : -b,floor+level,.022),f(f===face ? b : -a,floor+level,.022),.106);
  }
  for (const sign of [-1,1]) {
    const end: Face = (u,y,d=0) => axis((sign<0 ? a : b)+d*sign,y,(rear+lip-1.18)/2-u*sign);
    const width = depth-1.18;
    for (let j=0; j<2; j++) {
      moduleBay(m,end,0,width,floor+j*level,(sign+2)*7+j+count,false);
    }
    for (const u of [-.315,.315]) {
      m.concrete.strut(end(width*u,floor,.034),end(width*u,eave,.034),.078);
    }
    const pipe = width*.467*sign;
    m.blue.chain([end(pipe,eave-.105,.061),end(pipe,eave-.421,.155),
      end(pipe,.327,.155),end(pipe,.119,.34)],.099,6);
  }
  cap(m,axis,a,b,rear,lip,eave,.318);

  // The ground-floor porch and the open upper walkway share the line
  // of blue posts. End returns leave the central landing accessible.
  const deck = floor+level;
  solid(m.blue,axis,[mid,deck-.121,lip],[b-a,.168,.125]);
  for (let i=0; i<=count; i++) {
    const u = a+i*pitch;
    m.blue.strut(axis(u,floor,lip-.06),axis(u,eave,lip-.06),.088);
    m.blue.strut(axis(u,deck-.618,lip-.06),axis(u,deck-.071,lip-.616),.068);
    if (i<count && i%3===1) {
      for (const y of [deck,deck+level]) {
        solid(m.lit,axis,[u+pitch/2,y-.194,lip-1.061],[.82,.067,.254]);
      }
    }
  }
  const freeEnd = a<0 ? a : b;
  for (const y of [deck+.39,deck+.715,deck+1.046]) {
    m.blue.strut(axis(a,y,lip-.063),axis(b,y,lip-.063),.054);
    m.blue.strut(axis(freeEnd,y,lip-.063),axis(freeEnd,y,lip-1.191),.054);
  }
  for (let i=0; i<count; i++) {
    const u = a+(i+.5)*pitch;
    m.concrete.strut(axis(u,deck,lip-.063),axis(u,deck+1.046,lip-.063),.052);
  }
}

function stair(m: Palette, f: Face) {
  const top = floor+level, foot = -2.66, end = 2.3, n = 18, run = (end-foot)/n;
  solid(m.concrete,f,[7.86,top-.09,2.875],[2.34,.18,1.15]);
  for (let i=0; i<n; i++) {
    const d = foot+run*(i+.5), y = top*(i+1)/(n+1);
    solid(m.concrete,f,[7.86,y-.031,d],[1.36,.062,run+.017]);
    if (i%4===0 || i===n-1) {
      for (const x of [7.23,8.49]) m.blue.strut(f(x,y,d),f(x,y+1.029,d),.052);
    }
  }
  for (const x of [7.23,8.49]) {
    m.blue.strut(f(x,.023,foot),f(x,top-.127,end),.102,4,.189);
    for (const y of [.51,1.031]) m.blue.strut(f(x,.074+y,foot),f(x,top+y,end),.056);
  }
  for (const y of [.39,.715,1.046]) m.blue.strut(f(6.77,top+y,3.398),f(8.95,top+y,3.398),.054);
}

function outbuildings(site: ReturnType<typeof block>, m: Palette, f: Face) {
  const p = site.outline(hut);
  site.g.extrude({points:p},-.29,.425,m.concrete.material);
  const west = front(p[0],p[1]);
  for (let i=0; i<4; i++) {
    const next = p[(i+1)%4], side = front(p[i],next);
    const span = Math.hypot(next[0]-p[i][0],next[1]-p[i][1]);
    if (i===0 || i===3) {
      const w = span/2;
      moduleBay(m,side,-w/2,w,.135,17+i,i===0);
      moduleBay(m,side,w/2,w,.135,11+i,false);
    } else {
      sheet(m.panel,side,-span/2,span/2,.135,.135+level);
    }
    m.blue.strut(side(-span/2,.135),side(-span/2,.135+level),.117);
  }
  cap(m,west,-2.63,2.63,-4.44,0,.135+level,.219);
  solid(m.blue,west,[-1.31,2.682,.56],[1.81,.11,1.153]);
  solid(m.lit,west,[-1.31,2.599,.418],[.812,.05,.15]);

  // Transverse ranges on the north and south edges of the yard.
  for (const [u,start,end,width,n] of [[-29.56,3.86,21.37,4.65,5],[27.54,10.04,22.97,4.44,4]]) {
    const sign = u<0 ? 1 : -1;
    const side: Face = (x,y,d=0) => f(u+sign*(width/2+d),y,(end+start)/2-x*sign);
    const span = end-start, rise = u<0 ? .201 : .128;
    solid(m.concrete,side,[0,-.036,-width/2],[span+.138,.35,width+.17]);
    for (let k=0; k<n; k++) {
      const x = (k+.5-n/2)*span/n;
      moduleBay(m,side,x,span/n,.139,7*k+n,k===1 || k===n-1);
      m.concrete.strut(side(x-span/(2*n),.139,.036),side(x-span/(2*n),3.179,.036),.081);
    }
    sheet(m.panel,(x,y,d=0)=>side(-x,y,-width-d),-span/2,span/2,.139,3.179);
    for (const s of [-1,1]) {
      const endFace: Face = (x,y,d=0) => side(s*(span/2+d),y,-width/2-s*x);
      sheet(m.panel,endFace,-width/2,width/2,.139,3.179);
      sheet(m.dark,endFace,-.86,.86,1.74,2.535,.01);
      for (let i=0; i<5; i++) solid(m.concrete,endFace,[0,1.78+i*.17,.082],[1.764,.086,.179]);
    }
    cap(m,side,-span/2,span/2,-width,0,3.179,rise);
  }
}

function parked(site: ReturnType<typeof block>, m: Palette, f: Face, yaw: number, x: number, d: number, paint: Members) {
  const p: Face = (u,y,z=0) => f(x+u,(x>0 ? .033 : 0)+y,d+z);
  const saloon = paint===m.dark;
  const profile = (y: number, half: number, a: number, b: number) => {
    const edge: Plan = [[-half+.21,a],[half-.21,a],[half,a+.24],[half,b-.26],
      [half-.19,b],[-half+.19,b],[-half,b-.26],[-half,a+.24]];
    return edge.map(([u,z]) => p(u,y,z));
  };
  const foot = profile(.188,.834,-2.14,2.084);
  const sill = profile(.731,.89,-2.207,2.161);
  const window = profile(.883,.865,-1.47,1.73);
  const roof = profile(saloon ? 1.374 : 1.546,.711,-.69,saloon ? 1.084 : 1.464);
  for (const [i,r] of [foot,sill,window].entries()) {
    const next = [sill,window,roof][i];
    for (let j=0; j<8; j++) {
      const k = (j+1)%8;
      const skin = i===2 ? j%2 ? paint : m.dark : paint;
      skin.quad(r[j],next[j],next[k],r[k]);
    }
  }
  for (let i=1; i<7; i++) paint.triangle(roof[0],roof[i+1],roof[i]);
  for (const sign of [-1,1]) {
    m.concrete.strut(p(sign*.865,.869,.14),p(sign*.711,saloon ? 1.374 : 1.546,.19),.077);
    solid(m.panel,p,[sign*.597,.62,-2.195],[.294,.111,.035]);
    solid(m.blue,p,[sign*.66,.618,2.164],[.224,.118,.032]);
    for (const z of [-1.383,1.37]) {
      const tire = new CylinderGeometry(.319,.319,.204,8);
      site.g.add(tire.rotateZ(Math.PI/2).rotateY(-yaw),m.dark.material,p(.797*sign,.319,z));
      const wheel = new CylinderGeometry(.179,.179,.038,6);
      site.g.add(wheel.rotateZ(Math.PI/2).rotateY(-yaw),m.concrete.material,p(.9*sign,.319,z));
    }
  }
}

function courtyard(site: ReturnType<typeof block>, m: Palette, f: Face, yaw: number) {
  // The paving only just clears the rear eaves, leaving the aisle east
  // of the two bars free. Stop the access apron at the existing road.
  const outline: Plan = [[-39,-4.21],[27.22,-4.21],[31.28,-3.46],[40.32,-1.17],
    [41.05,46.7],[38.73,52.08],[38.73,57.45],[31.68,57.21],[31.68,51.87],
    [-35.84,50.04],[-39,43.77]];
  site.g.extrude({points:outline.map(([x,z])=>planPoint(f,x,z))},-.35,.35,m.concrete.material);
  solid(m.coat,f,[18.092,-.032,26.769],[22.66,.13,42.88]);
  // Marks, low wheel stops and two short perpendicular ranks match the
  // change in alignment of the stalls at the south gate.
  function stripe(u: number, z: number, w: number, depth: number, h = .045) {
    const x = u-w/2, d = z-depth/2;
    m.panel.quad(f(x,h,d),f(x,h,d+depth),f(x+w,h,d+depth),f(x+w,h,d));
  }
  for (let i=0; i<=8; i++) {
    const u = 7.14+i*2.726;
    stripe(u,45.456,.087,5.25);
    if (i!==8) solid(m.dark,f,[u+1.363,.094,47.139],[1.649,.123,.136]);
    if (i<4) stripe(u,8.075,.089,5.191);
  }
  stripe(18.044,47.999,21.844,.094);
  for (let i=0; i<=5; i++) stripe(26.612,25.55+i*2.72,5.297,.089);
  for (let i=0; i<8; i++) stripe(9.18+i*2,24.12,.777,.112);
  parked(site,m,f,yaw,11.18,45.37,m.panel);
  parked(site,m,f,yaw,19.47,45.64,m.dark);
  parked(site,m,f,yaw,22.06,45.38,m.concrete);
  parked(site,m,f,yaw,8.55,7.866,m.panel);
  for (let j=0; j<5; j++) stripe(-27.74+j*2.688,43.762,.078,5.293,.014);
  parked(site,m,f,yaw,-18.321,43.62,m.panel);

  const wall = (u: number) => 50.73+u*.03;
  const first = -35.7, last = 30.21;
  m.panel.strut(f(first,1.025,wall(first)),f(last,1.025,wall(last)),.147,4,2.166);
  m.blue.strut(f(first,2.123,wall(first)),f(last,2.123,wall(last)),.211,4,.145);
  for (let i=0; i<=14; i++) {
    const u = first+(last-first)*i/14;
    solid(m.blue,f,[u,1.021,wall(u)],[.43,2.312,.337]);
    solid(m.concrete,f,[u,2.205,wall(u)],[.52,.099,.445]);
  }
  solid(m.concrete,f,[35.177,-.091,51.441],[10.01,.216,1.05]);
  solid(m.blue,f,[30.444,.608,47.912],[.44,1.26,.565]);
  solid(m.panel,f,[34.05,.959,47.912],[7.064,.131,.102]);
  for (let j=0; j<7; j++) solid(m.blue,f,[31.031+j,.959,47.912],[.337,.136,.115]);
  for (const z of [9.4,22.56,35.49]) {
    solid(m.dark,f,[39.823,-.029,z],[.422,.087,1.37]);
    for (let j=0; j<8; j++) {
      m.concrete.strut(f(39.579,.018,z-.595+j*.17),f(40.065,.018,z-.595+j*.17),.058,4,.017);
    }
  }

  // Pockets of shrubs and street trees stay outside the untouched
  // U-shaped footprint between the shelters and the west boundary.
  for (const [u,z,w,d] of [[-41.316,24.76,4.07,38.68],[42.792,28.369,4.696,39.87],
    [-2.722,53.311,64.7,2.24]]) {
    solid(m.privet,f,[u,-.149,z],[w,.46,d]);
    const count = Math.ceil(Math.max(w,d)/2.316);
    for (let j=0; j<count; j++) {
      const t = (j+.5)/count-.5;
      const x = u+(w>d ? w*t : .427*Math.cos(j*3.7));
      const offset = z+(w>d ? .39*Math.sin(j*2.894) : d*t);
      const h = .493+.312*Math.cos(j*2.147);
      const bush = new IcosahedronGeometry(1,0).rotateY(j*1.083)
        .scale(w>d ? 1.67 : 1.265,.476+h*.694,w>d ? .766 : 1.773);
      site.g.add(bush,m.privet.material,f(x,h*.689,offset));
    }
  }
  for (const [u,d,h,r] of [[-40.722,12.231,6.33,2.58],[-41.24,32.391,7.729,2.936],
    [-23.4,52.914,5.63,2.195],[16.691,53.684,6.119,2.027],[42.312,36.291,6.728,2.549]]) {
    tree(site.g,f(u,-.08,d),h,r,m.dark.material,m.foliage.material);
  }
}

export const bankQ08: ShanghaiSite = {
  key: 'bankQ08', ways: [row,hut],
  build(lots, material) {
    const site = block('Yaojiang west yard', [-2916.425,9399.35], lots, material);
    site.g.group.position.y = -.77;
    const [a,b,c,d] = site.outline(row);
    const north = between(a,b,.5), south = between(c,d,.5);
    const yaw = Math.atan2(south[1]-north[1],south[0]-north[0]);
    const f = localFace(...between(north,south,.5),yaw);
    const m = finishes(site);
    courtyard(site,m,f,yaw);
    range(m,f,-31.137,6.785,-3.35,3.461,12);
    range(m,f,8.936,27.655,-2.89,3.482,6);
    stair(m,f);
    outbuildings(site,m,f);
    for (const part of Object.values(m)) part.flush();
    return site.group();
  },
};
