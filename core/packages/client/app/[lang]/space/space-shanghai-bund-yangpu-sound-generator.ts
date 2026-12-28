import * as THREE from 'three';
import { wordmark, type Face } from './space-shanghai-block';
import { both, cafe, south, west, type Lounge, type Mat } from './space-shanghai-bund-yangpu-sound-kit';
import type { Vec3 } from './space-state';

const TAU=Math.PI*2;
const centre=.31,axis=1.456;
const type={weight:0,depth:.009,spacing:.038,curveSegments:2};

/** The shipyard's 1967 marine alternator survives within the coffee counter.
 * The casting and circular vents are modelled from the café's photographs.
 * A visible belt of ribs, bolts and shaft collars replaces a painted proxy. */
export function alternator(k:Lounge) {
  const {m,g,box,bar,drum,plate,pane,foliage}=k;
  function axle(mat:Mat,x:number,w:number,r:number,z=centre,y=axis,n=24) {
    g.add(new THREE.CylinderGeometry(r,r,w,n).rotateZ(-Math.PI/2),mat,[x,y,z]);
  }
  function rim(mat:Mat,x:number,r:number,t:number,z=centre) {
    g.add(new THREE.TorusGeometry(r,t,5,28).rotateY(Math.PI/2),mat,[x,axis,z]);
  }
  const point=(x:number,angle:number,r:number):Vec3=>[x,axis+Math.cos(angle)*r,centre+Math.sin(angle)*r];
  box(m.concrete,.577,cafe+.092,-.104,3.92,.184,2.413);
  for(const z of [-.756,.799]){
    box(m.rust,.514,.836,z,3.443,.161,.183);
    box(m.iron,.507,.917,z,3.519,.036,.244);
    for(const x of [-1.081,-.364,.546,1.523,2.087]){
      box(m.iron,x,.841,z+.131,.12,.086,.113);
      drum(m.brass,x,.893,z+.145,.026,.035,.026,6);
    }
  }
  // Fan housing, cast barrel and stepped iron retaining rings.
  axle(m.dark,.135,1.287,.621);
  axle(m.iron,.073,1.012,.644);
  axle(m.rust,-.496,.081,.636);
  axle(m.iron,-.579,.096,.652);
  axle(m.dark,-.642,.051,.58);
  axle(m.iron,-.801,.284,.202);
  axle(m.rust,-.968,.089,.157);
  axle(m.iron,-1.025,.028,.117);
  axle(m.brass,-1.049,.041,.043);
  rim(m.iron,-.664,.564,.045);
  rim(m.rust,-.683,.496,.013);
  rim(m.iron,-.693,.224,.031);
  for(let i=0;i<10;i++){
    const a=TAU*(i+.16)/10;
    bar(m.iron,point(-.688,a,.199),point(-.687,a+.12,.55),.068,4,.055);
    const [,y,z]=point(0,a+.16,.604);
    axle(i%4?m.iron:m.brass,-.693,.044,.024,z,y,6);
    axle(m.rust,-.73,.012,.016,z,y,6);
  }
  // Black ribbed exciter under the right edge of the display.
  axle(m.iron,.687,.243,.601);
  axle(m.dark,1.36,1.102,.501);
  for(let j=0;j<11;j++){
    axle(j%3?m.dark:m.gun,.891+j*.092,.044,.554);
  }
  axle(m.iron,1.946,.09,.492);
  axle(m.dark,2.019,.076,.449);
  rim(m.gun,2.066,.43,.033);
  axle(m.iron,2.072,.059,.146);
  for(let i=0;i<18;i++){
    const a=TAU*i/18;
    bar(m.gun,point(2.07,a,.126),point(2.07,a-.12,.429),.042,4,.023);
    if(i%3===0)bar(m.brass,point(2.094,a,.39),point(2.13,a,.39),.024,6);
  }
  for(const x of [-.38,.523,1.822]){
    for(const s of both){
      const z=centre+s*.393;
      box(m.iron,x,.992,z,.216,.181,.211);
      bar(m.iron,[x,.969,z],[x,1.366,z+s*.105],.156,4,.125);
    }
  }
  // Upper frame and conduit are free-standing, with sightlines through to
  // the thin black ceiling beams. No invented serial number on the plate.
  for(const z of [-.065,.7])for(const x of [-.388,.524]) {
    box(m.iron,x,2.139,z,.073,.454,.073);
    box(m.rust,x,2.316,z,.095,.06,.093);
  }
  box(m.iron,.071,2.36,.319,1.011,.067,.846);
  box(m.rust,.07,2.392,.314,.948,.031,.812);
  box(m.iron,.082,1.484,.927,.784,.78,.133);
  for(const s of both){
    box(m.rust,.082+s*.373,1.475,1.002,.045,.77,.016);
    for(const dz of [-.314,-.126,.126,.314])axle(m.brass,.089+s*.393,.031,.015,.997,1.467+dz,6);
  }
  box(m.brass,.11,1.705,1.004,.341,.17,.018);
  for(const y of [1.744,1.716,1.635])box(m.iron,.119,y,1.014,.296,.007,.005);
  wordmark(g,south,k.font,'1967',[.111,1.669,1.015],.169,.043,m.dark,type);
  for(const s of both)for(const dy of [-.065,.064]){
    g.add(new THREE.CylinderGeometry(.009,.009,.011,6).rotateX(Math.PI/2),m.silver,[.109+.15*s,1.701+dy,1.017]);
  }
  // A second, shorter backing housing is visible behind the fan in the
  // oblique photograph. Exposed pipes turn down to the old iron bed.
  axle(m.iron,-.552,.917,.367,-.717,1.333,18);
  axle(m.rust,-.961,.074,.395,-.717,1.333,18);
  axle(m.dark,-1.017,.041,.339,-.717,1.333,18);
  axle(m.iron,-1.066,.071,.119,-.717,1.333,16);
  for(let j=0;j<5;j++)axle(m.rust,-.754+j*.121,.017,.375,-.717,1.333,16);
  for(const x of [-.766,-.321]){
    bar(m.iron,[x,.713,-.704],[x,1.196,-.704],.155);
    bar(m.iron,[x,1.599,-.783],[x,1.908,-.782],.073,8);
    bar(m.brass,[x,1.844,-.782],[x,1.868,-.782],.107,8);
  }
  bar(m.iron,[-.805,1.886,-.782],[-.273,1.886,-.782],.076,8);
  for(let q=0;q<5;q++)foliage(-1.208+.074*Math.sin(q*2),.769,-.812+q*.398,.269,.45+.094*Math.sin(q),11);
  // Glazed screen and ash sitting ledge on the west return.
  box(m.ash,-1.675,.831,-.036,.619,.517,2.723);
  box(m.umber,-1.688,.605,-.036,.546,.091,2.526);
  pane(west,-1.332,1.248,.799,1.639,1.385);
  pane(south,-1.367,2.365,.818,1.639,1.178);
  plate(m.dark,west,-.039,1.646,1.38,2.604,.036,.031);
  plate(m.dark,south,.49,1.646,1.177,3.76,.036,.031);
  for(const x of [-1.38,2.355])box(m.gun,x,1.207,1.178,.032,.882,.032);
  for(const z of [-.951,-.328,.292,.925])drum(m.chalk,-1.727,1.118,z,.187,.045,.167,12);
}

/** Tensioned blue mesh and the thin continuous diffuser are separate, so the
 * ceiling and its wiring remain visible behind the mesh from the doorway. */
export function pendant(k:Lounge) {
  const {m,bar,batch,g}=k;
  const r=2.54;
  const pt=(a:number,y:number,d=0):Vec3=>[.791+(r+d)*Math.sin(a),y,-.175+(r+d)*Math.cos(a)];
  const n=112;
  for(let j=0;j<n;j++) {
    const a=TAU*j/n,b=TAU*(j+1)/n;
    for(const [y,d] of [[2.871,.032],[2.929,.018],[3.121,.019]])bar(m.blue,pt(a,y),pt(b,y),d,4,d);
    bar(m.neon,pt(a,2.873,-.012),pt(b,2.873,-.012),.024,4,.038);
    for(const y of [2.973,3.019,3.067]){
      batch(m.sky).quad(pt(a,y),pt(b,y),pt(b,y+.006),pt(a,y+.006));
      batch(m.blue).quad(pt(b,y,-.005),pt(a,y,-.005),pt(a,y+.006,-.005),pt(b,y+.006,-.005));
    }
    bar(m.blue,pt(a,2.921),pt(a,3.119),.009);
    for(const t of [.33,.67])bar(m.blue,pt(a+(b-a)*t,2.922),pt(a+(b-a)*t,3.121),.0052);
    if(j%14===0){
      bar(m.dark,pt(a,2.896),pt(a,3.343),.013,6);
      bar(m.silver,pt(a,3.075),pt(a,3.133),.031,6);
    }
  }
  for(const [angle,label] of [[.022,'COFFEE & BAKERY'],[Math.PI/2,'COCKTAIL & BEER']] as const){
    const face:Face=(u,y,v=0)=>pt(angle+u/r,y,v);
    wordmark(g,face,k.font,label,[0,2.938,.014],1.136,.075,m.opal,type);
  }
}
