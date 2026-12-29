import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, localFace, panel, removeCollinearCaps,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Jian'ai Mansion, 8 Changyang Road. The district confirms mixed use.
// https://www.shhk.gov.cn/xwzx/002005/20200214/10a96e90-0266-4002-a2d3-3fd9c5e3671a.html
// https://mfang.58.com/sh/xinfang/xq100574682/ (facade and entrance photos)
// The OSM height is a 12 m fallback. Listings count 26 or 27 levels. Fit
// five podium levels, 21 upper floors and the roof plant to the footprint.
// https://shangban.58.com/sh/xiezilou/fy3505435611763200x.shtml
const way = 1320150891;
const grade = -.37, terrace = 19.45, rise = 3.1, floors = 21;
const roof = terrace + rise*floors;

function kit(lots: Lot, material: MaterialFactory) {
  const site = block("Jian'ai Mansion", [499,-244], lots, material);
  const { finish } = site;
  const pink = exteriorFinish(finish('Rose ceramic',0xb78879,.04,.57,.086),'tile');
  const buff = exteriorFinish(finish('Blush porcelain',0xd9b4a0,.056,.49,.105),'tile');
  const granite = exteriorFinish(finish('Split granite',0x95877c,.035,.69,.064),'ashlar');
  const silver = finish('Brushed alloy',0xcac9bf,.48,.32,.125);
  const metal = finish('Bronze frames',0x493a37,.45,.36,.044);
  const shade = finish('Deep reveals',0x423034,.07,.61,.045);
  const light = finish('Entry soffit lights',0xffdaa4,.12,.31,1.78);
  const blue = new Members(site.g, curtain(finish('Cobalt arcade',0x286082,.51,.18,.003),'entrance'));
  const glass = new Members(site.g, curtain(finish('Bay windows',0x506476,.39,.205,.003),'apartment'));
  const trim = new Members(site.g, metal), sill = new Members(site.g, silver);
  const recess = new Members(site.g, shade);
  const plan = site.outline(way);
  // The long south-east lot edge sets the azimuth. Author the stepbacks
  // in that metre frame rather than rotating the exported group.
  const [[x,z],[u,v]] = plan;
  const grid = localFace(x,z,Math.atan2(v-z,u-x));
  const at = (a: number, b: number): Point => {
    const [px,,pz] = grid(a,0,b);
    return [px,pz];
  };
  return { ...site, pink, buff, granite, silver, metal, shade, light, blue,
    glass, trim, sill, recess, plan, at, grid };
}
type Kit = ReturnType<typeof kit>;

function nameplate(k: Kit, f: Face, font: Font) {
  // The stone wall carries two rows of polished letters, right of the door.
  for (const [i, character] of [...'建爱大厦'].entries()) {
    const glyph = new THREE.ExtrudeGeometry(font.generateShapes(character,1),
      {depth:.068,bevelEnabled:false,curveSegments:2});
    glyph.computeBoundingBox();
    const box = glyph.boundingBox!, centre = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scale = .694 / Math.max(size.x,size.y);
    glyph.translate(-centre.x,-centre.y,0).scale(scale,scale,1);
    removeCollinearCaps(glyph);
    const a = f(0,0), b = f(1,0);
    glyph.rotateY(Math.atan2(a[2]-b[2],b[0]-a[0]));
    k.g.add(glyph,k.silver,f(3.13 + 1.03*(i%2),3.56 - 1.07*Math.floor(i/2),-.006));
  }
}

function doorway(k: Kit, f: Face, font: Font) {
  const { g, metal, silver, light, blue, granite } = k;
  // Nine rises to the recessed glass leaves, with a wide upper landing.
  for (let j = 0; j < 9; j++) {
    const top = grade + (j+1)*.153, d = 1.04 + (8-j)*.302;
    panel(g,f,[4.48,.16,d+.02],[0,top-.08,(d-.02)/2],granite);
  }
  const landing = grade + 9*.153;
  sheet(blue,f,landing,4.27,-2.08,2.08,.043,44,0,48,1);
  for (const u of [-2.08,-1.11,0,1.11,2.08]) {
    panel(g,f,[.068,4.29-landing,.118],[u,(4.29+landing)/2,.049],silver);
  }
  for (const y of [landing+.079,3.55,4.23]) panel(g,f,[4.24,.095,.14],[0,y,.057],metal);
  for (const s of [-1,1]) {
    for (const y of [1.94,2.64]) panel(g,f,[.032,.047,.137],[s*.17,y,.145],silver);
    k.sill.strut(f(s*.17,1.9,.202),f(s*.17,2.68,.202),.045,8);
  }
  panel(g,f,[10.93,.315,2.31],[.765,4.52,1.14],metal);
  panel(g,f,[10.81,.08,2.21],[.765,4.335,1.106],silver);
  for (let i = -2; i <= 2; i++) panel(g,f,[1.32,.037,.087],[i*1.91+.76,4.286,1.87],light);
  nameplate(k,f,font);
}

// Each arch has its own curved inner return, projecting voussoir band
// and fitted blue fanlight. No rectangular pane crosses the spandrel.
function arcade(k: Kit, f: Face, width: number, count: number) {
  const { g, blue, trim, recess, pink, metal } = k;
  const pitch = (width-.92)/count, r = pitch*.344;
  const spring = terrace-2.64, bottom = .42;
  for (let j = 0; j < count; j++) {
    const u = (j-(count-1)/2)*pitch;
    panel(g,f,[r*2+.22,4.5,.086],[u,2.015,.015],pink);
    sheet(blue,f,bottom,spring,u-r,u+r,.074,j*3,0,j*3+3,5);
    for (const s of [-1,1]) {
      panel(g,f,[.263,spring-bottom+.06,.47],[u+s*(r+.126),(bottom+spring)/2,.208],pink);
      panel(g,f,[.413,.512,.589],[u+s*(r+.139),spring-.24,.271],metal);
      trim.strut(f(u+s*r/3,bottom,.102),f(u+s*r/3,spring+.93*r,.102),.061);
    }
    for (let n = 0; n <= 5; n++) {
      const y = bottom + n*(spring-bottom)/5;
      trim.strut(f(u-r,y,.107),f(u+r,y,.107),.089,4,.087);
    }
    if (count === 8 && j > 0 && j < 7) {
      const centre = u + pitch/2;
      for (let row = 0; row < 3; row++) {
        if ((j + 2*row)%4 === 0) continue;
        const y = 6.08 + row*3.36;
        panel(g,f,[.816,.64,.451],[centre,y,.217],k.silver);
        sheet(recess,f,y-.213,y+.213,centre-.32,centre+.23,.446);
      }
    }
    const arc = (n: number, radius: number, d: number) =>
      f(u+radius*Math.cos(n*Math.PI/12),spring+radius*Math.sin(n*Math.PI/12),d);
    for (let n = 0; n < 12; n++) {
      blue.triangle(f(u,spring,.074),arc(n,r,.074),arc(n+1,r,.074));
      const a = arc(n,r,.442), b = arc(n+1,r,.442);
      const c = arc(n,r+.249,.442), d = arc(n+1,r+.249,.442);
      recess.quad(arc(n,r,.05),a,b,arc(n+1,r,.05));
      trim.quad(a,c,d,b);
      trim.quad(c,arc(n,r+.249,-.012),arc(n+1,r+.249,-.012),d);
    }
  }
}

function podium(k: Kit, font: Font) {
  const { g, plan, granite, pink, metal, glass } = k;
  g.extrude({points:plan},grade,4.61,granite);
  g.extrude({points:plan},4.226,terrace-4.226,pink);
  const bay = (i: number) => front(plan[(i+1)%plan.length],plan[i]);
  doorway(k,bay(1),font);
  arcade(k,bay(2),length(plan[2],plan[3]),8);
  arcade(k,bay(7),length(plan[7],plan[0]),5);
  for (const i of [0,1,3,4,5,6]) {
    const w = length(plan[i],plan[(i+1)%plan.length]), f = bay(i);
    const n = Math.max(1,Math.round(w/4.33));
    for (let j = 0; j < n; j++) {
      const u = ((j+.5)/n-.5)*w, r = .359*w/n;
      if (i !== 1 || Math.abs(u)>7) {
        sheet(k.blue,f,.98,3.83,u-r,u+r,.037,j*2,0,j*2+2,1);
        panel(g,f,[2*r+.12,.083,.22],[u,.973,.063],metal);
      }
      for (let level = 0; level < 4; level++) {
        const h = 5.21+3.51*level;
        sheet(glass,f,h,h+2.22,u-r,u+r,.032,10*i+2*j,level,10*i+2*j+2,level+1);
        k.trim.quad(f(u-r,h-.09,-.005),f(u+r,h-.09,-.005),
          f(u+r,h,.13),f(u-r,h,.13));
        k.sill.quad(f(u-r,h,.13),f(u+r,h,.13),f(u+r,h,.024),f(u-r,h,.024));
      }
    }
  }
  for (let i = 0; i < plan.length; i++) {
    const w = length(plan[i],plan[(i+1)%plan.length]), f = bay(i);
    panel(g,f,[w,.39,.21],[0,terrace-.185,.065],pink);
    panel(g,f,[w,.078,.36],[0,terrace+.032,.057],k.silver);
  }
}

// A continuous return forms the quarter-round window stack. Above the
// projecting belt, the same centre carries smaller recessed balconies.
function towerPlan(k: Kit, radius: number) {
  const p: Plan = [[11,-3],[24,-3],[24,-4.05],[31,-4.05],[31,-3],[46,-3],
    [46,-10.56],[44.34,-10.56],[44.34,-14.07],[46,-14.07],[46,-21]];
  if (radius<5) p.push([41+radius,-21]);
  for (let n=1; n<=8; n++) {
    const a = n*Math.PI/16;
    p.push([41+radius*Math.cos(a),-21-radius*Math.sin(a)]);
  }
  if (radius<5) p.push([41,-26]);
  p.push([34.6,-26],[34.6,-25.5],[25,-25.5],[25,-26],[16,-26],[11,-21]);
  return p.map(([x,z])=>k.at(x,z));
}

function tower(k: Kit) {
  const { g, trim, glass, sill, pink, buff, shade, silver } = k;
  const belt = terrace + 12*rise;
  for (const [first,last,radius] of [[0,12,5],[12,floors,3.25]]) {
    const plan = towerPlan(k,radius);
    g.extrude({points:plan},first ? belt+.12 : terrace-.06,
      first ? roof-belt-.12 : belt-terrace+.016,buff);
    for (const [i,a] of plan.entries()) {
      const b = plan[(i+1)%plan.length], w = length(a,b), f = front(b,a);
      const curved = i >= (first ? 11 : 10) && i < (first ? 19 : 18);
      if (w<1.91 && !curved) continue;
      const deep = i===2 || i===7 || i===plan.length-5;
      const n = curved ? 1 : Math.max(1,Math.round(w/(deep ? 3.1 : 3.83)));
      const height = (last-first)*rise, mid = terrace+rise*first+height/2;
      if (deep) panel(g,f,[w,height-.012,.043],[0,mid,.008],shade);
      for (let j=0; j<n; j++) {
        const u = ((j+.5)/n-.5)*w, r = w/n*(curved ? .5 : deep ? .449 : .321);
        const d = curved ? .033 : .057;
        const seed = i*9 + j*2;
        if (!curved) {
          for (const s of [-1,1]) {
            panel(g,f,[.134,height-.018,.221],[u+s*(r+.046),mid,.086],deep ? pink : buff);
          }
        }
        for (let l=first; l<last; l++) {
          const y = terrace+l*rise, low = y+(curved ? .924 : .817);
          const high = y+(curved ? 2.319 : 2.54);
          sheet(glass,f,low,high,u-r,u+r,d,seed,l+5,seed+(curved ? 1 : 2),l+6);
          if (curved) {
            sheet(trim,f,low,high,-.024,.024,.034);
            if (first) {
              const t = i-11;
              const rail = (n:number,h:number) => {
                const q = k.at(41+4.44*Math.cos(n*Math.PI/16),-21-4.44*Math.sin(n*Math.PI/16));
                return [q[0],h,q[1]] as [number,number,number];
              };
              trim.strut(rail(t,y+.137),rail(t,y+1.066),.044);
              sill.strut(rail(t,y+1.056),rail(t+1,y+1.056),.065);
            }
          } else {
            // Let the two jambs close off the ends of each folded sill.
            // Run its apron into the masonry and turn back to the glazing.
            const lft=u-r, right=u+r;
            trim.quad(f(lft,low-.097,-.006),f(right,low-.097,-.006),
              f(right,low,.156),f(lft,low,.156));
            sill.quad(f(lft,low,.156),f(right,low,.156),
              f(right,low,.045),f(lft,low,.045));
            if ((i===5 || i===9 || i===plan.length-1) && (l*7+j*3+i)%5<2) {
              const x = u+.35*r;
              panel(g,f,[.867,.55,.422],[x,low-.337,.201],silver);
              sheet(k.recess,f,low-.53,low-.15,x-.383,x+.249,.414);
            }
          }
        }
      }
    }
  }
  // Separate curved floor plates cantilever out to the balustrades.
  for (let l=13; l<floors; l++) {
    const points: Plan = [k.at(41,-21)];
    for (let n=0; n<=8; n++) {
      points.push(k.at(41+4.56*Math.cos(n*Math.PI/16),-21-4.56*Math.sin(n*Math.PI/16)));
    }
    g.extrude({points},terrace+l*rise-.04,.213,pink);
  }
  const centre = k.at(28,-14);
  const lip = towerPlan(k,5).map<Point>(([x,z])=>
    [x+.024*(x-centre[0]),z+.024*(z-centre[1])]);
  for (const y of [belt,roof]) g.extrude({points:lip},y-.089,.315,buff);
}

function roofPlant(k: Kit) {
  const { g, grid, metal, silver, trim, pink } = k;
  panel(g,grid,[12.3,3.12,8.25],[28,roof+1.734,-14.55],pink);
  panel(g,grid,[12.65,.236,8.59],[28,roof+3.382,-14.55],silver);
  for (const z of [-18.7,-10.4]) {
    panel(g,grid,[8.76,1.8,.18],[28,roof+1.83,z],metal);
    for (let j=0; j<8; j++) {
      const y=roof+1.086+.208*j;
      panel(g,grid,[8.78,.093,.39],[28,y,z],silver);
    }
  }
  for (const x of [16.6,39.4]) {
    for (const z of [-7.8,-13.2,-18.6]) {
      panel(g,grid,[3.74,.24,3.46],[x,roof+.327,z],metal);
      panel(g,grid,[3.31,1.36,3],[x,roof+1.11,z],silver);
      const p = grid(x,roof+1.826,z);
      g.add(new THREE.CylinderGeometry(1.22,1.23,.128,18),metal,p);
      for (let i = 0; i < 9; i++) {
        const a=i*2*Math.PI/9, u=Math.cos(a), v=Math.sin(a);
        const blade = (r:number,d:number) =>
          grid(x+r*u-d*v,roof+1.878+r*.051,z+r*v+d*u);
        k.sill.quad(blade(.16,-.046),blade(.16,.046),blade(1.16,.14),blade(1.16,-.011));
      }
    }
  }
  const parapet = towerPlan(k,5);
  for (const [i,a] of parapet.entries()) {
    const b = parapet[(i+1)%parapet.length];
    const f = front(b,a), w=length(a,b);
    trim.strut(f(-w/2,roof+.62,0),f(w/2,roof+.62,0),.175,4,.83);
  }
}

export const bankC06: ShanghaiSite = {
  key: 'bankC06',
  ways: [way],
  build(lots, material, font) {
    const k = kit(lots,material);
    podium(k,font);
    tower(k);
    roofPlant(k);
    for (const finish of [k.blue,k.glass,k.trim,k.sill,k.recess]) finish.flush();
    return k.group();
  },
};
