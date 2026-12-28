import * as THREE from 'three';
import { ribbon, type Face, type Point } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { clock, escutcheon, fanlight } from './space-bund-sassoon-metal';
import { offset, pi, sides, type Sassoon } from './space-bund-sassoon-kit';

// Centre line of the two additional openings relative to the octagonal hall.
// The restored elevation has three square shop bays between each pair.
export const spacing = 28;

function valance(k:Sassoon, f:Face, z:number, w:number, waves:number) {
  const { g, canvas, ivory }=k;
  const divisions=waves*7;
  const along=(i:number)=>w*(i/divisions-.5);
  const hem = (b:number) => Array.from({length:divisions+1},(_,j)=>
    f(along(j),b+.039*Math.cos(2*pi*j*waves/divisions),z+.051));
  const edge = hem(3.359);
  const upper=edge.map((_,i)=>f(along(i),3.752,z));
  ribbon(g, upper,edge,canvas);
  ribbon(g,edge,hem(3.337),ivory);
}

function standard(k:Sassoon, f:Face, side:number) {
  const { g, flagCloth, bar, canvas }=k;
  const tip=side*1.836;
  const d=3.27;
  bar(f,[tip,4.19,d],[tip,7.631,d],.041,k.patina,true);
  g.add(new THREE.SphereGeometry(.048,8,5),k.gold,f(tip,7.655,d));
  const cloth:Face=(a,y,v=0)=>{
    const t=1-y;
    return f(tip+a*(1.31+.037*Math.cos(4*t))+.022*t,
      7.549-.891*t-.539*a+.063*Math.sin(5*a+1.7*t)*a,
      d-.029*t-.613*a+.152*Math.sin(8*a+2*t)*a+v);
  };
  const row = (t:number) => Array.from({length:17},(_,j)=>cloth(j/16,1-t));
  flagCloth.side = THREE.DoubleSide;
  for (let i=0;i<5;i++) ribbon(g,row(i/5),row((i+1)/5),flagCloth);
  k.script(cloth,'Fairmont',[.501,.512,.014],.801,.218,k.iron,0,0,.221,false,true);
  // Stitched binding down the free edge of the white hotel pennants.
  for (let j=0;j<5;j++) g.beam(cloth(1,j/5),cloth(1,(j+1)/5),.016,canvas);
}

function canopy(k:Sassoon, f:Face, main:boolean) {
  const { g, box, bar, relief, script, dark, iron, patina, copper, gold, ivory }=k;
  const w=8.31;
  box(f,0,4.005,1.921,w,.51,2.798,iron);
  box(f,0,4.263,1.936,w+.066,.062,2.829,patina);
  box(f,0,3.744,1.964,w+.105,.063,2.827,dark);
  box(f,0,3.704,1.97,w-.16,.05,2.672,patina);
  for (const s of sides) {
    const x=s*3.77;
    box(f,x,6.28,.54,.215,.22,.232,iron);
    bar(f,[x,6.28,.55],[x,6.28,.711],.114,copper,true);
    // The paired upper rods and two gilt beading strips on the central
    // canopy retain the original /6/0 and /6/1 mesh identities.
    if (!main) bar(f,[x,6.28,.55],[x,4.17,3.20],.045,iron,true);
    bar(f,[x,5.972,.544],[x,4.166,2.744],.033,patina);
    box(f,x,5.97,.535,.161,.169,.227,iron);
    for (const z of [2.738,3.193]) box(f,x,4.278,z,.128,.149,.161,patina);
    for(const h of [3.81,4.2]) box(f,s*4.163,h,1.933,.027,.038,2.736,patina);
    const side: Face=(u,y,v=0)=>f(s*(w/2+v),y,1.96-s*u);
    valance(k,side,.007,2.717,9);
    for(let j=0;j<4;j++) {
      const u=(j-1.5)*.667;
      relief(side,[[u-.294,4],[u,4.125],[u+.294,4],[u,3.875]],.006,.026,patina);
      relief(side,[[u-.198,4],[u,4.071],[u+.198,4],[u,3.926]],.039,0,iron);
    }
  }
  // Seen from underneath, the central canopy has a checkerboard ceiling
  // and five rows of exposed lamps. A bronze lip rims each lamp socket.
  for(let j=-10;j<=10;j++) box(f,j*.374,3.666,1.977,.071,.041,2.483,iron);
  for(let j=-3;j<=3;j++) box(f,0,3.645,1.977+j*.394,7.81,.035,.053,patina);
  for(let x=-2;x<=2;x++) {
    for(let j=-2;j<=2;j++) {
      if(!main && j%2) continue;
      const u=x*1.357,z=1.971+j*.482;
      g.add(new THREE.CircleGeometry(.107,10).rotateX(pi/2),patina,f(u,3.635,z));
      g.add(new THREE.SphereGeometry(.079,8,3,0,2*pi,pi*.5,pi*.5),k.opal,f(u,3.647,z));
    }
  }
  valance(k,f,3.321,w+.091,28);
  for (const s of sides) for(let j=0;j<(main?4:7);j++) {
    const x=s*(3.789-j*.557);
    const egg: Point[] = [];
    for(let i=0;i<10;i++) egg.push([x+.25*Math.cos(i*pi/5),4+.091*Math.sin(i*pi/5)]);
    relief(f,egg,3.321,.022,patina);
    relief(f,egg.map(([a,b])=>[x+(a-x)*.78,4+(b-4)*.614]),3.347,0,dark);
  }
  if (main) {
    script(f,'PEACE HOTEL',[0,4.004,3.307],3.124,.297,gold,.076);
    [...'和平饭店'].forEach((ch,i)=>{
      const x=(i-1.5)*1.886;
      box(f,x,4.64,3.208,.054,.722,.071,iron);
      box(f,x,4.296,3.227,.806,.063,.184,copper);
      script(f,ch,[x,4.851,3.239],1.219,1.088,gold,.098,[.047,-.05,.042,-.03][i],.105,true);
    });
    bundFlag(g,k.finish,f(0,4.25,3.149),3.766,1.566,.024);
    for (const s of sides) standard(k,f,s);
  }
  const print:Face=(x,y,v=0)=>f(x,y,3.331+v+.13*(3.752-y));
  script(print,'Fairmont',[-.416,3.58,0],.989,.186,ivory,0,0,.266,false,true);
  script(print,'和平饭店',[.562,3.559,0],.763,.113,ivory,0,0,0,false,true);
}

function urn(k:Sassoon, f:Face, s:number) {
  const {g,leaf,patina,iron,rose,box,bar}=k;
  const x=s*3.021, u=s*2.744;
  const at=(y:number)=>f(x,y,.986);
  const a=f(0,0),b=f(1,0);
  const yaw=pi/4-Math.atan2(b[2]-a[2],b[0]-a[0]);
  box(f,x,-.395,.986,.451,.096,.451,iron);
  g.add(new THREE.CylinderGeometry(.137,.236,.376,4).rotateY(yaw),patina,at(-.173));
  g.add(new THREE.CylinderGeometry(.462,.135,.401,4).rotateY(yaw),iron,at(.202));
  box(f,x,.409,.986,.676,.055,.676,patina);
  // Suspended flower baskets under the two plaques.
  bar(f,[u,2.278,.598],[u,2.228,.99],.045,iron);
  bar(f,[u,2.239,.99],[u,1.693,.99],.019,patina);
  g.add(new THREE.CylinderGeometry(.21,.112,.217,9),iron,f(u,1.596,.987));
  for(const [centre,y,r] of [[x,.477,.304],[u,1.68,.247]]) {
    g.add(new THREE.IcosahedronGeometry(r,1).scale(1,.622,1),leaf,f(centre,y,.986));
    for(let j=0;j<23;j++) {
      const a=2.399*j, radius=.855*r*Math.sqrt(j/23),dx=radius*Math.cos(a), dz=radius*Math.sin(a);
      const h=y+(.88*r-.518*radius)+.034*Math.sin(j*5);
      const bloom=j%4!==0;
      if(bloom) g.add(new THREE.IcosahedronGeometry(r*(.205+(j%3)*.037)),rose,f(centre+dx,h,.986+dz));
      const length=(y>1?.31:.127)+.114*Math.cos(j*7);
      const stem=(side:number)=>[0,.321,.674,1].map(t=>{
        const span=(.51+1.16*t-.573*t*t)*r+.061*Math.sin(pi*t);
        const angle=a+.38*Math.cos(j*8)*t+side*(.021+.178*Math.sin(pi*t));
        return f(centre+span*Math.cos(angle),y+.037+.108*Math.sin(pi*t)-length*t*t,
          .986+span*Math.sin(angle));
      });
      ribbon(g,stem(-1),stem(1),leaf);
    }
  }
}

export function nanjingDoors(k:Sassoon) {
  const { box, relief, arc, pane, bar, ring, rim, script, south, cut, iron, patina, copper }=k;
  const spring=5.245, r=2.6;
  for(const entrance of [-1,0,1]) {
    const main=!entrance, f=offset(south,entrance*spacing);
    const rear=main?-.32:.054;
    const inside: Face=(x,y,z=0)=>f(-x,y,-z);
    relief(f,[[-3.899,8.565],[3.899,8.565],[3.899,-.493],[r,-.493],
      ...arc(0,spring,r,32),[-r,-.493],[-3.899,-.493]],rear,.553-rear,k.stone);
    ring(f,0,spring,.536,r,.251,.074,cut,32);
    ring(f,0,spring,.594,r+.062,.031,.029,k.edgeStone,32);
    // The existing horizontal belt projects 38 cm at the first floor.
    // Only the central gate is pierced. Its two neighbours keep a recessed
    // dark vestibule entirely in front of the preserved wall.
    const plane=main?-.273:.425;
    fanlight(k,f,spring,plane,r-.012,k.unlit);
    if (main) {
      fanlight(k,inside,spring,.291,r-.018,k.drape,true);
      ring(inside,0,spring,.303,r,.193,.059,k.shade,32);
      pane(inside,0,4.683,.291,5.229,1.179,k.drape);
      for(const x of [-2.42,-1.74,-.86,0,.86,1.74,2.42]) box(inside,x,4.741,.302,.055,1.146,.057,iron);
    }
    pane(f,0,4.73,plane,5.255,1.055,k.unlit);
    for(let i=-2;i<=2;i++) box(f,i*.93,4.736,plane+.023,.056,1.096,.077,iron);
    box(f,0,spring-.019,plane+.038,5.294,.094,.091,patina);
    box(f,0,4.148,(rear+.594)/2,5.224,.203,.594-rear,iron);
    for(const s of sides) {
      box(f,s*2.721,2.386,.572,.241,5.727,.095,cut);
      box(f,s*3.229,-.105,.516,1.242,.691,.154,cut);
      box(f,s*2.565,2.105,(rear+.49)/2,.089,4.17,.49-rear,iron);
      box(f,s*2.51,2.11,.481,.055,4.183,.036,copper);
      box(f,s*3.019,2.481,.592,.629,.457,.082,patina);
      rim(f,s*3.019,2.481,.639,.571,.411,.013,.022,copper);
      if (main && s===1) script(f,'20',[s*3.019,2.481,.668],.318,.181,k.gold);
      else for(let j=0;j<4;j++) pane(f,s*3.019,2.571-j*.064,.656,.381-j*.04,.01,copper);
      for (const x of [2.732,3.371]) box(f,x*s,8.278,.654,.429,.391,.478,cut);
      if (main) urn(k,f,s);
    }
    if (!main) {
      box(f,0,2.071,.051,5.187,3.992,.077,k.dark);
      for(let j=-2;j<=2;j++) {
        const x=j*.93;
        pane(f,x,1.944,.139,.891,3.375,entrance===1?k.display:k.unlit);
        box(f,x,.284,.188,.905,.399,.08,patina);
        rim(f,x,1.993,.171,.923,3.727,.073,.106,iron);
      }
      if (entrance<0) {
        for(let i=-8;i<=8;i++) {
          const x=i*.288;
          box(f,x,2.06,.257,.034,3.898,.043,iron);
          if(i===8) break;
          for(let j=0;j<4;j++) {
            const y=.159+j*.944;
            const dx=j%2 ? .288:0;
            bar(f,[x+dx,y,.242],[x+.288-dx,y+.944,.242],.021,patina);
          }
        }
      } else {
        for(const z of [.09,.183]) box(f,0,3.516,z,4.887,.165,.067,iron);
        for(const x of [-.16,.16]) box(f,x,1.308,.284,.037,.556,.061,copper);
      }
    }
    clock(k,f,5.793,plane+.342);
    k.sill(f,5.231,.937,rear);
    escutcheon(k,f,7.945,.573,.714);
    canopy(k,f,main);
  }
}
