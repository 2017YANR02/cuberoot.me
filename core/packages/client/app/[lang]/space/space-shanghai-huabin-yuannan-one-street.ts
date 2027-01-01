import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { firstDistrict, type FirstDistrict } from './space-shanghai-huabin-yuannan-one';
import { avenue, firstNorth, shopLine, shops, stallCuts, stallDepth } from './space-shanghai-huabin-yuannan-one-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function rail({m,f,face,site,trees}:FirstDistrict) {
  const edge=face(shops);
  box(edge,m.stone,0,.056,.071,shops.width,.213,.143);
  const count=Math.ceil(shops.width/3.064),pitch=shops.width/count;
  for(let i=0;i<=count;i++){
    const x=(i-count*.5)*pitch;
    box(edge,m.steel,x,.638,.258,.087,1.021,.095);
    box(edge,m.aluminium,x,1.183,.258,.112,.069,.115);
    if(i===count)continue;
    for(let j=0;j<5;j++) {
      const y=.332+.189*j;
      const point=(v:number)=>edge(x+v*pitch,y-.139*Math.sin(Math.PI*v),.258);
      m.iron.strut(point(0),point(.5),.036);
      m.iron.strut(point(.5),point(1),.036);
    }
    box(edge,m.steel,x+pitch*.5,1.139,.259,pitch,.041,.052);
  }
  const bed=new Members(site.g,site.finish('Tree pit',0x6a5943,.027,.844,.023));
  for(const [i,[u,v]] of avenue.plants.entries()){
    const h=8.724+1.387*Math.sin(i*13.331);
    const tree=shift(f,u,v,Math.atan(.0298));
    trees.tree(f(u,.15,v),h,3.609+.482*Math.sin(i*1.17),7);
    box(tree,bed,0,.123,0,1.497,.121,1.112);
    for(const s of [-1,1]){
      box(tree,m.stone,s*.789,.184,0,.079,.125,1.271);
      box(tree,m.stone,0,.184,s*.595,1.526,.125,.082);
    }
  }
  bed.flush();
}

function storefront({site,m,face}:FirstDistrict,font:Font) {
  const {g,finish}=site;
  const pane=new Members(g,curtain(finish('Street glazing',0x617078,.311,.211,.003),'entrance'));
  const pale=new Members(g,curtain(finish('Display windows',0x8c9d9e,.288,.227,.007),'entrance'));
  const paint=(name:string,c:number)=>new Members(g,finish(name,c,.116,.736,.105));
  const yellow=paint('Shop yellow',0xd8a826),cobalt=paint('Cobalt blue',0x153d79);
  const emerald=paint('Pharmacy',0x21724f),red=paint('Red signage',0xb3332d);
  const main=face(shopLine);
  const fascia=[red,yellow,emerald,m.granite,m.plum];
  const out=stallDepth+.109;
  const letter=(t:Face,text:string,u:number,y:number,w:number,h:number,mat:Members)=>
    printSign(g,t,font,text,[u,y,out],w,h,mat.material);
  // In the 2017 and 2019 panoramas the blue-and-yellow grocery is
  // between the red shop and the green pharmacy. The west signs are hidden.
  for(let i=0;i<stallCuts.length-1;i++){
    const a=stallCuts[i],b=stallCuts[i+1],width=b-a,half=width/2;
    const f=shift(main,(a+b-shopLine.width)*.5,0);
    const n=Math.max(3,Math.round(width/1.567)),w=width/n;
    box(f,m.stone,0,.091,.453,width,.169,.938);
    box(f,m.iron,0,2.681,.492,width,.136,.982);
    for(let j=0;j<n;j++) {
      const x=(j+.5)*w-half;
      const door=j===Math.floor(n/2)||j===Math.floor(n/2)-1;
      sheet((i*7+j)%5===2?pale:pane,f,door?.177:.391,2.611,x-w/2,x+w/2,.891,j,0,j+1,1);
      box(f,m.iron,x-w/2,1.437,.917,.071,2.391,.105);
      if(door){
        const side=j===Math.floor(n/2)?-1:1;
        box(f,m.aluminium,x+side*(w/2-.152),1.235,1.011,.038,.486,.045);
        sheet(m.sage,f,1.464,1.529,x-w*.493,x+w*.493,.943);
      }else{
        box(f,m.stone,x,.291,.461,w,.238,.921);
        sheet(m.aluminium,f,.432,.479,x-w*.489,x+w*.489,.947);
        if((j+i)%4===1){
          const poster=shift(f,x,1.012);
          box(poster,m.cream,0,1.474,0,w*.498,.819,.048);
          sheet(fascia[i],poster,1.688,1.844,-w*.227,w*.227,.041);
          for(let k=0;k<3;k++)
            sheet(m.granite,poster,1.223+k*.11,1.269+k*.11,-w*.194,w*(.175-.041*k),.043);
        }
      }
    }
    box(f,m.iron,0,2.211,.929,width,.056,.076);
    box(f,m.cream,0,2.734,.784,width,.191,1.582);
    box(f,fascia[i],0,3.367,.767,width-.063,1.129,1.58);
    box(f,i===1?cobalt:m.steel,0,3.972,.791,width+.042,.11,1.66);
    box(f,i===1?cobalt:m.steel,0,2.826,1.524,width-.018,.086,.148);
    for(const side of [-1,1]) {
      box(f,m.beige,side*(half-.088),1.421,.484,.155,2.532,1.066);
      box(f,i===1?cobalt:m.aluminium,side*(half-.078),3.373,1.553,.137,1.101,.134);
    }
    if(i===0){
      letter(f,'NO:9001',-3.994,3.304,1.58,.234,m.cream);
      letter(f,'HHD%',-.992,3.367,2.836,.649,m.cream);
      letter(f,signs.yuannanHhd,2.392,3.381,2.739,.693,m.cream);
    }
    if(i===1){
      letter(f,signs.yuannanLianhua,4.188,3.396,2.161,.642,cobalt);
      letter(f,'Lianhua',8.238,3.396,3.813,.605,cobalt);
      for(const x of [-8.675,.526])box(f,cobalt,x,3.39,1.593,.163,1.143,.068);
    }
    if(i===2){
      box(f,m.cream,-4.917,3.364,1.559,2.789,1.021,.046);
      box(f,emerald,-4.48,3.374,1.627,.712,.226,.071);
      box(f,emerald,-4.48,3.374,1.621,.227,.718,.078);
      letter(f,signs.yuannanPharmacy,.304,3.423,5.344,.618,m.cream);
      box(f,m.iron,0,2.601,1.394,width-.132,.291,.229);
    }
  }
  for(const end of [-1,1]) {
    const corner=shift(main,end*shopLine.width/2,0,-end*Math.PI/2);
    sheet(m.granite,corner,.149,2.768,end>0?-.925:0,end<0?.925:0,.011);
  }
  for(const batch of [pane,pale,yellow,cobalt,emerald,red])batch.flush();
}
export const firstStreet:ShanghaiSite={
  key:avenue.key,ways:[],requires:[firstNorth[0].id],
  build(lots,material,font){
    const site=block(avenue.key,avenue.anchor,lots,material);
    const trees=neighboringTrees(material,font,'Baise Road west shops');
    const scene=firstDistrict(site,avenue,trees);
    storefront(scene,font);
    rail(scene);
    return scene.finish();
  },
};
