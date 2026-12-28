import * as THREE from 'three';
import { localFace, onFace } from './space-shanghai-block';
import { map, pair, pi, reception as floor, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { branches, chair, flower, loungeSeat, painting, pendant, shade } from './space-shanghai-bund-river-hotel-decor';
import { maxx } from './space-shanghai-bund-river-hotel-signs';

function terrazzo(k: RiverHotel, x: number, z: number, width: number) {
  const {g,m,box,light}=k;
  const f=localFace(x,z,pi), half=width/2;
  const frame=new THREE.Shape();
  // The face of each check-in table is bridged by a low soft arch.
  const throat=half-.982;
  frame.moveTo(-half,.959);
  frame.bezierCurveTo(-half,.69,-half+.598,.756,-half+.598,.4);
  frame.lineTo(-half+.598,.002);
  frame.lineTo(-throat,.002);
  frame.lineTo(-throat,.371);
  frame.quadraticCurveTo(-throat,.753,-throat+.366,.753);
  frame.lineTo(throat-.366,.753);
  frame.quadraticCurveTo(throat,.753,throat,.371);
  frame.lineTo(throat,.002);
  frame.lineTo(half-.598,.002);
  frame.lineTo(half-.598,.429);
  frame.bezierCurveTo(half-.598,.738,half,.711,half,.959);
  frame.closePath();
  const body=new THREE.ExtrudeGeometry(frame,{depth:.866,curveSegments:6,bevelEnabled:false});
  onFace(g,f,body.translate(0,floor,-.401),m.marble);
  box(f,[width-.731,.867,.445],[0,floor+.44,.039],m.gold);
  k.round(f,[width+.13,.113,.949],[0,floor+.996,.018],m.marble,.04);
  box(f,[width+.081,.023,.941],[0,floor+.947,.031],m.bulb);
  for(const d of pair) {
    const u=width*d*.246;
    box(f,[.257,.024,.144],[u,floor+1.061,.104],m.gold);
    g.beam(f(u,floor+1.073,.104),f(u-.173,floor+1.284,.151),.03,m.gold);
    box(f,[.527,.041,.115],[u-.112,floor+1.298,.144],m.gold);
    box(f,[.491,.021,.083],[u-.112,floor+1.269,.144],m.bulb);
    light(f(u,floor+1.232,.144));
    // Fluted returns and small aggregate chips on the illuminated edge.
    for(let j=0;j<5;j++) {
      const u0=d*(half-.935+j*.066);
      box(f,[.023,.413,.023],[u0,floor+.242,.468],m.silk);
    }
    k.shadow(f(d*(half-.79),floor,.174),.334,.638);
  }
  for(let j=0;j<102;j++) {
    const u=(.986*Math.sin(37.31*j+.73))*half;
    const y=.897+.102*Math.sin(j*5.68);
    onFace(g,f,new THREE.CircleGeometry(.008+(j%5)*.0017,4).translate(u,floor+y,.468),j%3?m.wood:m.zinc);
  }
}

function counter(k: RiverHotel) {
  const {m,g,box,disc,light}=k;
  const f=localFace(0,12.033,pi);
  const back=new THREE.BoxGeometry(11.533,3.202,.334,108,1,1);
  const p=back.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i);
    p.setZ(i,p.getZ(i)+.011*x*x+.062*Math.cos(9.808*x));
  }
  onFace(g,f,back.translate(0,2.548,0),m.wood);
  for(const d of pair) {
    box(f,[.798,3.174,1.236],[d*5.526,2.55,.699],m.wood);
    for(let i=-2;i<=2;i++) disc(f(d*5.529+i*.172,2.549,1.319),.106,3.182,m.wood,7);
    box(f,[.038,.831,.042],[d*4.031,3.726,1.553],m.gold);
    box(f,[.036,.806,.042],[d*1.747,3.738,1.553],m.gold);
  }
  box(f,[9.816,.086,.176],[0,3.323,1.553],m.gold);
  box(f,[9.735,.042,.147],[0,3.264,1.546],m.bulb);
  for(let i=-3;i<=3;i++) light(f(i*1.344,3.121,1.469));
  maxx(k,f,[1.85,2.728,.312],1.127,m.gold,true);
  terrazzo(k,-2.434,10.28,4.831);
  terrazzo(k,2.764,10.307,3.768);
  branches(k,[-4.36,floor+1.056,10.198],1.381);
  flower(k,map,[4.135,floor+1.056,10.247],.142,true);
  // The square pier between the entrance and desks carries two matching
  // timber kiosks with raked touchscreens.
  g.box([1.427,3.127,1.531],[0,2.551,7.128],m.ivory);
  for(const face of [localFace(0,6.361,pi),localFace(.719,7.127,-pi/2)]) {
    box(face,[1.294,.639,.493],[0,1.513,.241],m.teak);
    for(const d of pair) box(face,[.048,.214,.04],[d*.514,1.092,.428],m.gold);
    for(let i=0;i<2;i++) box(face,[1.214,.012,.014],[0,1.428+.18*i,.491],m.wood);
    for(const [w,h,z,mat] of [[1.341,.592,.246,m.teak],[.878,.497,.257,m.nero],[.774,.41,.282,m.teal]] as const) {
      const geo=new THREE.BoxGeometry(w,h,mat===m.teak?.11:.033).rotateX(-.695);
      onFace(g,face,geo.translate(0,1.992+(z-.246)*1.56,z+(mat===m.teak?0:.069)),mat);
    }
    const screen = (color:THREE.Material, x:number, y:number, w:number, h:number) => {
      const panel=new THREE.PlaneGeometry(w,h).translate(x,y,.029).rotateX(-.695);
      onFace(g,face,panel.translate(0,2.048,.351),color);
    };
    for(let i=0;i<4;i++) screen(m.silk,.133,.112-i*.049,.214+.03*(i%2),.014);
    screen(m.gold,.155,-.113,.213,.056);
    for(let i=0;i<9;i++) {
      const h=.078+(.066+.071*Math.sin(i*4.013));
      screen(i===2?m.red:m.silk,-.322+i*.037,h/2-.088,.031,h);
    }
    box(face,[.082,.837,.071],[0,3.039,.033],m.gold);
    box(face,[.074,.753,.081],[0,3.039,.063],m.bulb);
    light(face(0,3.028,.228));
  }
  k.shadow([0,floor,7.081],1.236,1.139);
}

function shell(k: RiverHotel) {
  const {g,m,slab,light,disc}=k;
  const ceiling=4.163;
  slab(map,20.483,10.037,[0,floor,8.919],m.marble,.415);
  for(const z of [5.859,8.418]) g.box([20.179,.019,.118],[0,floor+.005,z],m.nero);
  for(const d of pair) {
    slab(map,7.929,3.554,[d*6.308,floor,2.128],m.marble,.447);
    for(const x of [2.373,9.581]) g.box([.098,.014,12.941],[d*x,floor+.002,7.068],m.nero);
    g.box([.251,3.219,13.71],[d*10.062,2.553,7.051],m.ivory);
    g.box([.169,.139,13.61],[d*9.907,1.067,7.074],m.marble);
    for(const x of [3.387,9.846]) g.box([1.541,3.391,.352],[d*x,2.627,.561],m.ivory);
    g.box([5.311,.403,.173],[d*6.812,1.156,.463],m.nero);
    g.box([.996,3.246,.749],[d*6.823,2.606,7.062],m.ivory);
    g.box([.109,.896,.09],[d*6.823,3.141,6.677],m.bulb);
    // The lobby shell ends at two recessed lifts in timber surrounds.
    const x=7.91*d;
    g.box([4,3.136,.191],[x,2.547,12.634],m.wood);
    g.box([2.047,2.718,.317],[x,2.341,12.48],m.nero);
    for(const side of pair) g.box([.863,2.506,.138],[x+side*.447,2.222,12.252],m.gold);
    g.box([.257,.451,.092],[x+1.457,2.137,12.487],m.gold);
    g.box([.068,.09,.048],[x+1.456,2.126,12.419],m.bulb);
    light([x,3.833,11.484]);
  }
  g.box([20.312,3.297,.171],[0,2.549,13.819],m.ivory);
  g.box([20.441,.21,13.956],[0,ceiling+.103,6.997],m.ivory);
  for(let i=-2;i<=2;i++){
    const x=i*4.039;
    g.box([.395,.198,13.457],[x,ceiling-.075,6.987],m.ivory);
    for(let j=0;j<4;j++) {
      const z=1.722+j*3.313;
      disc([x,ceiling-.182,z],.077,.026,m.nero,8);
      disc([x,ceiling-.196,z],.054,.014,m.bulb,8);
      light([x,ceiling-.442,z]);
    }
  }
  for(let j=0;j<5;j++) {
    const z=.434+j*3.216;
    g.box([20.289,.184,.425],[0,ceiling-.104,z],m.ivory);
    for(const d of pair) g.box([19.884,.028,.068],[0,ceiling-.026,z+d*.234],m.bulb);
  }
}

function salon(k: RiverHotel) {
  const {g,m,disc}=k;
  const east=localFace(9.941,3.492,pi/2);
  painting(k,east,[-1.367,2.763,.062],1.951,1.793);
  painting(k,east,[1.39,2.763,.062],1.945,1.823);
  g.box([1.342,.094,2.923],[6.317,1.738,3.576],m.wood);
  shade(k,[8.842,floor,1.317],1.575);
  for(const d of pair){
    for(const v of pair) g.box([.076,.729,.073],[6.317+d*.541,1.349,3.573+v*1.291],m.wood);
    for(const v of [-1,0,1]) chair(k,localFace(6.317+d*1.017,3.576+v*.901,-d*pi/2),floor);
    pendant(k,[6.317,4.167,3.577+d*.664],1.015,.245);
  }
  branches(k,[6.307,1.785,3.574],.933);
  k.shadow([6.317,floor,3.573],1.02,1.914);
  const west=localFace(-9.939,3.356,-pi/2);
  painting(k,west,[0,2.594,.067],4.197,2.149,true);
  loungeSeat(k,localFace(-8.83,3.382,pi/2),floor,2.203);
  loungeSeat(k,localFace(-5.031,3.921,-pi*.424),floor,.93,m.drape);
  loungeSeat(k,localFace(-5.423,2.072,-pi*.629),floor,.919,m.drape);
  disc([-7.107,1.229,3.32],.201,.468,m.gold,10,.146);
  disc([-7.107,1.483,3.32],.678,.065,m.wood,22);
  flower(k,map,[-7.113,1.519,3.323],.138,true);
  shade(k,[-8.708,floor,1.663],1.573);
  pendant(k,[-6.526,4.159,3.5],1.107);
  painting(k,localFace(9.934,8.973,pi/2),[0,2.623,.074],2.794,1.587);
  painting(k,localFace(-9.934,8.973,-pi/2),[0,2.623,.074],2.794,1.587);
}

// Linen-topped tables visible above the lower bronze transoms. Only the
// shallow strip behind the second-storey windows is fitted out.
function mezzanine(k: RiverHotel) {
  const {g,m}=k;
  g.box([20.284,.21,5.923],[0,4.506,3.146],m.wood);
  g.box([20.274,3.271,.224],[0,6.132,5.924],m.teak);
  g.box([20.069,.33,5.943],[0,7.718,3.025],m.ivory);
  for(const d of pair){
    g.box([.324,3.077,5.738],[d*9.868,6.091,3.149],m.teak);
    g.box([19.716,.068,.094],[0,7.478,2.519+d*1.726],m.bulb);
  }
  for(const x of [-7.75,-5.339,-1.317,1.34,5.42,7.81]) {
    g.box([1.299,.759,1.211],[x,4.981,1.555],m.silk);
    for(const d of pair) g.box([.443,.871,.272],[x+.727*d,5.024,1.941],m.teal);
    pendant(k,[x,7.587,2.881],.701,.178);
  }
}

export function lobby(k: RiverHotel) {
  shell(k);
  counter(k);
  salon(k);
  mezzanine(k);
}

