import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry,MaterialFactory } from './space-shanghai-geometry';
import { block,corners,front,length,panel,planPoint,ribbon,wall,wordmark,type Face,type Lot,type Plan,type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import { mallMark } from './space-shanghai-ifc-signs';
import { entrance,foldedScreen,guardRail,segmentedFace,type Vestibule } from './space-shanghai-retail';
import { apron,pavedLot,paving } from './space-shanghai-plaza';
import { ifcGarden } from './space-shanghai-ifc-garden';
import { ifcDoorSkin, ifcDoors } from './space-shanghai-ifc-arcade-portals';
import labels from './space-shanghai-inscriptions.json';

const L2=6.75,L3=12.05,L4=17.2,L5=22.4;
type Finisher=ReturnType<typeof block>['finish'];
export type MallMaterials=Vestibule & Record<'metal'|'brass'|'glass'|'white'|'warm'|'grey'|'red'|'stone'|'paving',THREE.Material>;

export function retailFinishes(finish:Finisher):MallMaterials {
  return {
    steel:finish('stainless sections',0xadaeaa,.632,.24,.146),
    dark:finish('oxidised bronze',0x423627,.393,.452,.078),
    lamps:finish('channel letters',0xfff4db,.047,.321,1.304),
    clear:architecturalGlass(finish('clear glass',0x93b8ba,.413,.139,.001)),
    door:curtain(finish('bronze doors',0x624c38,.493,.182,.001),'foyer'),
    metal:finish('satin champagne',0xd1c7b4,.518,.362,.193),
    brass:finish('hairline brass',0xf2ba6e,.551,.333,.546),
    white:finish('porcelain enamel',0xedece3,.192,.411,.355),
    warm:finish('ceiling wash',0xffd19e,.057,.324,.758),
    glass:curtain(finish('shop wall',0x70929b,.391,.154,.001),'boutique'),
    grey:curtain(finish('slate glass',0x4c6370,.452,.149,.001),'shop'),
    red:finish('vermilion',0xe64219,.148,.367,.55),
    stone:finish('buff limestone',0xcac3b0,.039,.671,.162),
    paving:paving(finish),
  };
}

export function ifcMall(lots:Lot,material:MaterialFactory,font:Font) {
  const origin:Point=[-112,1687];
  const {g,outline,group,finish}=block('Shanghai ifc mall',origin,lots,material);
  const ring=outline(526005642);
  const kit=retailFinishes(finish);
  const {steel,clear,metal,white,stone,glass,grey,brass,warm}=kit;
  g.extrude({points:ring},-.322,.416,stone);
  // The four public levels are topped by a landscaped roof. Counting
  // the below-ground levels as extra floors blocks the two tower lobbies.
  g.extrude({points:ring},L5-.56,.56,stone);
  const shared=new Set([6,7,8,26,32,33,34]);
  for(let i=0;i<ring.length;i++){
    if(shared.has(i))continue;
    const a=ring[i],b=ring[(i+1)%ring.length];
    const w=length(a,b),face=front(a,b);
    const skin=(lo:number,hi:number,m:THREE.Material)=>wall(g,[a,b],lo,hi,m,undefined,false);
    const strake=(y:number,h:number,d:number,m:THREE.Material)=>panel(g,face,[w+.013,h,d],[0,y,.058],m);
    if(i<6){
      ifcDoorSkin(g,i,a,b,.08,L5-.471,glass);
      for(const y of [L2-.261,L3-.317,L4-.318,L5-.553])strake(y,.192,.214,steel);
      const n=Math.max(1,Math.round(w/3.02));
      for(let k=0;k<n;k++)panel(g,face,[.13,L5-.411,.239],[w*(k/n-.5),L5*.5-.135,.086],steel);
    }else if([11,21,24,25].includes(i)){
      skin(.077,5.22,glass);
      skin(5.22,L3,grey);
      const mesh=i===21?brass:i===11?steel:metal;
      foldedScreen(g,face,w,5.24,L3-.103,.63,.037,mesh,i===21?warm:white);
      skin(L3,L5-.343,grey);
      for(const y of [.185,5.249,L3-.122,L4-.183])strake(y,.199,.384,metal);
      const n=Math.round(w/2.12);
      for(let j=0;j<n;j++){
        const x=w*((j+(j%2))/n-.5),u=w*((j+1-j%2)/n-.5);
        g.beam(face(x,5.29,.264),face(u,L3-.134,.264),.087,i===21?warm:white,.069);
      }
    }else if(i>=13&&i<=23){
      ifcDoorSkin(g,i,a,b,.069,L5-.341,glass);
      for(const y of [L2-.209,L3-.183,L4-.209])strake(y,.213,.166,steel);
      const n=Math.max(1,Math.round(w/3.43));
      for(let j=0;j<n;j++){
        const x=w*((j+(j%2))/n-.5),t=w*((j+1-j%2)/n-.5);
        const tri=new THREE.Shape();
        tri.moveTo(x,L3-.086);tri.lineTo(t,L3-.086);tri.lineTo(x,L5-.439);tri.closePath();
        const geo=new THREE.ShapeGeometry(tri);
        const pos=geo.getAttribute('position');
        for(let k=0;k<pos.count;k++)pos.setXYZ(k,...face(pos.getX(k),pos.getY(k),.122));
        geo.computeVertexNormals();
        g.add(geo,[white,metal,steel][j%3]);
        g.beam(face(t,L3-.079,.2),face(x,L5-.421,.2),.156,white);
      }
    }else {
      skin(.071,L2-.09,grey);
      foldedScreen(g,face,w,L2-.175,L5-.219,1.341,-.026,metal,steel);
      for(const y of [L2,L3,L4])strake(y,.23,.24,steel);
    }
    strake(L5-.214,.447,.297,metal);
    guardRail(g,face,w,L5,clear,steel,-.34);
    if(i<9||w<4.42)continue;
    const d=i===22?5.52:i>=14&&i<=21?3.911:2.376;
    apron(g,face,kit.paving,-w/2-.015,w/2+.015,-.25,d,.036+(i%2)*.012,8);
    for(let j=2.21;j<w-1.07;j+=4.46){
      if(i===22&&Math.abs(j-w/2)<9.34)continue;
      panel(g,face,[.256,.61,.241],[j-w/2,.326,d-.354],steel);
      panel(g,face,[.258,.071,.249],[j-w/2,.555,d-.354],warm);
    }
  }
  const west=segmentedFace(ring.slice(0,7),3);
  frontDoors(g,west,font,kit);
  boutiques(g,ring,font,kit);
  ifcGarden(g,outline(164968677),origin,L5,kit,finish);
  return group();
}

function streetEntrance(g:CityGeometry,face:Face,key:keyof typeof ifcDoors,kit:MallMaterials) {
  const {sill,height,bay,pitch}=ifcDoors[key];
  const bays=6,depth=key==='west'?5.77:2.78;
  entrance(g,face,sill,bays*pitch,bays,height,depth,kit,undefined,bay);
  // Match the two steel rafters per door pair in entrance(). A tapered
  // glass web meets each rafter above the lintel. Use the local tangent
  // of each leaf so the west canopy fans out around the plaza.
  const head=sill+height;
  for(let j=0;j<bays*2;j++){
    const u=(j+.5-bays)*pitch/2;
    const inside=face(u,head+.068,.373),outside=face(u,head+.237,depth-.085);
    ribbon(g,[face(u,head+.342,.373),face(u,head+.342,depth-.085)],[inside,outside],kit.clear);
    g.beam(inside,outside,.039,kit.metal);
    g.beam(face(u,head+.041,.374),face(u,head+.346,.374),.061,kit.steel);
  }
  // Return the exposed edge section along both sides of the roof glass.
  for(const hand of [-1,1]){
    const u=hand*(bays/2+.61)*pitch;
    g.beam(face(u,head+.488,.076),face(u,head+.488,depth),.115,kit.steel,.206);
    g.beam(face(u,head+.384,.076),face(u,head+.384,depth),.051,kit.dark);
  }
}

function frontDoors(g:CityGeometry,face:Face,font:Font,kit:MallMaterials) {
  const {white,metal,warm,red}=kit;
  for(let i=0;i<4;i++){
    const start=21.5-10.3*i;
    const lo=i%2 ? .21:L5-.55,hi=i%2?L5-.55:.21;
    g.beam(face(start,lo,1.23),face(start-10.3,hi,1.23),.93,white,.91,true);
    g.beam(face(start,lo,1.717),face(start-10.3,hi,1.717),.066,warm);
    if(i%2)panel(g,face,[1.472,.579,1.38],[start,.304,1.238],metal);
  }
  streetEntrance(g,face,'west',kit);
  const paving:Plan=[];
  for(let i=0;i<=24;i++)paving.push(planPoint(face,i*2.21-23.19,-.18));
  for(let i=24;i>=0;i--)paving.push(planPoint(face,i*2.21-23.19,8.1));
  pavedLot(g,corners(paving),kit.paving,.096,face,7.2);
  mallMark(g,face,font,9.433,1.827,1.896,white,red);
}

function boutiques(g:CityGeometry,ring:Plan,font:Font,kit:MallMaterials) {
  const {lamps,dark,metal,warm,red}=kit;
  const side=(i:number)=>front(ring[i],ring[i+1]);
  const east=side(22);
  apron(g,east,kit.paving,-11.668,11.668,-.456,5.13,.086);
  streetEntrance(g,east,'east',kit);
  panel(g,east,[13.651,5.213,.235],[0,12.822,.33],dark);
  mallMark(g,east,font,13.674,.566,2.29,lamps,red);
  wordmark(g,east,font,labels.ifcText,[0,11.264,.504],10.311,.979,lamps,{weight:0,depth:.105});
  for(const [i,title,y,w,h,u] of [
    [21,labels.ifcBoutique,7.65,8.2,1.72,-9.2],
    [25,labels.ifcLeather,7.35,15.01,1.28,7.31],
    [11,labels.ifcItalian,8.07,8.4,1.36,0],
  ] as const){
    const f=side(i);
    panel(g,f,[w+1.565,h+.718,.193],[u,y,.369],i===25?metal:dark);
    wordmark(g,f,font,title,[u,y,.512],w,h,i===25?dark:lamps,
      {slant:i===21 ? .268:0,depth:.121,weight:.008,spacing:i===21 ? .006:.057});
  }
  // The two L2 doors meet the existing 9 m public walkways at world Y 6.1.
  for(const i of [14,19]){
    const line=ring.slice(i-1,i+4);
    const face=segmentedFace(line,2);
    entrance(g,face,L2,9.16,4,3.659,2.92,kit,metal);
    panel(g,face,[9.47,.17,.303],[0,L2-.087,.219],warm);
  }
}
