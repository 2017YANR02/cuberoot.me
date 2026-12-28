import type { Face } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';
import { facade, gallery, plate, sill, type House, type Works } from './space-shanghai-qichang-villas-frame';
import { door, sash, wall } from './space-shanghai-qichang-villas-joinery';
import { drain, pickets, stairs } from './space-shanghai-qichang-villas-rails';

export function landing(h:House) {
  const left=h.index===2?.054:h.p[0][0],right=h.partition;
  const split=left+(right-left)*.491;
  const back=h.index===1?h.p[1][1]:h.north+4.821;
  const top=h.index===0?6.946:6.916;
  const start=h.north+1.203,bend=back-.92;
  return {left,right,split,back,top,start,bend};
}

function screenedLanding(k:Works,h:House,f:Face,width:number,lampX:number) {
  const {m,box,g}=k;
  const {left,right,split,top}=landing(h);
  const dividing=right-split;
  for(const x of [.102,dividing,width-.108]){
    const a=x===dividing?gallery:sill;
    box(f,m.oak,x-.078,x+.078,a,top-.022,-.155,.036);
    box(f,m.leaf,x-.103,x+.103,top-.285,top-.094,-.179,.081);
    if(x!==dividing)box(f,m.step,x-.116,x+.116,sill-.054,sill+.113,-.189,.122);
  }
  const lo=dividing+.05,hi=width-.123;
  box(f,m.oak,lo,hi,gallery+.018,top-.89,-.081,-.016);
  box(f,m.leaf,lo-.015,hi+.02,top-.947,top-.831,-.112,.02);
  const count=Math.max(4,Math.round((hi-lo)/.125));
  for(let j=1;j<count;j++) {
    const x=lo+j*(hi-lo)/count;
    box(f,m.leaf,x-.022,x+.022,top-.867,top-.117,-.073,-.027);
  }
  box(f,m.oak,-.029,width+.021,top-.164,top+.035,-.138,.059);
  pickets(k,f,.088,dividing-.061,gallery,-.068);
  // The pendant under the return landing is a small cluster of opal
  // shades. Nest the bracket in the soffit rather than in the step.
  const p=lampX-left;
  const u=width-p;
  const z=-.515,y=gallery-.667;
  g.beam(f(u,gallery-.186,z),f(u,y,z),.031,m.iron,.031,true);
  for(let i=0;i<5;i++) {
    const a=2*Math.PI*i/5,x=u+.263*Math.cos(a),v=z+.263*Math.sin(a);
    g.beam(f(u,y+.106,z),f(x,y+.021,v),.029,m.brass);
    g.beam(f(x,y,v),f(x,y+.144,v),.098,m.light,.098,true);
  }
}

function dogleg(k:Works,h:House) {
  const {m,box,g}=k;
  const {f,north,partition}=h,{left,split,back,start,bend}=landing(h);
  const turn=(gallery+sill)/2,run=(bend-start)/10,rise=(gallery-sill)/20;
  box(f,m.step,left-.018,partition+.042,.047,sill,north-.024,start+.106);
  box(f,m.oak,left-.033,partition+.015,gallery-.218,gallery,north-.038,start+.023);
  box(f,m.leaf,left,partition,turn-.194,turn,bend-.006,back-.016);
  for(const returning of [false,true]){
    const l=returning?split+.034:left+.037;
    const r=returning?partition-.049:split-.041;
    const level=returning?turn:sill;
    for(let i=0;i<10;i++) {
      const y=level+(1+i)*rise;
      const z=returning?bend-(1+i)*run:start+i*run;
      box(f,m.oak,l,r,y-rise-.045,y-.026,z-.002,z+run+.002);
      box(f,m.leaf,l-.01,r+.009,y-.046,y,z-.017,z+run+.017);
    }
    const low=returning?bend:start,high=returning?start:bend;
    const rail=(x:number,t:number,d:number)=>f(x,level+(turn-sill)*t+d,low+(high-low)*t);
    for(const x of [l+.029,r-.028]){
      member(g,m.oak,rail(x,0,-.031),rail(x,1,-.056),.084,.232);
      member(g,m.leaf,rail(x,0,1.076),rail(x,1,1.069),.071,.067);
      for(let i=0;i<10;i++) {
        const t=(i+.53)/10;
        g.beam(rail(x,t,.06),rail(x,t,1.065),.04,m.oak);
      }
    }
  }
  for(const x of [left+.084,split,partition-.08]){
    box(f,m.oak,x-.045,x+.045,turn-.249,turn+1.067,bend-.041,bend+.051);
  }
  box(f,m.oak,split-.052,split+.052,sill-.017,gallery+1.054,start-.059,start+.046);
  // Small solid fill at the inside of the top turn prevents a false path
  // between the two flights under the privacy screen.
  pickets(k,f,left+.083,split-.02,gallery,start-.055);
}

export function stairRanges(k:Works,h:House) {
  const {m,box}=k,{f,north,index,skin,west}=h;
  const {left,right,split,back,top}=landing(h);
  const width=right-left,entry=(split+right)/2;
  const service=facade(f,[right,north],[left,north]);
  const inward=facade(f,[right,north],[right,west]);
  const backFace=facade(f,[right,back-.024],[left,back-.024]);
  wall(k,inward.face,inward.w,skin,[door(.645,0,1.012),door(.647,1,1.014)],plate);
  const outer=facade(f,[left,north+1.204],index===1?h.p[1]:[index===0?0:left,west]);
  if(index!==2) {
    const at=index===0?3.217:1.71;
    wall(k,outer.face,outer.w,skin,[sash(at,0,'slot',1.08),sash(at,1,'closed',1.135,index===1)],top+.087);
    k.panel(backFace.face,skin,0,width,.071,top+.061);
  } else {
    // The smaller T footprint does not take a masonry extension out
    // to the street. Its screened upper stair is carried on timber.
    for(const z of [north+1.307,back-.162,west-.188]){
      box(f,m.oak,left+.019,left+.143,.054,top+.025,z-.075,z+.075);
    }
    for (const y of [turnBase(),gallery]) {
      pickets(k,outer.face,.012,outer.w-.018,y,-.083);
    }
    k.panel(outer.face,m.oak,.048,outer.w-.032,gallery+.98,top-.337,-.087);
    pickets(k,backFace.face,.038,width-.064,turnBase(),-.049);
    const northReturn=facade(f,h.p[1],h.p[2]);
    wall(k,northReturn.face,northReturn.w,skin,[sash(1.644,0,'closed',1.141)],top+.065);
  }
  const depth=index===1?back:west;
  box(f,m.ecru,left-.013,right+.012,top,top+.103,north-.106,depth+.051);
  dogleg(k,h);
  stairs(k,service.face,right-entry,Math.min(1.261,width*.417),.326);
  screenedLanding(k,h,service.face,width,entry);
  drain(k,service.face,width-.086,top+.088,.114,.482);
}
function turnBase(){return (gallery+sill)/2;}
