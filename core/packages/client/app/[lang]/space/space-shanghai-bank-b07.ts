import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, counterclockwise, front, length, offsetPoint, onFace, panel, wall, wordmark,
  type Face, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// L-BOX, 233 Gaoyang Road, east warehouse. Hongkou identifies B as the
// three-storey, 3443 m² building. The six-storey west office has its own lot.
// https://www.shhk.gov.cn/003/003007/003007002/20160418/febe093f-8775-4a9d-8b10-a06eabe4bc39.html
// Street elevation and gate: https://urlou.com/upup/uploads/157354840883258.jpg
// Courtyard: https://cdn.vanshidc.com/wm/zhang-zhi-building/exterior-06-wm.jpg
// The four pilaster bays, blind corner and split lights face Gaoyang Road.
// Estimate the rear fenestration and shallow hip within OSM's 17 m height.
const way = 623029763;
type Site = ReturnType<typeof block>;
type Ink = THREE.Material;

function paint({ finish }: Site) {
  return {
    render: heritageFinish(finish('rose render',0xad3742,.018,.83,.036),'trim'),
    red: heritageFinish(finish('vermilion pilasters',0xcb2a39,.047,.62,.049),'trim'),
    band: heritageFinish(finish('oxblood reveals',0x77232e,.071,.71,.024),'trim'),
    iron: finish('cast frames',0x302932,.37,.42,.021),
    roof: heritageFinish(finish('weathered roof',0x625259,.19,.67,.018),'slate'),
    dark: heritageFinish(finish('smoked glass',0x465057,.29,.26,.037),'window'),
    warm: heritageFinish(finish('lit offices',0x5d6269,.23,.28,.51),'window'),
    pipe: finish('yellow pipe',0xdcad51,.22,.44,.092),
    enamel: finish('enamel',0xf5e5d2,.19,.39,.22),
  };
}
type Palette = ReturnType<typeof paint>;

function side(site: Site, m: Palette, f: Face, w: number, face: number) {
  const box = (x:number,y:number,d:number,b:number,h:number,t:number,mat:Ink) =>
    panel(site.g,f,[b,h,t],[x,y,d],mat);
  const atrium = face===0, street = face===2;
  const n = [4,7,4,8][face];
  const step = (w-1.56)/n;
  const left = -step*n/2;

  // The projecting piers are continuous past the two stringcourses.
  // Keep the passage behind the glazed link clear on the short west side.
  for (let j=0; j<=n; j++) {
    const x = left+j*step;
    const width = j===0 || j===n ? 1.482 : street ? 1.083 : .898;
    const d = atrium ? .14 : street ? .37 : .266;
    box(x,7.043,d/2-.079,width,13.762,d+.158,m.red);
    box(x,2.209,d-.047,width+.047,4.067,.164,m.red);
    for (const [y,h,t] of [[4.032,.136,.185],[4.503,.194,.241],[9.086,.121,.123],[13.73,.174,.203]]) {
      box(x,y,d+.024,width+.158,h,t,m.red);
    }
    box(x,.337,d-.031,width+.094,.367,.238,m.band);
    if (j>0 && j<n) {
      for (const s of [-1,1]) box(x+s*(width/2-.034),8.997,d+.009,.065,8.684,.072,m.band);
    }
  }

  // The opaque glass uses the existing deep-window material. The jambs,
  // transoms and cast sills remain actual geometry at pavement distance.
  const levels = [[.206,3.342],[5.761,8.175],[10.354,12.804]];
  for (const [level,[low,high]] of levels.entries()) {
    let cursor = -w/2;
    const fill = (end:number) => {
      if (end>cursor) box((cursor+end)/2,(low+high)/2,-.237,end-cursor,high-low,.458,m.render);
    };
    for (let j=0; j<n; j++) {
      if ((street && !j && level) || (face===3 && j===3)) continue;
      const x = left+(j+.5)*step;
      const door = level===0 && (street && !j || atrium && j===1);
      const wide = level===0 || atrium;
      const width = door ? 2.78 : street ? (wide ? 2.457 : 1.604) : wide ? step*.545 : 1.982;
      const bottom = level || door ? low : street ? .904 : .448;
      const h = high-bottom, y = (bottom+high)/2;
      fill(x-width/2);
      cursor = x+width/2;
      if (bottom>low) box(x,(low+bottom)/2,-.227,width,bottom-low,.454,m.render);
      const lit = ((j+1)*(j+face*3+1)+level*7+face*2)%17<7;
      box(x,y,-.296,width+.052,h+.03,.09,lit ? m.warm : m.dark);
      for (const s of [-1,1]) {
        box(x+s*(width/2-.038),y,-.184,.102,h+.023,.176,m.iron);
        box(x,y+s*(h/2-.044),-.164,width-.134,.104,.199,m.iron);
      }
      // The low pane next to the circled B is a single frosted light.
      if (!(face===1 && j===0 && level===0)) {
        if (wide) box(x,y,-.128,.073,h-.125,.132,m.iron);
        box(x,y+(door ? .72 : wide ? .465 : -.045),-.119,width-.094,.083,.161,m.iron);
      }
      box(x,high+.089,.014,width+.356,.185,.229,m.red);
      if (door) {
        box(x,.159,.084,width+.21,.229,.962,m.roof);
        if (street) {
          // Three risers between the Gaoyang pavement and the loading door.
          for (let i=0; i<3; i++) {
            const top = .117-.156*i;
            box(x,(top-.43)/2,.701+.321*i,width+.319+.068*i,top+.43,.371,m.roof);
          }
        }
        for (const s of [-1,1]) {
          box(x+.141*s,1.338,-.047,.044,.718,.066,m.enamel);
          for (const dy of [-.286,.286]) box(x+.141*s,1.338+dy,-.145,.051,.042,.246,m.iron);
        }
      } else {
        box(x,bottom-.058,-.006,width+.241,.147,.39,m.red);
        if (street || face===1) box(x,bottom-.139,.053,width+.067,.068,.185,m.band);
      }
    }
    fill(w/2);
  }
}

function courtyard(site:Site, m:Palette, font:Font,
  frontWall:Face, west:Face, span:number) {
  const { g } = site;
  // South-west corner. The entrance of the atrium itself belongs to A.
  const f:Face = (x,h,d) => frontWall(x-span/2,h,d);
  const box = (x:number,y:number,d:number,b:number,h:number,t:number,mat:Ink) =>
    panel(g,f,[b,h,t],[x,y,d],mat);
  for (let i=0; i<7; i++) box(.78,.708+i*.462,.299,1.517,.012,.009,m.band);
  for (const y of [3.537,3.715]) box(.771,y,.337,1.58,.047,.148,m.red);
  box(.771,3.624,.31,1.509,.147,.064,m.band);
  const emblem = new THREE.TorusGeometry(.214,.024,5,24);
  onFace(g,f,emblem.translate(.87,3.056,.314),m.enamel);
  wordmark(g,f,font,'B',[.87,3.056,.292],.29,.247,m.enamel,{depth:.039,weight:0,curveSegments:3});
  const arrow = new THREE.Shape([new THREE.Vector2(1.17,2.923),
    new THREE.Vector2(1.279,3.056),new THREE.Vector2(1.17,3.189)]);
  onFace(g,f,new THREE.ExtrudeGeometry(arrow,{depth:.041,bevelEnabled:false}).translate(0,0,.285),m.enamel);

  // The yellow riser bends round the corner and continues inside the
  // glazed court. Brackets overlap the west piers, clear of the doors.
  const pipe = [f(.36,.062,.486),f(.36,3.911,.486),f(.354,4.052,.486),
    f(.291,4.141,.486),f(.162,4.183,.486),f(-.148,4.183,.459),
    f(-.325,4.183,.334),west(0,4.183,.392),west(-.494,4.183,.392),
    west(-1.144,4.183,.392),west(-1.683,3.756,.392),west(-2.16,3.756,.392)];
  const line = new THREE.CatmullRomCurve3(pipe.map(p=>new THREE.Vector3(...p)));
  line.getUtoTmapping = t=>t;
  g.add(new THREE.TubeGeometry(line,33,.11,10),m.pipe);
  g.beam(pipe[pipe.length-1],west(-26.18,3.756,.392),.22,m.pipe,.22,true);
  for (const x of [-.89,-7.41,-13.94,-20.46,-26.04]) {
    panel(g,west,[.135,.108,.42],[x,x>-1 ? 4.141 : 3.728,.219],m.iron);
  }
  for (const y of [.663,2.451,3.827]) {
    box(.36,y,.378,.207,.063,.321,m.iron);
    g.add(new THREE.CylinderGeometry(.126,.126,.072,12),m.band,f(.36,y,.486));
  }
  box(1.24,-.133,.519,2.384,.594,1.217,m.roof);
  box(1.79,.262,.592,.493,.276,.537,m.iron);
  g.beam(f(1.79,.268,.592),f(1.79,1.278,.592),.24,m.pipe,.24,true);
  for (const y of [.44,1.154]) g.add(new THREE.CylinderGeometry(.172,.172,.083,12),m.iron,f(1.79,y,.592));
  for (const x of [1.071,2.171]) box(x,.566,.953,.081,1.126,.083,m.iron);
  for (const h of [.438,1.078]) {
    box(1.621,h,.959,1.177,.105,.085,m.pipe);
    for (let j=0; j<6; j++) {
      const bar = new THREE.BoxGeometry(.087,.101,.024);
      const p = bar.attributes.position;
      for (let k=0; k<p.count; k++) p.setX(k,p.getX(k)+.574*p.getY(k));
      onFace(g,f,bar.translate(1.146+j*.186,h,.996),m.iron);
    }
  }
}

// Match the two occupied landings of the glazed link at the west wall.
// Their aluminium threshold and jamb depths are inferred from the atrium.
function linkDoors(site:Site,m:Palette,west:Face) {
  const {g} = site;
  for (const y of [4.31,8.77]) {
    const u = -13.66;
    panel(g,west,[1.977,2.826,.391],[u,y+1.402,.178],m.red);
    panel(g,west,[1.842,2.749,.095],[u,y+1.364,.378],m.iron);
    for (const s of [-1,1]) {
      panel(g,west,[.828,2.51,.042],[u+s*.447,y+1.347,.434],m.dark);
      panel(g,west,[.041,.53,.067],[u+s*.117,y+1.092,.469],m.enamel);
    }
    panel(g,west,[1.82,.058,.084],[u,y+2.243,.432],m.iron);
    panel(g,west,[1.881,.054,.262],[u,y+.018,.383],m.iron);
  }
}

function roof(site:Site, m:Palette, plan:Plan) {
  const { g } = site;
  const xz = (u:number,v:number) => between(between(plan[0],plan[1],v),between(plan[3],plan[2],v),u);
  const cap = [xz(.254,.469),xz(.254,.531),xz(.746,.531),xz(.746,.469)];
  const eave = counterclockwise(plan), ridge = counterclockwise(cap);
  wall(g,eave,14.336,16.872,m.roof,ridge);
  g.extrude({points:ridge},16.8,.2,m.iron);
  const point = ([x,z]:Point,y:number) => [x,y,z] as [number,number,number];
  for (let i=0; i<4; i++) {
    const j = (i+1)%4;
    g.beam(point(eave[i],14.328),point(ridge[i],16.867),.159,m.iron,.125);
    // Keep the seams normal to the eave and stop them at each hip.
    // The skew parcel makes each facet slightly non-planar: bend each
    // seam where it crosses the diagonal used by wall().
    const a = eave[i], b = eave[j], width = length(a,b);
    const station = ([x,z]:Point) => ((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(width*width);
    const l = station(ridge[i]), r = station(ridge[j]);
    const rise = (p:Point,q:Point,u:number) => point(between(p,q,u),14.345+2.536*u);
    const count = Math.round(width/1.714);
    for (let k=1; k<count; k++) {
      const t = k/count;
      const foot = point(between(a,b,t),14.345);
      if (t<l) {
        g.beam(foot,rise(a,ridge[i],t/l),.047,m.iron,.052);
      } else {
        const bend = rise(b,ridge[i],(1-t)/(1-l));
        const tip = t>r ? rise(b,ridge[j],(1-t)/(1-r))
          : point(between(ridge[i],ridge[j],(t-l)/(r-l)),16.881);
        g.beam(foot,bend,.047,m.iron,.052);
        g.beam(bend,tip,.047,m.iron,.052);
      }
    }
  }
}

export const bankB07: ShanghaiSite = {
  key: 'bankB07',
  ways: [way],
  build(lots,material,font) {
    const site = block('Changzhi L-BOX B',[-185,-84],lots,material);
    const { g } = site;
    const plan = site.outline(way), m = paint(site);
    const path = [plan[3],...plan,plan[0]];
    const inset = (d:number) => plan.map((_,i)=>offsetPoint(path,i+1,d));
    // block() places datum zero at -0.65 m. Carry the full OSM footprint
    // below the city terrain (-1.002 m) while preserving the 17 m ridge.
    g.extrude({points:plan},-.43,.636,m.band);
    g.extrude({points:inset(-.397)},.152,13.883,m.band);
    for (const [a,b] of [[3.342,5.761],[8.175,10.354],[12.804,14.226]]) {
      g.extrude({points:plan},a,b-a,m.render);
    }
    for (const [y,h,d,stock] of [
      [3.956,.119,.215,m.band],[4.122,.209,.144,m.red],[4.386,.174,.32,m.red],
      [8.987,.159,.195,m.red],[13.595,.122,.172,m.band],[13.832,.277,.238,m.red],
      [14.142,.211,.278,m.red],[14.226,.174,.386,m.iron],
    ] as const) g.extrude({points:inset(d)},y,h,stock);
    const faces = plan.map((p,i)=>front(plan[(i+1)%4],p));
    faces.forEach((f,i)=>side(site,m,f,length(plan[i],plan[(i+1)%4]),i));
    const west:Face = (u,y,d)=>faces[0](u+length(plan[0],plan[1])/2,y,d);
    courtyard(site,m,font,faces[1],west,length(plan[1],plan[2]));
    if (lots.has('way/623029759')) linkDoors(site,m,west);
    roof(site,m,inset(.278));
    return site.group();
  },
};
