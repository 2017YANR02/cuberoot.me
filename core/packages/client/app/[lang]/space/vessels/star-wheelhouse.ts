import * as THREE from 'three';
import { repeater, scan } from './instruments';
import { ball, box, mesh, ring, rod, type ShipKit } from './kit';
import { levels, pane, run, slab, type Plan, type StarMaterials } from './star-decks';
import { slidingEntry } from './star-sides';

const bottom=levels[2],top=levels[3]-.18;
const windscreen:Plan=[
  [-5.81,-9.7],[-5.43,-10.84],[-4.18,-11.91],[-2.58,-12.31],[-.86,-12.52],
  [.86,-12.52],[2.58,-12.31],[4.18,-11.91],[5.43,-10.84],[5.81,-9.7],
];

// Rake the panes forward towards the visor. Both mullions on each facet
// follow the same line, including the short returns at the bridge wings.
function windshield(group:THREE.Group,m:StarMaterials,detail:boolean) {
  const sill=bottom+.658;
  const rim:Plan=windscreen.map(([x,z])=>[x,z-.183*Math.min(1,(5.81-Math.abs(x))*1.7)]);
  const inside:Plan=windscreen.map(([x,z])=>[x*.973,z+.165]);
  slab(group,m.enamel,[...windscreen,...inside.slice().reverse()],sill,sill-bottom);
  const pos:number[]=[],idx:number[]=[];
  for(let i=0;i<windscreen.length;i++) {
    const [x,z]=windscreen[i], [u,v]=rim[i], j=i*2;
    pos.push(x,sill,z,u,top,v);
    if(i>0)idx.push(j-2,j-1,j,j,j-1,j+1);
    if(detail)rod(group,m.frame,[x,sill,z],[u,top,v],.056,6);
  }
  const glass=new THREE.BufferGeometry();
  glass.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  glass.setIndex(idx);
  glass.computeVertexNormals();
  mesh(group,m.glass,glass);
  if(!detail)return;
  run(group,m.frame,windscreen,sill,.119,.12);
  run(group,m.frame,rim,top-.039,.086,.126);
  // Park the wipers against the edge mullions, clear of the captain's view.
  for(const x of [-2.415,.689,2.415]) {
    const z=-12.549+.122*Math.max(0,Math.abs(x)-.86);
    const end=x-Math.sign(x)*.238;
    rod(group,m.frame,[x,top-.081,z-.215],[end,sill+.827,z-.125],.018,6);
    rod(group,m.frame,[end,sill+.19,z-.065],[end,top-.468,z-.208],.022,6);
    box(group,m.frame,[x,top-.103,z-.164],[.129,.102,.139]);
  }
}

function displays(kit:ShipKit,desk:THREE.Group,m:StarMaterials,display:THREE.Material) {
  const dial=kit.lamp(0x7ddec7,.77),amber=kit.lamp(0xefad38,.95);
  for(const x of [-1.53,-.505,.505,1.53]) {
    const screen=new THREE.Group();
    screen.position.set(x,bottom+1.094,-11.361);
    screen.rotation.x=-.33;
    desk.add(screen);
    box(screen,m.frame,[0,0,0],[.961,.454,.078]);
    box(screen,display,[0,0,.04],[.907,.4,.014]);
    for(let j=0;j<5;j++) {
      if(Math.abs(x)>1 || j===4) box(screen,j===1?amber:dial,[.304,.108-.056*j,.05],[.084+j%3*.043,.01,.008]);
      const u=x-.168+.084*j;
      box(desk,m.frame,[u,bottom+.975,-10.805],[.069,.029,.067]);
      box(desk,j===2?m.orange:m.steel,[u,bottom+.997,-10.805],[.051,.026,.052]);
      box(desk,j===2?amber:dial,[u,bottom+1.012,-10.811],[.027,.004,.009]);
    }
    if(Math.abs(x)<1) {
      // The port display carries a range sweep. The opposite dial indicates
      // rudder angle with a magnified arc, independent of the wheel ratio.
      repeater(kit,screen,x<0);
      const cx=-.091;
      for(const r of [.081,.149])ring(screen,dial,[cx,0,.053],r,.0028,[0,0,0],32);
      for(let j=0;j<24;j++) {
        const a=Math.PI*j/12;
        box(screen,j%6?dial:amber,[cx-.164*Math.sin(a),.164*Math.cos(a),.055],
          [.004,j%6?.011:.022,.006],[0,0,a]);
      }
      const needle=new THREE.Group();
      screen.add(needle);
      needle.position.set(cx,0,.06);
      rod(needle,x<0?dial:amber,[0,0,0],[0,.147,0],.004,6);
      if(x<0) {
        needle.rotation.z=-.538;
        scan(kit,needle);
        for(const [u,v] of [[.098,.052],[.078,.077],[-.016,.106],[-.073,-.093]])
          box(screen,amber,[cx+u,v,.055],[.017,.011,.007]);
      } else kit.motion(needle,'rudder',-2,[0,0,1]);
    } else {
      for(let j=0;j<7;j++) {
        const n=3+(j*3+(x<0?2:4))%7;
        for(let i=0;i<n;i++)box(screen,i>6?amber:dial,[-.344+.063*j,.031*i-.132,.05],[.034,.023,.008]);
      }
    }
  }
}

function helm(kit:ShipKit,m:StarMaterials) {
  const p=kit.part('star-helm','navigation','驾驶台与仪表','Helm and instruments',[0,8.3,-7]);
  const display=kit.paint(0x102632,.22,.28);
  const seat=kit.paint(0x354755,.61,.06);
  const y=bottom;
  box(p,m.frame,[0,y+.43,-11.06],[4.5,.86,.843]);
  box(p,m.steel,[0,y+.85,-11.054],[4.73,.087,1.09]);
  box(p,display,[0,y+.928,-10.761],[4.65,.078,.436],[.198,0,0]);
  displays(kit,p,m,display);
  const wheel=new THREE.Group();
  p.add(wheel);
  wheel.position.set(0,y+.969,-10.448);
  wheel.rotation.x=-.373;
  kit.motion(wheel,'rudder',-6,[0,0,1]);
  rod(wheel,m.steel,[0,0,-.205],[0,0,.046],.064,9);
  ring(wheel,m.walnut,[0,0,.028],.268,.022,[0,0,0],44);
  box(wheel,m.enamel,[0,.268,.031],[.023,.048,.047]);
  rod(wheel,m.frame,[0,0,.043],[0,0,.061],.054,18);
  ring(wheel,m.steel,[0,0,.063],.033,.004,[0,0,0],18);
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    rod(wheel,m.steel,[0,0,.018],[.26*Math.cos(a),.26*Math.sin(a),.029],.012,6);
  }
  const throttles=new THREE.Group();
  p.add(throttles);
  throttles.position.set(0,y+.988,-10.724);
  for(const dx of [.802,.916]) {
    box(p,m.frame,[dx,y+.971,-10.733],[.091,.068,.269]);
    rod(throttles,m.steel,[dx,0,0],[dx,.224,0],.019,6);
    ball(throttles,m.orange,[dx,.224,0],[.039,.056,.044],7);
  }
  kit.instrument(throttles,(_heading,_speed,_time,power)=>{throttles.rotation.x=-.51*power;});
  for(const x of [0,-2.86]) {
    rod(p,m.steel,[x,y,-9.647],[x,y+.571,-9.647],.073,9);
    rod(p,m.frame,[x,y,-9.647],[x,y+.043,-9.647],.308,10);
    box(p,seat,[x,y+.614,-9.647],[.625,.15,.566]);
    box(p,seat,[x,y+1.029,-9.378],[.583,.879,.141],[.135,0,0]);
    for(const s of [-1,1]) {
      box(p,m.steel,[x+s*.311,y+.787,-9.561],[.041,.319,.048]);
      box(p,seat,[x+s*.311,y+.952,-9.604],[.081,.091,.397]);
    }
  }
}

export function wheelhouse(kit:ShipKit,m:StarMaterials) {
  const p=kit.part('star-wheelhouse','navigation','驾驶室与观景室','Wheelhouse and lounge',[0,8.3,-2]);
  const forward=kit.detail ? {...m,glass:kit.windshield} : m;
  windshield(p,forward,kit.detail);
  for(const s of [-1,1]) {
    const x=s*5.81;
    pane(p,forward,[[x,-9.7],[x,-4.95]],bottom,top);
    pane(p,m,[[x,-4.95],[x,8.3]],bottom,top);
    if(!kit.detail) {
      for(let k=0;k<6;k++)box(p,m.frame,[x,bottom+1.41,-9.7+3.6*k],[.121,2.82,.109]);
      pane(p,m,[[0,8.3],[x,8.3]],bottom,top);
      continue;
    }
    for(let i=0;i<=9;i++) {
      const z=i<=2 ? -9.7+i*2.375 : -4.95+(i-2)*13.25/7;
      box(p,m.frame,[x,bottom+1.41,z],[.096,2.82,.091]);
      box(p,m.steel,[x+s*.051,bottom+1.41,z],[.013,2.82,.026]);
    }
    for(const y of [bottom+.068,top-.068])box(p,m.frame,[x,y,-.7],[.145,.136,18.06]);
    box(p,m.enamel,[x,bottom+.339,-7.325],[.162,.678,4.75]);
    pane(p,m,[[s,8.3],[s*5.81,8.3]],bottom,top);
    for(const u of [2.5,4.26,5.81])box(p,m.frame,[s*u,bottom+1.41,8.3],[.094,2.82,.116]);
    box(p,m.steel,[s*5.429,top-.063,-.7],[.051,.113,17.96]);
  }
  if(!kit.detail)return;
  slidingEntry(kit,p,m,0,bottom,8.3,0);
  // A service door connects the wheelhouse and the aft passenger lounge.
  box(p,m.enamel,[-1.005,bottom+1.41,-4.95],[9.61,2.82,.104]);
  box(p,m.enamel,[5.305,bottom+1.41,-4.95],[1.01,2.82,.104]);
  box(p,m.enamel,[4.3,bottom+2.536,-4.95],[1,.568,.104]);
  const door=new THREE.Group();
  door.position.set(4.8,bottom,-4.95);
  p.add(door);
  if(!kit.ride)kit.motion(door,'open',-1.49,[0,1,0]);
  for(const x of [-.932,-.068])box(door,m.frame,[x,1.123,0],[.126,2.246,.067]);
  box(door,m.enamel,[-.5,.431,0],[.741,.862,.061]);
  pane(door,m,[[-.872,0],[-.128,0]],.862,2.073);
  box(door,m.frame,[-.5,2.16,0],[.741,.176,.067]);
  box(door,m.steel,[-.854,1.07,.066],[.195,.042,.079]);
  helm(kit,m);
}
