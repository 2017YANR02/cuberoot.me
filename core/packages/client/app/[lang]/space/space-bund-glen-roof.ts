import * as THREE from 'three';
import { front, length, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import labels from './space-shanghai-inscriptions.json';
import { at, opening, pair, series, type GlenKit, type Mat } from './space-bund-glen-kit';
import { pierced, stoneRail, wallLights, type Light } from './space-bund-glen-windows';

function deck(k:GlenKit, plan:Plan, y:number, m:Mat) {
  k.fill((x,z)=>[x,y,-z],plan.map(([x,z])=>[x,-z]),0,m);
}

function wheelhouse(k:GlenKit) {
  const {stone,granite,dressed,bead,shade,metal,iron,profile,panel,raised}=k;
  const f=localFace(-.878,-.31,-Math.PI/2);
  const octagon=(half:number,front:number,back:number,cut:number):Plan=>
    [[half-cut,front],[-half+cut,front],[-half,front-cut],[-half,back+cut],
      [-half+cut,back],[half-cut,back],[half,back+cut],[half,front-cut]].map(([u,d])=>planPoint(f,u,d));
  const lower=octagon(3.674,0,-5.31,1.079);
  const attic=octagon(2.414,-.936,-4.611,.604);
  for(let i=0;i<lower.length;i++) {
    const a=lower[i], b=lower[(i+1)%lower.length], wall=front(a,b), span=length(a,b);
    if(i===0) {
      pierced(k,wall,-span/2,span/2,25.406,29.105,stone,
        [{x:0,y:26.078,w:2.347,h:2.114,arch:1.172,cols:6,rows:5,depth:.254,pane:1}]);
      const ring=opening(0,25.967,2.721,2.412,1.361).slice(1).concat([[-1.3605,25.967]]);
      const inner=opening(0,25.967,2.467,2.264,1.234).slice(1).concat([[-1.2335,25.967]]);
      k.surround(f,ring,-.034,ring,.173,dressed,false);
      k.surround(f,ring,.173,inner,.212,bead,false);
      k.surround(f,inner,.212,inner,.009,shade,false);
      for(const s of pair) {
        const x=1.913*s;
        panel(f,x,27.13,1.069,3.226,.021,.06,stone);
        panel(f,x,28.249,.681,.814,.062,.104,dressed);
        panel(f,x,27.818,.466,.147,.083,.147,dressed);
        panel(f,x,27.693,.287,.108,.107,.176,bead);
      }
      wallLights(k,f,[-1.437,1.437],25.996,.211);
    } else {
      k.rect(wall,0,27.2555,span,3.699,0,stone);
      if(i%2) {
        k.fillet(wall,0,28.271,.711,.668,.036,.055,dressed);
        panel(wall,0,27.768,.376,.184,.123,.142,dressed);
      }
      if(i===2 || i===6) k.fillet(wall,0,27.391,2.201,1.781,.061,.08,dressed);
    }
  }
  profile(lower,[[28.686,-.013,shade],[28.771,.094,dressed],[28.876,.103,dressed],[28.966,.212,bead],
    [29.11,.212,dressed],[29.188,.061,granite],[29.846,.061,granite],[29.923,.126,dressed],
    [30.034,.143,bead],[30.116,-.503,granite],[30.231,-.503,dressed],[30.334,-.424,bead],
    [30.427,-.424,dressed],[30.451,-.616,granite]],true);
  deck(k,lower,30.058,k.roof);
  const edge=octagon(3.11,-.534,-4.808,.793);
  deck(k,edge,30.428,k.roof);
  for(const [i,letter] of [...labels.bundShanghaiClearingHouse].entries()) {
    k.inscription(f,letter,(i-2)*1.027,29.547,.094,.494,.506,k.letters,.083);
  }

  profile(attic,[[30.298,.047,shade],[30.584,.069,granite],[30.681,-.053,dressed],[31.651,-.053,stone],
    [31.728,.081,shade],[31.81,.114,dressed],[31.941,.117,bead],[32.017,.065,dressed],
    [32.156,.065,granite],[32.211,-.067,bead]],true);
  deck(k,attic,32.179,k.roof);
  const crown=at(f,0,-.936);
  for(const x of series(8,-1.512,1.512)) panel(crown,x,31.709,.209,.141,.105,.2,dressed);
  raised(crown,[[-.426,31.951],[-.426,31.095],[-.247,31.095],[-.247,30.881],[.247,30.881],
    [.247,31.095],[.426,31.095],[.426,31.951]],-.104,.174,dressed);
  k.fillet(crown,0,31.482,.641,.739,.226,.048,bead);
  k.fillet(crown,0,31.534,.471,.456,.203,.054,granite);
  panel(crown,0,32.038,1.03,.176,.286,.496,bead);
  // A small offset fixture is visible above the last two façade letters.
  k.g.beam(f(1.384,30.294,-.369),f(1.384,31.106,-.457),.136,metal);
  k.g.beam(f(1.384,30.991,-.415),f(1.384,31.226,-.268),.29,iron,.251);
  panel(f,1.384,31.144,.213,.171,-.174,.127,metal);
  const base=f(0,32.177,-2.62);
  k.g.add(new THREE.CylinderGeometry(.156,.221,.271,12),metal,base);
  const mastFence:Plan=[[-1.178,-1.346],[1.178,-1.346],[1.178,-3.963],[-1.178,-3.963]];
  for(let i=0;i<4;i++) {
    const [u,z]=mastFence[i], [v,d]=mastFence[(i+1)%4];
    k.g.beam(f(u,32.133,z),f(u,32.976,z),.038,iron);
    for (const y of [32.459,32.971]) k.g.beam(f(u,y,z),f(v,y,d),.032,iron);
  }
  bundFlag(k.g,k.finish,base,6.794,2.137,.035);
}

function upperFront(k:GlenKit, f:Face, left:number, right:number) {
  const {dressed,stone,bead,shade,granite,panel,profile}=k;
  const lights:Light[]=[];
  for(const s of pair) {
    // Room 601 supplies transparent panes behind the original steel bars.
    lights.push({x:s*6.22,y:21.923,w:1.231,h:1.848,pane:1,roomGlass:s>0});
    lights.push({x:s*2.259,y:22.034,w:1.275,h:1.964,roomGlass:s>0});
  }
  pierced(k,f,left,right,21.076,25.422,stone,lights);
  for(const s of pair) {
    k.fillet(f,s*3.823,23.09,.826,1.493,.129,.055,k.shade);
    panel(f,s*3.823,23.096,.705,1.377,.177,.207,dressed);
    panel(f,s*4.533,22.899,.266,2.754,.172,.224,stone);
    panel(f,s*6.223,23.941,1.707,.132,.138,.17,dressed);
    panel(f,s*6.223,24.545,3.497,.842,.154,.195,dressed);
    k.fillet(f,s*6.223,24.653,2.624,.348,.195,.048,bead);
    const terrace=at(f,0,.54);
    stoneRail(k,terrace,s*2.261,21.563,2,.369);
    for(const [u,w] of [[1.178,.739],[4.201,2.475]]) {
      k.solid(terrace,s*u,21.572,w,.756,.319,.363,granite);
      k.solid(terrace,s*u,21.952,w+.056,.081,.39,.441,bead);
    }
    // Stepped shoulders curve behind the pilot house above the sixth floor.
    const shape:Plan=[[s*3.207,25.331],[s*4.956,25.331],[s*4.956,25.491],[s*4.61,25.52],
      [s*4.322,25.681],[s*4.19,25.897],[s*4.158,26.111],[s*3.207,26.111]];
    k.raised(f,shape,-.642,-.151,dressed);
  }
  const bay=at(f,0,.594);
  pierced(k,bay,-.864,.864,21.2,25.612,dressed,[{x:0,y:22.091,w:1.266,h:2.193,dressing:'bow'}]);
  const plan:Plan=[planPoint(f,1.356,-.048),planPoint(f,.864,.594),planPoint(f,-.864,.594),planPoint(f,-1.356,-.048)];
  for(const i of [0,2]) k.rect(front(plan[i],plan[i+1]),0,23.406,length(plan[i],plan[i+1]),4.412,0,dressed);
  profile(plan,[[21.154,-.05,shade],[21.249,.038,dressed],[21.846,.072,dressed],[21.979,.091,bead],[22.061,-.012,stone]]);
  profile(plan,[[24.263,-.012,shade],[24.354,.168,dressed],[24.484,.171,dressed],[24.517,.221,bead],
    [24.641,.221,bead],[24.729,.068,granite],[25.416,.068,granite],[25.562,.213,bead],[25.667,.213,dressed],
    [25.707,-.565,granite]]);
  k.fillet(bay,0,25.06,1.377,.542,.118,.083,dressed);
  k.raised(bay,[[-.687,25.418],[.687,25.418],[.507,25.866],[-.507,25.866]],-.708,.27,dressed);
  panel(bay,0,25.879,1.123,.108,.294,.916,bead);
  k.shelf(f,0,9.462,[[24.093,-.036,shade],[24.218,.223,dressed],[24.319,.328,dressed],
    [24.468,.328,bead],[24.559,.284,granite],[25.213,.284,granite],[25.316,.451,bead],
    [25.42,.451,dressed],[25.449,-.507,granite]]);
}

function upperWalls(k:GlenKit, ring:Plan, top:boolean) {
  const low=top?25.421:21.076, high=top?28.287:25.422;
  const y=top?25.846:21.957, h=top?1.911:1.858;
  for(let i=0;i<ring.length;i++) {
    const a=ring[i], b=ring[(i+1)%ring.length], f=front(a,b), span=length(a,b);
    const south=i===(top?1:3);
    if(i===0 && !top) {
      upperFront(k,localFace(-.54,-.31,-Math.PI/2),-7.62,8.57);
      continue;
    }
    if(i===2 && !top) {
      pierced(k,f,-span/2,span/2,low,high,k.stone,pair.map(s=>({
        x:s*.691,y:21.787,w:.824,h:1.965,arch:.412,cols:2,pane:1,depth:.272,
      })));
      for(const x of [-1.196,0,1.196]) k.panel(f,x,22.927,.186,2.791,.15,.179,k.dressed);
      continue;
    }
    const n=Math.floor(span/(south?3.374:3.702));
    const lights:Light[]=[];
    const positions = n===0 ? [] : n===1 ? [0] : series(n,-span/2+1.953,span/2-1.953);
    for(const x of positions) {
      const roomGlass=!top && i===ring.length-1 && x<=positions[1];
      lights.push({x,y,h,w:1.341,cols:4,rows:5,dressing:south?'plain':'service',roomGlass});
      if(south && !top) {
        for(const s of pair) k.panel(f,x+s*.801,23.008,.123,2.349,.083,.099,k.dressed);
        k.panel(f,x,23.964,1.899,.105,.111,.163,k.bead);
      }
    }
    pierced(k,f,-span/2,span/2,low,high,k.stone,lights);
    if (south) {
      for(const index of [0,Math.floor(n/2)-1,n-2]) {
        const u=(positions[index]+positions[index+1])/2;
        k.panel(f,u,(low+high)*.5,.373,high-low,.194,.233,k.dressed);
        k.panel(f,u,high-.258,.559,.202,.249,.343,k.bead);
      }
      for(const x of positions.filter((_,j)=>j%3===0)) wallLights(k,f,[x],low+.287,.175);
      if(top) {
        for(const s of pair) {
          const a=s*span*.241;
          railGallery(k,f,a,16.583,25.405,.498);
        }
      }
    }
  }
}

// Cast-iron rather than stone balustrades run the length of the projecting
// galleries over the paired six-bay ranges on Beijing East Road.
export function railGallery(k:GlenKit,f:Face,x:number,width:number,y:number,d:number) {
  const {g,iron,dressed,shade,bead}=k;
  k.shelf(f,x,width,[[y-.364,-.017,shade],[y-.318,d-.096,shade],[y-.224,d,dressed],
    [y-.149,d+.053,bead],[y-.066,d+.053,dressed],[y-.023,d+.073,bead],[y+.012,-.046,dressed]]);
  const n=Math.round(width/1.472), pitch=width/n, z=d-.007;
  const l=x-width/2+.047,r=x+width/2-.047;
  for(const h of [.076,.184,.637,.728]) {
    g.beam(f(l,y+h,z),f(r,y+h,z),h>.7 ? .048 : .026,iron);
  }
  for(const [i,u] of series(n+1,l,r).entries()) {
    g.beam(f(u,y-.005,z),f(u,y+.789,z),.056,iron);
    k.panel(f,u,y+.094,.091,.137,z+.05,.102,iron);
    if(i===n)continue;
    const next=u+(r-l)/n;
    for(const s of pair) {
      g.beam(f(u,y+.412+s*.219,z),f(next,y+.412-s*.219,z),.029,iron);
      const mid=(u+next)/2+s*pitch*.309;
      g.beam(f(mid,y+.174,z),f(mid,y+.661,z),.024,iron);
    }
    k.roundel(f,(u+next)/2,y+.412,.086,z+.041,iron,8);
  }
  for(const u of [l,r]) {
    g.beam(f(u,y+.728,z),f(u,y+.728,0),.043,iron);
    g.beam(f(u,y-.127,z-.088),f(u,y-.711,.017),.094,k.dressed);
  }
}

function roofRail(k:GlenKit, f:Face, l:number, r:number) {
  const y=28.664;
  const step=(r-l)/Math.ceil((r-l)/1.642);
  const n=Math.round((r-l)/step);
  for(const h of [y+.13,y+.47,y+.554]) k.g.beam(f(l,h),f(r,h),.033,k.iron);
  for(let i=0;i<=n;i++) {
    const x=l+i*step;
    k.g.beam(f(x,y-.042),f(x,y+.601),.052,k.iron);
    if(i<n) {
      for(const s of pair) {
        k.g.beam(f(x,y+.308+s*.169),f(x+step,y+.308-s*.169),.027,k.iron);
      }
      for (const dx of [-.29,.29]) k.g.beam(f(x+step*(.5+dx),y+.116),f(x+step*(.5+dx),y+.51),.023,k.iron);
    }
  }
}

function lantern(k:GlenKit,x:number,z:number,w:number,h:number,y:number,cells:number) {
  const {g,metal,sky,iron}=k;
  g.box([w+.236,.322,h+.212],[x,y+.052,z],metal);
  g.box([w,.165,h],[x,y+.238,z],sky);
  for(const u of series(cells+1,-w/2,w/2)) g.box([.064,.094,h+.102],[x+u,y+.357,z],iron);
  for(const v of series(6,-h/2,h/2)) g.box([w+.073,.049,.056],[x,y+.363,z+v],metal);
}

function plant(k:GlenKit) {
  const {g,metal,stone,shade,iron}=k;
  const y=28.321;
  // The exhibition hall's daylight court is capped by broad, pale roof
  // panels with a long glazed strip and a shorter, transverse lantern.
  g.box([26.881,.557,14.506],[-30.212,y+.227,-.222],shade);
  g.box([26.929,.108,14.554],[-30.212,y+.531,-.222],stone);
  for(const x of series(20,-43.607,-16.812)) g.box([.028,.039,14.437],[x,y+.591,-.222],k.dressed);
  lantern(k,-26.16,.207,15.571,5.257,y+.59,16);
  lantern(k,-39.292,-4.961,5.971,2.307,y+.59,6);
  g.box([5.248,2.383,4.794],[-52.118,y+1.139,-3.261],k.patina);
  g.box([5.424,.199,4.947],[-52.118,y+2.248,-3.261],stone);
  g.box([5.444,.133,4.985],[-52.118,y+2.395,-3.261],metal);
  g.box([2.591,.272,2.573],[-51.619,y+2.588,-3.499],iron);
  for (let j=0;j<6;j++) g.box([.164,.164,2.18],[-52.685+j*.39,y+2.736,-3.499],metal);
  const wall=localFace(-52.118,-.864,0);
  k.panel(wall,1.556,y+1.031,1.182,2.051,.05,.144,iron);
  k.panel(wall,1.556,y+1.024,1.054,1.92,.078,.052,metal);
  k.panel(wall,-.779,y+1.519,2.301,.869,.072,.116,iron);
  for(const h of series(8,1.17,1.876)) k.panel(wall,-.779,y+h,2.282,.041,.124,.12,metal);

  function condenser(x:number,z:number) {
    g.box([1.213,.731,1.41],[x,y+.447,z],metal);
    g.box([1.029,.518,1.428],[x,y+.468,z],iron);
    for (const s of pair) {
      const grille=localFace(x,z+s*.714,s===1 ? 0 : Math.PI);
      for(const v of series(6,.252,.684)) k.rect(grille,0,y+v,1.019,.027,.008,metal);
    }
    g.add(new THREE.CylinderGeometry(.478,.498,.069,10),iron,[x,y+.84,z]);
    g.add(new THREE.CylinderGeometry(.152,.165,.088,8),metal,[x,y+.863,z]);
    for(const t of [0,Math.PI/3,2*Math.PI/3]) {
      g.add(new THREE.BoxGeometry(.924,.029,.036).rotateY(t),metal,[x,y+.883,z]);
    }
  }
  for(const x of series(11,-64.947,-49.853)) {
    condenser(x,-18.307);
    condenser(x,-16.523);
  }
  for(const z of series(6,-14.774,-5.53)) condenser(-46.021,z);
  // Galvanised sleepers carry the cabinets above the weathering course.
  for(const z of [-18.779,-17.835,-16.996,-16.05]) g.box([16.312,.131,.118],[-57.401,y+.055,z],iron);
  for(const x of [-46.394,-45.648]) g.box([.122,.133,10.559],[x,y+.054,-10.148],iron);
  for(const z of [-19.008,-16.038]) g.box([17.348,.211,.139],[-57.733,y+.121,z],metal);
  for(const x of [-47.212,-47.713]) g.box([.228,.277,14.107],[x,y+.151,-11.926],metal);
  for(const x of series(4,-63.721,-50.246)) g.box([.162,.113,2.517],[x,y+.152,-17.69],metal);
  for(const z of [-17.724,-5.137]) g.box([2.275,.219,.194],[-48.553,y+.153,z],shade);
  for(const s of pair) {
    g.box([4.216,.649,1.147],[-10.324,y+.311,5.964*s],metal);
    for (const x of series(7,-12.049,-8.602)) g.box([.358,.433,1.211],[x,y+.303,5.964*s],iron);
  }
}

export function glenRoof(k:GlenKit,plan:Plan,back:Plan) {
  const {shade,stone,granite,dressed,bead}=k;
  const sixth:Plan=[[-.54,-8.88],[-.54,7.31],[-4.486,7.31],[-4.486,10.421],...back.slice(0,-1)];
  const seventh:Plan=[[-6.527,-8.855],[-6.527,10.228],...back.slice(0,-1)];
  deck(k,plan,21.117,k.roof);
  upperWalls(k,sixth,false);
  k.profile(sixth,[[24.458,-.071,shade],[24.549,.109,dressed],[24.676,.117,dressed],
    [24.699,.171,bead],[24.764,.171,bead],[24.816,.048,stone],[25.293,.048,stone],
    [25.404,.127,dressed],[25.494,.127,bead],[25.553,-.211,granite],[25.405,-.211,shade]],true);
  deck(k,sixth,25.459,k.roof);
  upperWalls(k,seventh,true);
  k.profile(seventh,[[27.934,-.052,shade],[28.057,.083,granite],[28.164,.222,dressed],[28.276,.222,bead],
    [28.302,.303,bead],[28.424,.303,dressed],[28.463,.064,granite],[28.579,.062,dressed],
    [28.611,.116,bead],[28.696,.116,dressed],[28.719,-.204,bead],[28.191,-.204,shade]],true);
  deck(k,seventh,28.321,k.roof);
  roofRail(k,front(seventh[0],seventh[1]),-9.153,9.212);
  roofRail(k,front(seventh[1],seventh[2]),20.516,30.16);
  roofRail(k,front(seventh[seventh.length-1],seventh[0]),-16.23,-7.71);
  wheelhouse(k);
  plant(k);
}
