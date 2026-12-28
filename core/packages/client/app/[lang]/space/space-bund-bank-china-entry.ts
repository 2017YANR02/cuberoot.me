import inscriptions from './space-shanghai-inscriptions.json';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { east, frontPlane, pair, range, shift, shoulderInset, sideProjection, type BankKit, type Opening } from './space-bund-bank-china-kit';
import { flowerScreen, reliefProcession, ruyi, stroke } from './space-bund-bank-china-ornament';
import { bixie } from './space-bund-bank-china-bixie';

const riser=.144;
const landing=9*riser;
const jamb=4.752;
const gateway=-.418;
const pier=2.994;
const sill=8.369;

function leaves(k: BankKit, f: Face, x: number, y: number, z: number, width: number, height: number, count: number) {
  const {m,box}=k;
  const a=shift(f,x,y,z), cell=(width-.211)/count;
  for (const s of pair) {
    box(a,s*(width/2-.046),height/2,0,.092,height,.132,m.bronze,true);
    box(a,0,.089+(s>0 ? height-.178 : 0),.018,width-.184,.178,.125,m.bronze,true);
  }
  box(a,0,height*.502,.017,width-.146,.071,.105,m.bronze,true);
  for (const i of range(count)) {
    const cx=(i-(count-1)/2)*cell;
    for (const sign of pair) {
      const x=cx+sign*cell*.17;
      box(a,x,height/2,0,.033,height-.278,.044,m.bronze,true);
      for (const j of [0,1]) for (const turn of pair) {
        const b=(j===0 ? .244 : height*.513), h=height*.446-.097;
        const h0=b+(turn===1 ? h : 0);
        const pts:Plan=[[.017,-.365],[.146,-.296],[.273,-.137],[.238,-.054],[.087,-.018],[-.008,-.077],[.036,-.137],[.111,-.116]];
        stroke(k,a,pts.map(([u,v])=>[x+u*cell*sign,h0+v*turn]),.036,.033+.003*sign+.003*j,.046,m.bronze);
      }
    }
    box(a,cx,height*.502,.061,.091,.096,.021,m.patina);
  }
}

// The two end bays share a much simpler full-height iron scroll. Their
// upper stone shields have a chamfered outline and four carved lobes.
function narrowLeaf(k: BankKit, f: Face, w:number, h:number) {
  const {bar,m}=k;
  for (const s of pair) {
    bar(f,s*(w/2-.039),h/2,0,.078,h,.089,m.bronze,true);
    bar(f,0,h/2+s*(h/2-.068),.004,w-.155,.136,.099,m.bronze,true);
    bar(f,s*.123*w,h/2,-.003,.029,h-.264,.047,m.frame,true);
    for (const t of pair) {
      const scroll:Plan=[[.103,.539],[.126,.467],[.273,.384],[.354,.312],[.367,.234],
        [.325,.166],[.222,.151],[.134,.182],[.123,.247],[.159,.288],[.226,.289],[.261,.251],[.233,.218]];
      stroke(k,f,scroll.map(([u,v])=>[s*w*u,t<0 ? v : h-v]),.026,.029,.055,m.bronze);
    }
  }
}

function shield(k: BankKit, f: Face) {
  const oct:Plan=[[-.137,-.388],[.137,-.388],[.278,-.244],[.278,.244],[.137,.388],
    [-.137,.388],[-.278,.244],[-.278,-.244]];
  k.cutout(f,oct,-.011,.088,k.m.carving);
  stroke(k,f,[...oct,oct[0]].map(([u,v])=>[u*.91,v*.935]),.027,.11,.039,k.m.relief);
  for (const s of pair) for (const t of pair) {
    const petal:Plan=[[0,.262],[.081,.262],[.135,.202],[.066,.088],[.026,.019]];
    stroke(k,f,petal.map(([u,v])=>[u*s,v*t]),.029,.108+.003*s,.038,k.m.relief);
    const twist:Plan=[[.112,.149],[.151,.086],[.137,.042],[.104,.038],[.091,.058],[.109,.073]];
    stroke(k,f,twist.map(([u,v])=>[u*s,v*t]),.024,.107,.036,k.m.relief);
  }
  k.ring(f,0,0,.115,.043,.026,.042,k.m.relief,10);
}

// The south end of the east elevation has a window. Only the northern
// end has another door, with its own steps and a small second 23.
export function sideDoor(k: BankKit, f: Face, side: number, left: number, right: number, z: number) {
  const {m,box,panel,wall,text}=k;
  const door=side>0;
  const x=side*(door ? 11.773 : 11.784), w=door ? 1.469 : 1.086;
  const b=door ? .804 : 2.124, t=4.417;
  const front=z+sideProjection;
  const opening=door ? 0 : b;
  wall(f,left,right,-.63,5.77,front,[{x,y:(opening+t)/2,w,h:t-opening,kind:'clear',depth:.36}]);
  panel(f,x,(b+t)/2,front-.36,w,t-b,door ? m.blackout : m.glass[2]);
  box(f,x,t+.108,front+.022,w+.337,.183,.112,m.carving);
  box(f,x,t+.215,front+.066,w+.343,.028,.049,m.base);
  for (const sign of pair) box(f,x+sign*(w/2+.081),(b+t)/2,front+.0365,.162,t-b,.073,m.carving);
  shield(k,shift(f,x,5.267,front));
  if (door) {
    text(f,'23',[x,4.756,front-.004],.231,.141,m.frame,.031);
    const height=2.337, y=b+height;
    for (const s of pair) narrowLeaf(k,shift(f,x+s*w*.25,b,front-.204),w*.5-.008,height);
    panel(f,x,(t+y)/2,front-.236,w,t-y,m.spandrel);
    for (const j of range(6)) k.bar(f,x+(j-2.5)*w/6,y+.916,front-.206,.035,.708,.083,m.bronze);
    for (const h of [.049,.181,.436,.566]) k.bar(f,x,y+h,front-.166,w,.067,.087,m.bronze);
    for (const i of range(10)) {
      const u=x+(i-4.5)*w/10;
      stroke(k,f,[[u-.067,y+.297],[u,y+.352],[u+.064,y+.296],[u,y+.238],[u-.067,y+.297]],
        .022,front-.122,.09,m.bronze);
    }
    const l=x-1.0365, r=x+1.0365;
    for (const i of range(6)) {
      const d=front-.36+(6-i)*.232, back=d-.232;
      const h=(i+1)*b/6;
      k.sheet(f,l,r,i ? i*b/6 : -.554,h,d,m.treads);
      k.quad(f(l,h,d),f(r,h,d),f(r,h,back),f(l,h,back),m.treads);
      k.jog(f,l,-.554,h,back,d,m.treads);
      k.jog(f,r,-.554,h,d,back,m.treads);
    }
  } else {
    narrowLeaf(k,shift(f,x,b,front-.12),w,t-b);
    for (const j of pair) k.bar(f,x+j*.287,(b+t)/2,front-.151,.036,t-b,.034,m.frame,true);
    box(f,x,b-.036,front+.051,w+.183,.106,.194,m.carving);
  }
  const a=door ? x+w*.5+.269 : left;
  const foot=shift(f,0,0,front);
  k.course(foot,a,right,1.396,.173,0,.14,m.base,[0,0]);
  if (door) k.course(foot,left,x-w/2-.269,1.396,.173,0,.14,m.base,[0,0]);
  k.jog(f,side<0 ? left : right,-.63,5.77,side<0 ? z : front,side<0 ? front : z,m.shade);
  k.quad(f(left,5.77,front),f(right,5.77,front),f(right,5.77,z),f(left,5.77,z),m.carving);
}

function portalStairs(k: BankKit) {
  const {m,box,quad,g}=k;
  for (const i of range(9)) {
    const h = (i+1)*riser;
    const d = .837-.276*i;
    const back = i===8 ? -4.037 : d-.276;
    const width = i<5 ? 12.384 : jamb*2;
    const l=-width/2, r=width/2;
    // A single riser, horizontal tread and narrow projecting nosing.
    quad([l,i ? h-riser : -.591,d],[r,i ? h-riser : -.591,d],[r,h,d],[l,h,d],m.treads);
    quad([l,h,d],[r,h,d],[r,h,back],[l,h,back],m.treads);
    box(east,0,h-.024,d+.008,width+.014,.041,.039,m.carving);
    for (const sign of pair) {
      const u=width/2*sign;
      const a: [number,number,number]=[u,-.59,back], b: [number,number,number]=[u,-.59,d];
      if (sign<0) quad(a,b,[u,h,d],[u,h,back],m.treads);
      else quad(b,a,[u,h,back],[u,h,d],m.treads);
    }
  }
  // The plinths are separate blocks flanking the steps. No pavement,
  // trees or curb furniture are baked into this building.
  for (const s of pair) {
    const x=6.838*s;
    g.box([1.311,1.429,1.104],[x,.129,.283],m.base);
    g.box([1.359,.103,1.151],[x,.887,.279],m.carving);
    g.box([1.264,.136,1.068],[x,1.002,.293],m.treads);
    bixie(k,x,1.058,.311);
  }
}

function jambScreen(k: BankKit, half: number, s: number) {
  const {m,wall,box,panel,quad,text}=k;
  const x=7.181*s;
  const l=s<0 ? -half : jamb, r=s<0 ? -jamb : half;
  const d=-.238, rear=-.383, h=10.596;
  wall(east,l,r,-.64,h,d,[{x,y:5.579,w:2.036,h:8.033,depth:d-rear,kind:'clear'}]);
  wall(east,x-1.018,x+1.018,1.5625,9.5955,rear,[{x,y:8.06,w:.826,h:2.281,depth:.26,kind:'plain',material:m.blackout}]);
  flowerScreen(k,east,x,8.06,rear-.034);
  // Small white hoods project from below the two floral screens.
  k.g.beam([x,6.898,rear],[x,7.087,-.121],.064,m.frame);
  k.g.beam([x,7.114,-.144],[x-.052*s,6.968,.103],.133,m.marble,.123,true);
  k.g.beam([x-.049*s,6.975,.094],[x-.061*s,6.952,.124],.094,m.frame,.089,true);
  for (const [a,b] of [[l,s*6.838-.551],[s*6.838+.551,r]]) {
    k.course(east,a,b,1.341,.243,d,d+.133,m.carving,[0,0]);
    k.course(east,a,b,1.172,.086,d,d+.116,m.base,[0,0]);
  }
  k.course(east,l,r,h-.052,.097,d,d+.126,m.carving,[0,0]);
  quad(east(l,h,d),east(r,h,d),east(r,h,gateway),east(l,h,gateway),m.carving);
  const corner=(b:number,t:number,adjacent:number,plane:number)=>
    k.jog(east,half*s,b,t,s<0 ? adjacent : plane,s<0 ? plane : adjacent,m.shade);
  const end=frontPlane-shoulderInset;
  corner(-.63,5.77,end+sideProjection,d);
  corner(5.77,h,end,d);
  corner(h,12.36,end,gateway);
  k.jog(east,jamb*s,-.633,h,s<0 ? d : gateway,s<0 ? gateway : d,m.shade);
  if (s===-1) {
    box(east,-5.514,3.619,d+.022,.376,.274,.048,m.patina);
    text(east,'23',[-5.514,3.657,d+.05],.213,.104,m.frame,.013,.145);
    text(east,'中山东一路',[-5.514,3.562,d+.049],.303,.038,m.frame,.009);
  } else {
    // The national listing plaque is below the right-hand screen.
    // Its cream face and four brass fixings replace the older red tablet.
    const plaque=shift(east,5.383,1.88,d+.053);
    box(plaque,0,0,-.028,.826,.554,.056,m.carving);
    panel(plaque,0,0,.003,.801,.552,m.relief);
    const line = (title:string, h:number, w:number, size:number) =>
      text(plaque,title,[0,h,.006],w,size,m.frame);
    line('全国重点文物保护单位',.154,.372,.03);
    line('上海外滩建筑群',.069,.223,.024);
    line('中国银行大楼',.022,.454,.052);
    line('The Bank of China Building',-.018,.33,.02);
    line('中山东一路23号   23 Zhongshan Rd E1',-.055,.399,.019);
    line('中华人民共和国国务院',-.106,.293,.024);
    line('一九九六年十一月二十日公布',-.137,.293,.02);
    line('上海市文物局立',-.166,.154,.018);
    panel(plaque,0,.136,.007,.604,.002,m.patina);
    k.ring(plaque,0,.208,.01,.025,.008,.008,m.patina,14);
    for (const t of pair) for (const j of pair)
      box(plaque,t*.355,j*.211,.007,.017,.017,.014,m.patina);
  }
}

function wicket(k: BankKit) {
  const {m,box,wall,text,seal}=k;
  const slots:Opening[]=[];
  for (const i of [-2,-1,0,1,2]) {
    const w=i===0 ? 1.236 : 1.051;
    slots.push({x:i*1.559,y:7.024,w,h:2.14,material:m.glass[2]});
    slots.push({x:i*1.559,y:2.956,w:w+.071,h:3.32,kind:Math.abs(i)<2 ? 'clear' : 'plain',material:m.blackout});
  }
  wall(east,-jamb,jamb,landing,sill,-4.037,slots,m.base,.177);
  for (const i of [-1,0,1]) {
    const x=i*1.559;
    for (const s of pair) {
      box(east,x+s*.572,2.982,-4.086,.078,3.27,.116,m.bronze,true);
    }
    box(east,x,4.136,-4.093,1.201,.097,.08,m.patina,true);
  }
  box(east,0,5.403,-3.567,5.461,1.089,1.04,m.frame,true);
  box(east,0,5.422,-3.002,5.356,1.006,.091,m.lightbox);
  box(east,0,4.945,-2.95,5.344,.064,.027,m.red);
  seal(east,-2.186,5.439,-2.955,.445,.042);
  text(east,'中国银行',[-1.143,5.445,-2.951],1.441,.316,m.frame,.037,.187,.10);
  text(east,'BANK OF CHINA',[.999,5.441,-2.951],2.528,.215,m.frame,.032,.019);
  for (const sign of pair) {
    // Swing the original pierced leaves and their crests beside the piers.
    const gate=localFace(sign*2.5345,-1.43,sign*Math.PI/2);
    leaves(k,gate,-sign*1.2655,landing,0,2.531,3.154,4);
    leaves(k,east,sign*4.098,landing,-1.707,1.269,3.154,2);
    const crest:Plan=[[.06,4.462],[.618,4.462],[.798,4.569],[1.069,4.569],[1.155,4.697],[1.7,4.697],
      [1.897,4.844],[2.171,4.844],[2.294,5.07],[2.492,5.071]];
    stroke(k,gate,crest.map(([u,v])=>[sign*(u-2.5345),v]),.097,.085,.137,m.bronze);
    for (const i of range(3)) k.ring(gate,sign*(1.034+.563*i-2.5345),4.547+.137*i,.125,.132,.056,.14,m.bronze,10);
  }
  // Recessed coffer and ceiling lights on the sheltered landing.
  for (const z of [-3.75,-2.36,-1.163]) box(east,0,sill-.053,z,9.422,.137,.134,m.carving,true);
  for (const side of pair) for (const x of [.896,2.192,3.985]) {
    box(east,x*side,sill-.055,-2.655,.264,.08,.257,m.frame,true);
    box(east,x*side,sill-.11,-2.655,.192,.035,.192,m.lamp,true);
  }
}

export function bankEntrance(k: BankKit, half: number) {
  const { m,box,quad,text,sheet }=k;
  // Portico and its two projecting stone cheeks. The gate is recessed
  // more than three metres from the lintel, with a second row of sashes.
  for (const s of pair) jambScreen(k,half,s);
  sheet(east,-half,half,10.596,12.36,gateway,m.wall);
  sheet(east,-jamb,jamb,sill,10.596,gateway,m.carving);
  for (const [l,r,d] of [[-half,-4.8,frontPlane],[-4.8,4.8,frontPlane-.322],[4.8,half,frontPlane]])
    quad(east(l,12.36,gateway),east(r,12.36,gateway),east(r,12.36,d),east(l,12.36,d),m.shade);
  quad(east(-jamb,sill,-4.037),east(jamb,sill,-4.037),east(jamb,sill,gateway),east(-jamb,sill,gateway),m.carving);
  for (const s of pair) {
    const x=s*jamb;
    const f=localFace(x,0,s*Math.PI/2);
    sheet(f,Math.min(s*gateway,-s*4.037),Math.max(s*gateway,-s*4.037),-.626,sill,0,m.shade);
  }
  for (const i of range(4))
    text(east,inscriptions.bundBocCarving[i],[(i-1.5)*1.93,11.411,gateway-.008],1.322,1.174,m.carving,.136,.08,.071);
  reliefProcession(k,gateway+.016,9.842);
  portalStairs(k);
  for (const side of pair) {
    const x=side*pier;
    box(east,x,4.726,-1.16,.877,7.284,1.526,m.wall,true);
    box(east,x,.937,-.734,.965,.781,1.181,m.base,true);
    box(east,x,1.371,-.762,1.018,.144,1.282,m.carving,true);
    box(east,x,1.493,-.78,.942,.111,1.051,m.carving,true);
    for (const s of pair) box(east,x+s*.367,4.935,-.356,.053,6.806,.114,m.carving);
    box(east,x,4.969,-.335,.646,6.732,.128,m.carving);
    for (let i=0; i<4; i++) ruyi(k,localFace(0,-.268,0),x,1.673+i*2.181,i===0 ? -1 : i===3 ? 1 : 0);
  }
  wicket(k);
}
