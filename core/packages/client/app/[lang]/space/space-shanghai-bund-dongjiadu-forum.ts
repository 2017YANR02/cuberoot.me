import { localFace, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { congress as floor, lower, pi, sides2, type DongKit } from './space-shanghai-bund-dongjiadu-kit';

// The January 2026 opening photograph shows a low room with two mirrored
// ceiling wells and roller blinds along one long wall. The larger ballroom
// illustration is a different part of the project.
const x0=20.05, top=floor+4.34;

function chair(k:DongKit, x:number,z:number) {
  const {m}=k;
  const p=(u:number,y:number,v:number):Vec3=>[x+u,floor+y,z+v];
  const cover: Point[]=[[-.25,-.26],[.25,-.26],[.291,-.19],[.291,.204],[.247,.27],[-.247,.27],[-.291,.204],[-.291,-.19]];
  const sitting=cover.map<Point>(([u,v])=>[.926*u,.956*v]);
  for(let j=0;j<8;j++) {
    const n=(j+1)%8,a=cover[j],b=cover[n],c=sitting[j],d=sitting[n];
    m.linen.quad(p(a[0],0,a[1]),p(c[0],.456,c[1]),p(d[0],.456,d[1]),p(b[0],0,b[1]));
    m.linen.triangle(p(0,.457,0),p(d[0],.456,d[1]),p(c[0],.456,c[1]));
  }
  // Convex slipcover and rounded top. The front and back fabric surfaces
  // use different radii, so the red sash is visible from both aisles.
  const ring: Point[]=[[-.267,.381],[-.27,.826],[-.245,.912],[-.174,.976],
    [-.081,1.003],[.081,1.003],[.174,.976],[.245,.912],[.27,.826],[.267,.381]];
  const point=(i:number,back:boolean)=>p(ring[i][0],ring[i][1],(back?.235:.131)+.097*ring[i][1]);
  for(let j=0;j<ring.length;j++) {
    const n=(j+1)%ring.length;
    m.linen.quad(point(j,false),point(j,true),point(n,true),point(n,false));
    m.linen.triangle(p(0,.728,.163),point(j,false),point(n,false));
    m.linen.triangle(p(0,.728,.318),point(n,true),point(j,true));
  }
  for(const s of sides2) {
    m.rust.quad(p(s*.268,.686,.312),p(s*.269,.833,.321),p(0,.777,.344),p(0,.738,.344));
    m.rust.quad(p(s*.277,.684,.193),p(s*.277,.835,.204),p(s*.277,.832,.322),p(s*.277,.691,.315));
  }
  m.rust.quad(p(.274,.691,.177),p(.274,.806,.189),p(-.274,.806,.189),p(-.274,.691,.177));
  for(let j=0;j<8;j++) {
    const edge=(a:number,r:number)=>p(r*Math.cos(a),.757+r*Math.sin(a),.352);
    const a=j*pi/4,b=a+pi/4;
    m.brass.quad(edge(a,.023),edge(a,.044),edge(b,.044),edge(b,.023));
  }
}

function platform(k:DongKit) {
  const {box,bar,m}=k;
  const back=localFace(x0,-8.638,0);
  box(m.wood,x0,floor+2.241,-8.739,13.429,4.53,.194);
  box(m.slate,x0,floor+.148,-6.633,10.192,.298,3.973);
  box(m.rug,x0,floor+.306,-6.631,10.271,.044,3.988);
  box(m.brass,x0,floor+.276,-4.621,10.143,.021,.028);
  for(const side of sides2) {
    box(m.slate,x0+side*4.31,floor+.076,-4.415,1.382,.153,.459);
    box(m.brass,x0+side*4.31,floor+.149,-4.197,1.314,.016,.038);
    bar(m.ivory,back,side*5.528,floor+2.204,.127,2.105,4.429,.212);
    bar(m.strip,back,side*4.508,floor+2.113,.246,.056,4.16,.067);
  }
  // Unbranded presentation backdrop, with the two banks suggested by
  // varying lengths of brass inlay. No event or speaker held on screen.
  bar(m.mullion,back,0,floor+2.266,.18,8.795,3.48,.279);
  bar(m.rust,back,0,floor+2.278,.333,8.61,3.306,.028);
  for (const s of sides2)for(let i=0;i<13;i++) {
    const h=.13+.535*Math.sin(i*.61+1.246*s)**2;
    bar(m.brass,back,s*(4.1-i*.29),floor+.833+h*.5,.353,.196,h,.013);
    bar(m.strip,back,s*(4.1-i*.29),floor+.876+h,.361,.183,.018,.016);
  }
  k.label(m.lamp,back,'GLBC',[0,floor+2.745,.361],2.112,.526,.031);
  for(const s of sides2)bar(m.brass,back,s*2.59,floor+2.713,.359,2.482,.019,.018);
  // Podium, goosenecks and water glasses.
  box(m.wood,x0-3.545,floor+.898,-5.99,1.044,1.15,.568);
  box(m.bronze,x0-3.545,floor+1.497,-5.973,1.135,.101,.677);
  box(m.rust,x0-3.545,floor+1.236,-5.688,1.008,.269,.047);
  for (const s of sides2) {
    const x=x0-3.545+s*.339;
    m.mullion.chain([[x,floor+1.549,-5.789],[x,floor+1.69,-5.84],[x-s*.107,floor+1.852,-6.081]],.018,5);
    m.mullion.strut([x-s*.107,floor+1.852,-6.081],[x-s*.121,floor+1.872,-6.146],.044,6);
  }
  k.drum(m.clear,[x0-3.747,floor+1.629,-5.912],.041,.158,.033,8);
}

function wells(k:DongKit) {
  const {m,box,drum}=k;
  for(const z of [-3.78,5.512]) {
    box(m.grey,x0,top-.017,z,10.419,.096,8.125);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
      const x=x0+(i-1.5)*2.554,d=z+(j-1.5)*1.98;
      box(m.strut,x,top-.069,d,2.537,.061,1.969);
      if((i===0||i===3)&&(j===1||j===2))
        for(let n=-1;n<=1;n++)drum(m.lamp,[x+.131*n,top-.112,d],.047,.033,.047,8);
    }
    for(const s of sides2) {
      box(m.paint,x0+s*5.724,top-.184,z,1.047,.404,8.298);
      box(m.strip,x0+s*5.159,top-.305,z,.117,.134,8.175);
      box(m.paint,x0,top-.161,z+s*4.377,12.48,.349,.591);
      box(m.strip,x0,top-.296,z+s*4.026,10.284,.106,.116);
    }
    box(m.mullion,x0-5.925,top-.391,z,.065,.038,7.376);
  }
  box(m.paint,x0,top-.195,11.764,13.677,.429,3.297);
  box(m.paint,x0+6.566,top-.156,2.089,.731,.401,21.372);
  box(m.paint,x0-6.375,top-.153,2.09,.465,.39,21.342);
  box(m.paint,x0,top-.135,.964,12.429,.314,.126);
  box(m.paint,x0,top-.165,-8.369,12.472,.385,.527);
}

export function dongForum(k:DongKit) {
  const {m,box,bar,slab}=k;
  slab(m.rug,lower,floor,.231);
  slab(m.paint,lower,top+.261,.251);
  // A lift vestibule behind a pair of open meeting-room doors.
  box(m.wood,13.423,floor+2.2,8.947,.229,4.425,35.633);
  box(m.wood,x0,floor+2.163,26.509,13.332,4.377,.232);
  const depth=21.833;
  for(let j=0;j<11;j++) {
    const z=-8.537+depth*(j+.5)/11;
    box(m.ivory,13.608,floor+2.052,z,.143,4.145,depth/11-.029);
    box(m.bronze,13.697,floor+2.032,z+depth/22,.053,4.08,.043);
    if([1,4,5,9].includes(j))box(m.wood,13.704,floor+2.025,z,.147,4.104,depth/11-.076);
  }
  for(let j=0;j<7;j++) {
    const z=-7.438+j*3;
    box(m.linen,26.538,floor+2.146,z,.037,3.769,2.959);
    box(m.bronze,26.496,floor+.254,z,.078,.053,2.979);
    box(m.paint,26.403,floor+3.935,z,.363,.274,2.962);
  }
  box(m.wood,26.552,floor+2.094,12.875,.113,4.177,.667);
  for(const s of sides2){
    box(m.ivory,x0+s*3.81,floor+2.026,13.245,5.565,4.139,.185);
    box(m.bronze,x0+s*1.059,floor+1.514,13.225,.109,3.037,.322);
    const f=localFace(x0+s*1.201,13.762,s*pi*.472);
    bar(m.wood,f,0,floor+1.478,0,1.103,2.953,.132);
    bar(m.brass,f,.292,floor+1.115,.096,.056,.518,.104);
    box(m.brass,x0+s*2.803,floor+1.448,13.357,1.829,.648,.046);
  }
  const entrance=localFace(x0,13.392,0);
  k.label(m.wood,entrance,'6F',[-2.802,floor+1.448,0],.466,.309,.016);
  k.label(m.wood,entrance,'GLBC',[2.802,floor+1.448,0],1.267,.257,.016);
  box(m.wood,x0,floor+3.542,13.216,2.206,1.129,.256);
  box(m.strip,x0,floor+2.954,13.231,2.075,.059,.305);
  for(let j=0;j<3;j++){
    const z=15.897+j*4.015;
    box(m.slate,13.578,floor+1.512,z,.164,3.064,2.368);
    for(const s of sides2)box(m.bronze,13.712,floor+1.433,z+s*.469,.178,2.876,.918);
    box(m.lamp,13.739,floor+3.008,z,.159,.044,2.246);
    box(m.strip,x0,top-.157,z,11.837,.333,.167);
  }
  platform(k);
  wells(k);
  eventDetails(k);
  for(let j=0;j<7;j++)for(const s of sides2)for(let i=0;i<5;i++)
    chair(k,x0+s*(1.008+i*.799),-2.311+j*1.776);
}

// Loose equipment and flowers follow the district's opening photographs.
function eventDetails(k:DongKit) {
  const {m,box,drum}=k;
  for(const s of sides2) {
    const x=x0+5.437*s;
    drum(m.mullion,[x,floor+.069,1.78],.326,.138,.364,10);
    m.mullion.strut([x,floor+.128,1.78],[x,floor+3.513,1.78],.075,6);
    for(const h of [2.872,3.283]) {
      box(m.mullion,x,floor+h,1.78,.346,.083,.165);
      const loc:Vec3=[x-.278*s,floor+h,1.547];
      m.mullion.strut([x,floor+h+.038,1.818],loc,.221,8);
      m.strut.strut(loc,[x-.32*s,floor+h-.023,1.509],.203,8);
      m.lamp.strut([x-.32*s,floor+h-.023,1.509],[x-.331*s,floor+h-.025,1.497],.144,8);
    }
    for(let j=0;j<3;j++) {
      const bx=x0+s*(1.53+1.53*j),bz=10.201;
      drum(m.ivory,[bx,floor+.22,bz],.219,.446,.155,10);
      drum(m.slate,[bx,floor+.441,bz],.187,.017,.185,9);
      for(let n=0;n<8;n++) {
        const u=pi*n/4,du=Math.sin(u),dv=Math.cos(u);
        const top=floor+.714+.086*Math.sin(n*3.126+.43);
        m.foliage.quad([bx,floor+.431,bz],[bx+.16*du-.071*dv,top-.144,bz+.16*dv+.071*du],
          [bx+.316*du,top-.085,bz+.316*dv],[bx+.16*du+.071*dv,top-.144,bz+.16*dv-.071*du]);
        const pt=(r:number,t:number,h:number):Vec3=>[bx+r*du-t*dv,top+h,bz+r*dv+t*du];
        m.rust.quad(pt(0,0,-.258),pt(.119,.084,-.067),pt(.207,0,.031),pt(.119,-.084,-.067));
      }
    }
  }
}
