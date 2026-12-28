import * as THREE from 'three';
import { planPoint, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { frame, gallery, ground, ring, seq, signs, type Hotel } from './space-shanghai-bund-banyan-kit';
import { clubChair, lamp, lowTable, orchid, planter, sofa } from './space-shanghai-bund-banyan-furnishings';

// Freestanding dark metal tree on the round rug. Unequal bifurcations,
// tapered branch ends and the low stone seats leave open views of the garden.
function tree(k: Hotel,f: Face) {
  const {g,m,drum,turn,light}=k;
  const twig=(a: Vec3,b: Vec3,r: number,s: number) => {
    const p=new THREE.Vector3(...f(...a)),q=new THREE.Vector3(...f(...b));
    const d=q.clone().sub(p);
    const geo=new THREE.CylinderGeometry(s,r,d.length()+.023,r>.076?9:5,1,true);
    g.add(geo,r>.042?m.iron:m.bronze,p.lerp(q,.5).toArray(),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
  };
  drum(f,0,.009,0,2.819,.016,m.rug,2.821,44);
  turn(f,0,0,0,[[.942,.004],[.982,.116],[.951,.172],[.893,.186],[.838,.187]],m.marble,32);
  drum(f,0,.168,0,.862,.024,m.dark,.862,24);
  twig([0,.137,0],[-.176,1.54,.071],.322,.231);
  twig([-.176,1.54,.071],[.183,2.93,0],.246,.162);
  const point=(a:number,d:number,h:number):Vec3=>[d*Math.cos(a),h,d*Math.sin(a)];
  for (let i=0;i<10;i++) {
    const a=2.39996*i+.51,lift=1.17+.269*i;
    const end=point(a,1.2+.61*Math.cos(i*.751),lift+1.56);
    const mid=point(a+.251,.741,lift+1.246);
    const foot:Vec3=i<3?[-.157,lift,.061]:[.114,Math.min(2.82,lift),.026];
    if (i>=3 && i<=7) twig([-.176,1.54,.071],foot,.125,.081);
    twig(foot,mid,.114,.087);
    twig(mid,end,.092,.062);
    twig(point(a,.843,.164),[-.063,.695,.008],.061,.135);
    for (const s of signs) {
      const peak=point(a+.328*s,1.78+.43*Math.sin(1.43*i),lift+1.757+.28*s);
      twig(end,peak,.057,.031);
      const bud=point(a+.194*s,2.43+.59*Math.sin(i*1.43),lift+2.317+.27*s);
      twig(peak,bud,.037,.018);
      for (const t of signs) {
        const tip=point(a+.157*(s+t),2.706+.37*Math.cos(i*1.36),lift+2.613+.41*s+.093*t);
        twig(bud,tip,.018,.006);
      }
      const spray=point(a+.731*s,1.96,lift+2.039);
      twig(peak,spray,.028,.015);
      twig(spray,point(a+.806*s,2.294,lift+2.381),.018,.007);
    }
    if(i%2===0) light(f(.954*Math.cos(a),.312,.954*Math.sin(a)),.313);
  }
  for (let i=0;i<4;i++) {
    const phi=i*Math.PI/2+.339;
    const edge=(r:number):Plan=>seq(10).map(j=>{
      const a=phi+j*.117;
      return planPoint(f,r*Math.cos(a),r*Math.sin(a));
    });
    k.plate([...edge(1.842),...edge(2.081).reverse()],f(0,.02)[1],.347,m.dark);
    k.plate([...edge(1.655),...edge(2.302).reverse()],f(0,.361)[1],.121,m.marble);
  }
}

function checkIn(k: Hotel,f: Face) {
  const {m,box,top,wall,light}=k;
  box(f,0,.121,0,6.83,.231,.832,m.dark);
  box(f,0,.536,0,7.184,.809,.937,m.walnut);
  wall(f,-3.47,3.47,.195,.922,.474,m.amber);
  box(f,0,.983,.02,7.32,.127,1.079,m.marble);
  box(f,0,.939,.556,7.16,.026,.033,m.gold);
  for(const i of seq(28)) {
    const x=(i-13.5)*.249;
    k.post(f,x,.559,.503,.029,.693,.052,m.brass);
  }
  // Reflected overhead lantern above the linear illuminated desk.
  for(const s of signs) {
    box(f,s*2.88,6.611,0,.042,6.324,.041,m.bronze);
    const at=frame(f,s*1.85,-.062);
    box(at,0,1.079,-.071,.42,.051,.222,m.iron);
    box(at,0,1.259,-.101,.054,.349,.059,m.nickel);
    box(at,0,1.359,-.021,.594,.336,.047,m.dark);
    box(at,0,1.198,.266,.137,.298,.032,m.brass);
    light(at(0,1.477,.641),.269);
  }
  const crown=frame(f,0,0,0,3.325);
  for (const s of signs) {
    box(crown,0,s*.184,0,7.553,.061,1.406,m.brass);
    box(crown,s*3.792,0,0,.056,.425,1.421,m.bronze);
  }
  box(crown,0,0,0,7.498,.319,1.351,m.lamp);
  top(crown,-3.64,3.64,.584,-.581,-.22,m.lamp);
  for(let i=-7;i<=7;i++) {
    box(crown,i*.497,.014,.689,.043,.37,.028,m.brass);
    if(i%3===1) light(crown(i*.5,-.469),.68);
  }
  orchid(k,frame(f,0,.03,0,1.049),1.47,m.rose);
  for (let i=0;i<7;i++) {
    const x=1.126*(i-3);
    const y=i%2===0?2.17:1.63;
    box(f,x,y,-3.264,1.063,2.232,.144,m.amber);
    for (const s of signs) box(f,x+.524*s,y,-3.171,.041,2.32,.058,m.brass);
    k.beam(f,[x-.486,y-1.02,-3.178],[x+.491,y+.625,-3.178],.056,m.bronze);
    k.beam(f,[x+.33,y+.377,-3.181],[x-.177,y+1.06,-3.181],.036,m.bronze);
  }
}

const stairX=-10.08;
const stairStart=4.48, stairEnd=13.44;
function stair(k: Hotel) {
  const {m,hall,box,beam,quad,light}=k;
  const f=frame(hall,stairX,stairStart,0,ground);
  const n=28,run=(stairEnd-stairStart)/n,rise=(gallery-ground)/n;
  for (let i=0;i<n;i++) {
    const y=(i+1)*rise,z=(i+.5)*run;
    box(f,0,y-rise/2,z,2.028,rise+.005,run+.002,m.maple);
    box(f,0,y-.019,z-.144,2.056,.043,.066,m.brass);
    box(f,0,y-.046,z-.169,2.035,.023,.031,m.lamp);
    if (i%4===1) light(f(-.634,y+.138,z-.319),.26);
  }
  for(const s of signs) {
    const x=1.012*s;
    beam(f,[x,-.005,0],[x,gallery-ground,stairEnd-stairStart],.1,m.bronze);
    beam(f,[x,1.128,0],[x,1.128+gallery-ground,stairEnd-stairStart],.062,m.walnut);
    for(let i=0;i<=7;i++) {
      const y=i*4*rise,z=i*4*run;
      box(f,x,y+.56,z,.054,1.137,.056,m.brass);
      if (i===7) continue;
      quad(m.clear,f(x,y+.066,z),f(x,y+1.087,z),f(x,y+1.087+rise*4,z+4*run),f(x,y+.066+rise*4,z+4*run));
    }
  }
  // Folded soffit and edge boards stop at the last tread, leaving a
  // full-height free passage underneath the gallery on the river side.
  quad(m.walnut,f(-1.0,-.131,0),f(1.0,-.131,0),f(1.0,4.909,8.96),f(-1.0,4.909,8.96));
}

function sitting(k: Hotel,f: Face,w: number) {
  const {m,box,top}=k;
  top(f,-w*.63,w*.63,-.709,2.827,.013,m.rug,6,5);
  sofa(k,frame(f,0,0,0,.013),w);
  for(const side of signs) {
    const x=side*(w*.5-.377);
    clubChair(k,frame(f,x,2.153,Math.PI-.44*side,.017));
    box(f,side*(w*.5+.268),.296,-.054,.428,.569,.489,m.walnut);
    lamp(k,frame(f,side*(w*.5+.268),-.054,0,.596),true);
  }
  lowTable(k,frame(f,0,1.368,0,.021),.553);
  orchid(k,frame(f,0,1.368,0,.415),.81,m.bed);
}

export function lobby(k: Hotel,garden: Plan) {
  const {m,hall,top,plate,box,light}=k;
  // Intersect the floor edge with the same chords used by the bow windows.
  const edge=(from: number):Plan=>[
    ...ring(hall,[[-12,from],[12,from]]),...garden.slice().reverse(),
  ];
  plate(edge(-.427),ground-.054,.054,m.marble);
  plate(edge(stairEnd),gallery-.379,.379,m.marble);
  plate(edge(stairEnd+.062),gallery-.419,.041,m.bed);
  plate(edge(16.012),10.092,.083,m.bed);
  const f=frame(hall,0,0,0,ground);
  top(f,-8.13,8.13,1.331,13.287,.007,m.maple,18,13);
  for(const s of signs) {
    box(f,11.983*s,4.939,10.41,.201,9.898,21.59,m.walnut);
    for (let i=0;i<27;i++) k.post(f,s*11.842,4.935,.25+i*.768,.124,9.837,.049,m.brass);
    for (const z of [1.369,12.869]) {
      box(f,s*8.148,4.924,z,.763,9.822,.818,m.marble);
      for (const a of signs) box(f,s*8.152+.31*a,4.941,z-.416,.048,9.805,.042,m.brass);
      box(f,s*8.147,.115,z,.811,.233,.862,m.dark);
    }
    const bay=frame(f,s*10.086,16.614);
    box(bay,0,2.298,0,.487,4.641,.546,m.maple);
    box(bay,0,7.464,0,.488,4.887,.548,m.maple);
    for (const y of [.117,4.536,5.165,9.731]) {
      box(bay,0,y,0,.578,.243,.633,m.walnut);
      box(bay,0,y+.083,0,.599,.03,.648,m.brass);
    }
    const p=frame(f,s*5.673,.722);
    planter(k,p,.446,1.339);
    for (const y of [9.693,9.841]) box(f,s*9.75,y,6.011,4.35,.094,12.718,m.walnut);
    box(f,s*7.612,9.607,6.011,.086,.064,12.64,m.lamp);
    for (let n=0;n<8;n++) {
      const z=.416+n*1.529;
      box(f,s*9.641,9.6,z,4.426,.093,.122,m.brass);
      light(f(s*7.438,9.526,z),.317);
    }
  }
  // A shallow stepped ceiling and timber baffles over the double height.
  for (let i=0;i<15;i++) {
    const z=.146+.923*i;
    box(f,0,9.748,z,15.127,.137,.089,m.brass);
    for (const s of signs) box(f,s*5.359,9.678,z,2.787,.071,.096,m.gold);
  }
  tree(k,frame(f,0,7.071,0,.009));
  checkIn(k,frame(f,8.128,7.077,Math.PI/2,.009));
  sitting(k,frame(f,-5.688,9.367,Math.PI,.012),2.874);
  stair(k);
  // The upper balustrade stops at the stair opening.
  const upper=frame(hall,0,0,0,gallery);
  for (const [a,b] of [[-11.89,-11.105],[-9.067,11.89]]) {
    k.wall(upper,a,b,.081,1.081,stairEnd,m.clear);
    box(upper,(a+b)/2,.071,stairEnd,b-a,.146,.082,m.brass);
    box(upper,(a+b)/2,1.101,stairEnd,b-a,.054,.087,m.walnut);
    const count=Math.max(1,Math.round((b-a)/1.72));
    for (let i=0;i<=count;i++) k.post(upper,a+(b-a)*i/count,.557,stairEnd,.033,1.09,.057,m.brass);
  }
  box(upper,0,-.169,stairEnd,24.066,.339,.071,m.walnut);
  box(upper,0,-.313,stairEnd-.038,23.928,.034,.081,m.gold);
  for(const s of signs) {
    sitting(k,frame(f,s*6.657,15.93,s*.28),3.073);
    sitting(k,frame(upper,s*5.685,17.81,s*.28),3.349);
    planter(k,frame(f,s*2.531,21.961),.412,1.246);
    planter(k,frame(upper,s*9.072,19.639),.381,1.34);
  }
  const service=frame(upper,0,15.445);
  box(service,0,.529,0,4.7,1.053,.907,m.walnut);
  box(service,0,1.083,0,4.891,.103,1.087,m.marble);
  box(service,0,.946,.472,4.723,.032,.046,m.lamp);
  orchid(k,frame(service,0,0,0,1.136),1.143,m.rose);
  for (let i=0;i<6;i++) {
    const glass=frame(service,(i<3?-1.948:1.439)+.221*(i%3),0,0,1.134);
    k.drum(glass,0,.089,0,.043,.174,m.jade,.075,10);
  }
}
