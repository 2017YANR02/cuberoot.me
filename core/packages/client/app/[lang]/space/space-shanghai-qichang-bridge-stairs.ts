import { offsetPoint, ribbon, type Point } from './space-shanghai-block';
import { lift, member } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';
import { deck, origin, stairLimits, stepsEast, street, upper } from './space-shanghai-qichang-bridge-line';
import { mix, type Crossing } from './space-shanghai-qichang-bridge-kit';

type Landing = [number,number,number];
export type Flight = {l:Vec3,r:Vec3,mid:Vec3}[];

// The glow stair uses three flights with skew landings. The lower entrance
// follows footway 457547883. Across the bridge a separate straight descent
// follows 967274373 to the river side, with a rest at half height.
const garden:Landing[]=[
  [1493.97,792.6,0], [1495.6,777.9,0], [1495.6,774.35,0],
  [1495.6,771.95,6], [1495.78,770.58,0], [1497.03,765.77,13],
  [1497.04,764.5,0],[1496.32,763.3,0], [1494.04,760.62,7],
  [1493.87,758.83,0], [1493.9,756.17,0],
];
const river:Landing[]=[
  [1541.7,735.6,0],[1541.11,737.82,0],[1539.89,742.53,13],
  [1539.18,745.27,0],[1537.96,749.98,13],[1537.6,751.4,0],
];

export function stairFrames(isGarden:boolean):Flight {
  const controls=isGarden?garden:river;
  const steps=controls.reduce((sum,k)=>sum+k[2],0);
  const stations:Point[]=[],ys:number[]=[];
  let climbed=0;
  for(let i=0;i<controls.length;i++){
    const [x,z,n]=controls[i];
    const [u,v]=controls[Math.max(0,i-1)];
    const count=Math.max(1,n);
    for(let j=1;j<=count;j++) {
      stations.push([u+(x-u)*j/count-origin[0],v+(z-v)*j/count-origin[1]]);
      if(n)climbed++;
      ys.push(street+(upper-street)*climbed/steps);
    }
  }
  return stations.map((_,i)=>{
    const side=(offset:number):Vec3=>{
      if(i===stations.length-1) {
        const limits=isGarden?stairLimits:stepsEast;
        const x=limits[isGarden===(offset>0)?1:0];
        return deck(x,isGarden?2.5:-2.5);
      }
      const [x,z]=offsetPoint(stations,i,offset);
      return [x,ys[i],z];
    };
    const r=isGarden?1.18:1.107;
    const l=side(-r),right=side(r);
    return {l,r:right,mid:mix(l,right,.5)};
  });
}

function treads({g,m}:Crossing,frames:Flight,gardenSide:boolean) {
  const underside=frames.map(p=>[lift(p.l,-.29),lift(p.r,-.29)]);
  for(let i=1;i<frames.length;i++) {
    const a=frames[i-1],b=frames[i];
    const rise=b.mid[1]-a.mid[1];
    const left=lift(a.l,rise),right=lift(a.r,rise);
    const [lo,ro]=underside[i-1], [lb,rb]=underside[i];
    if(rise>.001) {
      ribbon(g,[a.l,left],[a.r,right],gardenSide?m.zinc:m.base);
      member(g,gardenSide?m.ash:m.zinc,lift(left,-.012),lift(right,-.012),.029,.032);
    }
    if(gardenSide && i>2) {
      // Perpendicular timber planks follow each landing turn. A darker
      // reveal is the joint, with no separate coplanar floor below it.
      const n=Math.max(2,Math.round(Math.hypot(b.mid[0]-a.mid[0],b.mid[2]-a.mid[2])/.143));
      const row=(t:number,u:number,mat:typeof m.timber)=>
        ribbon(g,[mix(left,b.l,t),mix(left,b.l,u)],[mix(right,b.r,t),mix(right,b.r,u)],mat);
      for(let j=0;j<n;j++){
        row(j/n,(j+.946)/n,(i+j)%5===1?m.timber:m.ash);
        row((j+.946)/n,(j+1)/n,m.cap);
      }
    } else ribbon(g,[left,b.l],[right,b.r],m.pavers);
    ribbon(g,[lo,lb],[left,b.l],gardenSide?m.white:m.red);
    ribbon(g,[right,b.r],[ro,rb],gardenSide?m.white:m.red);
    ribbon(g,[ro,rb],[lo,lb],gardenSide?m.white:m.web);
  }
  const start=frames[0];
  ribbon(g,[start.l,lift(start.l,-.29)],[start.r,lift(start.r,-.29)],m.base);
}

function opalParapets({g,m}:Crossing,frames:Flight){
  // Continue below the stair string to hide the underside of the LEDs.
  // The upper landing's mouth stays clear of the two bridge handrails.
  for(const side of [0,1]) {
    const line=(dist:number,h:number)=>frames.slice(2).map(({l,r})=>{
      const span=Math.hypot(l[0]-r[0],l[2]-r[2]);
      return lift(mix(l,r,side?1-dist/span:dist/span),h);
    });
    const skin=(a:number,h:number,b:number,k:number,mat:typeof m.white)=>{
      const first=line(a,h),second=line(b,k);
      ribbon(g,side?second:first,side?first:second,mat);
    };
    skin(-.009,-.27,-.009,1.002,m.white);
    skin(-.009,1.002,.137,1.002,m.white);
    skin(.137,1.002,.137,.914,m.white);
    skin(.137,.914,.12,.896,m.amber);
    skin(.12,.896,.12,-.019,m.pearly);
    // The outside sheet faces the plaza. The panel is thin and its
    // inner opal return is distinct from the outer folded metal sheet.
    const a=line(-.009,-.27),b=line(-.009,1.002);
    const c=line(.12,-.019),d=line(.137,1.002);
    const e=line(.122,-.023),f=line(.122,.898);
    for(let i=0;i<a.length;i++){
      if(!i||i===a.length-1) {
        const reverse=(i===0)===!!side;
        ribbon(g,reverse?[a[i],b[i]]:[c[i],d[i]],reverse?[c[i],d[i]]:[a[i],b[i]],m.white);
      }
      if(i===0)continue;
      const dist=Math.hypot(e[i][0]-e[i-1][0],e[i][2]-e[i-1][2]);
      const n=Math.max(1,Math.round(dist/.635));
      for(let j=1;j<=n;j++){
        const s=j/n;
        if(j===n&&i===a.length-1)continue;
        // Hide seams that would fall on each short tread rather than a panel.
        if(dist<.49 && i%2!==0)continue;
        member(g,m.zinc,mix(e[i-1],e[i],s),mix(f[i-1],f[i],s),.009,.009);
      }
    }
  }
}

function riverRails({g,m}:Crossing,frames:Flight) {
  for(const side of [0,1]){
    const row=frames.slice(1).map(p=>mix(p.l,p.r,side?.97:.03));
    for(let i=1;i<row.length;i++){
      const a=row[i-1],b=row[i];
      member(g,m.zinc,lift(a,.123),lift(b,.123),.048,.063);
      member(g,m.cap,lift(a,1.105),lift(b,1.105),.094,.068);
      member(g,m.amber,lift(a,1.056),lift(b,1.056),.048,.018);
      const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.157));
      for(let j=0;j<n;j++){
        const p=mix(a,b,j/n);
        const solid=j===0 && (i===1 || i%4===0 || n>4);
        member(g,m.pickets,lift(p,solid?-.014:.125),lift(p,1.088),solid?.049:.022,solid?.051:.033);
      }
    }
    const p=row[row.length-1];
    member(g,m.pickets,p,lift(p,1.095),.049,.048);
  }
}

function supports({g,m}:Crossing,frames:Flight,white:boolean){
  for(const i of white?[9,23,frames.length-2]:[8,15,22]){
    const {l,r,mid:p}=frames[i];
    const y=p[1]-.338;
    const [x,,z]=p;
    member(g,white?m.channel:m.red,[x,-.23,z],[x,y,z],.284,.284,true);
    member(g,m.base,[x,-.21,z],[x,.053,z],.446,.446,true);
    member(g,white?m.channel:m.red,lift(mix(l,p,.183),-.353),lift(mix(r,p,.183),-.353),.168,.132);
  }
}

export function stairs(k:Crossing) {
  const west=stairFrames(true),east=stairFrames(false);
  treads(k,west,true); treads(k,east,false);
  opalParapets(k,west); riverRails(k,east);
  supports(k,west,true); supports(k,east,false);
}
