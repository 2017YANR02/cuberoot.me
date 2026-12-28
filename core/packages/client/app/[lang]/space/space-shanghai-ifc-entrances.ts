import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import { front, length, localFace, onFace, panel, scaled, wall, wordmark, type Face, type Plan } from './space-shanghai-block';
import { apron } from './space-shanghai-plaza';
import labels from './space-shanghai-inscriptions.json';

type EntryKit=Record<'steel'|'metal'|'shadow'|'clear'|'lobby'|'lamps'|'ivory'|'bronze'|'warm'|'ink'|
  'pavement'|'hedge',THREE.Material>;

// Two IFC drop-off and west lobby. The soffit follows the six-bay door
// grid and original canopy envelope. Fold depths and joints are estimates.
function portalSoffit(g:CityGeometry,face:Face,width:number,kit:EntryKit) {
  const {bronze,shadow,steel,warm}=kit;
  const bays=Math.round(width/1.342),pitch=(width-.14)/bays;
  panel(g,face,[width-.074,.044,3.88],[0,3.637,.45],shadow);
  // Fold the returns up to the dark carrier. Leave the two long slots
  // behind the lower lips, instead of illuminating the entire soffit.
  for(const [back,front] of [[-1.465,.724],[.846,2.156],[2.263,2.387]]){
    for(let i=0;i<bays;i++){
      const tray=new THREE.CylinderGeometry(1,.955,.035,4)
        .rotateY(Math.PI/4).scale((pitch-.019)/Math.SQRT2,1,(front-back)/Math.SQRT2)
        .translate((i+.5-bays/2)*pitch,3.606,(back+front)/2);
      onFace(g,face,tray,bronze);
    }
  }
  for(const d of [.785,2.21])panel(g,face,[width-.212,.018,.066],[0,3.611,d],warm);
  panel(g,face,[width-.067,.076,.058],[0,3.622,2.409],steel);
  panel(g,face,[width+.012,.086,.045],[0,4.247,2.456],shadow);
  panel(g,face,[width+.026,.043,.107],[0,4.319,2.458],steel);
}

// The south tower has a fixed glazed vestibule. The north tower's open
// bypass lanes and door leaves belong to the separate walkable lobby.
function southVestibule(g:CityGeometry,face:Face,kit:EntryKit) {
  const {clear,shadow,steel,bronze,warm}=kit;
  const pitch=1.342,span=6*pitch;
  // Keep the sills level with the stone apron. The metal shoes and gaskets
  // share the same six openings as the handle mounts and outer posts.
  panel(g,face,[span+.14,.044,.48],[0,.101,.428],steel);
  panel(g,face,[span+.16,.343,.324],[0,3.414,.402],bronze);
  panel(g,face,[span+.11,.055,.057],[0,3.293,.575],shadow);
  for(let i=0;i<6;i++){
    const u=(i-2.5)*pitch;
    panel(g,face,[pitch-.125,3.034,.032],[u,1.709,.407],clear);
    panel(g,face,[pitch-.139,.128,.089],[u,.194,.413],steel);
    panel(g,face,[pitch-.139,.06,.08],[u,3.174,.422],steel);
    for(const side of [-1,1]){
      const x=u+side*(pitch/2-.078);
      panel(g,face,[.024,2.892,.052],[x,1.701,.407],shadow);
      for(const y of [.342,2.991])panel(g,face,[.09,.086,.064],[x,y,.453],steel);
    }
    // One recessed slot per leaf, set into the bright soffit.
    panel(g,face,[pitch-.026,.053,1.344],[u,3.573,1.267],bronze);
    panel(g,face,[.936,.014,.116],[u,3.543,1.062],shadow);
    panel(g,face,[.879,.009,.051],[u,3.534,1.062],warm);
  }
}

export function ifcLobby(g:CityGeometry,font:Font,north:boolean,ring:Plan,kit:EntryKit) {
  const {steel,metal,shadow,lobby,lamps,ivory,bronze,warm,pavement,hedge}=kit;
  const recessed=scaled(ring,.933);
  g.extrude({points:ring},9.265,.649,metal);
  g.extrude({points:recessed},-.453,.61,ivory);
  if (!north) wall(g,recessed.slice().reverse(),.15,9.284,lobby);
  else {
    // Two IFC's L-shaped ground lobby supplies the four clear elevations
    // and both vestibules. Keep the mall-facing panes at their old UVs.
    const loop = recessed.slice().reverse();
    for (let k = 0, u = 0; k < loop.length; k++) {
      const a = loop[k], b = loop[(k + 1) % loop.length];
      const edge = (loop.length - 2 - k + loop.length) % loop.length;
      if (edge < 3 || edge > 6) wall(g,[a,b],.15,9.284,lobby,undefined,false,u);
      u += length(a,b);
    }
  }
  const segment=(i:number)=>front(ring[(i+1)%ring.length],ring[i]);
  const main=north ? 6:3;
  for(let i=0;i<ring.length;i++){
    const next=(i+1)%ring.length;
    const width=length(recessed[i],recessed[next]),face=front(recessed[next],recessed[i]);
    const n=Math.round(width/1.51);
    panel(g,face,[width,.22,.535],[0,9.161,.361],bronze);
    for(let j=0;j<n;j++) {
      const u=width*(j/n-.5);
      panel(g,face,[.105,9.15,.188],[u,4.72,.101],steel);
      if(i===main || (!north && i===7)){
        panel(g,face,[.163,.16,.611],[u,9.199,.587],warm);
      }
    }
    for (const h of [3.81,6.48])panel(g,face,[width,.119,.241],[0,h,.139],metal);
    if(width<6||i===main)continue;
    panel(g,face,[.961,9.27,1.219],[width/2-.42,4.64,.47],steel);
    panel(g,face,[1.046,.658,1.286],[width/2-.42,.344,.47],shadow);
  }
  const entry=segment(main);
  const span=north?length(ring[6],ring[7]):length(ring[3],ring[4]);
  function portals(face:Face,width:number) {
    panel(g,face,[width,.691,3.983],[0,4.02,.458],bronze);
    panel(g,face,[width,.117,3.994],[0,3.71,.45],steel);
    if(north)portalSoffit(g,face,width,kit);
    else {
      panel(g,face,[width,.079,3.85],[0,3.63,.462],warm);
      southVestibule(g,face,kit);
    }
    for(let k=-3;k<=3;k++){
      const u=1.342*k;
      panel(g,face,[.139,3.61,.198],[u,1.889,.42],steel);
      if(Math.abs(k)===3)continue;
      // Return the pulls to the stiles. The bypass lanes on either side
      // of the revolving doors stay clear through the full opening.
      for(const y of [1.138,1.924])g.beam(face(u+.038,y,.466),face(u+.125,y,.633),.037,steel);
      g.beam(face(u+.125,1.037,.633),face(u+.125,2.025,.633),.052,bronze,.052,true);
    }
    for(const j of [-1,1]){
      panel(g,face,[4.35,.064,.153],[j*2.045,3.214,.536],lamps);
      panel(g,face,[.061,3.19,.091],[j*3.394,1.696,.487],bronze);
    }
  }
  apron(g,entry,pavement,-span*.55,span*.55,-2.123,10.23,.072,6.7,3.5,4);
  portals(entry,16.2);
  for(const s of [-1,1]){
    const u=s*Math.min(span*.309,8.34);
    panel(g,entry,[1.824,9.295,1.792],[u,4.698,-.089],ivory);
    panel(g,entry,[1.963,.506,1.946],[u,.318,-.095],shadow);
    panel(g,entry,[1.66,.443,1.619],[u,9.034,-.062],bronze);
    onFace(g,entry,new THREE.CylinderGeometry(1.114,.579,1.264,4)
      .rotateY(Math.PI/4).translate(u,9.712,.274),steel);
    for(const d of [3.01,5.011,7.011]){
      panel(g,entry,[.256,.639,.256],[u,.398,d],metal);
      panel(g,entry,[.261,.048,.26],[u,.693,d],lamps);
    }
    panel(g,entry,[4.751,.396,1.627],[s*(span*.511+2.91),.191,4.21],ivory);
    panel(g,entry,[4.54,.51,1.449],[s*(span*.511+2.91),.589,4.21],hedge);
  }
  if(!north)ritzEntrance(g,font,segment(7),segment(5),kit);
  else {
    const east=segment(3);
    portals(east,13.821);
    apron(g,east,pavement,-12.1,12.1,-2.4,8.16,.094,6.13,2.97);
    panel(g,east,[14.1,.31,6.4],[0,6.813,1.583],metal);
    for(const u of [-6.81,-3.41,0,3.41,6.81]){
      g.beam(east(u,9.213,-.163),east(u,6.941,4.265),.078,steel,.078,true);
      panel(g,east,[.076,.086,5.674],[u,6.633,1.921],warm);
    }
  }
}

function ritzEntrance(g:CityGeometry,font:Font,face:Face,west:Face,kit:EntryKit) {
  const {steel,metal,shadow,clear,lamps,ivory,bronze,warm,ink,pavement,hedge}=kit;
  // Paired entrances. A deep freestanding glass roof projects over the
  // car loop to the south, the narrower west marquee is cable-supported.
  apron(g,face,pavement,-15,16.71,-3,13.41,.069,4.98,3.76,4.72);
  panel(g,face,[21.6,.103,13.486],[1.73,8.049,5.329],clear);
  for(let i=0;i<=8;i++){
    const u=1.73+(i-4)*2.661;
    panel(g,face,[.132,.217,13.452],[u,7.903,5.337],metal);
    for(let j=0;j<4;j++){
      panel(g,face,[.131,.047,.823],[u,7.783,1.785+j*3.147],warm);
    }
  }
  for(let j=0;j<=6;j++){
    const d=-1.32+j*2.221;
    panel(g,face,[21.5,.16,.108],[1.73,7.94,d],steel);
    if(j===1||j===5) for(const u of [-8.071,-1.252,5.308,11.953]){
      panel(g,face,[.269,7.814,.298],[u,3.965,d],steel);
      panel(g,face,[.645,.653,.656],[u,.401,d],shadow);
    }
  }
  for(const u of [-8.151,7.132]){
    panel(g,face,[1.814,8.969,2.137],[u,4.653,-.697],ivory);
    for(let j=0;j<8;j++)panel(g,face,[1.834,.038,.089],[u,.782+j*1.048,.374],bronze);
  }
  for(const s of [-1,1]){
    panel(g,face,[4.322,.401,2.716],[s*4.9,.236,2.49],metal);
    panel(g,face,[4.123,.513,2.531],[s*4.9,.669,2.49],hedge);
    g.add(new THREE.CylinderGeometry(.189,.381,.526,6),bronze,face(s*2.59,.328,2.64));
    for(let j=0;j<4;j++)panel(g,face,[.115,4.233,.174],[s*(.714+j*1.386),2.28,-1.06],bronze);
    panel(g,face,[.41,.719,.41],[s*4.14,.42,9.21],lamps);
  }
  // A rectangular limestone wayfinding slab slightly turned to the drive.
  const [x,,z]=face(-11.91,0,10.66);
  const plaque=localFace(x,z,-.094);
  panel(g,plaque,[4.99,.49,2.182],[0,.21,0],hedge);
  panel(g,plaque,[3.123,2.261,.556],[0,1.26,0],ivory);
  panel(g,plaque,[3.29,2.27,.419],[.055,1.26,-.329],shadow);
  wordmark(g,plaque,font,labels.ritz,[0,1.167,.291],2.761,.227,ink,{depth:.041,spacing:.047});
  wordmark(g,plaque,font,labels.ritzPlace,[0,.844,.292],1.283,.121,ink,{depth:.038,spacing:.05});
  panel(g,plaque,[.392,.086,.058],[0,1.522,.319],ink);
  for(let j=-2;j<=2;j++){
    const h=.274-.046*(j%2)**2;
    panel(g,plaque,[.057,h,.054],[j*.085,1.549+h/2,.317],ink);
    g.add(new THREE.SphereGeometry(.042,8,5),ink,plaque(j*.085,1.557+h,.317));
  }
  apron(g,west,pavement,-14.41,14.55,-2.15,9.48,.061,6.25,2.2,5);
  panel(g,west,[20.25,.321,7.933],[0,5.937,2.885],metal);
  for(const u of [-9.94,-6.61,-3.33,0,3.33,6.61,9.94]){
    g.beam(west(u,9.361,.334),west(u,6.112,6.137),.096,steel,.096,true);
    panel(g,west,[.121,.105,7.43],[u,5.729,2.958],warm);
  }
}
