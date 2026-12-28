import { front, localFace, type Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { both, door, east, endX, floor, frontZ, mainRoof, north, outline, pi, seq, south, west, type Pubin } from './space-shanghai-pudong-pubin-kit';

// A continuous half-round soffit returns to the stained-glass frame.
// Keep the same aperture at the back of the lining as at the front.
function roundHead(k: Pubin,f:Face,u:number,w:number,spring:number,top:number,depth:number,
  face:Members,trim?:Members) {
  const {m}=k, segments=12;
  const at=(i:number,d:number,r=w/2)=>f(u-r*Math.cos(pi*i/segments),spring+r*Math.sin(pi*i/segments),d);
  for(const i of seq(segments)){
    const x=(j:number)=>u-w/2*Math.cos(pi*j/segments);
    face.quad(at(i,0),at(i+1,0),f(x(i+1),top),f(x(i),top));
    face.quad(at(i,-depth),at(i+1,-depth),at(i+1,0),at(i,0));
    if(trim)trim.quad(at(i,.019,w/2-.035),at(i+1,.019,w/2-.035),at(i+1,.019,w/2+.107),at(i,.019,w/2+.107));
    m.glass.triangle(f(u,spring,-depth),at(i+1,-depth),at(i,-depth));
  }
}

function stained(k:Pubin,f:Face,u:number,w:number,index:number,brace:boolean) {
  const {m,box,pane}=k;
  const r=w/2, left=u-r,right=u+r,t=14.6,depth=.39;
  const colours=[m.flag,m.mint,m.amber,m.lime,m.glass,m.flag,m.blue,m.amber,m.mint,m.roof];
  roundHead(k,f,u,w,t,16.89,depth,m.sand);
  for(const side of both){
    const a=u+r*side;
    const v=side===1?0:-depth;
    m.sand.quad(f(a,0,v),f(a,t,v),f(a,t,-depth-v),f(a,0,-depth-v));
  }
  const bars=[.63,4.95,8.9,12.87];
  // Mixed, translucent-looking perimeter lights surround two calmer panes.
  // The deep recess and the mullions provide the dark lead between colours.
  pane(m.shadow,f,left,right,0,t,-depth-.009);
  for (const i of seq(4)) {
    const lo=bars[i],hi=i===3?t-.048:lo+(i===0?2.99:2.86);
    const rows=i===3?[lo+.08,lo+.739,hi]:[lo+.067,lo+.695,hi-.66,hi];
    const cap=i===3?t+.74:bars[i+1];
    box(m.sand,u,(lo+(i===0?0:bars[i-1]+(i===1?2.99:2.86)))/2,-.269,w+.009,
       lo-(i===0?0:bars[i-1]+(i===1?2.99:2.86)),.388,f);
    for(const j of seq(rows.length-1)){
      for(const b of seq(4)){
        const plain=j===1 && (b===1||b===2) || (index%7===3 && i===1);
        const mat=plain?m.glass:colours[(j*3+b+index*7+i*13)%colours.length];
        const x=left+b*w/4;
        pane(mat,f,x+.04,x+w/4-.04,rows[j]+.034,rows[j+1]-.031,-depth+.014);
      }
    }
    if(i<3) {
      k.trim(m.light,u,lo-.043,-.128,w+.02,.083,.274,f);
      for(const j of [-1,0,1]) {
        const post=u+j*w/4;
        if(i===0) k.trim(m.shadow,post,(lo+hi)/2,-depth+.03,.049,hi-lo,.061,f);
        else pane(m.shadow,f,post-.0245,post+.0245,lo,hi,-depth+.051);
      }
    } else {
      for(const j of [-1,0,1]){
        const high=t+Math.sqrt(r*r-(j*w/4)**2);
        k.trim(m.shadow,u+j*w/4,(high+lo)/2,-depth+.033,.059,high-lo,.086,f);
      }
      k.trim(m.shadow,u,t,-depth+.039,w,.089,.105,f);
      const reach=Math.sqrt(r*r-(cap-t)**2);
      k.trim(m.shadow,u,cap,-depth+.038,reach*2,.057,.077,f);
    }
  }
  if(brace) {
    for (const side of both) {
      const toe=f(u+side*r*.965,.32,.15);
      const mid=f(u+side*r*.737,6.37,.15);
      const end=f(u,12.571,.15);
      m.light.strut(toe,mid,.272,4,.284);
      m.light.strut(mid,end,.272,4,.282);
    }
  }
}

function elevation(k:Pubin,f: Face,w:number,n:number,colourShift:number) {
  const {m,box}=k;
  const pitch=w/n, open=pitch*.684, pier=pitch-open;
  for(const i of seq(n+1)) {
    const outer=i===0||i===n;
    const x=-w/2+i*pitch+(outer?(i===0?1:-1)*pier/4:0);
    box(m.sand,x,8.445,-.283,outer?pier/2:pier,16.89,.566,f);
    if(i>0&&i<n){
      // Projecting linear wall washers on two brackets.
      k.trim(m.zinc,x,12.523,.271,.85,.087,.111,f);
      k.trim(m.gold,x,12.572,.272,.78,.024,.084,f);
      for(const side of both)box(m.zinc,x+side*.298,12.432,.107,.043,.168,.281,f);
    }
    if(i<n)stained(k,f,-w/2+(i+.5)*pitch,open,i+colourShift,n===8);
  }
  box(m.sand,0,17.114,-.295,w,.448,.59,f);
  box(m.grey,0,.307,.013,w,.31,.073,f);
}

function cornerStones(k:Pubin) {
  const {m,box}=k;
  const p=outline(endX,frontZ,3.03);
  for(const i of [1,3,5,7]){
    const f=front(p[i],p[(i+1)%8]);
    box(m.sand,0,5.988,-.398,4.29,11.976,.802,f);
    box(m.grey,0,.362,-.112,4.34,.389,.315,f);
    m.sand.quad(f(-2.15,11.976),f(2.15,11.976),f(2.363,12.81,.474),f(-2.363,12.81,.474));
    box(m.sand,0,14.99,-.086,4.68,4.368,1.123,f);
    box(m.shadow,0,14.78,.482,1.53,2.29,.037,f);
    for(const j of seq(14))k.trim(m.grey,0,13.727+j*.158,.514,1.512,.058,.056,f);
    for(const dir of both) {
      const edge=2.065*dir;
      box(m.sand,edge,12.12,-.149,.287,1.408,.725,f);
      box(m.zinc,edge,12.88,.603,.69,.077,.128,f);
      m.zinc.strut(f(edge,12.87,.598),f(edge,12.825,.37),.067);
    }
  }
}

export function streetWalls(k:Pubin) {
  elevation(k,south,41.22,8,4);
  elevation(k,north,41.22,8,9);
  elevation(k,west,58.08,12,6);
  cornerStones(k);
}

// Open galleries on the east side have real setbacks, slab edges and
// fine blue guards. The lower vehicle openings are closed behind the ramp.
function loggia(k:Pubin,a:number,b:number,bays:number) {
  const {m,box,pane}=k;
  const w=(b-a)/bays;
  box(m.shadow,(a+b)/2,8.43,-3.32,b-a,16.86,.19,east);
  for(const x of [a,b])box(m.sand,x,8.43,-1.61,.37,16.86,3.23,east);
  for(const i of seq(bays+1)) {
    const u=a+i*w;
    box(m.sand,u,8.477,-.492,.781,16.954,.984,east);
    box(m.blue,u,8.628,.176,.556,16.48,.351,east);
    box(m.light,u,16.704,.187,.775,.205,.432,east);
    box(m.grey,u,.44,.207,.683,.463,.387,east);
  }
  for(const j of seq(bays)) {
    const u=a+(j+.5)*w;
    const r=(w-.781)/2;
    const spring=16.576-r;
    roundHead(k,east,u,r*2,spring,17.074,.511,m.sand,m.light);
    for(const i of seq(4)) {
      const y=.4+i*4.07;
      box(m.sand,u,y-.142,-1.694,w-.78,.302,3.083,east);
      if(i===0) {
        box(m.grey,u,1.83,-.905,r*2,2.84,.128,east);
        for(const t of seq(9))pane(m.shadow,east,u-r+.035,u+r-.035,.723+t*.291,.75+t*.291,-.831);
        continue;
      }
      box(m.light,u,y-.158,-.172,w-.73,.674,.294,east);
      pane(m.blue,east,u-r,u+r,y+.14,y+1.123,-.335);
      for (const h of [.37,.77,1.147])k.trim(m.zinc,u,y+h,-.286,w-.742,.055,.073,east);
      for(const i of seq(9)){
        const x=u-r+.17+i*(2*r-.34)/8;
        pane(m.mint,east,x-.022,x+.022,y+.159,y+1.095,-.284);
      }
      box(m.gold,u,y+2.971,-1.46,1.89,.064,.077,east);
    }
    for(const d of both) {
      const root=east(u+d*r*.93,.443,.078);
      const knee=east(u+d*r*.764,6.78,.078);
      const peak=east(u,12.946,.078);
      m.light.strut(root,knee,.355,4,.423);
      m.light.strut(knee,peak,.355,4,.423);
    }
  }
}

function doorway(k:Pubin,z:number) {
  const {m,box,pane}=k;
  const f=localFace(door,z,0);
  const h=floor+2.697;
  // Clear, fixed outer lights and two retracted sliding leaves.
  for(const side of both) {
    const a=side*1.53,b=side*4.766;
    pane(m.clear,f,a,b,floor,h,0);
    pane(m.clear,f,a,a+side*1.448,floor+.034,h-.068,.096);
    for(const x of [1.529,2.986])box(m.zinc,x*side,(floor+h)/2,.107,.073,h-floor,.072,f);
    for(const y of [.69,1.373,1.469,3.103]) {
      box(y>1&&y<2?m.mint:m.zinc,side*2.263,y,.125,1.454,y===1.373?.058:.035,.031,f);
    }
    for(const x of [3.006,4.714])box(m.zinc,x*side,(floor+h)/2,0,.086,h-floor,.102,f);
    box(m.zinc,side*3.152,.678,.003,3.262,.267,.064,f);
    box(m.blue,side*3.403,1.413,.046,2.53,.049,.023,f);
  }
  pane(m.clear,f,-4.7,4.7,h,4.264,0);
  box(m.zinc,0,h,.021,9.502,.279,.233,f);
  box(m.shadow,0,h-.103,.172,.191,.048,.089,f);
  box(m.glow,0,h-.118,.215,.064,.016,.008,f);
  for(const x of [-3,0,3])box(m.zinc,x,3.782,0,.067,.921,.089,f);
  box(m.zinc,0,4.242,0,9.507,.118,.19,f);
  box(m.zinc,0,floor+.009,.022,3.097,.017,.136,f);
}

export function gate(k:Pubin) {
  const {m,box,pane}=k;
  loggia(k,-28.65,-15.83,2);
  loggia(k,11.38,28.65,3);
  box(m.sand,-9.565,8.579,-.452,12.53,17.158,.904,east);
  // The nameplate in the current entrance photograph sits on the blank
  // curved bay rather than on the original temporary inauguration gantry.
  box(m.light,-10.017,1.659,-.002,7.725,2.538,.097,east);
  for(const j of seq(5)) {
    const x=-12.747+j*1.363;
    box(m.shadow,x,1.8,.056,1.24,1.853,.087,east);
    pane(m.glass,east,x-.551,x+.551,1.05,2.675,.103);
    box(m.zinc,x,2.233,.125,1.226,.076,.031,east);
  }
  for(const i of seq(6)){
    const x=-12.05+i*.38;
    box(m.grey,x,1.052,1.19,.354,1.67,1.149,east);
    box(m.shadow,x,1.15,1.774,.164,1.21,.069,east);
  }
  for (const side of both) {
    box(m.sand,door+side*5.972,2.318,-.568,2.462,4.636,1.137,east);
    box(m.sand,door+side*4.908,2.266,-1.681,.334,4.532,3.408,east);
  }
  box(m.sand,door,10.868,-.646,14.609,13.259,1.303,east);
  for(const i of seq(3)) {
    const u=door+(i-1)*3.448;
    box(m.shadow,u,8.122,.021,2.429,5.614,.132,east);
    pane(m.glass,east,u-1.089,u+1.089,5.402,10.916,.104);
    for(const d of both)box(m.zinc,u+d*.415,8.121,.155,.076,5.478,.089,east);
    box(m.zinc,u,9.779,.149,2.328,.099,.087,east);
    const f=localFace(u,frontZ+.496,0);
    roundHead(k,f,0,2.428,10.911,12.464,.387,m.light,m.sand);
    for(const side of both)box(m.sand,u+side*1.334,8.083,.243,.268,5.732,.493,east);
  }
  box(m.light,door,12.37,.238,11.407,.207,.59,east);
  for(const j of seq(7)) {
    const x=door+(j-3)*1.537;
    box(m.zinc,x,14.336,.041,1.185,2.188,.102,east);
    pane(j===3?m.mint:m.glass,east,x-.544,x+.544,13.307,15.352,.103);
    box(m.light,x+.692,14.388,.12,.165,2.556,.263,east);
  }
  for (const side of both) {
    const x=door+side*6.288;
    k.drum(m.blue,x,frontZ+.111,9.416,17.646,.665,.665,18);
    for (const t of [9.45,10.123,16.671,17.531])k.drum(m.light,x,frontZ+.111,t,t+.193,.715,.715,18);
    k.drum(m.roof,x,frontZ+.111,17.682,20.11,.77,.031,18);
    k.drum(m.zinc,x,frontZ+.111,20.083,20.693,.026,.015,7);
  }
  doorway(k,frontZ-.127);
  doorway(k,frontZ-3.26);
  box(m.sand,0,17.16,-.514,58.09,.245,1.026,east);
  box(m.grey,door,floor+.014,-1.696,3.251,.027,2.732,east);
  for(const j of seq(12))box(m.shadow,door,floor+.0281,-2.831+j*.202,3.111,.005,.067,east);
  box(m.white,door,4.361,-1.674,9.503,.217,3.513,east);
  for (const x of [-3.45,-1.2,1.2,3.45])k.lamp(x+door,4.245,frontZ-1.71,.103);
  // A narrow backing strip behind the cornice closes the top of the arch ring.
  box(m.sand,door,mainRoof-.365,.077,13.22,.319,.303,east);
}
