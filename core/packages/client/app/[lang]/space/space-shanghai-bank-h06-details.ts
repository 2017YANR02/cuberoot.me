import { between, block, length, localFace, planPoint, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

const way=524064453;
const grade=.21,roof=grade+119.9,sky=roof-21,lobby=sky-19*4.5;
const level=(floor:number)=>floor<22?lobby+(floor-3)*4.5:sky+(floor-22)*(roof-sky)/4;

// TJAD identifies backlit perforated steel on one side of each deep
// opening. The opposite limestone return and the existing glass stay put.
// https://mt.sohu.com/20170811/n506431993.shtml
// https://commons.wikimedia.org/wiki/File:中国商飞总部大楼.jpg
function reveals(f:Face,left:number,right:number,count:number,upper:boolean,steel:Members,screen:Members) {
  const pitch=(right-left)/count,start=upper?3:4,end=upper?26:22;
  for(let i=1;i<=count;i++){
    // This is the inner corner of the 724 mm pier, or the wider quoin.
    const x=left+pitch*i-(i===count?.7:.362);
    function panel(low:number,high:number){
      if(high<=low) return;
      const lip=(y:number)=>f(x-.116,y,-.179);
      steel.quad(f(x,low,-.074),f(x,high,-.074),lip(high),lip(low));
      screen.quad(lip(low),lip(high),f(x-.208,high,-.546),f(x-.208,low,-.546));
    }
    // The existing two-storey grid starts half a module higher on
    // the east. Keep the sill, inner transoms and sky-lobby floor free.
    for(let floor=start;floor<end;floor+=2){
      const low=level(floor)+.236;
      const high=Math.min(level(Math.min(floor+2,end)),roof-.708);
      if(low<sky&&high>sky-.36){
        panel(low,sky-.368);
        panel(sky+.008,high);
      } else panel(low,high);
    }
  }
}

// A clipped hedge wraps behind the stone name tablet. The return
// stops short of the bronze letters and the three flagstaff sockets.
// https://commons.wikimedia.org/wiki/File:中国商飞总部.jpg
function signHedge(f:Face,leaf:Members) {
  const side=[6.372,6.423,6.665,6.903,7.038];
  const xs=[...side.map(x=>-x).reverse(),...Array.from({length:35},(_,i)=>(i-17)*.36),...side];
  const rows=xs.map((x,i)=>{
    const front=(Math.abs(x)>side[0]?10.406:9.757)+.016*Math.sin(i*1.73);
    const top=grade+2.43+.026*Math.sin(i*2.67)-.05*Math.max(0,Math.abs(x)-6.55);
    return [
      f(x,grade,front-.027),f(x,top-.101,front),f(x,top,front-.069),
      f(x,top-.014,9.457),f(x,top-.109,9.376),f(x,grade,9.394),
    ];
  });
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    for(let j=1;j<a.length;j++) leaf.quad(a[j-1],b[j-1],b[j],a[j]);
  }
  const l=rows[0],r=rows[rows.length-1];
  for(let j=2;j<l.length;j++){
    leaf.triangle(l[0],l[j-1],l[j]);
    leaf.triangle(r[0],r[j],r[j-1]);
  }
}

export const expoComacDetails:ShanghaiSite={
  key:'expoComacDetails',
  ways:[],
  requires:[way],
  build(lots,material){
    const site=block('COMAC window returns',[-1716.63,7594.35],lots,material);
    const [nw,ne,,se,sw]=site.outline(way);
    const centre=between(between(nw,se,.5),between(sw,ne,.5),.5);
    const yaw=Math.atan2(ne[1]-nw[1]+se[1]-sw[1],ne[0]-nw[0]+se[0]-sw[0]);
    const half=(length(nw,ne)+length(sw,se))/4,depth=(length(ne,se)+length(nw,sw))/4;
    const axis=localFace(...centre,yaw);
    const east=localFace(...planPoint(axis,half),yaw-Math.PI/2);
    const west=localFace(...planPoint(axis,-half),yaw+Math.PI/2);
    const steel=new Members(site.g,site.finish('Brushed jamb folds',0x7e8d99,.56,.33,.119));
    // Use the existing fine mesh filter over the ventilation blades.
    // The pores fade out in the distance. The steel stays cool grey by day.
    const screen=new Members(site.g,exteriorFinish(site.finish('Shielded blue returns',0x516888,.46,.39,.76),'bronze'));
    const leaf=new Members(site.g,bedding(site.finish('East forecourt hedge',0x345732,.031,.82,.124)));
    reveals(east,-depth,depth,26,true,steel,screen);
    reveals(west,-depth,depth,26,false,steel,screen);
    for(const s of [-1,1]){
      const end=localFace(...planPoint(axis,0,s*depth),s>0?yaw:yaw+Math.PI);
      reveals(end,-half,-half/3,6,s<0,steel,screen);
      reveals(end,half/3,half,6,s>0,steel,screen);
    }
    signHedge(east,leaf);
    for(const part of [steel,screen,leaf]) part.flush();
    return site.group();
  },
};
