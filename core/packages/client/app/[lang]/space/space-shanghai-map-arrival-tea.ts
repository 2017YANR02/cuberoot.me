import * as THREE from 'three';
import { corners, localFace, roundedPlan, type Point } from './space-shanghai-block';
import { at, lobbyFloor, type ArrivalKit } from './space-shanghai-map-arrival-kit';

const deck=.154;

// The tea room was added after the original visitor map. The patterned
// finish is confined to the concession, leaving the eastern exit clear.
function tiledFloor({g,m,slab}:ArrivalKit) {
  const pitch=.916;
  slab(m.page,53.511,64.664,4.875,16.957,lobbyFloor+.0005,deck-.003);
  for(let i=0;i<12;i++) for(let j=0;j<13;j++) {
    const tile=new THREE.PlaneGeometry(pitch*.703,pitch*.703).rotateX(-Math.PI/2).rotateY(Math.PI/4);
    g.add(tile,m.recess,at(54.047+pitch*i,5.42+pitch*j,deck));
  }
}

function kiosk(k:ArrivalKit) {
  const {g,m,box,slab,label,drum}=k;
  const d=11.072;
  slab(m.khaki,53.609,53.787,5.925,16.248,deck,3.214);
  slab(m.white,53.787,54.449,6.229,15.991,deck,1.154);
  slab(m.walnut,55.492,56.357,6.092,16.114,deck,.264);
  slab(m.marble,55.419,56.441,6.028,16.176,.25,1.216);
  slab(m.white,55.389,56.493,5.978,16.209,1.204,1.267);
  for(let j=0;j<12;j++) {
    const e=6.443+.834*j;
    box(m.white,56.454,e,.753,.035,.761,.774);
    box(m.marble,56.476,e,.753,.012,.717,.732);
  }
  // Cull straight tangency samples before triangulating the long shallow lid.
  const lid=corners(roundedPlan(localFace(55.073,-d,0),1.712,5.24,4.5,32));
  g.extrude({points:lid},3.161,.153,m.marble);
  box(m.bulbs,55.062,d,3.143,2.774,9.27,.042);
  for(let i=0;i<=12;i++) box(m.bronze,55.076,6.44+i*.772,3.109,2.84,.047,.05);
  for(let i=0;i<=4;i++) box(m.bronze,53.698+i*.692,d,3.106,.053,9.299,.052);
  for (const e of [6.341,8.374,14.03,15.872]) {
    const x=e<7||e>15?54.271:56.138;
    drum(m.white,x,e,2.164,.069,1.992,.073);
    drum(m.bronze,x,e,3.056,.112,.058,.101);
  }
  // Warm framed studies stand in for the replaceable tea-room illustrations.
  for (let j=0;j<3;j++) {
    const z=d+(j-1)*2.41;
    box(m.bronze,53.822,z,2.263,.074,1.81,1.118);
    box(m.page,53.869,z,2.263,.033,1.729,1.034);
    for(let i=0;i<4;i++) {
      const e=z-.466+i*.239,h=2.11+Math.sin(j+i*.77)*.16;
      const color=i%2?m.orange:m.teal;
      const leaf=new THREE.CircleGeometry(.144,10)
        .scale(.509,1,1).rotateZ((i+j)*.762).rotateY(Math.PI/2);
      g.add(leaf,color,at(53.892+i*.002,e,h));
    }
  }
  // The counter has a shallow glazed display. Keep an open strip at
  // the front so the service light reaches the stone beside the case.
  slab(m.dark,55.779,56.163,9.146,12.874,1.267,1.304);
  slab(m.bronze,55.759,56.184,9.115,12.894,1.62,1.647);
  k.pane(56.154,9.154,56.154,12.867,1.304,1.62);
  box(m.warm,56.098,11.01,1.612,.062,3.634,.025);
  for(const e of [9.16,11.01,12.86]) {
    for(const u of [55.801,56.146]) box(m.bronze,u,e,1.462,.025,.024,.319);
    k.pane(55.798,e,56.148,e,1.302,1.623);
  }
  for(let j=0;j<8;j++) {
    const e=9.417+.454*j;
    drum(m.page,55.957,e,1.327,.132,.047,.102,12);
    drum(j%2?m.khaki:m.walnut,55.956,e,1.402,.082,.106,.083,12);
    drum(j%2?m.red:m.amber,55.957,e,1.477,.042,.043,.057,10);
    box(m.white,56.113,e,1.358,.014,.139,.108);
    box(m.grey,56.121,e,1.379,.006,.095,.013);
  }
  for(const e of [8.129,13.643]) {
    box(m.walnut,55.959,e,1.291,.56,.328,.05);
    for(const u of [55.841,56.066]) {
      drum(m.orange,u,e,1.407,.083,.183,.061);
      drum(m.page,u,e,1.504,.087,.02,.084);
    }
  }
  for(let j=0;j<10;j++) {
    const e=6.725+.903*j;
    drum(j%2?m.teal:m.orange,54.073,e,1.307,.129,.313,.127,10);
    drum(m.bronze,54.073,e,1.464,.134,.022,.134,10);
  }
  for(const e of [7.13,7.56,14.735,15.164]) {
    box(m.shadow,55.848,e,1.416,.381,.311,.301);
    drum(m.steel,55.885,e,1.751,.163,.381,.118,10);
    drum(m.dark,55.886,e,1.947,.175,.028,.174,10);
  }
  box(m.dark,56.662,d,3.346,.154,9.172,.076);
  box(m.dark,56.677,d,3.454,.091,5.54,.312);
  label('T9 PREMIUM TEA',56.724,d,3.464,-Math.PI/2,5.327,.27,m.bulbs,.038);
  const badge=at(56.317,13.292,2.648);
  box(m.bronze,56.32,13.292,3.018,.029,.029,.237);
  g.add(new THREE.CylinderGeometry(.314,.314,.066,20).rotateZ(-Math.PI/2),m.bronze,badge);
  g.add(new THREE.CircleGeometry(.291,20).rotateY(Math.PI/2),m.orange,at(56.354,13.292,2.648));
  label('T9',56.357,13.292,2.646,-Math.PI/2,.32,.168,m.dark);
}

function teaDisplay({g,m,box}:ArrivalKit,d:number) {
  const u=58.153;
  const shape=(a:number,b:number)=>roundedPlan(localFace(u,-d,0),a,b,3.75,20);
  g.extrude({points:shape(.538,1.281)},deck,.549,m.white);
  g.extrude({points:shape(.561,1.324)},deck+.015,.048,m.bronze);
  box(m.orange,u,d,1.006,.329,2.083,.732);
  for(let j=0;j<3;j++) {
    const y=.72+.302*j;
    g.extrude({points:shape(.633-.096*j,1.334-.03*j)},y-.034,.037,m.white);
    for(let i=0;i<10;i++) {
      const ink=[m.orange,m.red,m.orange,m.amber,m.khaki][(i+j)%5];
      const x=u+.37-.056*j,e=d+(i-4.5)*.226;
      box(ink,x,e,y+.113,.181,.182,.222);
      box(m.bronze,x,e,y+.221,.188,.189,.022);
      box(m.page,x+.091,e,y+.133,.007,.078,.06);
    }
  }
}

function chair({m,g,drum,bar}:ArrivalKit,u:number,d:number,side:number,stripe:boolean) {
  const r=.262;
  for (const x of [-1,1]) for(const z of [-1,1])
    bar(m.walnut,at(u+x*.19,d+z*.191,deck),at(u+x*.152,d+z*.154,.574),.042,.044);
  drum(m.walnut,u,d,.572,.246,.066,.224,12);
  drum(m.white,u,d,.634,r,.083,.257,14);
  const point=(i:number,r:number):Point=>{
    const a=(i/10-.5)*2.71;
    return [u+Math.sin(a)*r,-d-side*(.025+Math.cos(a)*r)];
  };
  const sector=(i:number,n:number)=>{
    const pts:Point[]=[];
    for(let j=i;j<=n;j++) pts.push(point(j,.287));
    for(let j=n;j>=i;j--) pts.push(point(j,.226));
    return pts;
  };
  if(stripe) {
    for(let i=0;i<10;i++)
      g.extrude({points:sector(i,i+1)},.627,.384,i%2?m.dark:m.page);
  } else {
    g.extrude({points:sector(0,10)},.627,.384,m.white);
  }
}

function teaSet(k:ArrivalKit,u:number,d:number) {
  const {g,m,box,drum,bar}=k;
  box(m.khaki,u,d,.938,.462,.322,.029);
  const body=localFace(u+.071,-d,0);
  g.extrude({points:roundedPlan(body,.099,.094,3.3,16)},.955,.151,m.clear);
  g.extrude({points:roundedPlan(body,.092,.086,3.3,16)},.959,.086,m.amber);
  drum(m.bronze,u+.071,d,1.114,.063,.024,.071,16);
  drum(m.bronze,u+.071,d,1.138,.019,.029,.014,10);
  const handle=new THREE.TorusGeometry(.089,.007,5,12,Math.PI).rotateY(Math.PI/2);
  g.add(handle,m.bronze,at(u+.071,d,1.084));
  bar(m.clear,at(u+.068,d+.074,1.012),at(u+.065,d+.158,1.099),.041,.041,true);
  drum(m.clear,u-.096,d-.063,.987,.057,.067,.052,16);
  drum(m.amber,u-.096,d-.063,.976,.051,.046,.047,16);
  drum(m.page,u-.049,d+.261,.938,.115,.022,.091,16);
  drum(m.walnut,u-.045,d+.261,.985,.052,.072,.056,12);
  drum(m.red,u-.045,d+.261,1.039,.04,.039,.053,12);
}

export function teaRoom(k:ArrivalKit) {
  const {m,drum}=k;
  tiledFloor(k);
  kiosk(k);
  for(const d of [7.717,14.178]) teaDisplay(k,d);
  for(const [i,[u,d]] of [[61.019,6.156],[61.13,8.714],[61.081,13.381],[61.182,15.788],
    [63.334,6.197],[63.216,10.189],[63.178,13.382],[63.314,15.852]].entries()) {
    drum(m.bronze,u,d,.181,.211,.053,.244,16);
    drum(m.bronze,u,d,.546,.027,.732,.035,10);
    drum(m.marble,u,d,.903,.393,.036,.387,20);
    for(const side of [-1,1]) chair(k,u,d+.633*side,side,i%4===0);
    if (i===1) teaSet(k,u,d);
    if (i===2 || i===5) {
      drum(m.orange,u,d,.999,.071,.156,.052,14);
      drum(m.page,u,d,1.079,.073,.015,.071,14);
      drum(m.khaki,u,d,1.088,.064,.006,.064,14);
    }
  }
}
