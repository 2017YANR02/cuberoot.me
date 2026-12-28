import { localFace, planPoint, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { pi, residence as y, sides2, type DongKit } from './space-shanghai-bund-dongjiadu-kit';

// A shallow arc in the three-seat sections is visible from both ends of
// the salon. Loft the timber back and fabric lining on concentric arcs.
function divan(k: DongKit, f: Face) {
  const {m,slab}=k;
  const pt=(u:number,h:number,r:number):Vec3=>f((3.6+r)*Math.sin(u),y+h,3.6-(3.6+r)*Math.cos(u));
  const arc=(a:number,b:number,r:number,n:number):Plan=>Array.from({length:n+1},(_,j)=>{
    const [x,,z]=pt(a+(b-a)*j/n,0,r);return [x,z];
  });
  const bent=(a:number,b:number,r:number,s:number,n:number):Plan=>[
    ...arc(a,b,r,n),...arc(b,a,s,n),
  ];
  slab(m.bronze,bent(-.448,.448,.396,-.344,9),y+.122,.116);
  slab(m.wood,bent(-.457,.457,.444,-.448,10),y+.304,.204);
  slab(m.wood,bent(-.459,.459,.486,.343,12),y+.72,.459);
  slab(m.linen,bent(-.457,.457,.395,.247,12),y+.766,.37);
  for(let i=-1;i<=1;i++) {
    const u=i*.301;
    slab(m.linen,bent(u-.148,u+.148,.285,-.449,5),y+.473,.192);
    slab(m.linen,bent(u-.147,u+.147,.261,.103,5),y+.742,.311);
  }
  for(const s of sides2) {
    slab(m.linen,bent(.46*s,.407*s,.389,-.422,3),y+.647,.359);
    const a=.277*s,[x,,z]=pt(a,0,.102);
    const o=f(.01,0),p=f(0,0);
    const face=localFace(x,z,Math.atan2(o[2]-p[2],o[0]-p[0])+a);
    const pad=roundedPlan(face,.289,.126,3,12);
    slab(m.rug,pad,y+.852,.394);
    m.brass.chain(pad.map(([x,z])=>[x,y+.832,z]),.014,4,true);
  }
}

function loungeChair(k:DongKit,x:number,z:number,a:number) {
  const {m,slab,drum}=k;
  const f=localFace(x,z,a);
  drum(m.bronze,f(0,y+.146),.212,.263,.294);
  drum(m.rug,f(0,y+.329),.427,.174,.365,16);
  drum(m.linen,f(0,y+.448,.04),.397,.131,.401,16);
  const arc=(r:number,flip:number):Plan=>Array.from({length:13},(_,i)=>{
    const v=flip*(i-6)*.309;
    return planPoint(f,r*Math.sin(v),-r*Math.cos(v));
  });
  slab(m.wood,[...arc(.444,1),...arc(.375,-1)],y+.733,.416);
  slab(m.linen,[...arc(.458,1),...arc(.336,-1)],y+.786,.103);
}

function dining(k:DongKit) {
  const {m,box,bar,drum,slab}=k;
  const x=7.86,z=-21.553,f=localFace(x,z,0);
  for(const s of sides2)box(m.wood,x,y+.369,z+s*1.263,.921,.739,.338);
  slab(m.ivory,roundedPlan(f,.841,2.272,5.4,24),y+.788,.076);
  for (const s of sides2)for (let j=0;j<4;j++) {
    const xChair=x+s*1.093,zChair=z+(j-1.5)*1.037;
    const face=localFace(xChair,zChair,s*pi/2);
    bar(m.wood,face,0,y+.201,0,.428,.414,.385);
    bar(m.rug,face,0,y+.447,0,.546,.127,.538);
    bar(m.wood,face,0,y+.61,-.249,.55,.638,.084);
    bar(m.linen,face,0,y+.739,-.18,.483,.353,.107);
    drum(m.paint,[x+s*.55,y+.801,zChair],.156,.028,.129,10);
    drum(m.ivory,[x+s*.55,y+.824,zChair],.115,.034,.094,10);
    drum(m.clear,[x+s*.366,y+.869,zChair-.169],.036,.161,.029,8);
    box(m.brass,x+s*.573,y+.799,zChair+.214,.222,.014,.022);
  }
  for (const s of sides2) {
    m.bronze.strut(f(0,y+3.63,1.48*s),f(0,y+2.56,1.48*s),.019,5);
    box(m.brass,x+.292*s,y+2.577,z,.037,.064,3.394);
  }
  for (let i=0;i<7;i++) {
    const t=(i-3)*.509,drop=(i%3)*.164;
    box(m.bronze,x,y+2.549,z+t,.894,.051,.054);
    const u=(i%2?-.374:.374);
    box(m.brass,x+u,y+2.329-drop/2,z+t,.027,.464+drop,.027);
    drum(m.brass,[x+u,y+2.138-drop,z+t],.102,.085,.102,10);
    drum(m.lamp,[x+u,y+2.033-drop,z+t],.101,.136,.085,10);
  }
}

function piano(k:DongKit) {
  const {m,slab,box,drum}=k;
  const f=localFace(22.868,-23.437,-.536);
  // Tail, curved rim, raised lid and prop. Keep the keyboard towards
  // the room to leave an unobstructed strip of glass behind the case.
  const outline:Plan=[[-.803,.761],[-.806,-.994],[-.758,-1.193],[-.634,-1.303],
    [-.445,-1.353],[-.184,-1.328],[.023,-1.249],[.173,-1.113],[.247,-.889],
    [.276,-.626],[.345,-.389],[.482,-.236],[.685,-.133],[.807,-.098],[.807,.761]];
  slab(m.slate,outline.map(([u,v])=>planPoint(f,u,v)),y+.871,.235);
  const inner:Plan=outline.map(([u,v])=>planPoint(f,u*.934,v*.913));
  slab(m.wood,inner,y+.885,.019);
  for (const [x,z] of [[-.692,.585],[.691,.582],[-.48,-1.162]]) {
    drum(m.brass,f(x,y+.047,z),.048,.096,.055,8);
    drum(m.slate,f(x,y+.361,z),.084,.566,.039,8);
  }
  k.bar(m.wood,f,0,y+.681,.871,1.567,.104,.349);
  const pitch=1.423/52;
  for(let n=0;n<52;n++) {
    const u=pitch*(n-25.5);
    k.bar(m.paint,f,u,y+.758,.906,pitch-.0016,.047,.269);
    if (![1,4].includes(n%7)&&n!==51)
      k.bar(m.slate,f,u+pitch/2,y+.806,.855,.015,.062,.166);
  }
  for (const s of sides2)k.bar(m.slate,f,s*.76,y+.769,.871,.085,.181,.368);
  k.bar(m.slate,f,0,y+.908,.684,1.353,.087,.111);
  k.bar(m.brass,f,0,y+.944,.745,.229,.024,.014);
  k.bar(m.slate,f,0,y+.366,.385,.191,.563,.154);
  k.bar(m.slate,f,0,y+.12,.439,.324,.144,.246);
  for(let i=-1;i<=1;i++)k.bar(m.brass,f,i*.086,y+.068,.66,.044,.032,.208);
  const lid=(i:number,h:number)=>f(-.797+(outline[i][0]+.797)*.874,
    y+.938+(outline[i][0]+.797)*.487+h,outline[i][1]);
  // The lid is concave at the narrow tail, so triangulate a fan from
  // the hinge. The prop connects its right underside to the cheek.
  const center=f(-.75,y+.96,.221);
  for(let j=0;j<outline.length;j++) {
    const n=(j+1)%outline.length;
    m.slate.triangle(center,lid(n,0),lid(j,0));
    m.wood.triangle([center[0],center[1]-.034,center[2]],lid(j,-.034),lid(n,-.034));
    m.slate.quad(lid(j,0),lid(n,0),lid(n,-.034),lid(j,-.034));
  }
  m.brass.strut(f(.68,y+.861,.456),f(.394,y+1.569,.238),.038,6);
  for(let j=0;j<23;j++){
    const x=-.679+j*.057;
    m.brass.strut(f(x,y+.893,.559),f(x*.49-.225,y+.898,-.866+j*.028),.007,4);
  }
  k.bar(m.wood,f,0,y+.218,1.429,.483,.438,.284);
  k.bar(m.slate,f,0,y+.467,1.429,.72,.128,.398);
  const [x,,z]=f(0,0,1.43);
  box(m.brass,x,y+.055,z,.097,.064,.097);
}

export function dongSalon(k:DongKit) {
  const {m,box,drum,slab}=k;
  dining(k);
  const f=localFace(16.517,-21.138,0);
  slab(m.rug,roundedPlan(f,3.721,2.991,5,24),y+.024,.026);
  divan(k,localFace(16.439,-23.011,0));
  divan(k,localFace(16.439,-19.232,pi));
  for (const s of sides2)loungeChair(k,19.091,-21.186+s*.702,pi/2+s*.322);
  box(m.bronze,16.23,y+.186,-21.175,1.818,.296,.738);
  box(m.ivory,16.23,y+.358,-21.175,2.194,.087,1.052);
  for(let j=0;j<3;j++)
    k.bar(j===1?m.linen:m.wood,localFace(15.646,-21.278,.066*j),0,y+.424+j*.052,0,.497,.051,.34);
  drum(m.brass,[16.856,y+.449,-21.011],.156,.095,.115);
  drum(m.clear,[16.856,y+.61,-21.011],.091,.29,.17);
  for(let j=0;j<7;j++) {
    const a=j*2*pi/7;
    const end:Vec3=[16.856+.198*Math.cos(a),y+1.052+.115*Math.sin(a*4),-21.011+.18*Math.sin(a)];
    m.foliage.strut([16.856,y+.586,-21.011],end,.012);
    drum(m.paint,end,.069,.092,.061,6);
  }
  piano(k);
}
