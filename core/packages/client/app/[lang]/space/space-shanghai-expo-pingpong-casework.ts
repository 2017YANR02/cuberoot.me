import type { Face, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Museum, Skin } from './space-shanghai-expo-pingpong-kit';
import { sign } from './space-shanghai-expo-pingpong-type';

// A glass front with independently lit head and base, a shadow gap and
// solid returns. All cases are measured from their back panel into the aisle.
export function vitrine(s:Museum,f:Face,w:number,back:Skin,light:Skin,depth=.646) {
  const {m,quad,plane,beam}=s;
  const a=w/2;
  plane(m.dark,f,0,2.052,-.024,w+.446,3.643);
  plane(back,f,0,2.072,.012,w,2.607);
  for(const u of [-a,a]) {
    quad(m.matte,f(u,.67,0),f(u,3.397,0),f(u,3.397,depth),f(u,.67,depth));
    beam(m.slate,f(u,.264,depth),f(u,3.578,depth),.074,.072);
  }
  plane(m.dais,f,0,.462,depth-.048,w,.451);
  plane(m.matte,f,0,.724,depth,w,.123);
  plane(m.dark,f,0,3.619,depth,w,.504);
  quad(m.white,f(-a,.781,0),f(-a,.781,depth),f(a,.781,depth),f(a,.781,0));
  quad(light,f(-a,3.359,0),f(a,3.359,0),f(a,3.359,depth),f(-a,3.359,depth));
  plane(light,f,0,.334,depth-.034,w-.153,.029);
  plane(m.clear,f,0,2.065,depth-.021,w-.036,2.592);
  const panes=Math.ceil(w/2.54);
  for(let i=1;i<panes;i++)plane(m.slate,f,-a+i*w/panes,2.068,depth-.013,.012,2.574);
}

export function cutout(s:Museum,f:Face,mat:Skin,loop:Plan,d:number) {
  // Convex panels, medals and badges. A fan from the perimeter avoids a
  // second sheet at the same depth on translucent display surfaces.
  for(let i=1;i+1<loop.length;i++) {
    s.tri(mat,f(...loop[0],d),f(...loop[i],d),f(...loop[i+1],d));
  }
}

// Early long-handled net bats, wooden paddles and later rubber blades all
// use a tapered neck. The neck and the rubber inserts sit in different planes.
export function racket(s:Museum,f:Face,at:Vec3,size:number,handle:number,skin:Skin,net=false,tilt=0) {
  const {m,quad,strip}=s;
  const x=(u:number,y:number)=>at[0]+Math.cos(tilt)*u-Math.sin(tilt)*y;
  const y=(u:number,h:number)=>at[1]+Math.sin(tilt)*u+Math.cos(tilt)*h;
  const p=(u:number,v:number,d=0)=>f(x(u,v),y(u,v),at[2]+d);
  const a=size*.42, b=size*.5;
  // The flared handle has a pale centre inlay on dark vintage blades.
  const h=handle+.72*b;
  quad(m.brown,p(-a*.264,-h),p(a*.264,-h),p(a*.213,-b*.606),p(-a*.213,-b*.606));
  quad(m.oak,p(-a*.066,-h,.005),p(a*.066,-h,.005),p(a*.069,-b*.781,.005),p(-a*.069,-b*.781,.005));
  quad(m.steel,p(-a*.27,-h,.007),p(a*.27,-h,.007),p(a*.25,-h+.014,.007),p(-a*.25,-h+.014,.007));
  const blade=(r:number,d:number)=>Array.from({length:17},(_,i)=>{
    const q=i*Math.PI/8;
    return p(r*a*Math.cos(q)*(.9+.101*Math.sin(q)),r*b*Math.sin(q),d);
  });
  const inner=blade(net?.828:.923,.025), outside=blade(1,.024);
  strip(m.oak,blade(1,-.002),outside);
  strip(net?skin:m.oak,outside,inner);
  if(net) {
    for(let i=-3;i<=3;i++) {
      const v=i*.196;
      const r=Math.sqrt(.671-v*v);
      const u=a*v,w=b*r;
      const depth=.016;
      quad(m.white,p(u-.0019,-w,depth),p(u+.0019,-w,depth),p(u+.0019,w,depth),p(u-.0019,w,depth));
      const span=.84*r*a;
      quad(m.white,p(-span,v*b-.002,depth+.002),p(span,v*b-.002,depth+.002),p(span,v*b+.002,depth+.002),p(-span,v*b+.002,depth+.002));
    }
  } else {
    for(let i=0;i<16;i++)s.tri(skin,p(0,0,.025),inner[i],inner[i+1]);
  }
}

// Small timeline cases use a date, a shallow shadow box and tangible
// memorabilia rather than a wall-sized print or a downloaded photograph.
export function yearCase(s:Museum,f:Face,year:string,w:number,colour:Skin) {
  const {m,plane}=s;
  vitrine(s,f,w,m.matte,m.opal);
  plane(m.dais,f,0,2.512,.06,w-.298,1.364);
  plane(colour,f,0,2.572,.073,w-.559,.638);
  sign(s,f,year,[0,2.562,.085],Math.min(1.19,w-.639),.286,m.white);
  plane(m.white,f,0,1.955,.078,w-.564,.033);
  for(const j of [-1,1]) {
    const u=j*w*.21;
    plane(m.steel,f,u,1.215,.075,.411,.827);
    plane(m.dark,f,u,1.249,.092,.352,.728);
    racket(s,f,[u,1.401,.114],.236,.168,j<0?m.red:m.brown,false,j*.167);
    plane(m.oak,f,u,.977,.133,.096,.035);
  }
}

export function kiosk(s:Museum,x:number,z:number,theta:number,screen:Skin) {
  const {m,quad,beam}=s;
  const at=(u:number,y:number,d:number):Vec3=>[x+Math.cos(theta)*u-Math.sin(theta)*d,y,z+Math.sin(theta)*u+Math.cos(theta)*d];
  beam(m.slate,at(0,.334,0),at(0,1.175,-.199),.371,.243);
  beam(m.dark,at(-.26,.314,0),at(.26,.314,0),.143,.423);
  const p=(u:number,t:number,d:number)=>at(u,1.212-.182*t+d,.314*t+d*.58);
  quad(m.slate,p(-.463,1,0),p(.463,1,0),p(.463,-1,0),p(-.463,-1,0));
  quad(screen,p(-.385,.783,.009),p(.385,.783,.009),p(.385,-.783,.009),p(-.385,-.783,.009));
  for(let i=0;i<3;i++) {
    const v=-.492+i*.354;
    quad(m.ice,p(-.291,v,.013),p(.235,v,.013),p(.235,v+.047,.013),p(-.291,v+.047,.013));
  }
}
