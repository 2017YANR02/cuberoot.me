import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import {
  benchPads, deckY, hedgeY, seatY, terraceBeds, terraceDecks, terraceKey,
  terracePaving, terraceRails, terraceRailTop, terraceSteps, terraceY,
} from './space-shanghai-banks31-nanmatou-nanzhan-terrace-plan';
import { between, length, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const terrace:ShanghaiSite={
  key:terraceKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(-63.31,119.765),'Nanzhan upper terraces');
    const {point,line,slab}=parkEdge(p,nanzhanAxis);
    p.surface('flagstone','pavers',0xd2c3aa,.061,.733,.063);
    p.surface('deck-board','wood',0x9e4930,.04,.695,.056);
    p.surface('deck-worn','wood',0xa55230,.035,.653,.048);
    p.surface('short-grass','turf',0x61913c,.033,.944,.038);
    slab('flagstone',terracePaving,terraceY);
    for (const pad of benchPads) slab('flags',pad,seatY);
    const joint=(a:Point,b:Point,y:number,k='lip',w=.028)=>{
      const [a1,b1]=[point(...a),point(...b)];
      p.stick(k,a1,b1,y,.026,w);
    };
    for (const bed of terraceBeds) {
      slab('verge',bed,hedgeY);
      line('curb',bed,hedgeY-.067,.088,.154,true);
    }
    for (const {base,lawn,y} of terraceSteps) {
      slab('flags',base,y);
      slab('short-grass',lawn,y+.009);
      for (let i=1;i<8;i++) {
        const at=(a:number,b:number)=>between(base[a],base[b],i/8);
        joint(at(0,1),between(lawn[0],lawn[1],i/8),y-.008);
        joint(at(3,2),between(lawn[3],lawn[2],i/8),y-.008);
      }
      joint(base[2],base[3],y-.041,'lip',.053);
    }
    // The stone terrace between the two shaded ends is kept level for
    // wheelchairs. Leave a stone side path beside each grass flight.
    for (let j=0;j<=19;j++) {
      const u=-179.101+j*1.738;
      joint([u,114.24-.031*(u+179.101)],[u,127.822-.01*(u+179.101)],terraceY-.005);
    }

    for (const [i,{wood}] of terraceDecks.entries()) {
      slab('liner',wood,deckY-.046);
      const [a,b]=terraceRails[i],edge=stations(p,[point(...a),point(...b)]);
      const d=length(a,b),h=terraceRailTop-deckY;
      const boards=Math.round((d+.188)/.157),pitch=(d+.188)/boards;
      for (let j=0;j<boards;j++) {
        const u=(j+.5)*pitch-.094;
        edge.box(j%7?'deck-board':'deck-worn',u,-2.715,deckY-.03,pitch-.008,5.834,.06);
      }
      edge.box('zinc',d/2,0,terraceRailTop-.032,d,.074,.064);
      edge.box('zinc',d/2,0,deckY+.096,d,.052,.044);
      const bays=Math.ceil(d/2.706);
      for (let j=0;j<=bays;j++) {
        const u=j*d/bays;
        edge.box('zinc',u,0,deckY+h/2,.068,.069,h);
        edge.box('liner',u,0,deckY+.024,.132,.133,.061);
        if (j===bays) break;
        const count=Math.ceil(d/bays/.144);
        for (let k=1;k<count;k++) edge.box('zinc',u+d/bays*k/count,0,
          deckY+.514*h,.021,.022,h-.133);
      }
    }
    return p.finish();
  },
};
