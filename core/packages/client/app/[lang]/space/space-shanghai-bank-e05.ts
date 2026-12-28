import { DoubleSide, ShapeGeometry, type Material, type Mesh } from 'three';
import { between, block, front, localFace, sides, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { bedding } from './space-shanghai-garden';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { expand, fillet, pitch, roof } from './space-shanghai-qiantan-taikoo-kit';
import { Members } from './space-shanghai-tower-members';

// Yangsi West Road, north of the central steps. The 5+design aerial
// (TaikooLi_DJI_0002) shows the waisted roof, two screened plant rooms
// and perforated return at the street. Keep the running track next door.
// https://www.5plusdesign.com/architecture/taikoo-li-qiantan
const way = 1206370539;

function pane(m: Members, f: Face, l: number, r: number, b: number, t: number, d = 0) {
  m.quad(f(r,b,d), f(r,t,d), f(l,t,d), f(l,b,d), r,b,l,t);
}

// The host closes the contact face. In particular a strip laid on clear
// glass must not have a second polygon coincident with the window.
function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number,
  mount: 'wall' | 'post' | 'floor' | 'ceiling' | 'link' | 'free' | 'sill' = 'wall') {
  const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2, rear=d-depth/2, nose=d+depth/2;
  m.quad(f(l,b,rear),f(l,b,nose),f(l,t,nose),f(l,t,rear));
  m.quad(f(r,b,nose),f(r,b,rear),f(r,t,rear),f(r,t,nose));
  if (mount!=='link') pane(m,f,l,r,b,t,nose);
  if (mount==='floor' || mount==='ceiling' || mount==='free') pane(m,f,r,l,b,t,rear);
  if (mount!=='floor' && mount!=='post' && mount!=='sill') m.quad(f(l,b,nose),f(l,b,rear),f(r,b,rear),f(r,b,nose));
  if (mount!=='ceiling' && mount!=='post') m.quad(f(l,t,rear),f(l,t,nose),f(r,t,nose),f(r,t,rear));
}

// Each aperture has an open throat and four darkened inside faces.
function screen(m: Members, f: Face, width: number, bottom: number, top: number) {
  const n = Math.round(width / .94);
  const step = width / n, mid = (bottom + top) / 2, dy = .87;
  pane(m,f,-width/2,width/2,bottom,mid-1.5*dy);
  pane(m,f,-width/2,width/2,mid+1.5*dy,top);
  for (let row = -1; row <= 1; row++) {
    for (let i = 0; i < n; i++) {
      const x = (i+.5)*step-width/2, y = mid+row*dy;
      const hole = .245 + .055*Math.cos(i*.47-row*.8);
      const loop = (w: number, h: number, a: number, depth: number) =>
        Array.from({length:4}, (_,j) => f(x+w*Math.cos(a+j*Math.PI/2),y+h*Math.sin(a+j*Math.PI/2),depth));
      const cell = loop(step*Math.SQRT1_2,dy*Math.SQRT1_2,Math.PI/4,0);
      const lip = loop(hole,hole,.17,0), throat = loop(hole,hole,.17,-.105);
      for (let j = 0; j < 4; j++) {
        const k = (j+1)%4;
        m.quad(cell[j],cell[k],lip[k],lip[j]);
        m.quad(lip[j],lip[k],throat[k],throat[j]);
      }
    }
  }
}

export const bankE05: ShanghaiSite = {
  key: 'bankE05',
  ways: [way],
  build(lots, material) {
    const footprint = lots.get('way/'+way)!.points;
    const [a,b] = [footprint[5],footprint[0]];
    const angle = Math.atan2(b[1]-a[1],b[0]-a[0]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const { g, finish, group, outline } = block('Taikoo Li Qiantan Yangsi West Road',between(a,b,.5),lots,material);
    // Local +x follows the long street edge to the north-east. The two
    // chamfers at the end facing the central steps are present in the survey.
    const lot = outline(way).map(([x,z]): Point => [x*c+z*s,z*c-x*s]);
    const [ne,e,se,south,sw,nw] = lot;
    const back = (x: number, d: number): Point => [x, e[1]+(x-e[0])*(se[1]-e[1])/(se[0]-e[0])-d];
    const raw: Plan = [ne,e,back(12,0),back(8,1.39),back(4,1.39),back(1,0),se,south,sw,nw,
      [-2,0],[2,1.76],[8,1.76],[12,0]];
    const use = civicFinishes(finish);
    const batches: Members[] = [];
    function batch(surface: Material | string) {
      const m = new Members(g,typeof surface==='string' ? use(surface) : surface);
      m.material.side = DoubleSide;
      batches.push(m);
      return m;
    }
    const white = batch('pearl-metal'), stone = batch('matte-white-stone'), frame = batch('dark-metal');
    const timber = batch('dark-teak'), glass = batch('glass-clear'), shop = batch('cafe-steel');
    const warm = batch('warm-linear');
    const green = batch(bedding(finish('Roof meadow',0x7e883e,.01,.88,.075)));
    const grass = batch(bedding(finish('Bronze sedum',0xb59d57,.01,.87,.09)));

    function cap(plan: Plan, y: number, m: Material) {
      const geo = new ShapeGeometry(shanghaiShape({points:plan}));
      g.add(geo.rotateX(-Math.PI/2),m,[0,y,0]);
    }
    // Sweep a continuous folded section through the two setbacks. The
    // reveal, recessed lighting and ceramic bands meet at shared edges.
    function wrap(outline: Plan, y: number, steps: [number,number,Members][]) {
      let ring = outline, at = y;
      for (const [offset,level,m] of steps) {
        const next = offset ? expand(outline,offset) : outline;
        wall(g,ring,at,level,m.material,next);
        ring = next;
        at = level;
      }
      return ring;
    }

    // Continue the plinth through the city surface at world Y = -1.
    // L1 matches the adjacent Stone Zone at -0.44, with 30 mm embedment.
    const pavement = fillet(lot,.84,3);
    // Fit four rises within the canopy to resolve the 560 mm difference
    // between the two scene datums. The last riser is the plinth itself.
    function approach(x: number, width: number) {
      const l = x-width/2, r = x+width/2, run = .36;
      pavement.push([l,0],[l,run*3],[r,run*3],[r,0]);
      for (let i=0; i<3; i++) {
        const z = i*run, y = -.14*(3-i);
        stone.quad([r,y-.14,z],[l,y-.14,z],[l,y,z],[r,y,z]);
        white.quad([l,y,z],[l,y,z+.043],[r,y,z+.043],[r,y,z]);
        stone.quad([l,y,z+.043],[l,y,z+run],[r,y,z+run],[r,y,z+.043]);
      }
    }

    // Within a real break in the shopfront the two door leaves sit
    // behind the jambs, below a concealed strip in the soffit.
    function entrance(f: Face, w: number, h: number, street: boolean) {
      const recess = -.84, head = 3.36;
      const out = (x: number, y: number) => f(x,y,0);
      const back = (x: number, y: number) => f(x,y,recess);
      box(frame,f,0,head/2,recess+.042,.104,head,.084,'post');
      for (const sign of [-1,1]) {
        const x = sign*w/2;
        timber.quad(out(x,0),out(x,head),back(x,head),back(x,0));
        pane(glass,f,sign*.052,x,0,head,recess);
        box(frame,f,x/2,.116,recess+.033,w/2-.12,.232,.066,'sill');
        box(frame,f,x-sign*.036,head/2,recess+.042,.044,head,.084,'post');
        const handle = sign*.165;
        box(white,f,handle,1.187,recess+.156,.042,1.352,.042,'free');
        for (const y of [.59,1.79]) box(white,f,handle,y,recess+.0675,.04,.04,.135,'link');
      }
      timber.quad(out(-w/2,head),out(w/2,head),back(w/2,head),back(-w/2,head));
      pane(timber,f,-w/2,w/2,head,h);
      box(warm,f,0,head-.026,-.408,w-.22,.052,.057,'ceiling');
      for (let i=-5;i<=5;i++) box(frame,f,i*.081*w,(h+head)/2,.035,.048,h-head-.11,.07);
      if (!street) return;
      // The glazed street canopy stops inside the pavement line.
      approach(f(0,0)[0],w+.74);
      const half = w*.5-.065, depth = 1.52;
      box(frame,f,0,head+.015,depth+.043,half*2,.073,.086,'free');
      for (let i=0;i<=6;i++) box(frame,f,(half-.027)*(i/3-1),head+.015,depth/2,.054,.073,depth,'link');
      glass.quad(f(-half,head+.052,0),f(-half,head+.052,depth),
        f(half,head+.052,depth),f(half,head+.052,0));
    }

    function shops(level: number, ring: Plan, low: number, high: number) {
      // The inner skin uses the city's existing lit shop windows. The
      // clear outer panes remain separate from the display recesses.
      wall(g,fillet(expand(raw,-3.36),1.94,4),low,high,shop.material);
      sides(ring,(a,b,i,width) => {
        const [x,z] = between(a,b,.5), f = front(a,b);
        const left = -width/2, right = width/2;
        if (width < 2.5) {
          if (x < -28 && z < 14 && !(level===2 && z<6)) {
            pane(stone,f,left,right,low,low+.644);
            pane(glass,f,left+.036,right,low+.644,high-.31);
            pane(frame,f,left,right,high-.31,high);
            pane(frame,f,left,left+.036,low+.644,high-.31);
          } else pane(z<4 || x<0 ? stone : glass,f,left,right,low,high);
          return;
        }
        if (z<4 && x>14 && level<2) {
          screen(stone,f,width,low,high);
          return;
        }
        const door = !level && ((x < -33 && z > 8) || (z<4 && x < -7) || (z>15 && width>15));
        const count = Math.max(1,Math.round(width/3.13));
        const bay = width/count;
        for (let j=0;j<count;j++) {
          const l = left+j*bay, r = l+bay, u = (l+r)/2;
          if (door && j===Math.floor(count/2)) {
            entrance((v,y,d=0)=>f(v+u,y,d),bay,high,z<4);
            continue;
          }
          const pier = (i+j+level*2)%7 === 1;
          if (pier) {
            let cursor = low;
            for (const h of [.3,1.7,3.1,4.5]) {
              pane(stone,f,l,r,cursor,low+h-.015);
              pane(white,f,l,r,low+h-.015,low+h);
              cursor = low+h;
            }
            pane(stone,f,l,r,cursor,high);
            continue;
          }
          pane(glass,f,l,r,low+.185,high-.24);
          pane(frame,f,l,r,low,low+.185);
          pane(timber,f,l,r,high-.24,high);
          box(frame,f,l+.033,(high+low)/2,.043,.066,high-low,.086,'post');
          box(frame,f,u,high-.93,.032,bay-.146,.069,.064);
          if ((j+i)%3!==0) {
            const h = .48+.18*((j+level)%3);
            box((i+j)%2 ? timber : stone,f,u,low+h/2,-.59,bay*.56,h,.59,'floor');
            box(warm,f,u,high-.07,-.645,bay*.81,.14,.084,'ceiling');
          }
        }
      });
    }

    for (let level=0; level<3; level++) {
      const low = pitch[level], high = pitch[level+1];
      const ring = fillet(expand(raw,-[1.66,1.31,1.53][level]),2.78,4);
      const rim = fillet(expand(raw,-[.47,.29,.17][level]),3.31,4);
      shops(level,ring,low,high-.87);
      cap(rim,high-.87,white.material);
      const upper = wrap(rim,high-.87,[
        [.05,high-.8,white],[.05,high-.747,warm],[.142,high-.623,white],
        [.142,high-.293,stone],[.112,high-.26,frame],[.142,high-.227,stone],
        [.142,high+.309,stone],[.079,high+.385,white],[-.085,high+.385,white],[-.085,high,white],
      ]);
      cap(upper,high,white.material);
      if (level<2) {
        wrap(expand(rim,.006),high+.385,[[0,high+1.083,glass],[0,high+1.144,frame]]);
      }
    }
    g.extrude({points:pavement},-.59,.59,stone.material);

    // Green roof and two dissimilar plant enclosures, one tucked against
    // the street parapet and one stepped around a notch at the north end.
    const bed = fillet(expand(raw,-.62),2.76,4);
    wall(g,bed,roof,roof+.176,green.material);
    cap(bed,roof+.176,green.material);
    const beds: Plan[] = [
      [[-36.4,7],[-31,3.1],[-30,7.4],[-32,13],[-30,19.5],[-34,17]],
      [[-29,10],[-24,12],[-18,10],[-12,11.4],[-10,15],[-14,18.6],[-27,20.4]],
      [[-17,2.1],[-6,1.1],[.2,3.6],[-2,7.9],[-7,9.3],[-17,7.2]],
      [[-8,14.6],[-3,10.2],[4,12.2],[3,16.7],[-6,17.8]],
      [[1,5.4],[9,3.9],[12.2,4.5],[10.2,10.8],[6.5,11.9],[2.6,10.3]],
      [[9,12.8],[13,10],[18,10.3],[19.2,12],[25.3,11.8],[24,15],[9,15.4]],
      [[28.3,3.9],[30.8,3.6],[33,14.5],[27,15],[29.2,10]],
    ];
    for (const [i,points] of beds.entries()) {
      const patch = fillet(points,1.5,3), y = roof+.206+.027*(i%3);
      wall(g,patch,roof+.176,y,grass.material);
      cap(patch,y,grass.material);
    }

    function plantRoom(plan: Plan, y: number, centres: Point[]) {
      const ring = fillet(plan,.76,3);
      const inset = wrap(ring,roof+.176,[
        [0,y-.67,stone],[.13,y-.62,frame],[.13,y-.09,timber],[.065,y,frame],
        [-.24,y,frame],[-.24,y-.62,white],
      ]);
      cap(inset,y-.62,stone.material);
      for (const [x,z] of centres) {
        const f = localFace(x,z,0);
        box(frame,f,0,y-.43,0,2.42,.38,2.83,'floor');
        for (let j=-6; j<=6; j++) box(white,f,0,y-.191,j*.206,2.216,.098,.083,'floor');
      }
      sides(ring,(a,b,i,w)=>{
        if (w<4.6 || i%2) return;
        const f = front(a,b);
        const n = Math.floor(w/.24);
        for (let j=1;j<n;j++) box(frame,f,w*(j/n-.5),y-.36,.159,.046,.48,.058);
      });
    }
    plantRoom([[-29,8],[-29,3.4],[-25,1.8],[-18,2.95],[-18,8.6],[-24,10.8]],20.29,[[-26,6],[-22,6]]);
    plantRoom([[13,3.1],[20,1.75],[27,3.85],[28,11],[20,11],[18,9.1],[13,9.1]],20.42,[[16,6.25],[21,6.25],[25,6.25]]);

    for (const m of batches) m.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) {
      mesh.geometry.rotateY(-angle).translate(0,.21,0);
    }
    return result;
  },
};
