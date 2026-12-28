import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { belt, block, front, length, localFace, panel, planPoint, ribbon, sides, wall,
  type Lot, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { hotelDatum, hotelSite } from './space-shanghai-river-wing';
import { loungePane, riverDoors, riverLobbyPlan } from './space-shanghai-shangri-lobby-plan';
import { hotelEntrances } from './space-shanghai-hotel-entrances';
import { ballroomLights } from './space-shanghai-hotel-materials';
import { masonry } from './space-shanghai-masonry';
import { plantMaterial, tree } from './space-shanghai-planting';
import { pavedLot, paving } from './space-shanghai-plaza';
import { airHandler } from './space-shanghai-roofs';
import { tennisCourt, wireNet } from './space-shanghai-tennis';

export function hotelPodium(lots: Lot, material: MaterialFactory, font: Font, roads: ShanghaiRoad[]) {
  const {g,finish,group,outline}=block('Shangri-La ballrooms',hotelDatum,lots,material);
  const glass=curtain(finish('lobby windows',0x5d747a,.33,.24,.001),'foyer');
  const curtainWall=curtain(finish('ballroom windows',0x567281,.39,.27,.001),'wave');
  const stone=ballroomLights(masonry(finish('pink stone',0xb89b85,.032,.76,.112)));
  const ivory=ballroomLights(masonry(finish('light granite',0xdac7aa,.053,.72,.098)));
  const fascia=finish('bronze metal',0x8d7153,.37,.4,.093);
  const bronze=finish('window rebates',0x423c34,.23,.5,.038);
  const steel=finish('brushed aluminium',0xcdd1c8,.49,.34,.079);
  const dark=finish('rails',0x2b3538,.21,.43,.04);
  const lamp=finish('lantern glass',0xffd69d,.12,.36,1.316);
  const gilt=finish('gold emblem',0xffc659,.29,.38,1.14);
  const gravel=finish('roof screed',0x79766c,.02,.86,.048);
  const ground=finish('beds',0x416135,.02,.84,.06);
  const bark=finish('cedar',0x574531,0,.87,.043);
  const leaves=plantMaterial(finish('foliage',0xffffff,0,.81,.014));
  const pavingStone=ballroomLights(paving(finish),true);
  const tarmac=finish('drop off',0x4b4a49,.02,.84,.043);
  const site=hotelSite;
  const pt=(u:number,v:number)=>planPoint(site,u,v);
  const turn=(u:number,v:number,a:number)=>localFace(...pt(u,v),a-26.6*Math.PI/180);
  const px=outline(964446762);
  const terraceH=11.07, lowerH=6.11, foyerH=15.52, ballroomH=19.58, extensionH=23.17;
  const stoneBox=(a:number,b:number,c:number,d:number)=>[pt(a,b),pt(c,b),pt(c,d),pt(a,d)];
  const approach=[[-29.4,-24.5],[132,-24.5],[177,-10],[174,39],[160.11,59.7],[81.3,58.9],
    [62.28,80.32],[-7.66,80.62],[-29.1,76.5]].map(([u,v])=>pt(u,v));
  pavedLot(g,approach,pavingStone,-.048,turn(57.1,34,0));
  // The original outline spans over way/964446755. Pull only the lobby
  // back for the drive. Cut the atrium only through the lower slab.
  const cut=[...px.slice(0,13),pt(riverDoors.u,65.97),pt(riverDoors.u,28.14),...px.slice(14)];
  g.extrude({points:cut},-.26,.526,ivory);
  g.extrude({points:px, holes:[riverLobbyPlan(px).hole]},lowerH-.62,.62,stone);
  g.extrude({points:px},terraceH-.57,.57,ivory);
  function windows(a:Point,b:Point,low:number,high:number,m:THREE.Material,n:number,post:THREE.Material=fascia, replacement?:'entrance'|'lounge') {
    const face=front(b,a), width=length(a,b);
    // The River Wing interior supplies the clear panes in these openings.
    if (!replacement) wall(g,[b,a],low,high,m,undefined,false);
    for(let i=0;i<=n;i++) {
      panel(g,face,[.114,high-low,.166],[width*(i/n-.5),(high+low)/2,.065],post);
    }
    for (const h of [low+.111,high-.15]) {
      if (replacement === 'entrance' && h < 1) {
        const { v, half } = riverDoors;
        for (const [lo, hi] of [[28.14, v-half], [v+half, 65.97]]) {
          panel(g,face,[hi-lo,.176,.249],[(28.14+65.97-lo-hi)*.5,h,.078],post);
        }
      } else panel(g,face,[width,.176,.249],[0,h,.078],post);
    }
    return face;
  }
  function stoneWall(a:Point,b:Point,low:number,high:number,m:THREE.Material=stone,depth=.52) {
    const face=front(b,a);
    panel(g,face,[length(a,b),high-low,depth],[0,(low+high)/2,-depth*.49],m);
    return face;
  }
  // The low drum stops at the third-floor garden. Keep the separate
  // stone piers, handrail and returns visible from Fucheng Road.
  for(let i=0;i<px.length;i++) {
    const a=px[i], b=px[(i+1)%px.length], w=length(a,b), arc=i>=1&&i<9;
    if (i>=15&&i!==19)continue;
    if ((i<12||i>14)&&!arc&&i!==19) {
      stoneWall(a,b,.248,terraceH-.56);
      continue;
    }
    const n=arc?2:Math.round(w/2.59);
    if(i<12||i>14) windows(a,b,.252,lowerH-.59,glass,n,fascia,loungePane(i)?'lounge':undefined);
    const face=windows(a,b,lowerH,terraceH-.54,curtainWall,n,arc?fascia:steel,loungePane(i)?'lounge':undefined);
    for(const h of [lowerH-.124,terraceH-.139])panel(g,face,[w+.051,.212,.499],[0,h,.085],ivory);
    if(arc) {
      const x=-w/2;
      g.add(new THREE.CylinderGeometry(.362,.49,terraceH-.159,12),ivory,face(x,terraceH/2,.132));
      g.add(new THREE.CylinderGeometry(.55,.52,.64,12),stone,face(x,.31,.132));
      g.add(new THREE.CylinderGeometry(.5,.52,.31,12),fascia,face(x,terraceH-.77,.132));
      panel(g,face,[w,.09,.16],[0,terraceH-.316,.361],lamp);
      const n=Math.round(w/1.2);
      for(let j=0;j<n;j++) {
        panel(g,face,[.076,1.13,.075],[w*(j/n-.5),terraceH+.562,-.063],dark);
      }
      for(const h of [.246,.471,1.078])panel(g,face,[w+.066,.067,.116],[0,terraceH+h,-.063],fascia);
    }
  }
  // The original hotel lobby, its recessed returns and the newer point-
  // fixed glazed hall share the entrance canopy at different depths.
  for (let i=12;i<=15;i++) {
    const a=cut[i], b=cut[i+1];
    windows(a,b,.26,lowerH-.62,glass,Math.round(length(a,b)/2.17),i===15?steel:fascia,i===13?'entrance':undefined);
  }
  // Fit the published 300 m² garden against the seven surveyed map
  // vertices. The high hall is behind it, leaving the deck open to sky.
  const terrace = [...px.slice(2,9),pt(-5.812,54.26),pt(-5.812,26.49)];
  g.extrude({points:terrace},terraceH-.06,.113,ivory);
  const lobby=[...px.slice(0,3),terrace[8],terrace[7],...px.slice(8,13),pt(16.65,66.04),pt(16.65,18.503)];
  g.extrude({points:lobby},foyerH-.54,.54,stone);
  for(let i=0;i<10;i++) {
    const a=lobby[i],b=lobby[i+1],w=length(a,b);
    if(i===3||i===9) {
      const face=windows(a,b,terraceH+.024,foyerH-.501,glass,Math.round(w/1.76));
      if(i===3)for(const u of [-8.7,0,8.7]) {
        panel(g,face,[3,.144,.58],[u,terraceH+3.06,.17],fascia);
        for (const s of [-1,1])panel(g,face,[.061,1.36,.119],[u+s*.19,terraceH+1.39,.296],steel);
      }
    }else stoneWall(a,b,terraceH,foyerH-.497);
    panel(g,front(b,a),[w,.318,.591],[0,foyerH+.103,.079],ivory);
  }
  for(const [u,v,w,d] of [[-10.37,29.2,1.12,3.42],[-15.13,36.65,1.7,3.13],
    [-15.22,43.08,1.7,3.13],[-11.2,50.54,1.12,3.42]]) {
    panel(g,site,[w,.61,d],[u,terraceH+.334,v],stone);
    panel(g,site,[w-.073,.187,d-.126],[u,terraceH+.699,v],ground);
    tree(g,site(u,terraceH+.762,v),2.51,.903,bark,leaves);
  }
  for(const v of [33.4,39.97,46.2]) {
    g.add(new THREE.CylinderGeometry(.67,.67,.098,20),ivory,site(-10.5,terraceH+.85,v));
    g.add(new THREE.CylinderGeometry(.085,.146,.756,8),bronze,site(-10.5,terraceH+.438,v));
    for(const sign of [-1,1]) {
      panel(g,site,[.592,.437,.594],[-10.5,terraceH+.284,v+sign*.91],fascia);
      panel(g,site,[.574,.42,.072],[-10.5,terraceH+.661,v+sign*1.192],fascia);
    }
  }
  // The 51 m ballroom and 58.6 m China Hall lie on perpendicular axes.
  const a=pt(16.65,66.04),b=pt(16.65,18.503),c=pt(48.93,13.65),d=pt(25.69,13.65);
  const old=[a,px[13],px[14],c,d,px[21],b];
  const next=[c,...px.slice(14,21),d];
  g.extrude({points:old},ballroomH-1.12,1.12,gravel);
  g.extrude({points:next},extensionH-1.23,1.23,gravel);
  for (const i of [0,1,6]) {
    const p=old[i],q=old[(i+1)%old.length],w=length(p,q);
    stoneWall(p,q,i===6?foyerH:terraceH,ballroomH-1.02);
    const face=front(q,p);
    panel(g,face,[w,.872,.54],[0,ballroomH-.332,.096],ivory);
    panel(g,face,[w,.108,.24],[0,ballroomH-.971,.12],bronze);
    if(i===6)continue;
    const n=Math.round(w/3.225);
    for(let j=0;j<n;j++){
      const u=w*((j+.5)/n-.5);
      panel(g,face,[.298,2.21,.317],[u,ballroomH-1.98,.119],ivory);
      panel(g,face,[.239,.093,.19],[u,ballroomH-3.075,.261],lamp);
    }
  }
  tennisCourt(g,turn(32.31,41.13,0),ballroomH,{
    net:wireNet(finish('fence mesh',0x263a38,.18,.57,.127)),posts:dark,
    white:finish('court lines',0xf1f6f2,0,.71,.78),
    green:finish('playing enclosure',0x356859,0,.84,.516),blue:finish('hard court',0x607ba9,.015,.82,.48),
    lamps:finish('court lamps',0xe8f4ff,.018,.38,2.16),bench:ivory,
  });
  for (const i of [0,1,5,6,7,8]) {
    const p=next[i],q=next[(i+1)%next.length],w=length(p,q);
    const face=front(q,p);
    if (i===1) {
      windows(p,q,terraceH,extensionH-1.17,curtainWall,48,steel);
      for(let j=0;j<16;j++) {
        const u=((j+.17)/16-.5)*w;
        panel(g,face,[.727,extensionH-.44,.83],[u,extensionH/2,.513],ivory);
        panel(g,face,[.076,extensionH-.33,.118],[u,extensionH/2,.947],fascia);
      }
      for(const y of [6.77,10.93,19.14,20.29,21.93])panel(g,face,[w,.314,.408],[0,y,.243],fascia);
    } else {
      stoneWall(p,q,[0,8].includes(i)?ballroomH-.28:terraceH,extensionH-1.11);
    }
    panel(g,face,[w,.319,.603],[0,extensionH+.144,.084],ivory);
  }
  for(const [ring,h] of [[old,ballroomH],[next,extensionH]] as const){
    belt(g,ring,h+.27,.59,.26,stone,-.23);
    belt(g,ring,h+.584,.099,.299,steel,-.226);
  }
  // Fifth-floor pool hall on top of the connecting wing. The hall and
  // sloping supports follow the hotel directory view. The 25 m pool sits
  // below five separate apertures, visible from the Grand Tower.
  const daylight=curtain(finish('pool glazing',0x76b4bc,.37,.26,.001),'atrium');
  const pool=finish('pool water',0x349aaa,.37,.135,.221);
  const rim=stoneBox(94.3,-.86,129.2,20.16);
  const sky=Array.from({length:5},(_,i)=>stoneBox(99.5+i*5.08,3.66,102.69+i*5.08,14.84));
  g.extrude({points:stoneBox(89.06,-4.18,132.4,25.28)},extensionH-.12,.206,ivory);
  g.extrude({points:stoneBox(99.25,4.17,124.25,14.23)},extensionH+.08,.128,pool);
  for(let i=0;i<4;i++)panel(g,site,[24.42,.026,.178],[111.75,extensionH+.24,6.2+i*2.01],dark);
  wall(g,rim,extensionH+.067,28.53,daylight);
  // The shallow overhang has raking exterior struts only on the court side.
  for(let i=0;i<7;i++){
    const u=94.62+5.71*i;
    g.beam(site(u,23.24,20.32),site(u,28.9,22.09),.26,steel,.34);
    panel(g,site,[.152,5.46,.243],[u,25.96,20.27],steel);
  }
  sides(rim,(a,b,_,w)=>{
    const face=front(a,b), cells=Math.round(w/1.81);
    for(let i=0;i<cells;i++)panel(g,face,[.084,5.285,.114],[w*(i/cells-.5),25.875,.037],steel);
    panel(g,face,[w,.175,.183],[0,27.62,.063],steel);
  });
  g.extrude({points:stoneBox(93.67,-1.46,129.83,22.25),holes:sky},28.48,.51,steel);
  for(const [i,light] of sky.entries()){
    // One transparent sheet per opening avoids layering two glass caps.
    const x=99.5+i*5.08;
    ribbon(g,[site(x,29.04,3.66),site(x+3.19,29.04,3.66)],
      [site(x,29.04,14.84),site(x+3.19,29.04,14.84)],daylight,(u,v)=>[u,v*11.18]);
    belt(g,light,29.07,.141,.161,steel);
    for(let j=1;j<=3;j++)panel(g,site,[3.19,.137,.076],[x+1.599,29.084,3.66+11.18*j/4],steel);
    for (const v of [3.42,15.1]) panel(g,site,[3.19,.104,.146],[x+1.6,28.41,v],lamp);
  }
  for(const [x,v,w,l] of [[79.3,-7.95,12.4,6.23],[79.3,4.23,12.4,6.23],[79.3,16.42,12.4,6.23],
    [95.7,23.7,7.04,1.27],[104.6,23.7,7.04,1.27],[113.5,23.7,7.04,1.27],[122.4,23.7,7.04,1.27]]){
    panel(g,site,[w,.441,l],[x,extensionH+.231,v],stone);
    panel(g,site,[w-.29,.146,l-.29],[x,extensionH+.511,v],ground);
    for(const dir of [-1,1])tree(g,site(x+dir*w*.253,extensionH+.57,v),l>3?2.91:1.76,l>3?1.09:.55,bark,leaves);
  }
  // Utility yard, pedestrian lane and louvred access enclosures, kept
  // back from the hotel windows and the 36 m fenced tennis enclosure.
  for(const u of [42,52,62]){
    airHandler(g,site,u,extensionH+.021,-8.95,8.22,2.55,6.15,steel,dark);
    panel(g,site,[3.18,.197,8.927],[u,extensionH+.126,2.52],ivory);
  }
  panel(g,site,[15.6,3.14,5.92],[56.67,extensionH+1.573,9.46],stone);
  panel(g,site,[16.11,.2,6.31],[56.67,extensionH+3.19,9.46],steel);
  for(let j=0;j<14;j++)panel(g,site,[14.74,.127,.163],[56.67,extensionH+.24+.202*j,12.47],dark);
  for (const u of [20.07,44.45]){
    panel(g,site,[3.9,.167,36.42],[u,ballroomH+.09,41.13],ground);
    for(let k=0;k<12;k++) panel(g,site,[1.12,.191,1.41],[u+.23,ballroomH+.101,24.2+k*3.02],ivory);
  }
  for (const v of [32.21,48.32]){
    panel(g,site,[7.6,.163,10.32],[7.64,foyerH+.098,v],ground);
    panel(g,site,[2.92,.16,9.86],[3.1,foyerH+.099,v],ivory);
  }
  // Three fluted piers at the triple-height eastern bays. Their capitals
  // line up with the low colonnade visible beneath the roof lights.
  const bays=front(old[2],old[1]);
  for (const u of [-9.77,0,10.41]) {
    panel(g,bays,[3.56,10.471,.774],[u,10.94,.33],stone);
    panel(g,bays,[.266,9.77,.114],[u,10.95,.758],ivory);
    for(const y of [6.17,15.714])panel(g,bays,[.76,.331,.391],[u,y,.84],lamp);
    for(const dir of [-1,1])panel(g,bays,[.143,10.51,.227],[u+dir*1.66,10.984,.687],ivory);
  }
  for (const u of [-14.75,-4.878,5.26,15.46]) {
    panel(g,bays,[5.09,5.046,.357],[u,13.273,.157],stone);
    for (let j=0;j<3;j++)panel(g,bays,[5.18,.142,.352],[u,11.616+1.239*j,.244],fascia);
    panel(g,bays,[5.11,.48,.424],[u,15.421,.177],bronze);
  }
  hotelEntrances(g,font,roads,turn,{stone,ivory,bronze,fascia,steel,dark,lamp,gilt,ground,
    bark,leaves,daylight,pavingStone,tarmac,pool});
  return group();
}
