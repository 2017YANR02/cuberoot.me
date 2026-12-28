import { CircleGeometry, CylinderGeometry, TorusGeometry } from 'three';
import { localFace, type Plan } from './space-shanghai-block';
import { entrance, gate, hall, north, sides, type Pier } from './space-shanghai-bund-qin-pier-kit';
import type { Vec3 } from './space-state';

function waiting({m,parts,rod,box}:Pier,x:number,z:number,count:number) {
  // Folded seats share a spine, armrests and the two floor shoes.
  const pitch=.67, w=pitch*count, left=x-w/2;
  const beam=hall+.318;
  box(m.frame,x,beam,z,w-.123,.111,.139);
  for (const sign of sides) {
    const u=x+sign*(w/2-.537);
    box(m.silver,u,hall+.136,z,.093,.282,.15);
    box(m.silver,u,hall+.048,z,.16,.082,.718);
  }
  const height=[.443,.441,.483,.758,.924], depth=[.286,-.094,-.182,-.254,-.324];
  for (let i=0;i<=count;i++) {
    const u=left+i*pitch;
    rod(m.silver,[u,beam,z+.148],[u,hall+.624,z+.216],.037);
    rod(m.silver,[u,hall+.619,z+.223],[u,hall+.628,z-.247],.044,.055);
    if (i===count) continue;
    const centre=u+pitch/2;
    // Separate normals for the underside and the passenger side.
    const p=(s:number,k:number,d=0):Vec3=>[centre+s*.296,hall+height[k]+d,z+depth[k]+d];
    for (let k=0;k<4;k++) {
      parts(k<2?m.silver:m.blue).quad(p(-1,k),p(1,k),p(1,k+1),p(-1,k+1));
      parts(m.spandrel).quad(p(-1,k,-.028),p(-1,k+1,-.028),p(1,k+1,-.028),p(1,k,-.028));
      for (const s of sides) parts(m.silver).quad(p(s,k),p(s,k+1),p(s,k+1,-.028),p(s,k,-.028));
    }
    for (const k of [0,4]) rod(m.silver,p(-1,k),p(1,k),.047);
  }
}

function entranceGate({m,box,rod,print,post}:Pier) {
  const z=-16.44;
  // Three distinct entry channels. The central arch stays clear.
  for (const s of sides) {
    const x=entrance+s*1.089;
    box(m.silver,x,1.601,z,.172,2.622,.594);
    box(m.spandrel,x,1.554,z,.244,2.073,.489);
    box(m.black,x,1.59,z-.272,.132,1.77,.044);
    box(m.aqua,x,2.123,z-.31,.103,.35,.043);
    box(m.frame,x,.437,z,.278,.293,.686);
  }
  box(m.spandrel,entrance,2.858,z,2.358,.326,.621);
  box(m.opal,entrance,2.702,z,1.933,.034,.415);
  print(localFace(entrance,z-.318,Math.PI),m.paper,'入口',[0,2.843,0],.473,.197);
  const scanner=entrance-2.618;
  box(m.spandrel,scanner,.665,z,1.314,.747,2.311);
  box(m.silver,scanner,1.495,z,1.413,1.139,1.481);
  box(m.black,scanner,1.405,z,1.164,.805,1.522);
  for (let j=-6;j<=6;j++) box(m.frame,scanner+j*.083,1.406,z-.767,.069,.778,.032);
  box(m.silver,scanner,.98,z,1.214,.175,3.613);
  for (let j=-12;j<=12;j++) {
    if (Math.abs(j)<6) continue;
    rod(m.frame,[scanner-.504,1.068,z+j*.138],[scanner+.504,1.068,z+j*.138],.081,.085,6);
  }
  box(m.frame,entrance+2.266,.839,z,.728,1.101,1.513);
  box(m.stone,entrance+2.266,1.405,z,.932,.091,1.605);
  box(m.black,entrance+2.229,1.698,z,.394,.427,.156);
  box(m.aqua,entrance+2.229,1.685,z-.087,.33,.303,.036);
  for (const s of sides) {
    const x=entrance+s*1.304;
    for (let i=0;i<3;i++) {
      const v=-21.829+i*2.182;
      post(m.silver,x,v,hall,hall+.039,.137);
      post(m.silver,x,v,hall+.037,hall+.946,.033);
      post(m.frame,x,v,hall+.922,hall+1.048,.053);
      if (i) rod(m.blue,[x,1.255,v-2.172],[x,1.255,v],.018,.064);
    }
  }
}

function service({g,m,box,print,rod,post}:Pier) {
  const x=-10.44, z=-9.635;
  // Rounded customer-service island, including the recessed toe kick.
  for (const [mat,y,h,r] of [
    [m.frame,.394,.211,.724],[m.oak,.908,.872,.872],[m.ash,1.297,.119,.909],[m.plaster,1.418,.137,.993],
  ] as const) {
    const points:Plan=[];
    for (const s of sides) for (let i=-4;i<=4;i++) {
      const a=i*Math.PI/8;
      points.push([x+s*(2.86+r*Math.cos(a)),z+s*r*Math.sin(a)]);
    }
    g.extrude({points},y-h/2,h,mat);
  }
  box(m.warm,x,.509,z+.885,5.411,.033,.027);
  print(localFace(x,z+.89,0),m.paper,'旅游咨询',[0,.962,.012],1.163,.253);
  for (const s of sides) {
    const u=x+1.826*s;
    box(m.frame,u,1.569,z,.324,.184,.24);
    box(m.black,u,1.818,z,.645,.413,.11);
    box(m.aqua,u,1.815,z+.063,.566,.324,.019);
    for (let j=0;j<3;j++) box(j===1?m.blue:m.paper,u+s*.619,1.529+.042*j,z+.306,.296,.057,.369);
  }
  const back=localFace(x,north+.272,0);
  box(m.plaster,x,2.496,north+.193,7.732,3.935,.15);
  box(m.amber,x,3.064,north+.28,6.942,.035,.062);
  print(back,m.blue,'黄浦江游览',[0,3.622,.016],2.36,.395);
  print(back,m.frame,'HUANGPU RIVER CRUISE',[0,2.697,.017],3.524,.181);
  for (const u of [x-3.11,x+3.11]) {
    rod(m.frame,[u,3.77,z+.278],[u,5.646,z+.278],.032);
    post(m.frame,u,z+.278,3.624,3.86,.211,.077,12);
    post(m.warm,u,z+.278,3.603,3.637,.156);
  }
}

function panorama({m,box,parts,print,rod}:Pier) {
  // Long scroll facing the departure lounge. A layered silhouette follows
  // the river edge from the dock warehouses to Yangpu Bridge.
  const z=north+.353;
  const f=localFace(15.14,z,0);
  box(m.ash,15.14,2.525,z-.119,17.46,3.406,.147);
  box(m.paper,15.14,2.55,z-.032,17.157,3.134,.066);
  box(m.warm,15.14,4.109,z+.135,17.133,.068,.045);
  print(f,m.blue,'杨浦滨江',[-6.653,3.53,.037],2.284,.431);
  print(f,m.frame,'5.5 km',[-6.627,3.017,.038],1.061,.181);
  const p=(u:number)=>1.747+.206*Math.sin(1.138*u)+.123*Math.cos(.42*u);
  for (let i=0;i<55;i++) {
    const u=-8.25+i*.3, v=u+.301;
    const r=p(u), t=p(v);
    const h=Math.max(r,t)+.187+.088*((i*7)%9);
    parts(m.aqua).quad(f(u,r,.024),f(v,t,.024),f(v,t+.21,.024),f(u,r+.21,.024));
    parts(i%4?m.blue:m.spandrel).quad(f(u,r+.205,.026),f(v-.012,t+.205,.026),f(v-.012,h+.223,.026),f(u,h+.223,.026));
    if (i%9===0) rod(m.oxblood,f(u,r-.295,.052),f(u,r+.144,.052),.042);
  }
  for (const sign of sides) {
    const x=4.855+sign*1.337;
    rod(m.oxblood,f(x,1.822,.086),f(x,3.876,.086),.117);
    for (let i=1;i<=5;i++) rod(m.oxblood,f(x,3.847,.088),f(x-sign*i*.245,2.741,.088),.024);
  }
  rod(m.oxblood,f(2.133,2.724,.092),f(7.627,2.724,.092),.095);
}

function chant({g,m,box,post,rod,print,ringBuoy}:Pier) {
  const x=39.09, face=localFace(x,0,Math.PI/2);
  // A narrow open-ended bay for the dockers' work songs. A capstan,
  // coiled rope, crates and a timber wharf face the listening station.
  box(m.ash,x+.229,1.974,0,.457,3.367,12.4);
  box(m.paper,x+.046,2.298,0,.138,2.453,11.944);
  box(m.warm,x-.089,3.466,0,.155,.053,11.92);
  print(face,m.oxblood,'上海港码头号子',[0,3.087,.033],3.903,.473);
  print(face,m.walnut,'SHANGHAI PORT',[-.024,2.591,.034],1.637,.194);
  for (let i=-32;i<=32;i++) {
    const h=.131+.543*Math.abs(Math.sin(.328*i)*Math.cos(1.677*i));
    box(Math.abs(i)%5?m.blue:m.oxblood,x-.054,1.946,i*.166,.022,h,.089);
  }
  box(m.oak,x-1.361,.369,0,2.734,.157,11.82);
  for (const s of sides) {
    for (let i=0;i<3;i++) {
      const z=s*(3.962+.616*i);
      box(m.walnut,x-1.951,.784,z,1.089,.723,.582);
      for (const j of sides) {
        box(m.ash,x-1.951,.804,z+j*.205,1.152,.794,.068);
        box(m.ash,x-2.493,.82+j*.277,z,.064,.076,.578);
      }
    }
    for (let i=0;i<6;i++) g.add(new TorusGeometry(.238,.03,5,15).rotateX(Math.PI/2),m.ash,[x-1.879,1.236+.055*i,s*4.594]);
    post(m.black,x-1.211,s*2.949,.418,.549,.342);
    post(m.frame,x-1.211,s*2.949,.54,.997,.17);
    post(m.black,x-1.211,s*2.949,.976,1.115,.305);
  }
  ringBuoy(x-.231,1.024,-1.864,Math.PI/2);
  box(m.frame,x-1,.86,0,.886,.868,1.48);
  box(m.spandrel,x-1.048,1.326,0,.95,.156,1.593);
  box(m.aqua,x-1.117,1.414,0,.662,.049,1.243);
  for (const s of sides) {
    const z=s*.517;
    g.add(new TorusGeometry(.158,.018,5,10,Math.PI).rotateY(Math.PI/2),m.black,[x-.935,1.518,z]);
    for (const j of sides) g.add(new CylinderGeometry(.068,.068,.087,8).rotateX(Math.PI/2),m.black,[x-.935,1.51,z+j*.141]);
    rod(m.black,[x-.954,1.503,z],[x-.968,1.37,z],.011);
  }
}

export function pierHall(k:Pier) {
  const {g,m,box} = k;
  entranceGate(k);
  service(k);
  panorama(k);
  chant(k);
  for (const z of [.839,4.051,7.268]) {
    for (const x of [-23.6,-16.7,-8.2,18.94,25.39,33.702]) waiting(k,x,z,5);
  }
  // Perimeter grilles below the acoustic baffles, and planting directly
  // beside the exhibition door as seen in the terminal operator's photos.
  for (const s of sides) {
    box(m.frame,s*43.89,4.713,0,.442,1.442,14.574);
    for (let i=-9;i<=9;i++) {
      const z=.717*i;
      g.add(new CylinderGeometry(.17,.236,.189,9,1,true).rotateZ(s*Math.PI/2),m.roof,[s*43.59,4.712,z]);
      g.add(new CircleGeometry(.171,9).rotateY(-s*Math.PI/2),m.black,[s*43.502,4.712,z]);
    }
    box(m.plaster,s*43.469,2.169,0,.387,3.761,14.503);
    box(m.green,s*43.254,2.183,0,.158,2.774,12.869);
  }
  for (const x of [entrance,gate]) box(m.ash,x,hall+.002,-6.127,.141,.011,7.575);
  for (const s of sides) box(m.ash,(entrance+gate)/2,hall+.002,-5.917+s*.384,gate-entrance,.011,.066);
}
