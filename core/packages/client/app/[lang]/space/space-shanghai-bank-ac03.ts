import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import {
  between, block, front, length, onFace, panel, removeCollinearCaps, type Face, type Point,
} from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Unnamed north-west building within the Yaohua pumping station boundary.
// https://www.openstreetmap.org/way/655980431
// https://www.openstreetmap.org/way/865188848
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214317/439038
// https://mt1.google.com/vt/lyrs=s&x=439038&y=214317&z=19
// East Bank Greenway panorama, 21 August 2020, west wall from north to south:
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821110839951Q3&pos=1_3&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821110839951Q3&pos=1_4&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821110839951Q3&pos=1_5&z=4
// Five windows below a high expanse of render, offset steel bars and two
// projecting courses are visible. Height, roof fittings, yard elevations
// and light distribution are estimates. No building function is assigned.
const way = 865188848;
const pair = [-1,1] as const;
type Mat = THREE.Material;
type Cut = [x: number, width: number, bottom: number, head: number, type: 'dark' | 'lit' | 'vent' | 'door'];

export const bankAC03: ShanghaiSite = {
  key: 'bankAC03', ways: [way],
  build(lots, material) {
    const footprint = lots.get('way/' + way)!.points;
    const { g, finish, outline, group } = block('Yaohua north greenway range', between(footprint[0],footprint[2],.5), lots, material);
    g.group.position.y = -1.002;
    const ring = outline(way);
    const [a,b,c,d] = ring;
    const run = length(d,a), span = length(a,b);
    if (ring.length !== 4 || Math.abs(run-21.31)>.12 || Math.abs(span-9.24)>.12)
      throw Error('Review the Yaohua north range and greenway alignment');
    const plaster = heritageFinish(finish('warm grey rendering', 0xd1c9b9,.026,.833,.063),'trim');
    const cap = heritageFinish(finish('projecting cornice', 0xece4d5,.057,.694,.082),'trim');
    const plinth = heritageFinish(finish('granite plinth', 0x848984,.041,.758,.048),'granite');
    const roof = finish('zinc roofing', 0x596871,.266,.592,.037);
    const dark = finish('recesses and vents', 0x232f36,.238,.476,.026);
    const steel = finish('painted steel frames', 0x78888d,.356,.481,.073);
    const zinc = finish('galvanised grille', 0xbbbbb0,.461,.375,.106);
    const glass = heritageFinish(finish('deep shaded glazing', 0x3b5461,.274,.211,.037),'window');
    const light = heritageFinish(finish('lit glazing', 0xb99869,.134,.328,.704),'window');
    const box = (f: Face, m: Mat, x: number, y: number, z: number, w: number, h: number, t: number) =>
      panel(g,f,[w,h,t],[x,y,z],m);
    // The wide and narrow facades use the same overhang in metres.
    const point = (i: number, over: number): Point => {
      const p=ring[i], u=ring[(i+3)%4], v=ring[(i+1)%4];
      const du=over/length(p,u), dv=over/length(p,v);
      return [p[0]+(p[0]-u[0])*du+(p[0]-v[0])*dv,p[1]+(p[1]-u[1])*du+(p[1]-v[1])*dv];
    };
    const slab = (m: Mat, bottom: number, h: number, over: number) =>
      g.extrude({ points: ring.map((_,i)=>point(i,over)) }, bottom,h,m);
    const rim = (m: Mat, bottom: number, h: number, over: number, depth: number) =>
      g.extrude({ points: ring.map((_,i)=>point(i,over)),
        holes: [ring.map((_,i)=>point(i,over-depth))] }, bottom,h,m);
    slab(plinth,-.103,.471,.047);
    slab(cap,.349,.118,.071);
    slab(roof,.453,.048,.016);
    slab(cap,5.754,.114,.075);
    slab(plaster,5.852,.156,.119);
    slab(cap,5.986,.089,.184);
    slab(plinth,6.057,.066,.141);
    slab(plaster,6.113,.31,.088);
    slab(cap,6.415,.102,.182);
    slab(roof,6.498,.061,.206);

    function aperture(f: Face, x: number, w: number, low: number, high: number, glow: boolean, river: boolean) {
      const cy=(low+high)/2, h=high-low, split=high-.684;
      box(f,glow?light:glass,x,cy,-.218,w+.026,h+.031,.064);
      // The uneven upper sashes, set 13 cm back, reflect the original
      // pairing of one narrow light with a broad two-pane light.
      for (let k=0;k<=3;k++) {
        const u=x+w*(k/3-.5);
        box(f,steel,u,cy,-.137,k===1 ? .086 : .064,h+.025,.128);
      }
      for (const y of [low,split,high]) box(f,steel,x,y,-.126,w+.055,.074,.149);
      box(f,steel,x,low+.529,-.139,w-.044,.041,.128);
      box(f,plinth,x,low-.042,-.059,w+.176,.113,.318);
      if (!river) {
        for (const k of [-1,0,1]) box(f,zinc,x+w*k/3,(low+split)/2,-.068,.025,split-low,.075);
        return;
      }
      // Two staggered combs of welded links sit in front of the sash,
      // inset from the face of the wall. Alternate the short crossbars.
      const pitch = (w-.076)/12;
      for (let k=0;k<=12;k++) {
        const u=x+pitch*(k-6);
        box(f,zinc,u,cy,-.042,.022,h-.018,.038);
        if (k===12) continue;
        for (const y of [split+(k%2 ? .426 : .19), low+(k%2 ? .868 : 1.204)])
          box(f,zinc,u+pitch/2,y,-.026,pitch+.009,.022,.034);
      }
    }

    function shutter(f: Face, x: number, w: number, lo: number, hi: number) {
      const y=(hi+lo)/2;
      box(f,dark,x,y,-.198,w+.018,hi-lo+.021,.084);
      for (const s of pair) {
        box(f,steel,x+s*w/2,y,-.117,.078,hi-lo+.066,.212);
        box(f,steel,x,y+s*(hi-lo)/2,-.129,w+.047,.079,.178);
      }
      for (let i=0;i<12;i++) {
        const blade=new THREE.BoxGeometry(w-.052,.057,.135).rotateX(.47);
        onFace(g,f,blade.translate(x,lo+.092+i*(hi-lo-.181)/11,-.089),roof);
      }
      box(f,steel,x,y,-.032,.06,hi-lo-.047,.077);
    }

    function entrance(f: Face,x: number,w: number,lo: number,hi: number) {
      const top=hi-.52, h=top-lo, mid=(lo+top)/2;
      box(f,glass,x,(top+hi)/2,-.189,w+.064,hi-top+.018,.056);
      box(f,dark,x,mid,-.227,w+.048,h+.052,.066);
      for (const s of pair) {
        const u=x+s*w/4;
        box(f,steel,u,mid,-.141,w/2-.016,h-.016,.132);
        box(f,roof,x+s*w*.5,(hi+lo)/2,-.088,.101,hi-lo+.047,.213);
        box(f,zinc,u,(top+hi)/2,-.119,.046,hi-top,.126);
        for (const edge of pair) box(f,roof,u+edge*(w/4-.096),mid,-.076,.046,h-.138,.059);
        for (const y of [lo+.095,lo+.861,top-.105]) box(f,roof,u,y,-.067,w/2-.168,.065,.065);
        box(f,dark,x+s*.109,1.517,-.052,.091,.384,.089);
        box(f,zinc,x+s*.109,1.521,-.002,.042,.269,.077);
        box(f,steel,x+s*(w/2-.197),hi+.219,.339,.057,.127,.81);
        g.beam(f(x+s*(w/2-.197),hi-.039,-.029),f(x+s*(w/2-.197),hi+.209,.672),.047,roof);
      }
      for (const y of [top,hi]) box(f,roof,x,y,-.09,w+.062,.086,.181);
      box(f,plinth,x,lo-.108,.171,w+.391,.239,.896);
      box(f,plinth,x,lo-.411,.409,w+.52,.385,1.316);
      for (let j=0;j<3;j++) {
        box(f,dark,x,lo+.012,.489+.041*j,w+.279,.016,.019);
        box(f,dark,x,lo-.217,.931+.041*j,w+.434,.014,.019);
      }
      for (const side of pair) {
        for (const y of [lo+.284,top-.32])
          box(f,zinc,x+side*(w/2-.067),y,-.008,.116,.187,.106);
      }
      box(f,roof,x,hi+.308,.396,w+.669,.124,.934);
      box(f,zinc,x,hi+.324,.856,w+.686,.083,.096);
      box(f,light,x,hi+.227,.464,.851,.067,.151);
    }

    function elevation(i: number,cuts: Cut[]) {
      const p=ring[i], q=ring[(i+1)%4], f=front(p,q), end=length(p,q)/2;
      const skin = new THREE.Shape();
      // Stagger the hidden ends within the solid sill and cornice. This
      // avoids matching coplanar caps where perpendicular walls meet.
      const lower=i%2 ? .482 : .469, upper=i%2 ? 5.784 : 5.799;
      skin.moveTo(-end,lower);skin.lineTo(end,lower);
      skin.lineTo(end,upper);skin.lineTo(-end,upper);skin.closePath();
      for (const [x,w,lo,hi,type] of cuts) {
        const hole=new THREE.Path();
        hole.moveTo(x-w/2,lo);hole.lineTo(x-w/2,hi);hole.lineTo(x+w/2,hi);
        hole.lineTo(x+w/2,lo);hole.closePath();
        skin.holes.push(hole);
        if (type==='door') entrance(f,x,w,lo,hi);
        else if (type==='vent') shutter(f,x,w,lo,hi);
        else aperture(f,x,w,lo,hi,type==='lit',i===3);
      }
      const shell=new THREE.ExtrudeGeometry(skin,{depth:.287,bevelEnabled:false}).translate(0,0,-.287);
      removeCollinearCaps(shell);
      onFace(g,f,shell,plaster);
      if (i===1 || i===3) {
        for (const s of pair) {
          const x=s*(end-.304);
          box(f,zinc,x,2.941,.091,.109,5.56,.12);
          g.beam(f(x,5.689,.097),f(x,6.198,.277),.117,zinc);
          box(f,zinc,x,6.29,.266,.111,.331,.14);
          box(f,steel,x,6.447,.213,.196,.137,.251);
          for (const y of [.681,2.983,5.509]) {
            box(f,roof,x,y,.055,.189,.066,.182);
            box(f,steel,x,y+.014,.105,.129,.062,.143);
          }
        }
      }
    }

    const west: Cut[] = [];
    for (let i=0;i<5;i++) west.push([(i-2)*run/5,2.044,1.26,3.801,i===1?'lit':'dark']);
    elevation(3,west);
    elevation(0,[[-2.046,1.759,1.275,3.802,'dark'],[2.106,1.752,1.275,3.802,'dark']]);
    elevation(1,[[-8.126,1.651,2.234,3.815,'vent'],[-4.162,2.07,1.26,3.801,'dark'],
      [0,2.543,.535,3.678,'door'],[4.162,2.07,1.26,3.801,'lit'],[8.126,1.651,2.234,3.815,'vent']]);
    elevation(2,[[-2.26,1.83,1.26,3.801,'lit'],[1.86,2.371,.535,3.661,'door']]);

    // Folded roof behind a low perimeter kerb. A thin line above its edge
    // is visible in the panorama, supported at regular intervals.
    const east=front(b,c);
    for(let j=0;j<19;j++) {
      const x=(j-9)*(run-.91)/18;
      box(east,steel,x,6.555,-span/2,.043,.057,span-.449);
    }
    rim(plinth,6.537,.108,.047,.204);
    rim(roof,6.6315,.037,.0755,.237);
    rim(dark,6.7285,.021,-.045,.024);
    for (let i=0;i<4;i++) {
      const f=front(ring[i],ring[(i+1)%4]), w=length(ring[i],ring[(i+1)%4]);
      const n=i%2?10:4;
      for(let k=0;k<n;k++)
        box(f,steel,(k+.5-n/2)*(w-.076)/n,6.69,-.067,.031,.113,.051);
    }
    // Low service cowls, away from the visible river edge.
    for (const x of [-5.101,4.297]) {
      box(east,plinth,x,6.627,-2.563,1.284,.176,1.199);
      box(east,dark,x,6.849,-2.563,1.072,.339,.953);
      for(let k=0;k<3;k++) box(east,steel,x,6.761+.091*k,-2.563,1.165,.042,1.065);
      box(east,roof,x,7.035,-2.563,1.268,.096,1.158);
    }
    return group();
  },
};
