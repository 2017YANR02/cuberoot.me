import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { at, pair, pi, tools, type Finish, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';

// The art books and period cameras in the public lounge are documented.
// Their arrangement and the individual mechanisms below are inferred.
export function display(k: ShangriLa, f: Face) {
  const {m}=k,{box,rod,drum}=tools(k,f);
  box(m.oak,[0,2.559,.085],[6.86,5.112,.171]);
  box(m.walnut,[0,.553,.391],[6.68,1.063,.693]);
  box(m.marble,[0,1.113,.395],[6.87,.061,.831]);
  box(m.dark,[0,1.87,.433],[6.92,.072,.819]);
  box(m.line,[0,1.818,.657],[6.78,.032,.081]);
  for(const s of pair) {
    for (const x of [1.22,2.416,3.31]) {
      box(m.walnut,[x*s,3.489,.402],[.041,3.185,.443]);
      box(m.champagne,[x*s,3.486,.638],[.028,3.185,.045]);
    }
    for(const h of [2.514,3.13,3.762,4.406,5.045]) {
      box(m.walnut,[2.28*s,h,.4],[2.185,.041,.48]);
      box(m.line,[2.28*s,h-.027,.447],[2.087,.018,.123]);
    }
    for(const v of [.126,.76])rod(m.champagne,[s*3.343,1.114,v],[s*3.345,1.876,v],.036);
  }
  // Open shelves with stacked and upright volumes. The bindings are on
  // the aisle side, the cream-coloured page blocks behind the boards.
  const cover=[m.terracotta,m.sage,m.saddle,m.ivory,m.dark,m.champagne];
  for(let row=0;row<5;row++){
    const y=[1.911,2.536,3.153,3.783,4.427][row];
    for(const s of pair) {
      const main=(row+(s===1?1:0))%2===1;
      const x=main?1.806:2.852;
      for(let j=0;j<(main?11:8);j++) {
        const w=.043+.007*((j+2*row)%4),h=.278+.024*((row+3*j)%7);
        const t=s*(x+.082*(j-(main?5:3.5))),ink=cover[(j+2*row+(s===1?2:0))%6];
        box(ink,[t,y+h/2,.421],[w,h,.257]);
        if(j%3)box(m.cotton,[t,y+h*.736,.554],[w*.69,.044,.014]);
      }
      const p=s*(main?2.88:1.82);
      if(row===2) {
        drum(m.champagne,[p,y+.186,.403],.155,.37,.082,10);
        drum(m.metal,[p,y+.375,.403],.15,.016,.149,10);
      } else for(let j=0;j<4;j++){
        const x=p+.018*Math.cos(j*3);
        box(cover[(row*2+j)%6],[x,y+.028+.063*j,.435],[.39,.059,.267]);
        box(m.fabric,[x,y+.029+.063*j,.449],[.37,.039,.246]);
      }
    }
  }
  // A framed circular study at the centre, with a stepped timber surround.
  box(m.fabric,[0,3.47,.207],[2.338,2.981,.088]);
  for(const s of pair) {
    box(m.dark,[s*1.13,3.47,.292],[.045,2.91,.089]);
    box(m.dark,[0,3.47+s*1.436,.293],[2.258,.044,.089]);
  }
  const study=tools(k,f);
  for(const r of [.776,.853,.887]) {
    study.solid(r===.853?m.sage:m.champagne,[0,3.511,.328],
      new THREE.TorusGeometry(r,r===.853?.055:.016,4,24));
  }
  for(let i=0;i<11;i++){
    const a=i*.51,x=.595*Math.cos(a),y=3.51+.572*Math.sin(a);
    study.orb(i%2?m.sage:m.ivory,[x,y,.321],[.062,.089,.052],6);
    rod(m.oak,[x,y,.323],[x-.22*Math.cos(a),y+.176*Math.cos(a),.332],.018);
  }
  for(let i=0;i<5;i++) {
    const x=(i-2)*1.291;
    box(m.oak,[x,.54,.758],[1.247,.953,.052]);
    box(m.champagne,[x,.872,.812],[.22,.014,.037]);
    box(m.dark,[x,1.172,.424],[.786,.054,.455]);
    box(m.champagne,[x,1.178,.736],[.261,.034,.088],0,0,.27);
    box(m.ivory,[x,1.196,.735],[.233,.008,.071],0,0,.27);
    camera(k,at(f,x,1.203,.397,.154*Math.cos(i*1.8)),i);
  }
}

function camera(k:ShangriLa,f:Face,id:number) {
  const {m}=k,{box,drum,solid}=tools(k,f);
  const disc=(mat:Finish,x:number,y:number,z:number,r:number,d:number,n=10)=>{
    solid(mat,[x,y,z],new THREE.CylinderGeometry(r,r,d,n).rotateX(pi/2));
  };
  if(id===1||id===3) {
    box(m.dark,[0,.157,0],[.195,.312,.163]);
    box(m.chrome,[0,.165,.087],[.183,.284,.017]);
    for(const h of [.102,.23]){
      disc(m.metal,0,h,.122,.062,.067,12);
      disc(m.chrome,0,h,.156,.047,.012,12);
      disc(m.mirror,0,h,.165,.041,.012,12);
    }
    box(m.walnut,[0,.325,-.026],[.194,.035,.106]);
    for(const s of pair)box(m.dark,[s*.087,.375,-.037],[.014,.098,.135]);
    for(const s of pair)disc(m.dark,s*.073,.162,.113,.019,.039,8);
  } else if(id===2) {
    box(m.walnut,[0,.024,0],[.465,.048,.357]);
    box(m.oak,[0,.225,-.134],[.382,.379,.061]);
    for(let j=0;j<8;j++){
      const v=.344-j*.02;
      box(m.dark,[0,.227,-.086+.031*j],[v,.98*v,.034]);
      box(m.walnut,[0,.227,-.076+.031*j],[v+.011,.98*v+.011,.014]);
    }
    box(m.oak,[0,.224,.137],[.261,.267,.027]);
    disc(m.champagne,0,.23,.186,.086,.091,14);
    disc(m.metal,0,.23,.236,.071,.016,14);
    disc(m.mirror,0,.23,.245,.057,.01,14);
    for(const s of pair){
      box(m.champagne,[s*.21,.125,-.116],[.024,.23,.049]);
      disc(m.champagne,s*.173,.399,-.096,.012,.017,6);
    }
  } else {
    box(m.dark,[0,.094,0],[.309,.189,.118]);
    box(m.chrome,[0,.192,0],[.304,.041,.123]);
    box(m.metal,[.031,.233,0],[.091,.058,.099]);
    box(m.mirror,[.031,.235,.052],[.054,.032,.009]);
    drum(m.chrome,[-.108,.226,.002],.031,.031,.032,8);
    drum(m.champagne,[.106,.215,.012],.017,.023,.017,8);
    disc(m.chrome,0,.107,.069,.064,.022,12);
    disc(m.metal,0,.107,.113,.059,.083,12);
    disc(m.mirror,0,.107,.157,.052,.011,12);
  }
}
