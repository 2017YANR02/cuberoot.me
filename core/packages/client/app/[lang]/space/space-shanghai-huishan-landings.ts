import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { localFace, type Plan, type Point } from './space-shanghai-block';
import { box, marinaKit } from './space-shanghai-bund-marina-kit';
import { bench } from './space-shanghai-bund-marina-quays';
import { tree } from './space-shanghai-planting';
import { member, spanDeck } from './space-shanghai-walkway';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// East Marina public garden. OSM 656626149 outlines the water rather than
// the raised paths. Pin both ends to the lock bridge in huishanEast. The
// island beds, lights and seating are estimates from the landscape scheme.
// https://www.archina.com/index.php?a=show&g=works&id=7750&m=index
const anchor: Point = [906, 205];
const local = ([x,z]:Point):Point => [x-anchor[0], z-anchor[1]];
const at = (x:number,y:number,z:number):Vec3 => [x-anchor[0],y,z-anchor[1]];
const rnd = (key:number) => Math.abs(Math.sin(key*8.791+93.49)*18921)%1;

export const huishanLandings: ShanghaiSite = {
  key:'huishanLandings', ways:[], requires:[1322937147],
  build(lots, material, font, _roads, map) {
    const site=marinaKit(lots,material,font,'Huishan lock garden',anchor);
    const {g,m}=site;
    const bank=map!.find(p=>p.id==='way/656626149')!.points;
    if (bank[11][0]!==867.4 || bank[14][0]!==898.1 || bank[16][0]!==932.2)
      throw Error('Recheck East Marina landing and fairway');
    const pave=(points:Plan,top:number) => g.extrude({points:points.map(local)},-.415,top+.415,m.stone.material);
    // Meet the inset stone cap on the quayside. Three different top levels
    // keep the overlap behind the sloping timber bridge ends invisible.
    pave([[856.81,137.1],...bank.slice(10,15),[897.52,222.51],
      [878.77,223.29],[878.54,225.1],[847.84,224.08],[850.52,193.88],
      [816.77,186.64],[814.4,169.63],[856.65,169.64]],.027);
    pave([[913.78,176.81],...bank.slice(16,19),[975.3,174.03],[976.1,208.28],
      [966.4,211.83],[955.66,220.38],[939.3,222.06],[923,226.19],[914.43,222.65]],.025);
    // Surface joints and open slots in the granite trench drains. Leave
    // a five metre clear zone following cycleway 1122156603 to the bridge.
    for(let i=0;i<14;i++) {
      const z=172.88+i*3.77, start=z<191?855.32:851.22;
      const end=z<177?894.12:896.62;
      box(m.kerb,[end-start,.016,.038],at((end+start)/2,.029,z));
    }
    for (const [x,z,len,rotation] of [[895.81,205.6,28.5,.014],[863.99,197.46,11.32,-.83],
      [965.58,194.39,10.21,-.077],[928.35,218.3,17.04,1.625]]) {
      const f=localFace(x-anchor[0],z-anchor[1],rotation);
      box(m.kerb,[.28,.04,len], [0,.03,0],f);
      for(let i=-1;i<=1;i++)box(m.frame,[.027,.024,len-.092],[.078*i,.051,0],f);
      const n=Math.ceil(len/.625);
      for(let j=1;j<n;j++)box(m.steel,[.256,.011,.034],[0,.064,len*(j/n-.5)],f);
    }
    const strip=(path:Plan)=>{
      const edge=(q:number,h:number)=>path.map(([x,z])=>at(x,h,z+q));
      spanDeck(g,m.lane.material,edge(-1.53,.059),edge(1.53,.059),.488);
      for(const sign of [-1,1])spanDeck(g,m.kerb.material,edge(1.56*sign-.041,.068),edge(1.56*sign+.041,.068),.476);
      for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],[x1,z1]=path[i];
        const bays=Math.max(1,Math.round((x1-x)/4.25));
        const station=(t:number)=>at(x+(x1-x)*t,.06,z+(z1-z)*t);
        for(let j=0;j<bays;j++)member(g,m.stone.material,station((j+.27)/bays),station((j+.73)/bays),.075,.012);
      }
    };
    strip([[740.9,184.86],[755.5,184.4],[767.3,184.4],[778.9,187.7],[786.6,193.5],
      [800,193],[809.2,186.2],[824,184],[888.13,185.62]]);
    strip([[923.64,186.03],[938.1,186.2],[1025,187.2]]);
    // Curved raised beds keep shade above the benches without closing the
    // diagonal view down the basin. Recess the amber line below the lip.
    function bed(x:number,z:number,r:number,index:number) {
      const disk=(r1:number,r2:number,y:number,h:number,finish:typeof m.stone)=>
        g.add(new CylinderGeometry(r1,r2,h,24),finish.material,at(x,y,z));
      disk(r*.945,r*.968,.009,.849,m.kerb);
      disk(r*.964,r*.958,.382,.058,m.light);
      disk(r,r*.963,.486,.171,m.stone);
      disk(r-.218,r-.17,.566,.072,m.grass);
      tree(g,at(x,.57,z),6.6+3.44*rnd(index*27),r*.73+1.04,m.bark.material,m.leaves.material);
      const count=Math.round(r*5.48);
      for(let i=0;i<count;i++){
        const t=2*Math.PI*i/count+index, b=r-.676-.39*rnd(t);
        const centre=at(x+Math.cos(t)*b,.682,z+Math.sin(t)*b);
        const radius=.423+rnd(i+t)*.297;
        g.add(new IcosahedronGeometry(radius).scale(1,.64,1).rotateY(t),
          (i%7<2?m.bloom:m.hedge).material,centre);
      }
    }
    const garden=[
      [822.3,175.32,2.98],[839.47,176.53,3.67],[861.5,147.5,2.58],[862.5,161.8,2.69],[865.76,174.87,3.83],[880.46,167.92,3.14],
      [887.76,177.59,2.08],[859.73,207.57,3.95],[868.33,195.98,3.31],
      [874.28,213.36,4.42],[886.12,199.44,3.77],[889.47,213.94,2.85],
      [932.74,194.32,2.24],[946.43,193.36,2.64],[968.74,199.79,3.53],
      [921.27,220.74,1.66],[965.39,211.86,1.95],
    ];
    garden.forEach(([x,z,r],i)=>bed(x,z,r,i));
    for(const [x,z,heading] of [[838.12,181.41,.023],[864.16,179.64,.15],[881.08,172.24,-.02],[869.26,191.79,3.2],
      [880.31,199.57,1.57],[874.15,218.99,0],[940.13,196.6,3],[970.14,194.63,3.189]]){
      const f=localFace(x-anchor[0],z-anchor[1],heading);
      bench(site,f,0,0,.019);
      const foot=f(1.79,-.39,0);
      m.frame.strut(foot,f(1.79,3.65,0),.142,10);
      m.steel.strut(f(1.79,3.46,0),f(1.79,3.54,0),.708,16);
      m.light.strut(f(1.79,3.39,0),f(1.79,3.48,0),.62,16);
      m.frame.strut(f(1.79,3.531,0),f(1.79,3.587,0),.823,16);
    }
    // A return along the south quay doubles as a low tide gauge. Maintain
    // the gap at the footbridge and the level entry on its far side.
    for(let i=0;i<8;i++){
      const z=191.83+i*3.85,x=897.41-(z-191.83)*.013;
      box(m.teak,[.427,.748,3.78],at(x,.338,z));
      box(m.stone,[.549,.148,3.817],at(x,.738,z));
      box(m.light,[.056,.04,2.81],at(x-.222,.6,z));
      for(let j=-2;j<=2;j++)box(m.frame,[.031,.491,.033],at(x-.211,.359,z+j*.653));
    }
    return site.complete();
  },
};
