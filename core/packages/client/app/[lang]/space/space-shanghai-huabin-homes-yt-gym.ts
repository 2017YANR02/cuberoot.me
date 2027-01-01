import { front as wallFace, length, planPoint, scaled, type block, type Face } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shiyanAnnexes, shiyanGym, shiyanTop, shiyanWing } from './space-shanghai-huabin-homes-yt-school-plan';
import { huabinWindowFrame } from './space-shanghai-huabin-homes-windows';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site = ReturnType<typeof block>;
export function shiyanMaterials({g,finish}: Site) {
  const finishBatch = (name:string,color:number,metal=.06,rough=.85) =>
    new Members(g,finish(name,color,metal,rough,.044));
  return {
    brick:new Members(g,exteriorFinish(finish('Brown brick',0x965f55,.033,.821,.042),'brick')),
    pier:new Members(g,exteriorFinish(finish('Ochre brick',0x9f6d58,.031,.84,.043),'brick')),
    pale:finishBatch('Pale concrete',0xe5d7bf),
    steel:finishBatch('Deep grey steel',0x475055,.344,.518),
    silver:finishBatch('Aluminium',0xbbbdb7,.447,.424),
    lead:finishBatch('Standing seam roof',0x45484d,.223,.727),
    tin:finishBatch('Painted steel siding',0x7892a2,.274,.63),
    glass:new Members(g,curtain(finish('Sports hall glazing',0x526979,.32,.263,.001),'laminate')),
    track:new Members(g,exteriorFinish(finish('Powder blue track',0x6799aa,.028,.918,.038),'tarmac')),
    stand:new Members(g,exteriorFinish(finish('Trackside stone',0xb1b0a9,.046,.768,.038),'promenade')),
    turf:finishBatch('Football pitch',0x387245), band:finishBatch('Mown stripes',0x437845),
    trim:finishBatch('Outside lanes',0xc8dee3), chalk:finishBatch('Pitch markings',0xe6ead9),
    line:finishBatch('Line paint',0xeaece1),
  };
}
export type ShiyanMaterials = ReturnType<typeof shiyanMaterials>;

// Keep the shader's pane boundaries on the actual rails. The north
// facade has short top and bottom lights around a taller centre light.
const glassDepth=.153;
function windowGrid(m:ShiyanMaterials,f:Face,x:number,lo:number,hi:number,width:number,
  cols=3,rows:number | readonly number[]=1,seed=0) {
  const l=x-width/2, r=x+width/2, base=Math.round(lo), d=glassDepth;
  const frame={sand:m.pale,shade:m.steel,zinc:m.silver};
  huabinWindowFrame(frame,f,l,r,lo,hi,d,false);
  const n=typeof rows==='number' ? rows : rows.length+1;
  const rail=(i:number)=>lo+(hi-lo)*(typeof rows==='number' ? i/n : rows[i-1]);
  if (typeof rows==='number') sheet(m.glass,f,lo,hi,l,r,d,seed,base,seed+cols,base+n);
  else {
    for (let i=0;i<n;i++) {
      const a=i ? rail(i) : lo, b=i===n-1 ? hi : rail(i+1);
      sheet(m.glass,f,a,b,l,r,d,seed,base+i,seed+cols,base+i+1);
    }
  }
  for (let i=1;i<cols;i++) {
    const u=l+i*width/cols;
    cap(f,m.silver,u,(lo+hi)/2,d+.026,.054,hi-lo,.067);
  }
  for (let i=1;i<n;i++) {
    const y=rail(i), a=y-.031, b=y+.031, nose=d+.077;
    sheet(m.silver,f,a,b,l,r,nose);
    m.silver.quad(f(l,b,nose),f(r,b,nose),f(r,b,d),f(l,b,d));
    m.silver.quad(f(l,a,d),f(r,a,d),f(r,a,nose),f(l,a,nose));
  }
  box(f,m.silver,x,lo-.051,.126,width+.159,.113,.278);
}

type Opening = [sill:number, head:number, columns:number, rows:number | readonly number[]];
type Bay = { x:number, width:number, seed:number, lights:Opening[] };

// A full wall directly behind the glass breaks up in long views down
// Longwu Road. Build the jambs and spandrels around each opening, keeping
// the brick courses continuous across the whole elevation.
function facade(m:ShiyanMaterials,f:Face,wall:Members,left:number,right:number,top:number,bays:Bay[]) {
  const base=-.437;
  const panel=(x:number,y:number,u:number,v:number)=>sheet(wall,f,y,v,x,u,0,x,y,u,v);
  let edge=left;
  for (const {x,width,seed,lights} of bays.sort((a,b)=>a.x-b.x)) {
    const l=x-width/2, r=x+width/2;
    if (l<edge||r>right) throw new Error('Overlapping sports hall bays');
    panel(edge,base,l,top);
    let y=base;
    for (const [lo,hi,cols,rows] of lights) {
      if (lo<y||hi>top) throw new Error('Overlapping sports hall windows');
      panel(l,y,r,lo);
      windowGrid(m,f,x,lo,hi,width,cols,rows,seed);
      y=hi;
    }
    panel(l,y,r,top);
    edge=r;
  }
  panel(edge,base,right,top);
}

// The shallow pitch changes the height of both gable ends. Join the
// brickwork to the underside at the wall line, just inside the drip edge.
const run=(shiyanGym.back-shiyanGym.front)/2+.146, rise=.484, thickness=.604;
const beam=shiyanTop+rise-thickness, spring=shiyanTop-thickness+.146*rise/run;

function hallWalls(m:ShiyanMaterials,at:Face) {
  const {left,right,front,back}=shiyanGym;
  const width=right-left, x0=(left+right)/2, depth=back-front;
  // Recessed core closes the small vents omitted by the distant mesh.
  box(at,m.brick,x0,7.06,(front+back)/2,width-3.1,14.99,depth-3.1);
  const north:Face=(x,y,d=0)=>at(-x,y,front-d);
  const south:Face=(x,y,d=0)=>at(x,y,back+d);
  const west:Face=(x,y,d=0)=>at(left-d,y,x);
  const east:Face=(x,y,d=0)=>at(right+d,y,-x);
  const opening=(x:number,i:number,lower:'window'|'door'|'blank',northLight=false):Bay => {
    const lights:Opening[]=[];
    if (lower==='window') lights.push([1.27,2.97,3,2]);
    if (lower==='door') lights.push([1.117,2.971,2,[.692]]);
    lights.push([6.12,6.63,3,1],[8.69,12.61,3,northLight ? [.251,.763] : 4]);
    return {x,width:1.79,seed:i*4,lights};
  };
  const centres=[6.198,8.787,11.376,14.692,17.281,19.87,23.505,26.094,28.683,32.199,34.788,37.377];
  const doors=[centres[3],centres[8]];
  const sides=[8.57,12.37,16.17,19.97,23.77];
  const stair=shiyanAnnexes[0].left;
  facade(m,north,m.pale,-stair,-left,spring,[
    {x:-2.413,width:2.357,seed:54,lights:[[1.22,2.83,3,1],[5.69,12.43,2,6]]},
  ]);
  facade(m,north,m.brick,-right,-stair,spring,centres.map((x,i)=>{
    const covered=shiyanAnnexes.some(a=>x>a.left&&x<a.right);
    return opening(-x,i,doors.includes(x) ? 'door' : covered ? 'blank' : 'window',true);
  }));
  facade(m,south,m.brick,left,shiyanWing[3][0],spring,
    centres.slice(0,8).map((x,i)=>opening(x,i+15,'window')));
  facade(m,west,m.brick,front,back,spring,sides.map((x,i)=>opening(x,31+i,'window')));
  facade(m,east,m.brick,-back,-front,spring,sides.map((x,i)=>opening(-x,39+i,'window')));
  const mid=(front+back)/2;
  for (const [f,s] of [[west,1],[east,-1]] as const) {
    const a=s*mid-depth/2, b=s*mid+depth/2;
    m.brick.triangle(f(a,spring),f(b,spring),f(s*mid,beam),a,spring,b,spring,s*mid,beam);
    for (const v of [10.43,18.06,25.74]) {
      const h=beam-rise*Math.abs(v-mid)/run;
      box(f,m.pier,s*v,(h-.43)/2,.109,.6,h+.43,.243);
    }
  }
  for (let i=1;i<centres.length;i++) {
    const a=centres[i-1], b=centres[i], u=(a+b)/2;
    const w=b-a-2.017, d=w>1 ? .281 : .142;
    if (i===6) {
      const foot=shiyanAnnexes[1].height, head=shiyanTop+.354;
      box(north,m.brick,-u,(foot+head)/2,.252,w,head-foot,.567);
      continue;
    }
    box(north,m.pier,-u,(spring-.43)/2,d/2-.012,w,spring+.43,d+.024);
    if (u<28) box(south,m.pier,u,(spring-.43)/2,.062,w,spring+.43,.145);
  }
  for (const u of [4.652,39.48])
    box(north,m.pier,-u,(spring-.43)/2,.102,.889,spring+.43,.233);
  serviceBays(m,north,centres);
  for (const x of doors) {
    box(north,m.silver,-x,.067,.129,1.949,.103,.294);
    box(north,m.steel,-x,.567,.062,1.902,.936,.142);
    for (const sign of [-1,1]) {
      box(north,m.silver,-x+sign*.919,.559,.116,.089,.945,.256);
      const centre=-x+sign*.449;
      box(north,m.silver,centre,.566,.173,.831,.933,.115);
      box(north,m.steel,-x+sign*.116,1.277,.231,.037,.449,.03);
      for (const y of [1.073,1.469])
        box(north,m.steel,-x+sign*.116,y,.192,.031,.032,.088);
    }
  }
}

// The short west shed and the wider one under the central flue have
// separate roofs. Keep their fronts on the same lines as the walk mesh.
function serviceBays(m:ShiyanMaterials,f:Face,centres:number[]) {
  for (const {left,right,nose,height:h} of shiyanAnnexes) {
    const w=right-left, d=shiyanGym.front-nose, mid=-(left+right)/2;
    box(f,m.tin,mid,(h-.44)/2,d/2-.009,w,h+.44,d+.018);
    box(f,m.silver,mid,h+.048,d/2,w+.243,.132,d+.258);
    box(f,m.steel,mid,.139,d/2,w+.042,.262,d+.053);
    const n=Math.ceil(w/.674);
    for (let j=0;j<n;j++) {
      const x=-right+(j+.5)*w/n;
      box(f,m.silver,x,h+.129,d/2,.044,.046,d+.229);
      cap(f,m.tin,x,(h+.26)/2,d+.014,.054,h-.251,.056);
    }
    for (const x of [-left,-right]) box(f,m.silver,x,h/2,d,.086,h,.094);
  }
  const cabinet=(u:number,y:number,h:number,out:number)=>{
    const x=-u, d=out+.324;
    box(f,m.silver,x,y+h/2,d-.173,.876,h,.346);
    sheet(m.steel,f,y+.074,y+h-.074,x-.365,x+.365,d+.025);
    const n=Math.ceil(h/.128);
    for (let i=1;i<n;i++) box(f,m.silver,x,y+h*i/n,d+.026,.721,.031,.074);
  };
  for (const x of centres.slice(0,2)) cabinet(x,shiyanAnnexes[0].height+.104,1.403,0);
  for (const i of [3,9]) {
    const x=(centres[i-1]+centres[i])/2;
    cabinet(x,3.534,1.398,.279);
    m.silver.strut(f(-x,0,.339),f(-x,spring-.357,.339),.134,6);
    for (let j=0;j<5;j++) box(f,m.steel,-x,1.31+3.161*j,.302,.196,.079,.137);
  }
  cabinet(centres[3],3.537,1.393,0);
  cabinet(centres[7],3.836,.736,0);
}

function hallRoof(m:ShiyanMaterials,at:Face) {
  const {left,right,front,back}=shiyanGym;
  const depth=run, mid=(front+back)/2, center=(left+right)/2;
  const span=right-left+.318, crest=shiyanTop+rise;
  for (const s of [-1,1]) {
    const roof:Face=(x,y,v=0)=>at(center+x,crest+y-s*v*rise/depth,mid+v);
    box(roof,m.lead,0,-thickness/2,s*depth/2,span,thickness,depth);
    for (let i=0;i<28;i++) box(roof,m.steel,-19.39+1.436*i,.018,s*depth/2,.051,.052,depth);
    box(roof,m.silver,0,-.117,s*depth,span+.044,.152,.078);
  }
  box(at,m.steel,center,crest+.023,mid,span+.074,.128,.196);
  // Short return along the west parapet with a recessed plant well.
  box(at,m.brick,2.16,16.136,11.41,4.026,2.206,6.32);
  box(at,m.steel,2.16,17.237,11.41,3.73,.088,5.983);
  for (const s of [-1,1]) {
    box(at,m.silver,2.16+1.937*s,17.385,11.41,.13,.35,6.41);
    box(at,m.silver,2.16,17.385,11.41+3.102*s,3.923,.35,.14);
    const hood:Face=(x,y,d=0)=>at(2.16+x,y+.32*s*d,11.41+1.544*s+d);
    box(at,m.steel,2.16,17.386,11.41+1.544*s,2.316,.376,1.207);
    box(hood,m.silver,0,17.609,0,2.631,.233,1.637);
  }
}

function teachingWing({g}:Site,m:ShiyanMaterials,at:Face) {
  const points=shiyanWing.map(([u,v])=>planPoint(at,u,v));
  g.extrude({points:scaled(points,.83)},-.437,15.242,m.pale.material);
  g.extrude({points},14.801,.312,m.lead.material);
  for (const i of [1,3]) {
    const a=points[i], b=points[(i+1)%4], w=length(a,b);
    sheet(m.pale,wallFace(a,b),-.437,14.805,-w/2,w/2,0);
  }
  const east:Face=(x,y,d=0)=>at(shiyanWing[0][0]+d,y,-x);
  const west:Face=(x,y,d=0)=>at(shiyanWing[3][0]-d,y,x);
  const windows=(count:number,eastSide:boolean)=>Array.from({length:count},(_,i):Bay=>({
    x:eastSide ? -(29.882+i*3.744) : 29.891+i*3.78, width:eastSide ? 2.771 : 2.889,
    seed:(eastSide ? 210 : 230)+i*4,
    lights:Array.from({length:4},(_,j)=>[1.047+j*3.634,(eastSide ? 2.979 : 3.079)+j*3.634,4,2]),
  }));
  facade(m,east,m.pale,-shiyanWing[1][1],-shiyanWing[0][1],14.805,windows(5,true));
  facade(m,west,m.pale,shiyanWing[3][1],shiyanWing[2][1],14.805,windows(4,false));
  for (let j=0;j<4;j++) {
    const y=j*3.634;
    box(east,m.pale,-37.735,y+3.434,.156,19.596,.304,.444);
  }
  for (let i=0;i<5;i++) box(east,m.brick,-(28.011+i*3.744),7.259,.126,.462,14.914,.333);
  for (const v of [28.458,43.029]) box(west,m.brick,v,7.259,.126,.558,14.914,.333);
  // Light transverse skylight over the change in roof level.
  box(at,m.silver,35.314,15.164,31.976,12.199,.302,3.624);
  for (let i=0;i<10;i++) box(at,m.pale,29.713+i*1.24,15.336,31.976,.089,.085,3.644);
}

export function shiyanBuilding(site:Site,m:ShiyanMaterials,at:Face) {
  hallWalls(m,at);
  hallRoof(m,at);
  teachingWing(site,m,at);
}
