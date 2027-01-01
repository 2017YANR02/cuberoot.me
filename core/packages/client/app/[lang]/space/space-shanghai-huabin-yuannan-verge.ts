import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import type { Span } from './space-shanghai-huabin-yuannan-lane-plan';
import { firstDistrict, type FirstDistrict } from './space-shanghai-huabin-yuannan-one';
import { yuannanShelter } from './space-shanghai-huabin-yuannan-towers';
import {
  access, gateColumns, gateRail, gateReturn, ironRails, lamps, northFence, parkGate, parkStop, southEastWall,
  platform, ticket, transitMarker, verges, wallRuns, type Verge,
} from './space-shanghai-huabin-yuannan-verge-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

function pavement({site}:FirstDistrict,{walk,paving,sides,road}:Verge) {
  const at=([x,y,z]:Vec3):Vec3=>[x-walk.anchor[0],y+.65,z-walk.anchor[1]];
  const stone=new Members(site.g,civicFinishes(site.finish)('fine-granite'));
  const asphalt=new Members(site.g,site.finish('Fine blacktop',0x414746,.025,.93,.014));
  for(const [a,b,c] of [...paving,...sides])stone.triangle(at(a),at(b),at(c));
  for(const [a,b,c] of road)asphalt.triangle(at(a),at(b),at(c));
  stone.flush();
  asphalt.flush();
}

function railings({face,m,f}:FirstDistrict,side:Verge) {
  for(const {plot,edge,start,end} of ironRails) {
    if(plot!==side)continue;
    const along=face(edge),w=edge.width;
    const cells=Math.max(1,Math.round(w/2.927)),d=w/cells;
    // The next run owns the post at a shared bend.
    for(let i=0;i<cells+(end?1:0);i++){
      const x=(i-cells/2)*d;
      const h=side.line[0].front===-.64&&start&&i===0?1.007:1.163;
      box(along,i%3===0?m.cream:m.steel,x,h/2,.021,.093,h,.091);
      box(along,m.cream,x,h,.021,.112,.043,.115);
      if(i===cells)continue;
      for(let j=0;j<5;j++){
        const y=h-.139-.158*j;
        const mid=along(x+d*.5,y-.142,.021);
        m.steel.strut(along(x,y,.021),mid,.033,3);
        m.steel.strut(mid,along(x+d,y,.021),.033,3);
      }
    }
  }
  for(const {plot,p} of lamps){
    if(plot!==side)continue;
    const light=shift(f,...p,side.sign===1?Math.PI:0);
    m.steel.strut(light(0,.158),light(0,6.973),.159,7);
    m.steel.strut(light(0,6.946),light(0,7.594,1.449),.092);
    m.steel.strut(light(0,7.594,1.449),light(0,7.774,2.621),.084);
    box(light,m.iron,0,7.788,2.818,.356,.115,.909);
    box(light,m.cream,0,7.714,2.779,.286,.045,.733);
    box(light,m.grey,0,.697,0,.263,1.231,.258);
  }
}

function treePits({site,m,trees,f}:FirstDistrict,{walk}:Verge) {
  const bed=new Members(site.g,site.finish('Tree pit',0x6a5943,.027,.844,.023));
  for(const [i,[u,v]] of walk.plants.entries()){
    const tree=shift(f,u,v,.032);
    const h=8.976+1.178*Math.sin(1.684*i);
    trees.tree(tree(0,.137,0),h,h*.389,7);
    box(tree,bed,0,.117,0,1.314,.122,1.076);
    for(const s of [-1,1]){
      box(tree,m.stone,s*.705,.191,0,.091,.101,1.19);
      box(tree,m.stone,0,.191,s*.582,1.318,.101,.088);
    }
  }
  bed.flush();
}

function residentialWall({face,m,trees}:FirstDistrict,side:Verge) {
  for(const {plot,edge,count}of wallRuns){
    if(plot!==side)continue;
    const run=shift(face(edge),0,0,Math.PI),pitch=edge.width/count;
    for(let i=0;i<count;i++){
      const p=shift(run,(i+.5-count/2)*pitch,0);
      const l=-pitch/2,r=pitch/2;
      box(p,m.grey,l,1.172,0,.349,2.459,.371);
      box(p,m.plum,l,1.203,.195,.117,2.261,.063);
      box(p,m.cream,l,2.438,0,.423,.096,.438);
      const narrow=edge===southEastWall&&i<2;
      box(p,m.granite,0,.342,narrow?0:.133,pitch,.491,narrow?.291:.576);
      box(p,m.steel,0,2.277,0,pitch,.074,.112);
      // Offset masonry ends and the exposed black iron trapezoid are
      // visible between trees on both sides of the existing shops.
      for(const x of [l+.39,l+1.213,l+2.136])
        m.iron.strut(p(x,.501),p(x,2.261),.05,3);
      for(const x of [l+.332,l+1.237]){
        m.iron.strut(p(x,.49),p(x+.88,1.431),.056,3);
        m.iron.strut(p(x+.88,1.431),p(x,2.267),.056,3);
        m.iron.strut(p(x,1.431),p(x+.88,2.267),.056,3);
        m.iron.strut(p(x,1.431),p(x+.88,.511),.056,3);
      }
      const a=l+.897,b=l+1.681;
      for(const d of [-.102,.116]) {
        const points=[p(a,.45,d),p(r,.45,d),p(r,2.25,d),p(b,2.25,d)];
        if(d<0)points.reverse();
        m.ochre.quad(points[0],points[1],points[2],points[3]);
      }
      m.plum.quad(p(a,.45,.131),p(b,2.261,.131),p(b,2.261,-.102),p(a,.45,-.102));
      m.plum.strut(p(a,.45,.128),p(b,2.261,.128),.095);
      box(p,m.plum,(b+r)/2,2.251,0,r-b,.089,.244);
      if(i%4===2){
        const x=(b+r)/2;
        box(p,m.cream,x,1.429,.144,r-b-.437,1.17,.06);
        sheet(m.sage,p,1.539,1.797,x-.839,x+.374,.194);
        for(let k=0;k<3;k++)sheet(m.granite,p,1.069+k*.121,1.129+k*.121,x-.836,x+.21*k+.247,.193);
      }
      if(narrow)continue;
      for(let k=0;k<5;k++){
        const [x,,z]=p(l+pitch*(k+.5)/5,.312,.311);
        trees.plants.bush(x,.368,z,.738,.553+.082*Math.cos(k+i),false);
      }
    }
    box(run,m.grey,edge.width/2,1.163,0,.317,2.396,.347);
  }
}

function fence({m,face,trees}:FirstDistrict,edge:Span,count:number,plants:boolean) {
  const run=face(edge),pitch=edge.width/count;
  for(let i=0;i<count;i++){
    const p=shift(run,(i+.5-count/2)*pitch,0),half=pitch/2;
    box(p,m.grey,-half,1.292,0,.317,2.617,.332);
    box(p,m.granite,-half,2.646,0,.369,.104,.391);
    box(p,m.granite,0,.276,0,pitch,.538,.283);
    for(const h of [.568,2.276,2.465])box(p,m.iron,0,h,0,pitch,.072,.082);
    const bars=Math.max(5,Math.floor(pitch/.268));
    for(let j=1;j<bars;j++){
      const x=pitch*(j/bars-.5);
      m.iron.strut(p(x,.462),p(x,2.563),.048,3);
    }
    if(!plants)continue;
    box(p,m.stone,0,.256,.337,pitch,.426,.437);
    box(p,m.sage,0,.442,.322,pitch,.183,.392);
    for(let k=0;k<4;k++){
      const [x,,z]=p((k-1.5)*pitch/4,.374,.289);
      trees.plants.bush(x,.421,z,.814,.468+.078*Math.cos(i+k),i%7===0);
    }
  }
}

function gate(scene:FirstDistrict,font:Font) {
  const {site,m,face}=scene;
  const f=face(ticket),w=ticket.width;
  box(f,m.beige,0,1.412,-2.856,w,3.219,5.711);
  box(f,m.stone,0,.382,-2.832,w+.116,.702,5.817);
  for(let i=0;i<3;i++){
    const u=(i-1)*w*.314;
    sheet(m.windows,f,1.149,2.463,u-.715,u+.715,.079,i,0,i+2,1);
    box(f,m.plum,u,1.056,.18,1.551,.094,.421);
    box(f,m.plum,u,2.497,.063,1.569,.078,.132);
    for(const s of [-1,1])box(f,m.plum,u+.714*s,1.792,.092,.069,1.346,.115);
    for(let j=0;j<9;j++)box(f,m.plum,u+.159*(j-4),2.737,.043,.077,.379,.121);
  }
  const roof=shift(f,0,-2.858),r=w/2+.241,base=2.992,top=4.075;
  for(const s of [-1,1]){
    const a=r*s,b=3.148*s;
    m.iron.quad(roof(-a,base,b),roof(a,base,b),roof(a,top),roof(-a,top),0,0,w,3.324);
    const n=Math.ceil(r*2/.201);
    for(let j=0;j<n;j++){
      const u=r*((2*j+1)/n-1);
      m.steel.strut(roof(u,base+.014,b),roof(u,top+.014),.064,4);
    }
    m.beige.triangle(roof(a,base,b),roof(a,base,-b),roof(a,top));
    m.steel.strut(roof(-a,base,b),roof(a,base,b),.129);
    m.steel.strut(roof(a,base,b),roof(a,top),.153);
  }
  m.steel.strut(roof(-r,top),roof(r,top),.167);
  const turn=face(access);
  box(turn,m.iron,0,3.396,.027,access.width,.307,2.326);
  box(turn,m.steel,0,3.622,.03,access.width+.325,.149,2.435);
  box(turn,m.granite,0,3.722,.037,access.width+.432,.087,2.544);
  for(const x of gateColumns) {
    box(turn,m.iron,x,1.684,0,.252,3.238,.272);
    box(turn,m.grey,x,.371,0,.316,.588,.311);
    for(const s of [-1,1])
      m.steel.strut(turn(x,2.581),turn(x,3.307,s*.971),.081);
  }
  box(turn,m.iron,0,2.875,1.001,2.526,.584,.176);
  printSign(site.g,turn,font,signs.baiseThirdGate,[0,2.874,1.142],1.117,.313,m.cream.material);
  box(f,m.iron,0,2.692,.041,4.167,.366,.152);
  printSign(site.g,f,font,signs.baiseBotanic,[0,2.708,.158],1.859,.261,m.cream.material);
  fence(scene,gateRail,4,false);
  fence(scene,gateReturn,1,false);
}

function shelter(scene:FirstDistrict,font:Font) {
  const f=scene.face(platform);
  yuannanShelter(scene.site,scene.m,font,[-platform.width/2,0,platform.width/2],
    x=>shift(f,-x,0,Math.PI),shift(scene.f,...transitMarker,-Math.PI/2),'百色路龙川北路');
  fence(scene,northFence,29,true);
}

function street(plot:Verge):ShanghaiSite {
  return {
    key:plot.walk.key,ways:[],requires:[1365674782,1365674800],
    build(lots,material,font) {
      const site=block(plot.walk.key,plot.walk.anchor,lots,material);
      const scene=firstDistrict(site,plot.walk,neighboringTrees(material,font,'Baise Road west'));
      pavement(scene,plot);
      railings(scene,plot);
      treePits(scene,plot);
      if(plot===parkGate)gate(scene,font);
      else if(plot===parkStop)shelter(scene,font);
      else residentialWall(scene,plot);
      return scene.finish();
    },
  };
}
export const baiseVergeSites=verges.map(street);
