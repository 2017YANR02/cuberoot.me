import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { baiseRail, baiseTaxiMarking, baiseTaxiSign } from './space-shanghai-huabin-baise-north';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import {
  parkAnchor, parkBin, parkCrossing, parkEdges, parkPavement, parkRails, parkRestriction, parkSite,
  parkTaxi, parkTrees, parkTreeV, parkUtility, parkWalls, platforms, platformV, transitBoard, wallV,
} from './space-shanghai-huabin-yuannan-park-plan';
import { yuannanShelter } from './space-shanghai-huabin-yuannan-towers';
import { yuannanAt, yuannanBearing } from './space-shanghai-huabin-yuannan-towers-plan';
import { schoolZone, yuannanCrossingSign } from './space-shanghai-huabin-yuannan-walk';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';

type Site = ReturnType<typeof block>;
const local = ([x,z]: Point): Point => [x-parkAnchor[0],z-parkAnchor[1]];
const frame = (u:number,v:number) => localFace(...local(yuannanAt([u,v])),yuannanBearing);
function palette({g,finish}:Site) {
  const coat = (role:string,color:number,metal=.091,rough=.738) =>
    new Members(g,finish(role,color,metal,rough,.04));
  return {
    grey:coat('Stone piers',0xa1a09b), dark:coat('Slate',0x6d6861),
    cream:coat('Enamel',0xeee9dd), amber:coat('Taxi bay',0xe7bb43),
    gold:coat('Ochre wall',0xd0a349), plum:coat('Red columns',0x994b3a),
    granite:coat('Garden wall',0x8c8376), steel:coat('Railings',0x7e8584,.38,.42),
    iron:coat('Metalwork',0x383b39,.33,.489), aluminium:coat('Trim',0xb7baba,.51,.38),
    sage:coat('Graphics',0x7db48a), info:coat('Bus stop',0x235856,.26,.44),
    signRed:coat('Red enamel',0xb33931), blue:coat('Traffic signs',0x265c94),
    leaf:coat('Low hedge',0x4e692f),
  };
}
type Finish = ReturnType<typeof palette>;

// Pale masonry piers and slender iron bars to the west. The ochre
// panels with brick-red surrounds start east of the older fence.
function boundary(m:Finish,plants:ReturnType<typeof neighboringTrees>['plants']) {
  for (const [i,[a,b,count]] of parkWalls.entries()) {
    const slope = (wallV(b)-wallV(a))/(b-a);
    const bay = Math.hypot(b-a,wallV(b)-wallV(a))/count;
    const f = shift(frame(a,wallV(a)),0,0,Math.atan(slope));
    for(let j=0;j<count;j++) {
      const g=shift(f,(j+.5)*bay,0);
      box(g,m.granite,0,.22,.071,bay,.486,.468);
      box(g,m.dark,0,.423,.532,bay,.193,.482);
      box(g,m.grey,0,.236,.758,bay,.396,.081);
      box(g,m.leaf,0,.407,.514,bay-.016,.219,.427);
      const tufts=Math.ceil(bay/1.25);
      for(let k=0;k<tufts;k++) {
        const [x,,z]=g(((k+.5)/tufts-.5)*bay,0,.538);
        const h=.463+((k*19+j*9)%13)*.011;
        plants.tuft(k%5?leaf.privet:leaf.spiraea,x,.418,z,1.521,h);
      }
      if(!i) {
        box(g,m.grey,-bay*.5,1.337,0,.362,2.633,.371);
        box(g,m.granite,-bay*.5,2.684,0,.421,.117,.438);
        for(const y of [.613,2.271,2.476])box(g,m.iron,0,y,0,bay,.077,.089);
        for(let k=1;k<19;k++) {
          const x=bay*(k/19-.5);
          m.iron.strut(g(x,.456),g(x,2.556),.063,3);
        }
        for(let k=0;k<8;k++)sheet(m.granite,g,.583+k*.248,.613+k*.248,-bay*.5-.177,-bay*.5+.177,.196);
      } else {
        const panel=-bay*.5+1.053;
        box(g,m.gold,panel,1.513,0,2.128,2.172,.269);
        for(const x of [panel-.964,panel+.964])
          box(g,m.plum,x,1.469,0,.196,2.338,.325);
        box(g,m.gold,0,2.513,0,bay,.144,.178);
        box(g,m.dark,0,2.636,0,bay,.116,.416);
        for(let k=1;k<=14;k++) {
          const x=panel+1.063+k*(bay-2.126)/15;
          box(g,m.gold,x,1.469,0,.151,2.068,.149);
        }
      }
    }
  }
}

function platform(site:Site,m:Finish,font:Font) {
  const posts=platforms.map(x=>-x).reverse();
  yuannanShelter(site,m,font,posts,u=>shift(frame(-u,platformV),0,0,Math.PI),
    shift(frame(...transitBoard),0,0,-Math.PI/2));
  baiseTaxiSign(site,{silver:m.steel,amber:m.amber,dark:m.iron,white:m.cream},
    font,local(yuannanAt(parkTaxi)),yuannanBearing);
  baiseTaxiMarking(site,{amber:m.amber,chalk:m.cream},font,
    local(yuannanAt([177.3,-2.691])),local(yuannanAt([182.11,-2.691])),1);
  const bin = frame(...parkBin);
  box(bin,m.steel,0,.548,0,.741,.87,.384);
  box(bin,m.iron,0,.914,.187,.676,.096,.062);
  for(const s of [-1,1])box(bin,s<0?m.sage:m.blue,.179*s,.72,.195,.199,.13,.016);
  const f=frame(...parkUtility);
  box(f,m.aluminium,0,.73,0,.798,1.158,.441);
  box(f,m.grey,0,1.328,0,.848,.081,.49);
  for(let i=0;i<9;i++)sheet(m.steel,f,.533+i*.057,.563+i*.057,-.298,.298,.234);
}

function treesAndRails(m:Finish) {
  for(const [a,b] of parkRails)
    baiseRail({silver:m.steel},local(yuannanAt([a,-4.159])),local(yuannanAt([b,-4.159])));
  for(const u of parkTrees) {
    const f=frame(u,parkTreeV);
    box(f,m.dark,0,.121,0,.863,.078,.897);
    for(const side of [-1,1]) {
      box(f,m.grey,side*.511,.15,0,.112,.098,1.141);
      box(f,m.grey,0,.15,side*.511,.916,.098,.112);
    }
  }
}

const park:ShanghaiSite={
  key:parkSite, ways:[], requires:[1203106017],
  build(lots,material,font) {
    const site=block(parkSite,parkAnchor,lots,material), m=palette(site);
    const trees=neighboringTrees(material,font,'Baise Road north trees');
    boundary(m,trees.plants);
    platform(site,m,font);
    schoolZone(site,{iron:m.iron,steel:m.steel,white:m.cream,red:m.signRed,yellow:m.amber},
      font,shift(frame(...parkRestriction),0,0,-Math.PI/2));
    treesAndRails(m);
    yuannanCrossingSign({steel:m.steel,iron:m.iron,blue:m.blue,white:m.cream},
      shift(frame(...parkCrossing),0,0,-Math.PI/2));
    for(const batch of Object.values(m))batch.flush();
    const flags=new Members(site.g,civicFinishes(site.finish)('fine-granite'));
    const at=([x,y,z]:Vec3):Vec3=>[x-parkAnchor[0],y+.65,z-parkAnchor[1]];
    for (const [a,b,c] of [...parkPavement,...parkEdges])flags.triangle(at(a),at(b),at(c));
    flags.flush();
    parkTrees.forEach((u,i)=>{
      const [x,z]=local(yuannanAt([u,parkTreeV]));
      const h=9.34+(i*13%19)*.161;
      trees.tree([x,.151,z],h,h*.399,5);
    });
    return site.group().add(...trees.finish());
  },
};
export const yuannanParkSites: ShanghaiSite[] = [park];
