import type { Face } from './space-shanghai-block';
import { arch } from './space-shanghai-pearl-museum-arch';
import { face, pane, sides, turned, upper, type Hall } from './space-shanghai-pearl-museum-kit';

// The scale of the open shop bays changes at the canal. Preserve a full
// walking-height route and spend the small-scale detail on the canal model.
export const moved = (f:Face, x:number, d=0):Face => (u,h,z=0)=>f(u+x,h,d+z);

export function lantern(k:Hall, f:Face, x:number, z:number, high:number, size=1) {
  const {m}=k;
  const p=(n:number)=>high+n*size;
  turned(m.lake,f,x,z,[[.081,p(-.431)],[.145,p(-.39)],[.188,p(-.299)],[.188,p(-.148)],
    [.131,p(-.069)],[.096,p(-.041)]],10);
  turned(m.paper,f,x,z,[[.183,p(-.329)],[.193,p(-.293)],[.193,p(-.161)],[.183,p(-.131)]],10);
  turned(m.brass,f,x,z,[[0,p(-.462)],[.083,p(-.452)],[.083,p(-.427)]],8);
  turned(m.brass,f,x,z,[[.101,p(-.059)],[.101,high],[.018,high]],8);
  m.brass.strut(f(x,p(-.461),z),f(x,p(-.591),z),.028);
  m.wood.strut(f(x,high,z),f(x,p(.129),z),.021);
}

function oldBay(k:Hall, f:Face, w:number, height:number) {
  const {m,box}=k, y=upper, top=y+height;
  box(f,m.wood,0,y+.103,-.284,w,.211,2.172);
  box(f,m.blue,0,y+height/2,-1.311,w,height,.179);
  box(f,m.wood,0,top+.017,.411,w+.14,.196,.247);
  box(f,m.pine,0,top+.226,.556,w+.224,.162,.099);
  const r=w/2;
  for(const s of sides) {
    box(f,m.lime,s*(r-.089),y+height/2,-.394,.16,height,1.731);
    box(f,m.wood,s*(r-.205),y+height/2,.363,.177,height,.192);
    box(f,m.stone,s*(r-.205),y+.211,.363,.328,.334,.347);
    const x=s*(r-.311);
    m.wood.strut(f(x,top-.465,.39),f(x,top+.084,1.091),.107);
    m.pine.strut(f(x,top-.364,.463),f(x,top-.147,.804),.062);
    for(let j=0;j<3;j++) box(f,m.wood,x,top-.129+.097*j,.564,.284+j*.086,.074,.284+j*.133);
  }
  const roof=(u:number,v:number,layer=0)=>f((r+.143)*u,
    top+.089+layer+.534*(1-v)**1.64+.136*Math.pow(u,6)*v,.128+v*1.147);
  for (let i=0;i<12;i++) {
    const a=i/6-1,b=(i+1)/6-1;
    for(let j=0;j<3;j++) {
      const t=j/3,s=(j+1)/3;
      m.tile.quad(roof(a,t),roof(a,s),roof(b,s),roof(b,t));
      m.wood.quad(roof(a,t,-.061),roof(b,t,-.061),roof(b,s,-.061),roof(a,s,-.061));
    }
    m.tile.strut(roof(a,1),roof(b,1),.106,6);
  }
  const n=Math.ceil(w/.226);
  for (let i=0;i<=n;i++) {
    const u=i*2/n-1;
    m.pine.strut(roof(u,.344),roof(u,1),.052);
  }
  for(const s of sides) lantern(k,f,s*(r-.826),.796,top+.043,.881);
  box(f,m.light,0,top-.074,.025,w-.628,.048,.112);
}

function loom(k:Hall) {
  const {m,box}=k,f=face(111.35,22.13,true),y=upper;
  oldBay(k,f,6.083,2.645);
  box(f,m.milk,0,y+1.76,-1.187,3.652,1.183,.069);
  for(let i=-6;i<=6;i++)box(f,m.wood,i*.286,y+1.76,-1.125,.047,1.194,.065);
  for(const i of [-1,0,1]) box(f,m.pine,0,y+1.76+.551*i,-1.077,3.576,.058,.089);
  for(const s of sides) {
    const z=.467*s;
    m.pine.strut(f(-1.79,y+.231,z),f(-1.403,y+1.876,z),.092);
    m.pine.strut(f(.626,y+.228,z),f(.277,y+1.757,z),.09);
    box(f,m.pine,-.56,y+.662,z,2.798,.116,.143);
    box(f,m.wood,-.544,y+1.684,z,2.087,.106,.123);
    m.wood.strut(f(-.711,y+.69,z),f(-1.492,y+1.658,z),.073);
    m.brass.strut(f(-.392,y+1.74,z),f(-.392,y+1.073,z),.031);
  }
  for(const [x,h] of [[-1.571,1.128],[-.392,1.097],[.43,1.015]]) {
    m.wood.strut(f(x,y+h,-.62),f(x,y+h,.62),.116,8);
  }
  for(let i=0;i<18;i++){
    const z=(i-8.5)*.045;
    m.stone.strut(f(-1.56,y+1.168,z),f(.385,y+1.049,z),.017);
    m.stone.strut(f(-.811,y+1.674,z),f(-.734,y+1.125,z),.013);
  }
  for(let j=0;j<7;j++) {
    const x=1.422+j%3*.283,h=y+.393+Math.floor(j/3)*.278;
    const mat=[m.silk,m.stone,m.jade,m.milk,m.lake][j%5];
    mat.strut(f(x,h,-.879),f(x,h,.445),.277,9);
    m.wood.strut(f(x,h,.43),f(x,h,.469),.086,9);
    const end=(n:number,r:number,d:number)=>f(x+r*Math.cos(n*Math.PI*2/9),h+r*Math.sin(n*Math.PI*2/9),d);
    for (let n=0;n<9;n++) {
      mat.triangle(f(x,h,.445),end(n,.1385,.445),end(n+1,.1385,.445));
      m.wood.triangle(f(x,h,.469),end(n,.043,.469),end(n+1,.043,.469));
    }
  }
}

function wine(k:Hall) {
  const {m,box,sign}=k,f=face(128.41,22.214,true),y=upper;
  oldBay(k,f,5.879,2.609);
  box(f,m.pine,0,y+.621,.461,4.691,.916,.473);
  box(f,m.wood,0,y+1.089,.463,4.786,.11,.721);
  for(let j=-4;j<=4;j++) box(f,m.wood,j*.517,y+.629,.71,.046,.789,.054);
  for (const h of [.87,1.395,1.932]) box(f,m.pine,0,y+h,-.787,4.446,.081,.502);
  const jar=(x:number,h:number,d:number,scale:number)=>{
    const mat=x>0?m.wood:m.jade;
    turned(mat,f,x,d,[[.139*scale,h],[.178*scale,h+.216*scale],[.162*scale,h+.282*scale],
      [.084*scale,h+.325*scale],[.087*scale,h+.372*scale],[0,h+.372*scale]],8);
    turned(m.lake,f,x,d,[[.116*scale,h+.343*scale],[.091*scale,h+.398*scale],[0,h+.398*scale]],7);
  };
  for (const s of sides) {
    jar(s*1.71,y+1.147,.434,1.243);
    for(let j=0;j<4;j++)jar(s*(.297+j*.528),y+1.435,-.776,1.026);
  }
  box(f,m.lake,0,y+2.38,.33,.809,.644,.158);
  sign(f,m.brass,'酒',0,y+2.386,.42,.501,.455);
}

function herbs(k:Hall) {
  const {m,box}=k,f=face(132.49,15.82),y=upper;
  oldBay(k,f,5.94,2.607);
  box(f,m.wood,0,y+1.461,-.662,4.841,2.281,.533);
  for (let i=0;i<9;i++) for(let j=0;j<5;j++) {
    const x=(i-4)*.488,h=y+1.056+j*.292;
    box(f,m.pine,x,h,-.363,.442,.249,.087);
    box(f,m.brass,x,h-.051,-.303,.093,.049,.05);
    pane(m.lime,f,x,h+.05,-.317,.181,.063);
  }
  box(f,m.wood,0,y+.67,.437,4.176,.921,.732);
  box(f,m.pine,0,y+1.157,.437,4.272,.104,.849);
  for(let j=-2;j<=2;j++){
    const x=j*.728;
    box(f,m.lake,x,y+.705,.812,.596,.619,.049);
    box(f,m.wood,x,y+.705,.846,.527,.546,.057);
    turned(m.milk,f,x,.426,[[.124,y+1.209],[.133,y+1.58],[.09,y+1.639],[0,y+1.639]],7);
    turned(m.silk,f,x,.426,[[.144,y+1.332],[.144,y+1.39]],7);
    box(f,m.pine,x,y+1.648,.426,.121,.039,.121);
  }
}

function canal(k:Hall) {
  const {m,box}=k,f=face(149.8,21.755,true), y=upper;
  box(f,m.blue,0,y+.202,-.196,7.287,.391,3.437);
  box(f,m.jade,0,y+.413,.347,7.190,.041,2.564);
  // Fangsheng Bridge, 1:10 along all three principal axes. The span
  // partition is estimated. Keep the continuous camber over all five bays.
  const water=y+.433, q=moved(f,0,-.321);
  const half=3.54;
  const deck=(x:number)=>water+.74-.547*(Math.abs(x)/half)**1.53;
  const spandrel=(a:number,b:number,ha:number,hb:number)=>{
    m.stone.quad(q(a,ha,.269),q(b,hb,.269),q(b,deck(b),.269),q(a,deck(a),.269));
    m.stone.quad(q(a,ha,-.269),q(a,deck(a),-.269),q(b,deck(b),-.269),q(b,hb,-.269));
  };
  const bays=[
    [-2.841,.459,.218],[-1.522,.553,.419],[0,.798,.552],[1.522,.553,.419],[2.841,.459,.218],
  ] as const;
  let edge=-half;
  const spring=water+.036;
  for (const [centre,w,h] of bays) {
    const thickness=.054;
    arch(moved(q,centre),m.lime,w,spring,h,thickness,.29,-.29,12);
    const left=centre-w-thickness;
    spandrel(edge,left,spring,spring);
    const mid=(edge+left)/2, width=left-edge+2*thickness;
    box(q,m.stone,mid,water+.013,.001,width,.047,.584);
    const p=(j:number)=>centre-(w+thickness)*Math.cos(j*Math.PI/12);
    const head=(j:number)=>spring+(h+thickness)*Math.sin(j*Math.PI/12);
    for(let j=0;j<12;j++)spandrel(p(j),p(j+1),head(j),head(j+1));
    edge=centre+w+thickness;
  }
  spandrel(edge,half,spring,spring);
  box(q,m.stone,(edge+half)/2,water+.013,0,half-edge+.071,.047,.585);
  for (let j=0;j<24;j++) {
    const a=half*(j/12-1), b=half*((j+1)/12-1);
    const at=(x:number,d:number,z=0)=>q(x,deck(x)+z,d);
    m.stone.quad(at(a,.286),at(b,.286),at(b,-.286),at(a,-.286));
    for(const s of sides) {
      const u=s===1?a:b,v=s===1?b:a,d=.261*s;
      m.lime.quad(at(u,d),at(v,d),at(v,d,.081),at(u,d,.081));
      m.lime.quad(at(u,d-.039*s),at(u,d-.039*s,.081),at(v,d-.039*s,.081),at(v,d-.039*s));
      m.stone.strut(at(a,d,.087),at(b,d,.087),.046);
      box(q,m.stone,a,deck(a)+.059,d,.049,.139,.063);
      if(j===23)box(q,m.stone,b,deck(b)+.059,d,.049,.139,.063);
    }
  }
  for(const s of sides) {
    box(q,m.stone,s*3.535,water+.083,.008,.129,.212,1.724);
    for(const d of sides) {
      const x=s*.294;
      turned(m.stone,q,x,d*.26,[[.048,deck(x)+.076],[.042,deck(x)+.159],[.053,deck(x)+.194],
        [.033,deck(x)+.222],[0,deck(x)+.238]],6);
    }
  }
  const back=face(149.8,23.319,true);
  for(let i=-3;i<=3;i++) {
    const x=i*.952,h=1.799+.486*Math.sin(i*1.671);
    box(back,m.lime,x,y+h/2,.154,.939,h,.424);
    box(back,m.tile,x,y+h,.24,1.037,.112,.697);
    for(const s of sides) {
      const u=s===1?x-.531:x+.531,v=2*x-u;
      m.tile.quad(back(u,y+h+.273,.237),back(u,y+h+.032,.246+s*.346),
        back(v,y+h+.032,.246+s*.346),back(v,y+h+.273,.237));
    }
    box(back,m.tile,x,y+h+.262,.241,1.101,.084,.068);
    for(const s of sides) box(back,m.wood,x+s*.188,y+h-.228,.373,.194,.246,.047);
  }
  for (let i=0;i<34;i++) {
    const x=3.082*Math.sin(i*9.002),z=.153+1.345*((i*11)%35)/34;
    const a=.189+.176*(i%6)/6;
    m.silk.quad(f(x-a,y+.435,z),f(x-.093,y+.435,z+.026),
      f(x+a,y+.435,z+.056),f(x+.139,y+.435,z+.019));
  }
  for(let i=0;i<2;i++) {
    const px=-1.36+i*2.306,pz=1.136-i*.456,scale=1-.25*i;
    for(let j=0;j<8;j++) {
      const hull=(n:number,s:number,high:boolean)=>{
        const t=n/4-1;
        return f(px+t*scale*(high?.961:.836),y+.445+(high?.149+.097*t*t:0),
          pz+s*scale*(.211-.147*t*t)*(high?1:.687));
      };
      for (const s of sides) {
        const q=s===1?j:j+1,p=s===1?j+1:j;
        m.wood.quad(hull(q,s,false),hull(p,s,false),hull(p,s,true),hull(q,s,true));
      }
      m.pine.quad(hull(j,1,true),hull(j+1,1,true),hull(j+1,-1,true),hull(j,-1,true));
    }
    m.pine.strut(f(px-.239,y+.644,pz),f(px-.806,y+.475,pz+.371),.035);
  }
}

export function oldTown(k:Hall) {
  loom(k);
  wine(k);
  herbs(k);
  canal(k);
}
