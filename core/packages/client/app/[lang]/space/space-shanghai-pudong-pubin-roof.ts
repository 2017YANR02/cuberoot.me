import * as THREE from 'three';
import { front, localFace, type Face, type Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { apron, both, door, east, endX, frontZ, mainRoof, north, outline, pi, seq, south, upperRoof, well, west, type Pubin } from './space-shanghai-pudong-pubin-kit';

// Three characters in the cast-metal name are missing in the city font.
// These individually drawn strokes are confined to the inscription, so adding
// the building neither patches the shared font nor depends on its upgrade.
const bronze:Record<string,Plan[]>={
  '儿':[[[.28,.95],[.28,.44],[.21,.22],[.052,.049]],[[.626,.97],[.626,.16],[.672,.076],[.885,.076],[.938,.16],[.95,.32]]],
  '童':[[[.462,.986],[.528,.892]],[[.093,.866],[.908,.866]],[[.27,.865],[.335,.713]],[[.73,.865],[.667,.713]],
    [[.044,.694],[.951,.694]],[[.187,.262],[.187,.576],[.814,.576],[.814,.262],[.187,.262]],[[.178,.422],[.823,.422]],
    [[.501,.58],[.501,.053]],[[.128,.165],[.864,.165]],[[.048,.044],[.951,.044]]],
  '医':[[[.929,.913],[.118,.913],[.118,.087],[.952,.087]],[[.403,.856],[.355,.752],[.247,.612]],
    [[.351,.733],[.846,.733]],[[.226,.513],[.872,.513]],[[.579,.731],[.546,.504],[.466,.341],[.264,.194]],[[.545,.472],[.829,.208]]]
};
function plaque(k:Pubin,f:Face,x:number,y:number,d:number,size:number,ink:Members) {
  const {font}=k;
  const scale=size*.92;
  for(const [i,c] of [...'上海浦滨儿童医院'].entries()) {
    const u=x+(i-3.5)*size*1.188;
    if(bronze[c]) {
      for(const stroke of bronze[c]) {
        const points=stroke.map(([a,b])=>f(u+scale*(a-.5),y+scale*(b-.5),d));
        ink.chain(points,scale*.072,4,false,scale*.068);
      }
    } else {
      // Face-only channel letters sit on the sign board. Do not emit
      // bevels smaller than the precision of the distant aerial camera.
      const geo=new THREE.ShapeGeometry(font.generateShapes(c,1),3);
      geo.computeBoundingBox();
      const b=geo.boundingBox!, w=b.max.x-b.min.x,h=b.max.y-b.min.y;
      const {position:p}=geo.attributes;
      const v=(j:number)=>f(u+scale*((p.getX(j)-b.min.x)/w-.5),y+scale*((p.getY(j)-b.min.y)/h-.5),d);
      const ix=geo.index!.array;
      for(let j=0;j<ix.length;j+=3){
        const a=ix[j], b=ix[j+1], q=ix[j+2];
        if(Math.abs((p.getX(b)-p.getX(a))*(p.getY(q)-p.getY(a))-(p.getX(q)-p.getX(a))*(p.getY(b)-p.getY(a)))>1e-7)
          ink.triangle(v(a),v(b),v(q));
      }
      geo.dispose();
    }
  }
  // Two turrets flank the round-topped cut-out on the hospital crest.
  const cx=x-5.548*size;
  for(const j of seq(5)) {
    const left=cx+(j-2)*size*.302;
    const top=y+size*[.168,.425,.598,.425,.168][j];
    const mat=[k.m.flag,k.m.mint,k.m.blue,k.m.lime,k.m.flag][j];
    const base=y-(j===2?.041:.404)*size;
    k.pane(mat,f,left-.132*size,left+.132*size,base,top,d+.012);
    mat.triangle(f(left-.159*size,top,d+.012),f(left+.159*size,top,d+.012),f(left,top+.22*size,d+.012));
  }
}

function turret(k:Pubin,x:number,z:number,r:number,bottom:number,wallHeight:number,roofHeight:number,
  sleeve=false,n=12) {
  const {m,drum,box}=k;
  const y=bottom+wallHeight;
  drum(m.sand,x,z,bottom,y,r,r,24,true);
  const outer=r*(sleeve?1.22:1.012);
  if(sleeve) {
    const base=bottom+wallHeight*.415;
    drum(m.grey,x,z,base-.125,base+.06,r*1.04,outer,24);
    drum(m.sand,x,z,base,y+.04,outer,outer,24,true);
  }
  drum(m.light,x,z,y-.145,y+.075,outer+.067,outer+.067,24,true);
  drum(m.sand,x,z,y+.03,y+.375,outer-.014,outer-.014,24);
  for(const i of seq(n)) {
    const a=i*2*pi/n, f=localFace(x,z,a);
    const w=outer*3.023/n;
    box(m.sand,0,y+.616,outer-.196,w,.51,.386,f);
    box(m.light,0,y+.916,outer-.196,w+.08,.109,.438,f);
    if(i%2===0)k.trim(m.shadow,0,y+.295,outer+.007,w*.356,.11,.069,f);
  }
  const bend=sleeve?1.783:.418;
  const brim=r*(sleeve?.774:.855);
  drum(m.sand,x,z,y+.34,y+bend+.115,brim*.917,brim*.917,24,true);
  if(sleeve)for(const i of seq(10)){
    const f=localFace(x,z,i*2*pi/10);
    k.trim(m.shadow,0,y+1.33,.916*brim,.246,.185,.041,f);
  }
  drum(m.grey,x,z,y+bend,y+bend+.129,brim+.056,brim+.084,24);
  const tip=y+bend+roofHeight;
  drum(m.roof,x,z,y+bend+.096,tip,brim+.033,.042,24,true);
  drum(m.zinc,x,z,tip-.12,tip+r*.862,.044,.018,7,true);
}

function parapet(k:Pubin,ring:Plan,y:number,step:number,top:boolean) {
  const {m,box}=k;
  for(const [i,p] of ring.entries()){
    const q=ring[(i+1)%ring.length];
    const f=front(p,q);
    const w=Math.hypot(p[0]-q[0],p[1]-q[1]);
    const count=Math.max(1,Math.round(w/step));
    box(m.sand,0,y+.269,-.194,w+.083,.65,.396,f);
    box(m.light,0,y-.021,-.134,w+.277,.2,.687,f);
    box(m.grey,0,y-.16,-.144,w+.212,.094,.591,f);
    if(!top)box(m.light,0,y-.374,-.208,w+.126,.388,.597,f);
    for(const j of seq(count)){
      const x=(j+.5)*w/count-w/2;
      box(m.sand,x,y+.817,-.181,.54*w/count,.492,.367,f);
      box(m.light,x,y+1.097,-.186,.54*w/count+.081,.095,.446,f);
    }
  }
}

function skylight(k:Pubin) {
  const {m,box}=k;
  // Raised clerestory over the four-level escalator well. The clear
  // panes and the ridge leave an open shaft all the way down to ground.
  const [[left,far],,[right,near]]=well;
  const x0=left-.07,x1=right+.07;
  const cx=(left+right)*.5,cz=(near+far)*.5;
  const width=right-left, depth=near-far;
  // Close the light well through the setback floor, where the roof deck
  // would otherwise show its unlined underside from the upper landing.
  for (const side of both) {
    box(m.white,cx,19.047,cz+side*(depth+.264)*.5,width+.509,4.842,.277);
    box(m.white,cx+side*(width+.27)*.5,19.065,cz,.278,4.842,depth+.296);
    box(m.gold,cx,16.922,cz+side*(depth-.072)*.5,width+.003,.083,.088);
  }
  for(const d of both){
    const z=2.21+d*5.801;
    box(m.light,4,upperRoof+.205,z,14.13,.507,.234);
    const high=upperRoof+1.368;
    const low=upperRoof+.45;
    m.clear.quad([x0,low,z],[x1,low,z],[x1,high,2.21],[x0,high,2.21]);
    for(const j of seq(9)){
      const x=x0+j*(x1-x0)/8;
      m.zinc.strut([x,high,2.21],[x,low,z],.096,4,.137);
    }
    for(const j of [1,2])box(m.zinc,4,high-(high-low)*j/3,2.21+d*5.801*j/3,13.8,.082,.067);
    for(const x of [x0,x1]){
      m.clear.triangle([x,low,2.21],[x,low,z],[x,high,2.21]);
      box(m.light,x,upperRoof+.182,2.21+d*2.901,.234,.544,5.82);
    }
  }
  box(m.light,4,upperRoof+1.379,2.21,13.92,.142,.186);
}

export function castleRoof(k:Pubin) {
  const {m,box,plate,drum}=k;
  const base=outline(endX,frontZ,3.03);
  plate(m.grey,base,mainRoof-.51,mainRoof,[well]);
  parapet(k,base,mainRoof,2.169,false);
  const crown=outline(26.36,18.13,1.25);
  for (const [i,p] of crown.entries()){
    const q=crown[(i+1)%8], f=front(p,q);
    const w=Math.hypot(p[0]-q[0],p[1]-q[1]);
    box(m.sand,0,19.46,-.343,w+.129,4.082,.682,f);
    const n=Math.floor(w/4.133);
    for(const j of seq(n)) {
      const x=w*((j+.5)/n-.5);
      const top=i===4&&j>=4&&j<=8;
      box(m.grey,x,19.025,.029,3.415,2.103,.117,f);
      for(const z of seq(3)) {
        const a=x-1.635+z*1.107;
        k.pane(top?[m.amber,m.flag,m.blue][z]:m.glass,f,a,a+1.037,18.073,19.992,.097);
      }
      box(m.light,x,18.004,.148,3.526,.119,.346,f);
    }
  }
  plate(m.grey,crown,upperRoof-.349,upperRoof,[well]);
  parapet(k,crown,upperRoof,2.46,true);
  for (const a of both)for (const b of both) {
    turret(k,a*28.45,b*20.173,2.919,mainRoof-.27,5.058,5.63);
  }
  for (const x of [-4.313,12.313])turret(k,x,18.132,2.755,mainRoof-.1,7.761,5.042,true);
  for (const x of [-11.11,14.741])turret(k,x,-17.315,2.39,upperRoof-.29,3.281,4.612);
  for(const d of both)turret(k,26.032*d,3.343,2.24,upperRoof-.271,3.065,4.631);
  // A shallow polygonal roof with a ridge above the smaller gate turrets.
  const skirt:Plan=[[-2.582,16.841],[10.582,16.841],[10.582,21.758],[9.028,24.071],[-1.028,24.071],[-2.582,21.758]];
  const ridge:Plan=[[.551,17.305],[7.449,17.305],[7.449,18.797],[6.315,19.887],[1.685,19.887],[.551,18.797]];
  for(const i of seq(skirt.length)){
    const j=(i+1)%skirt.length;
    const v=(p:Plan,i:number,y:number):[number,number,number]=>[p[i][0],y,p[i][1]];
    m.roof.quad(v(skirt,i,17.783),v(ridge,i,20.455),v(ridge,j,20.455),v(skirt,j,17.783));
  }
  plate(m.roof,ridge,20.421,20.471);
  plate(m.roof,skirt,17.576,17.791);
  skylight(k);
  // Service gallery behind the Binjiang Avenue parapet.
  for (const d of both) {
    for(const i of seq(6)){
      const z=-13.103+i*4.3;
      const x=d*28.966;
      box(m.light,x,18.13,z,1.435,1.384,2.966);
      box(m.grey,x+1.052*d,18.161,z,.757,1.447,2.757);
      for(const a of both) {
        drum(m.grey,x,z+a*.699,18.801,18.942,.618,.618,10);
        const xz=z+a*.699;
        const point=(j:number):[number,number,number]=>[x+.347*Math.cos(j*pi/4),18.949,xz+.347*Math.sin(j*pi/4)];
        for(const j of seq(8))m.zinc.triangle([x,18.949,xz],point(j+1),point(j));
      }
    }
    m.zinc.strut([d*27.244,18.135,-16.9],[d*27.244,18.135,16.9],.158,8);
  }
  for(const i of seq(4)) {
    const z=-10.16+i*4.167;
    box(m.light,-16.91,22.181,z,7.139,.925,2.421);
    box(m.grey,-16.91,22.655,z,6.749,.049,2.141);
    for(const j of seq(9))m.zinc.strut([-20.003+.772*j,22.712,z-1.081],[-20.003+.772*j,22.712,z+1.081],.064);
  }
  for(const i of seq(6)) {
    const z=-12.616+i*4.29;
    box(m.grey,22.31,21.923,z,2.585,.421,3.645);
    for(const a of both)box(m.light,22.31+a*.629,22.643,z,.951,1.057,3.439);
  }
  // West inscription on the long arcade, also visible in the hospital's
  // ground-level oblique view. Keep its steel supports behind the letters.
  for(const x of seq(8))box(m.zinc,-8.25+1.64*x,18.616,-.093,.084,2.126,.147,west);
  box(m.zinc,-2.43,19.178,.002,14.2,.076,.137,west);
  plaque(k,west,-1.04,19.336,.152,1.265,m.blue);
  plaque(k,east,-10.83,12.265,.154,.557,m.blue);
}

function awning(k:Pubin) {
  const {m,box,drum}=k;
  // Bronze-tinted barrel canopy. The steel edge is above a live driveway;
  // the supports remain on the two round stone drums at the building.
  const y=(x:number)=>4.756+1.366*(1-(x/6.08)**2);
  const s=23.156,e=33.039;
  for(const i of seq(19)){
    const a=(i-9.5)*.64,b=a+.64;
    const ay=y(a),by=y(b);
    m.light.quad([a+door,ay,s],[a+door,ay,e],[b+door,by,e],[b+door,by,s]);
    m.grey.quad([a+door,ay-.124,s],[b+door,by-.124,s],[b+door,by-.124,e],[a+door,ay-.124,e]);
    m.zinc.quad([a+door,ay-.134,e],[b+door,by-.134,e],[b+door,by+.021,e],[a+door,ay+.021,e]);
    for(const j of seq(5)) {
      const z=e-j*2.431;
      m.grey.strut([a+door,ay+.018,z],[b+door,by+.018,z],.074);
      m.zinc.strut([a+door,ay-.21,z],[b+door,by-.21,z],.189,4,.138);
    }
    if(i%2===0) {
      box(m.grey,a+door,ay+.053,28.097,.069,.081,9.934);
      box(m.light,a+door,ay-.238,28.097,.089,.162,9.934);
    }
  }
  for(const d of both) {
    const x=door+d*6.032;
    turret(k,x,24.357,1.674,.1,7.007,3.63,true,10);
    drum(m.grey,x,24.357,.175,.56,1.76,1.76,22);
    box(m.grey,x,4.559,28.105,.236,.379,10.023);
    m.zinc.strut([x,7.549,24.814],[x,4.661,32.446],.108,8);
    for(const z of [25.926,28.406,30.87]) {
      box(m.glow,door+d*3.177,y(3.177)-.391,z,1.594,.062,.147);
    }
  }
}

export function arrival(k:Pubin) {
  const {m,box,plate}=k;
  // The approach stops inside the mapped drive, leaving its 4 m surface,
  // the grass strip and the cycleway on the park side untouched.
  plate(m.path,[[-38.13,21.43],[-31.32,21.43],[-29.07,22.994],[29.83,22.994],[28.292,28.975],[-37.635,28.975]],.023,apron);
  plate(m.path,[[-36.65,-20.79],[-32.937,-24.224],[-31.497,-21.86],[-31.497,21.904],[-38.133,21.904]],.024,apron-.016);
  plate(m.path,outline(32.064,23.623,3.13),.015,.139);
  for(const s of both) {
    box(m.path,door+5.916*s,.271,25.951,3.502,.185,4.82);
    box(m.light,door+5.916*s,.392,25.951,3.515,.073,4.83);
    box(m.zinc,door+4.34*s,.499,25.95,.22,.143,4.956);
    box(m.shadow,door+4.34*s,.549,25.95,.158,.086,4.729);
  }
  box(m.path,door,.337,25.188,8.453,.296,3.653);
  box(m.light,door,.488,25.197,8.479,.084,3.681);
  box(m.path,door,.313,27.326,8.457,.131,.637);
  box(m.light,door,.365,27.445,8.443,.048,.378);
  for(const d of both) {
    const x=door+4.062*d;
    for(const z of [24.232,25.323,26.41,27.506])m.zinc.strut([x,.348,z],[x,1.324-(z>27?.156:0),z],.063,7);
    m.zinc.chain([[x,1.323,24],[x,1.323,26.691],[x,1.1,27.87]],.082,8);
    m.zinc.chain([[x,.942,24],[x,.942,26.691],[x,.72,27.87]],.046,6);
  }
  awning(k);
  // Two east drives, the planted entry strips and the small sentry hut
  // can be picked out in low-angle photographs after the opening year.
  for(const z of [-18.72,-7.757,1.315,11.586,18.317]){
    box(m.green,-34.213,.311,z,2.567,.35,4.971);
    k.plant(-34.218,z,5.388+.583*Math.sin(z),1.595+.165*Math.cos(z),.371);
    for(const j of seq(8)) k.ball(j%3===0?m.lime:m.green,[-34.903+.125*Math.sin(j),.548,z+(j-3.5)*.56],[.443,.357,.464]);
  }
  for(const i of seq(3)) {
    const x=-34.989+i*1.073;
    k.drum(m.zinc,x,26.785,apron,9.674+(i===1?.617:0),.081,.037,8);
    k.drum(m.grey,x,26.785,.19,.421,.162,.162,9);
    const t=i===1?10.29:9.673;
    k.ball(m.gold,[x,t,26.785],[.075,.091,.075]);
    const cloth=i===1?m.flag:m.light;
    for(const j of seq(8)){
      const point=(a:number,h:number):[number,number,number]=>[x+.356*a,t-.197-1.174*h-.115*Math.sin(.79*a),26.791+.193*Math.sin(a*1.461+i)-.58*a*.356];
      cloth.quad(point(j,1),point(j+1,1),point(j+1,0),point(j,0));
    }
  }
  const hut=localFace(-29.67,27.058,-pi/2);
  box(m.path,0,.37,0,2.053,.314,1.979,hut);
  box(m.light,0,1.641,0,1.88,2.242,1.792,hut);
  box(m.light,0,2.842,0,2.192,.227,2.169,hut);
  for(const i of seq(4)){
    const f=localFace(-29.67,27.058,i*pi*.5);
    box(m.shadow,0,1.947,.925,1.759,1.292,.043,f);
    k.pane(m.glass,f,-.808,.808,1.369,2.55,.958);
    box(m.mint,0,.947,.955,1.765,.776,.072,f);
    box(m.zinc,0,1.951,.981,.047,1.146,.053,f);
  }
  // U-shaped barrier at the side entrance, clear of the main entry axis.
  plate(m.green,[[-27.81,25.27],[-20.13,25.27],[-20.13,26.767],[-27.81,26.767]],.192,.559);
  for(const i of seq(15))k.ball(m.green,[-27.557+i*.507,.612,26.11],[.479,.337,.582]);
  for(const z of [24.415,27.121,28.427]){
    for(const j of seq(12)){
      const x=-27.737+j*.821;
      m.zinc.strut([x,apron,z],[x,1.276,z],.047);
    }
    for(const y of [1.279,.568])m.zinc.strut([-27.737,y,z],[-18.706,y,z],.064,6);
  }
  for(const j of seq(5)){
    const x=-15.582+j*.614;
    m.zinc.strut([x,.195,23.731],[x,1.236,23.731],.066);
    m.zinc.strut([x,1.236,23.731],[x,1.236,25.511],.057,6);
    m.zinc.strut([x,1.236,25.511],[x,.219,25.511],.066);
  }
  box(m.light,20.057,.265,26.458,12.711,.109,4.569);
  for(const x of seq(6))box(m.grey,14.009+x*2.407,.336,26.458,.079,.034,4.369);
  box(m.sand,-35.82,1.101,19.867,.521,1.785,5.846);
  box(m.light,-35.82,.241,19.867,.711,.103,6.081);
  box(m.light,-35.82,2.006,19.867,.601,.132,6.001);
  const tablet=localFace(-36.096,19.867,pi/2);
  plaque(k,tablet,-.154,1.387,.015,.386,m.shadow);
  k.sign(m.shadow,tablet,"Pubin Children's Hospital",[0,.882,.02],3.856,.244);
  k.sign(m.shadow,tablet,'1616',[2.236,1.747,.021],.527,.169);
  // At the riverside the shorter facade has no entrance canopy.
  for(const [f,w] of [[north,39.7],[south,39.7]] as const)box(m.grey,0,.206,-.161,w,.254,.489,f);
}
