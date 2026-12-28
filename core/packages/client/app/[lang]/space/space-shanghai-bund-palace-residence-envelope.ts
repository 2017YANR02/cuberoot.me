import * as THREE from 'three';
import { front, length, type Plan, type Point } from './space-shanghai-block';
import { axis, eastTower, shell, westTower } from './space-bund-palace-kit';
import { bays } from './space-bund-palace-elevations';
import { both, clear, deck, head, inset, level, pi, residenceWindow, sill } from './space-shanghai-bund-palace-residence-plan';
import { type House, row } from './space-shanghai-bund-palace-residence-kit';

type Light = [id: number, offset: number, width: number, depth: number];
const lining = .398;

// The original Palace facade is one-sided, with an opaque plane in each
// recess. Only the original pane material changes. These back linings meet
// its real reveals, preserving the old terracotta, muntins and stone sills.
function liningWindow(k:House,[id,x,w,glass]:Light) {
  const {box,fill,m}=k;
  const rise=head-sill, width=w-.095, a=-lining-.008,b=glass-.012;
  for(const s of both) {
    fill(m.oak,x+s*(w/2-.028)-.028,x+s*(w/2-.028)+.028,sill,head,a,b);
    box(m.teak,x+s*(w/2-.072),sill+rise/2,b-.034,.043,rise-.056,.06);
    box(m.concrete,x+s*(w/2+.053),sill+rise/2,a-.029,.103,rise+.193,.074);
  }
  fill(m.concrete,x-w/2-.098,x+w/2+.098,sill-.089,sill+.037,a-.134,b);
  fill(m.oak,x-width/2,x+width/2,head-.058,head,a,b);
  box(m.concrete,x,head+.045,a-.012,w+.217,.098,.104);
  const bar=head-rise*.267;
  box(m.teak,x,bar,glass-.024,width,.071,.035);
  const count=w<1.85?1:2;
  for(const i of row(count)) {
    const u=x+w*((i+1)/(count+1)-.5);
    box(m.teak,u,(sill+head)*.5,glass-.029,.061,rise-.074,.047);
    if(!i){
      box(m.brass,u,1.44,glass-.061,.065,.121,.024);
      box(m.iron,u+.039,1.434,glass-.081,.123,.026,.022);
    }
  }
  if(id>=55 || id===3) {
    // Roller blinds rolled clear of the view. The south windows show the
    // brick piers and white cords of the long artists' gallery.
    box(m.ivory,x,head-.03,-lining-.073,w+.186,.122,.142);
    box(m.linen,x,head-.162,-lining-.069,w-.039,.164,.021);
    box(m.steel,x,head-.246,-lining-.072,w-.016,.019,.026);
    for(const u of [x+w/2-.057,x+w/2-.028])box(m.paper,u,1.965,-lining-.079,.008,2.383,.009);
    box(m.iron,x+w/2-.041,.781,-lining-.079,.047,.065,.017);
  }
}

function outerWalls(k:House) {
  const {m,face,add}=k;
  const inner=inset(shell,lining);
  const pane=(i:number,w:number,depth=-.219):Light=>[i,0,w,depth];
  function run(index:number,windows:Light[]) {
    const a=shell[index], b=shell[(index+1)%shell.length];
    const f=front(b,a),width=length(a,b);
    const distance=([x,z]:Point)=>((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/width-width/2;
    const from=distance(inner[index]),to=distance(inner[(index+1)%shell.length]);
    const lights=windows.filter(([id])=>residenceWindow(level,id));
    face(f,()=>{
      // Deliberately wind the interior skin toward the room. Both ends
      // meet the adjacent plane at the miter of the surveyed corner.
      const rect=(x0:number,x1:number,y0:number,y1:number)=>[
        new THREE.Vector2(-x1,y0),new THREE.Vector2(-x1,y1),
        new THREE.Vector2(-x0,y1),new THREE.Vector2(-x0,y0),
      ];
      const liningFace=new THREE.Shape(rect(from,to,-.016,clear+.033));
      for(const [,x,w] of lights) {
        if (x-w/2<=from || x+w/2>=to) throw new Error('Recheck Palace window at '+index);
        liningFace.holes.push(new THREE.Path(rect(x-w/2,x+w/2,sill,head)));
      }
      add(m.brick,new THREE.ShapeGeometry(liningFace).rotateY(pi),0,0,-lining);
      k.box(m.teak,(from+to)/2,.054,-lining-.014,to-from,.106,.032);
      k.box(m.iron,(from+to)/2,clear-.028,-lining-.016,to-from,.053,.035);
      for(const l of lights)liningWindow(k,l);
    });
  }
  run(0,[[27,-3.16,1.606,.316]]);
  for(let i=1;i<eastTower.length;i++){
    run(i,[pane(37+i,Math.min(1.216,length(eastTower[i-1],eastTower[i])*.486))]);
  }
  const n=eastTower.length, half=length(shell[n],shell[n+1])/2;
  run(n,[
    [1,bays[0]-half,1.426,.316],[3,bays[2]-half,2.174,-.219],
    [18,axis-1.294-half,1.46,-.219],[20,axis+1.294-half,1.46,-.219],
    [22,.661-half,.848,-.219],
  ]);
  for(let i=1;i<westTower.length;i++) {
    run(n+i,[pane(42+i,Math.min(1.216,length(westTower[i-1],westTower[i])*.486))]);
  }
  const s=n+westTower.length;
  run(s,[]);
  run(s+1,[14.99,10.21,5.52].map((x,i):Light=>[55+i,x,1.768,-.158]));
  // The landing between the two wings is a separate structural volume.
  run(shell.length-1,[-13.20,-8.20,-3.23,1.74,6.71,11.65].map((x,i):Light=>[68+i,x,1.768,-.158]));
}

export function structure(k:House) {
  const {m,box,fill,slab}=k;
  // Floors have depth and downward faces. Both stairs remain genuine
  // voids, so the next flight can end at these same landings.
  const plan=inset(deck,.094);
  slab(m.floor,plan,-.177,0);
  slab(m.timber,plan,clear,clear+.13);
  outerWalls(k);
  const painted:Plan=[
    [-4.43,-6.94],[-4.84,-5.49],[-6.31,-3.72],[-6.28,-1.20],
    [-4.31,1.34],[-1.74,1.34],[-.112,-.114],[6.64,-.114],[6.64,-6.94],
  ];
  slab(m.ash,painted,clear-.091,clear-.004);
  // The east escape stair is behind an original grey brick core. The
  // cabinet and the small booth turn the two sides into usable niches.
  fill(m.brick,-4.51,2.531,-.005,clear+.006,-7.12,-6.855);
  fill(m.brick,-3.701,2.538,-.004,clear+.008,-11.05,-10.783);
  fill(m.brick,2.317,2.576,-.008,clear+.009,-10.827,-7.063);
  fill(m.concrete,2.569,2.62,-.003,2.775,-9.872,-8.168);
  fill(m.ash,2.615,2.671,.016,2.642,-9.767,-8.266);
  for(const z of [-9.72,-8.316,-9.017]) box(m.steel,2.683,1.332,z,.021,2.627,.03);
  for(const z of [-9.113,-8.922])box(m.iron,2.709,1.043,z,.062,.346,.033);
  // Service vestibules shown in the central portion of the hotel plan.
  fill(m.ash,25.93,30.491,-.003,clear+.003,-14.283,-10.104);
  fill(m.brick,30.284,30.528,-.006,clear+.011,-17.02,-10.034);
  fill(m.brick,40.276,40.511,-.006,clear+.011,-16.848,-10.034);
  fill(m.teak,30.421,40.372,-.014,clear+.012,-10.229,-10.013);
  for(const x of [31.045,33.282,37.55,39.762]) {
    box(m.oak,x,1.742,-9.978,.146,3.493,.087);
    for(const y of [.206,.975,2.625,3.314]) box(m.brass,x,y,-9.934,.161,.026,.033);
  }
  for(const x of [35.4-.727,35.4+.727]) {
    box(m.iron,x,1.47,-9.971,1.458,2.938,.083);
    box(m.oak,x,1.453,-9.91,1.401,2.85,.065);
    box(m.frosted,x,1.849,-9.868,1.167,1.699,.041);
    for(const u of [-1,1])box(m.brass,x+u*.586,1.848,-9.84,.024,1.753,.022);
    box(m.brass,x+Math.sign(35.4-x)*.563,1.223,-9.797,.038,.446,.043);
  }
  // Two deep counters visible from the corridor, with a dark toe recess.
  for (const z of [-14.246,-10.048]) {
    box(m.teak,27.973,.441,z,3.443,.774,.184);
    box(m.oak,27.971,.862,z,3.498,.067,.227);
    box(m.iron,27.97,.042,z,3.406,.082,.143);
  }
  fill(m.ash,57.71,67.361,-.004,clear+.016,-16.797,-11.162);
  fill(m.ash,67.313,76.727,-.006,clear+.011,-16.765,-9.821);
  for(const y of [.083,3.364])box(m.teak,62.489,y,-11.119,9.439,.092,.109);
  fill(m.iron,65.57,67.181,.01,2.768,-11.211,-11.12);
  fill(m.ash,65.599,67.147,.039,2.716,-11.142,-11.094);
  box(m.steel,65.871,1.132,-11.059,.197,.041,.088);
}
