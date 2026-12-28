import * as THREE from 'three';
import { front, length, localFace, onFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { hall, pair, pavement, pi, type Bright } from './space-shanghai-bund-bright-kit';
import { mainBank } from './space-shanghai-bund-bright-podium';

// The two low granite guardians sit forward of the address plates.
function guardian(k: Bright, side: number) {
  const { m, g, door:f, rect } = k;
  const u = 3.169*side;
  rect(m.court,f,u,.596,.876,.998,.772,1.349);
  rect(m.sill,f,u,.979,.876,1.055,.106,1.396);
  rect(m.trim,f,u,.279,.876,1.118,.153,1.474);
  for (const v of pair) {
    m.shadow.strut(f(u+v*.091,.871,1.551),f(u+v*.364,.304,1.551),.051);
    m.sill.strut(f(u+v*.107,.888,1.571),f(u+v*.38,.321,1.571),.093);
  }
  const x = .915, y = 1.029, z = .824;
  const l: Face = (a,b,c=0) => f(u+x*(a-.114*side*c),y+x*b,z+x*(c+.114*side*a));
  const form = (a: number,b: number,c: number,w: number,h: number,d: number, dark=false,n=6) => {
    const geo = new THREE.SphereGeometry(1,n,n===6?4:6).scale(w,h,d).translate(a,b,c);
    onFace(g,l,geo,dark?m.shadow.material:m.sill.material);
  };
  form(0,.356,-.118,.357,.425,.48,false,9);
  form(0,.632,.12,.343,.436,.356,false,9);
  form(0,.893,.147,.394,.332,.354,false,10);
  for (const s of pair) {
    form(s*.259,.269,-.31,.212,.266,.318);
    form(s*.248,.315,.296,.121,.354,.143);
    form(s*.238,.079,.471,.163,.105,.185);
    for (const v of [-1,0,1]) form(s*.238+.089*v,.072,.604,.063,.075,.085);
    form(s*.307,1.09,.166,.122,.135,.123);
    form(s*.145,.968,.422,.071,.043,.043,true);
    form(s*.155,1.013,.402,.131,.045,.071);
    form(s*.123,.813,.484,.161,.111,.147,false,8);
  }
  for (let i=0;i<15;i++) {
    const a = i*2*pi/15;
    form(Math.cos(a)*.373,.887+.328*Math.sin(a),.125,.104,.126,.159);
  }
  form(0,.899,.561,.117,.069,.086,true);
  form(0,.677,.45,.236,.057,.089,true);
  form(0,.606,.41,.221,.087,.119);
  form(-.071*side,.192,.403,.156,.154,.145,false,8);
}

function stairs(k: Bright, f: Face, width: number, wrap = false) {
  const { m, rect } = k;
  const riser=(hall-pavement)/4;
  for (let i=0;i<4;i++) {
    const y=pavement+riser*(i+1);
    if (wrap) {
      // The bank steps turn both corners and descend to the side courts.
      const end=1.856-i*.373, edge=width/2+(3-i)*.372, cut=.457;
      const path=[[-edge,-.003],[-edge,end-cut],[cut-edge,end],[edge-cut,end],[edge,end-cut],[edge,-.003]];
      k.shape(m.court,path.map(([a,b])=>planPoint(f,a,b)),y-riser,riser);
      m.trim.chain(path.map(([a,b])=>f(a,y-.026,b)),.047);
      continue;
    }
    const d=i===3?.738:.377;
    const x=i===3?.367:1.669-i*.373;
    rect(m.court,f,0,(y+pavement)/2,x,width-i*.116,y-pavement,d);
    rect(m.trim,f,0,y-.027,x+d/2-.023,width-i*.116+.029,.049,.079);
  }
}

function doorway(k: Bright) {
  const {m,door:f,rect,print,drum} = k;
  stairs(k,f,5.33);
  for (const s of pair) {
    rect(m.bronze,f,2.435*s,2.603,-.41,.146,3.634,.347);
    rect(m.clear,f,s*1.892,2.05,-.474,1.036,2.5,.041);
    rect(m.glassBlue,f,s*1.892,1.953,-.431,1.066,.086,.021);
    rect(m.trim,f,s*2.458,2.232,-.099,.106,2.97,.426);
    rect(m.silver,f,s*3.009,2.439,.236,.645,.416,.071);
    if (s===1) {
      print(m.ink,f,'2',[3.009,2.506,.276],.137,.149);
      print(m.ink,f,'金陵东路',[3.009,2.348,.276],.462,.091);
      rect(m.silver,f,3.009,1.978,.208,.447,.401,.064);
      for (let i=0;i<5;i++) rect(m.bronze,f,3.009,1.866+i*.049,.245,.283+i*.015,.015,.007);
    } else {
      print(m.ink,f,'光明金融大厦',[-3.009,2.477,.276],.556,.095);
      rect(m.bronze,f,-3.009,2.364,.282,.329,.017,.007);
    }
    guardian(k,s);
  }
  // The drum is modelled at rest with the centre leaves folded back.
  // The clear aisle between them is continuous from the last step.
  const z=-.53, r=1.374;
  for (const s of pair) {
    const arc = (i: number, y: number) => f(s*r*Math.cos(i*.164),y,z+r*Math.sin(i*.164));
    for (let j=-4;j<4;j++) {
      m.clear.quad(arc(j,hall),arc(j,3.379),arc(j+1,3.379),arc(j+1,hall));
      for (const y of [hall+.079,3.289]) m.silver.strut(arc(j,y),arc(j+1,y),.067);
      m.glassBlue.strut(arc(j,1.947),arc(j+1,1.947),.081);
    }
    for (const j of [-4,0,4]) m.bronze.strut(arc(j,hall),arc(j,3.32),.093);
    const [x,,v] = f(s*1.061,0,z);
    const leaf = localFace(x,v,pi/2+s*.107);
    rect(m.clear,leaf,0,2.044,0,1.691,2.427,.017);
    for (const p of pair) rect(m.bronze,leaf,p*.833,2.069,.012,.059,2.497,.068);
    rect(m.glassBlue,leaf,0,1.944,0,1.691,.084,.042);
    rect(m.bronze,f,s*1.658,3.366,-.359,1.57,.172,.256);
  }
  drum(m.silver,f(0,3.446,z),1.469,.328,1.469,24);
  drum(m.white,f(0,3.277,z),1.408,.028,1.408,24);
  rect(m.bronze,f,0,3.895,-.349,4.882,.96,.168);
  rect(m.clear,f,0,3.9,-.232,4.581,.726,.071);
  rect(m.white,f,0,4.448,.856,5.74,.118,2.826);
  rect(m.clear,f,0,4.359,1.033,5.44,.067,2.461);
  for (const u of [-2.82,-.944,.944,2.82]) rect(m.bronze,f,u,4.36,.961,.106,.206,2.736);
  for (const d of [-.27,2.293]) rect(m.bronze,f,0,4.422,d,5.944,.268,.163);
  for (const s of pair) {
    m.silver.strut(f(s*2.666,4.477,2.259),f(s*2.666,6.174,.054),.054,6);
    for (const d of [.603,1.979]) {
      drum(m.bronze,f(s*.935,4.263,d),.081,.067);
      drum(m.lamp,f(s*.935,4.219,d),.057,.026);
    }
  }
}

function bankDoor(k: Bright) {
  const {m,rect} = k;
  const f=mainBank(k);
  stairs(k,f,6.026,true);
  for (const s of pair) {
    rect(m.bronze,f,s*2.437,1.974,-.361,.166,2.418,.214);
    rect(m.clear,f,s*1.826,1.954,-.368,1.094,2.305,.065);
    rect(m.silver,f,s*1.241,1.966,-.386,.079,2.332,.134);
    rect(m.vermilion,f,s*1.832,1.956,-.316,1.136,.091,.026);
    rect(m.vermilion,f,s*1.832,1.956,-.415,1.139,.093,.026);
    rect(m.bronze,f,s*2.824,1.907,.214,.345,.518,.212);
    rect(m.silver,f,s*2.824,1.907,.318,.224,.349,.059);
    const u=s*5.431;
    k.drum(m.court,f(u,.556,1.961),.767,.693,.553,16);
    k.drum(m.trim,f(u,.868,1.961),.823,.154,.793,16);
    k.drum(m.shadow,f(u,.951,1.961),.745,.039,.742,16);
    const crown=new THREE.IcosahedronGeometry(.836,2).scale(1,.634,1);
    k.g.add(crown,m.leaves.material,f(u,1.148,1.961));
  }
}

function court(k: Bright) {
  const {m, shape, drum, podium} = k;
  const ring: Plan = [
    ...podium.slice(1).reverse(),
    [39.539,-15.602],[44.521,-2.671],[44.846,10.141],[43.176,14.431],[39.577,17.883],
    [31.242,21.175],[-20.819,22.135],
  ];
  shape(m.court,ring,.014,pavement-.014);
  const fence: Plan = [[32.426,-12.81],[38.732,-12.81],[41.422,-4.032],[42.126,7.453],
    [40.75,11.77],[37.814,15.29],[32.343,17.353],[27.916,17.259],[23.67,15.8]];
  for (let i=1;i<fence.length;i++) {
    const a=fence[i-1], b=fence[i], f=front(a,b);
    const width=length(a,b), n=Math.ceil(width/3.15);
    k.rect(m.sill,f,0,.361,.021,width,.292,.348);
    for (let j=0;j<=n;j++) {
      if (i>1 && j===0) continue;
      const u=width*(.5-j/n);
      k.rect(m.limestone,f,u,.948,0,.446,1.475,.446);
      k.rect(m.trim,f,u,1.678,0,.589,.116,.589);
      k.rect(m.bronze,f,u,1.783,0,.298,.132,.298);
      k.rect(m.lamp,f,u,1.937,0,.181,.224,.181);
      k.rect(m.bronze,f,u,2.077,0,.289,.067,.289);
    }
    for (const y of [.543,1.365]) m.bronze.strut(f(-width/2,y),f(width/2,y),.063);
    const bars=Math.floor(width/.164);
    for (let j=1;j<bars;j++) {
      const u=width*(j/bars-.5);
      m.bronze.strut(f(u,.494),f(u,1.418),.031);
    }
  }
  for (const x of [-16.34,-13.42,-3.62,-.72,2.619,13.961,17.42,20.513]) {
    const z=18.676-.019*x;
    drum(m.wood,[x,.562,z],.438,.741,.32);
    drum(m.bronze,[x,.938,z],.463,.118,.459);
    const geo=new THREE.IcosahedronGeometry(.59,1);
    geo.scale(.932,.866,.956).rotateY(x);
    k.g.add(geo,m.leaves.material,[x,1.276,z]);
  }
}

export function brightEntrances(k: Bright) {
  court(k);
  doorway(k);
  bankDoor(k);
}
