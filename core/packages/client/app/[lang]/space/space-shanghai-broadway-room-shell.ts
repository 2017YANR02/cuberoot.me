import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Joinery } from './space-shanghai-broadway-room-kit';
import { suite, suiteBays, type WindowBay } from './space-shanghai-broadway-room-plan';

const { back, tip, width, ceiling, wall, sill, head, recess } = suite;
const east = width - .13;
const front = tip - wall;

// The wall datum is its outer brick face. Positive Z points out of each
// window. Bronze transoms and external glazing bars stay in the host mesh.
function windowReveal(k: Joinery, bay: WindowBay) {
  const { m, piece, pane, rod, add, panel } = k;
  const w = bay.width, h = head-sill, y = (sill+head)/2;
  pane(0,y,-recess,w,h);
  const bronze = m.bronze;
  for (const s of both) {
    piece(m.plaster,s*(w/2+.044),y,-wall-.019,.097,h+.138,.047);
    piece(m.plaster,s*(w/2+.091),y,-wall-.037,.021,h+.172,.026);
    piece(bronze,s*(w/2-.028),y,-.305,.058,h,.044);
    piece(bronze,0,y+s*(h/2-.027),-.303,w-.119,.056,.04);
  }
  panel(m.shell,-w/2-.13,w/2+.13,sill-.058,sill+.009,-.504,-recess-.0007);
  piece(m.plaster,0,sill-.082,-.437,w+.18,.057,.057);
  piece(m.plaster,0,head+.075,-.434,w+.205,.146,.053);
  piece(m.plaster,0,head+.15,-.444,w+.208,.019,.044);
  for (let j=1;j<bay.lights;j++) {
    const x=w*(j/bay.lights-.5);
    piece(bronze,x,y,-.302,.057,h-.108,.037);
    piece(m.wenge,x,y,-.324,.023,h-.116,.009);
    if (j !== 1 && j !== bay.lights-1) continue;
    const a=x+(j===1?.016:-.016);
    piece(m.gold,a,1.362,-.329,.023,.174,.017);
    rod(m.gold,[a,1.412,-.327],[a,1.419,-.364],.016);
    rod(m.gold,[a,1.419,-.364],[a,1.316,-.365],.018);
  }
  piece(bronze,0,head-.402,-.324,w-.081,.06,.025);
  piece(m.wenge,0,head-.425,-.34,w-.074,.012,.013);

  // A lower privacy blind over the tub leaves the transom exposed. The
  // other three windows have drawn-aside drapes and an unobstructed centre.
  if (bay.centre===1.14) {
    panel(m.plaster,-w/2+.014,w/2-.014,sill+.023,1.503,-.38,-.37);
    for(let i=0;i<8;i++) piece(m.plaster,0,.883+i*.078,-.391,w-.032,.078,.026,0,.201);
    piece(m.satin,0,1.511,-.379,w-.016,.025,.027);
    piece(m.satin,0,head-.037,-.381,w-.018,.078,.061);
    for(const s of both) piece(m.silver,s*(w/2-.034),1.953,-.387,.009,.851,.009);
    return;
  }

  const layers = 7, steps=28;
  piece(m.plaster,0,2.743,-.523,w+.185,.19,.258);
  piece(m.washed,0,2.643,-.537,w+.174,.018,.224);
  for (const s of both) {
    // The two outer pleats curl back into the recess. A change of gathering
    // below shoulder height widens the fabric without a rigid conical hem.
    const xs:number[] = [], uv:number[] = [], ix:number[] = [];
    for (let row=0;row<=layers;row++) {
      const t=row/layers, phase=t*.28 + s*.17;
      for (let j=0;j<=steps;j++) {
        const f=j/steps;
        const fold=f*8*pi+phase+.25*Math.sin(pi*t+4*f);
        const hem=.037+.015*Math.sin(fold+1)+.007*Math.cos(11*f);
        const spread=.245+.085*Math.pow(1-t,2);
        const u=s*(w/2+.072-spread*f-.012*Math.cos(pi*2*t+f));
        const v=hem+(2.67-hem)*t;
        const depth=-.573-.031*Math.sin(fold)-.009*Math.sin(2*fold)-.011*Math.sin(5*t)+.009*(1-f)**3;
        xs.push(u,v,depth); uv.push(f,t);
        if(!j||!row)continue;
        const i=row*(steps+1)+j;
        const p=i-steps-2;
        if(s>0)ix.push(p,p+1,i,p,i,i-1);
        else ix.push(p,i,p+1,p,i-1,i);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xs,3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    add(m.linen,geo);
  }
}

function outerWall(k: Joinery, bays: WindowBay[], start: number, end: number) {
  const { m, panel, piece, place }=k;
  const apron = (lo:number, hi:number, a:number, b:number) => {
    if (hi<=lo) return;
    // Stop at the glazing plane. The outer 282 mm of each jamb already
    // belongs to the brick return in Broadway Mansions rebates.
    panel(m.washed,lo,hi,a,b,-wall,-recess,.289);
  };
  const buildSection=(from:number,to:number,windows:WindowBay[]) => {
    apron(from,to,-.026,sill);
    apron(from,to,head,ceiling+.028);
    let edge=from;
    for (const bay of windows) {
      const x=bay.centre;
      apron(edge,x-bay.width/2,sill,head);
      place(x,0,0,0,()=>windowReveal(k,bay));
      edge=x+bay.width/2;
    }
    apron(edge,to,sill,head);
  };
  buildSection(start,end,bays);
  piece(m.plaster,(start+end)/2,.071,-wall-.011,end-start,.142,.024);
  piece(m.plaster,(start+end)/2,.147,-wall-.018,end-start,.019,.028);
}

function doors(k:Joinery) {
  const {m,panel,rect,piece,place}=k;
  // Framed room-to-room openings have the same floor on each side.
  function portal(z:number, lo:number, hi:number, l:number, r:number, rear:THREE.Material=m.washed) {
    const top=2.24;
    panel(m.washed,lo,l,0,ceiling,z-.07,z+.07,.228);
    panel(m.washed,r,hi,0,ceiling,z-.07,z+.07);
    panel(m.washed,l,r,top,ceiling,z-.07,z+.07);
    if(rear!==m.washed) panel(rear,lo,l-.095,0,2.62,z-.089,z-.069);
    for(const sign of both) {
      for(const [a,b] of [[lo,l-.07],[r+.07,hi]]) {
        if (b<=a) continue;
        piece(m.plaster,(a+b)/2,.069,z+sign*.081,b-a,.138,.027);
        piece(m.plaster,(a+b)/2,.141,z+sign*.09,b-a,.016,.031);
      }
      for(const x of [l-.019,r+.019]) {
        piece(m.plaster,x,top/2,z+sign*.071,.097,top,.047);
        piece(m.plaster,x,top/2,z+sign*.099,.067,top,.011);
      }
      piece(m.plaster,(l+r)/2,top+.021,z+sign*.073,r-l+.144,.105,.052);
      piece(m.plaster,(l+r)/2,top+.024,z+sign*.102,r-l+.102,.071,.013);
    }
    for(const x of [l+.012,r-.012]) piece(m.plaster,x,top/2,z,.027,top,.139);
    piece(m.plaster,(l+r)/2,top-.012,z,r-l,.026,.141);
  }
  portal(2.29,wall,east,3.568,4.868,m.shell);
  portal(5.88,wall,east,1.626,2.915);

  // Pocket door behind the right-hand jamb. The polished strip and recessed
  // pull mark the edge; the open doorway has a clear one-metre route.
  place(3.38,0,.626,pi/2,()=>{
    portal(0,-1.589,1.594,-.955,.175);
    piece(m.maple,.134,1.089,-.012,.087,2.175,.056);
    piece(m.gold,.102,1.008,.021,.022,.143,.011);
  });
  panel(m.shell,wall,3.463,0,ceiling,-1.037,-.898);
  // Keep the bath wall open at the original window.
  const bathReturn=(z1:number,z2:number) => panel(m.shell,.411,.444,0,2.617,z1,z2);
  bathReturn(-.895,.443);
  bathReturn(1.85,2.206);
  panel(m.shell,.411,.444,0,.721,.443,1.85);
  panel(m.shell,.411,.444,2.574,2.617,.443,1.85);

  // Closed entry onto an unmodelled public corridor. Door viewer and the
  // safety card are at real eye height, with an inward lever at 1.03 m.
  const x=4.216;
  piece(m.wenge,x,1.133,-2.475,1.162,2.266,.092);
  piece(m.maple,x,1.098,-2.419,1.017,2.189,.051);
  rect(m.walnut,x,1.124,-2.383,.912,1.991,.029,.027);
  rect(m.gold,x,1.124,-2.379,.853,1.935,.008,.026);
  piece(m.ink,3.846,1.037,-2.377,.095,.24,.038);
  piece(m.gold,3.846,1.037,-2.352,.085,.217,.017);
  piece(m.bronze,3.846,1.087,-2.339,.061,.061,.013);
  k.rod(m.gold,[3.846,1.016,-2.34],[3.846,1.016,-2.282],.03);
  k.rod(m.gold,[3.846,1.016,-2.282],[3.985,1.016,-2.282],.022);
  k.rod(m.gold,[x,1.578,-2.404],[x,1.578,-2.375],.031);
  k.rod(m.ink,[x,1.578,-2.375],[x,1.578,-2.37],.017);
  piece(m.satin,x,1.822,-2.383,.232,.301,.013);
  rect(m.gold,x,1.822,-2.372,.241,.312,.008,.013);
  for(let j=0;j<4;j++)piece(m.grey,x,1.76+j*.021,-2.373,.185,.012,.008);
  for(const s of both) piece(m.leaf,x+s*.048,1.909,-2.372,.079,.038,.008);
}

function cornice(k: Joinery, z0: number, z1: number) {
  const {m,piece}=k;
  const span=east-wall;
  for(const [height,projection,drop] of [[2.894,.165,.053],[2.852,.112,.036],[2.821,.072,.026],[2.793,.036,.03]]) {
    for (const s of both) {
      const u=(east+wall+s*(span-projection))*.5;
      const t=(z1+z0+s*(z1-z0-projection))*.5;
      piece(m.plaster,u,height,(z0+z1)/2,projection,drop,z1-z0);
      piece(m.plaster,(wall+east)/2,height,t,span-projection*2,drop,projection);
    }
  }
}

export function envelope(k: Joinery) {
  const { m, piece, panel, spot, place } = k;
  // The host has a roof over level ten, but no inter-storey slabs in the
  // wing. Make the carpet the walkable finish and butt the bath tile to it.
  panel(m.grey,.026,width-.026,-.157,0,2.271,tip-.03,.38);
  panel(m.grey,.026,width-.026,-.148,0,back+.034,-.981,.44);
  panel(m.grey,3.374,width-.026,-.161,0,-.981,2.271,.33);
  panel(m.tile,.026,3.374,-.164,0,-.981,2.271,.32);
  panel(m.plaster,.032,width-.032,ceiling,ceiling+.108,back+.033,tip-.032,.42);
  panel(m.washed,east,width,-.038,ceiling+.032,back,tip-.025,.229);
  panel(m.washed,.03,east,0,ceiling,back,back+.13);
  piece(m.plaster,east-.012,.067,(back+front)/2,.026,.134,front-back);
  piece(m.plaster,east-.019,.139,(back+front)/2,.024,.019,front-back);
  place(0,0,0,pi/2,()=>outerWall(k,suiteBays.filter(b=>!b.end),back,front));
  place(0,0,tip,0,()=>outerWall(k,suiteBays.filter(b=>b.end),.025,east));
  doors(k);
  cornice(k,2.36,5.81);
  cornice(k,5.95,front);

  // The entry and bathroom are under a lower services soffit.
  panel(m.plaster,wall,east,2.626,ceiling-.015,back+.126,2.221);
  for (const [x,z] of [[4.226,-1.926],[4.226,.118],[1.698,-1.685],[1.013,1.454],[2.521,.115]])
    spot(x,2.626,z);
  piece(m.bronze,4.167,2.618,1.579,.728,.022,.454);
  for(let j=0;j<11;j++)piece(m.plaster,4.167,2.602,1.378+.04*j,.699,.017,.016);
  for(const x of [1.731,2.561]) spot(x,ceiling,2.996);
  for(const x of [1.378,3.719]) spot(x,ceiling,5.35);
  for(const z of [7.167,8.183]) spot(4.557,ceiling,z);
}
