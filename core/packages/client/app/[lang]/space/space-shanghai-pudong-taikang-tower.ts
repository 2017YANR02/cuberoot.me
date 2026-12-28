import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';
import { firstPlate, halves, level, pi, rise, service, shared, suite, swivel, top, U, V,
  type Kit, type Mat } from './space-shanghai-pudong-taikang-kit';

type Elevation = {
  width:number; depth:number; turn:number;
  at:(x:number,y:number,z?:number)=>Vec3;
  range:(y:number)=>[number,number] | undefined;
};

function elevation(side:number):Elevation {
  const width = side%2 ? V : U, depth = side%2 ? U : V;
  const turn = side*pi/2;
  return {
    width, depth, turn,
    at: (x,y,z=0) => swivel([x,y,depth+z],turn),
    // The shaded views look through clear panes. The surrounding shader
    // stops at the actual party walls. Endpoints are unitized pane indices.
    range: y => {
      if (y===shared && side===0) return [2,30];
      if (y===suite && side===2) return [0,14];
      if (y===suite && side===3) return [18,32];
    },
  };
}

function glazing(k:Kit, side:number, f:Elevation) {
  const {m,box,wall} = k;
  const {width:w,turn,at} = f;
  const x = (i:number) => (i-16)*w/16;
  const plan = (i:number):Point => {const [a,,b]=at(x(i),0); return [a,b];};
  const panel = (mat:Mat,i:number,j:number,lo:number,hi:number,row:number) =>
    wall(mat,plan(i),plan(j),lo,hi,j-i,i+32*side,(hi-lo)/rise,row);

  panel(m.vent,0,32,14.3,firstPlate,-1);
  for(let row=0;row<36;row++) {
    const y=level(row), end=y+rise;
    const open=f.range(y);
    if(!open) panel(service.includes(row)?m.vent:m.skin,0,32,y,end,row);
    else {
      const [a,b]=open;
      if (a) panel(m.skin,0,a,y,end,row);
      if (b<32) panel(m.skin,b,32,y,end,row);
      panel(m.clear,a,b,y+.12,y+3.13,row);
      const u=(x(a)+x(b))/2, length=x(b)-x(a);
      box(m.frame,at(u,y+.06,-.057),[length,.121,.15],turn);
      box(m.frame,at(u,y+3.815,-.06),[length,1.377,.144],turn);
      box(m.steel,at(u,y+.115,-.131),[length+.017,.05,.088],turn);
      box(m.frame,at(u,y+.676,-.044),[length,.088,.139],turn);
      box(m.steel,at(u,y+3.048,-.064),[length,.065,.17],turn);
      for(let i=a;i<=b;i++) {
        box(m.frame,at(x(i),y+1.601,-.061),[.059,3.074,.17],turn);
        if(i>a && i<b && i%3===1) {
          box(m.steel,at(x(i)-.134,y+.538,-.117),[.177,.028,.064],turn);
        }
      }
    }
  }
  panel(m.vent,0,32,level(36),183.2,36);
  panel(m.skin,0,32,183.2,top-.22,37);
  for (let i=0;i<32;i++) {
    box(m.frame,at(x(i),103.8,.028),[.055,178.96,.072],turn);
  }
  // A recessed inner wall conceals the plant deck without filling the
  // rooftop with a solid extrusion. The coping is the architectural top.
  box(m.vent,at(0,191.015,-.16),[2*w-.14,4.78,.236],turn);
  box(m.frame,at(0,top-.119,-.173),[2*w+.059,.238,.555],turn);
  box(m.edge,at(0,top-.146,.118),[2*w+.082,.069,.041],turn);
}

// SOM's horizontal grilles turn down towards midspan. A mitred end
// returns the open, nearly level corner onto the adjoining elevation.
// Close to the occupied windows the slats replace the solid shade leaf.
function shades(k:Kit, f:Elevation) {
  const {m,quad,bar} = k;
  const {width:w,at} = f;
  const spans = [-16,-12,-7,0,7,12,16];
  for(let i=-2;i<118;i++) {
    const y=firstPlate+i*rise/3+.69;
    const window = f.range(level(Math.floor(i/3)));
    const porous = i%3!==2 ? window : undefined;
    const edges = porous ? [...new Set([...spans,porous[0]-16,porous[1]-16])].sort((a,b)=>a-b) : spans;
    const cut = (bay:number, skin:boolean, bottom=false) => {
      const shift = Math.abs(bay)/16;
      const slope = .356*Math.cos(shift*pi/2)**2;
      const toe = Math.abs(bay)===16 ? Math.sign(bay)*.916 : 0;
      return at(bay*w/16+(skin?0:toe),y-(skin?0:slope)-(bottom?.101:0),skin?.059:.916);
    };
    for(let j=1;j<edges.length;j++) {
      const left=edges[j-1], right=edges[j];
      const a=cut(left,true), b=cut(right,true), c=cut(right,false), d=cut(left,false);
      if (porous && left>=porous[0]-16 && right<=porous[1]-16) {
        // Grille blades perpendicular to the glass. Seat both ends under
        // the trim so the eye can look down through the slots.
        const count=(right-left)*12;
        const mix=(p:Vec3,q:Vec3,t:number):Vec3=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
        const low=([u,h,v]:Vec3):Vec3=>[u,h-.083,v];
        for(let rib=0;rib<count;rib++) {
          const t=(rib+.5)/count, p=mix(a,b,t), q=mix(d,c,t);
          quad(m.fin,p,q,low(q),low(p));
        }
        bar(m.steel,a,b,.065,.073);
      } else quad(m.fin,a,d,c,b);
      quad(m.edge,cut(right,false,true),c,d,cut(left,false,true));
    }
  }
  for(const y of [16.18,level(13)+.63,level(25)+.63,level(36)+.63,top-.31]) {
    bar(m.light,at(-w-.03,y,.123),at(w+.03,y,.123),.062,.051);
  }
}

function crown(k:Kit) {
  const {box,span,bar,lathe,quad,m} = k;
  box(m.frame,[0,188.42,0],[2*U-.04,.52,2*V-.04]);
  box(m.vent,[0,189.29,0],[24.46,1.29,13.89]);
  box(m.edge,[0,189.971,0],[24.67,.116,14.07]);
  for(const s of halves) {
    box(m.steel,[0,189.208,s*7.24],[17.39,.55,.53]);
    for (const u of [-8.4,0,8.4]) {
      const v=s*3.15;
      box(m.steel,[u,190.134,v],[7.56,.32,5.91]);
      box(m.edge,[u,190.896,v],[7.38,1.248,5.75]);
      box(m.vent,[u,190.91,s*6.049],[6.933,.867,.102]);
      for (const offset of halves) {
        const c:Vec3=[u+offset*1.779,191.508,v];
        lathe(m.steel,c,[[1.556,0],[1.556,.253],[1.375,.292],[1.375,.042]],12);
        lathe(m.frame,c,[[1.388,.092],[0,.092]],12);
        for(let i=0;i<4;i++) {
          const a=i*pi/4;
          const rm=(r:number):Vec3=>[c[0]+r*Math.cos(a),c[1]+.246,c[2]+r*Math.sin(a)];
          bar(m.steel,rm(-1.402),rm(1.402),.044);
        }
      }
    }
    for(const side of halves) {
      const u=s*16.4,v=side*12.4;
      span(m.steel,u-1.44,u+1.44,188.677,189.8,v-.98,v+.98);
      span(m.vent,u-1.32,u+1.32,189.799,189.836,v-.883,v+.883);
      bar(m.edge,[u,189.033,v],[u,189.033,side*3.16],.606,.561);
      bar(m.edge,[u,189.033,side*3.16],[s*12.18,189.033,side*3.16],.614,.561);
      const x=s*(U-.51), z=side*(V-.51);
      box(m.steel,[x,193.091,z],[.179,.407,.18]);
      box(m.red,[x,193.35,z],[.183,.146,.184]);
      const mid=s*14.455, run=side*12.915;
      quad(m.light,[mid-.035,188.703,run-2.215],[mid-.035,188.703,run+2.215],
        [mid+.035,188.703,run+2.215],[mid+.035,188.703,run-2.215]);
    }
  }
}

// The east-facing crown carries a green split lozenge and two individual
// navy channel letters. Draw the strokes here, independent of sign-font.
function eastSign(k:Kit) {
  const {m,quad,bar} = k;
  const z=V+1.045, y=184.26;
  const line=(mat:Mat,u:number,a:Point,b:Point,w:number,d:number) => {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const dx=(b[1]-a[1])*w/(2*length), dy=(a[0]-b[0])*w/(2*length);
    const v=z+d;
    const p=(q:Point,s:number,h=0):Vec3=>[u+q[0]+s*dx,y+q[1]+s*dy,v+h];
    const A=p(a,1), B=p(b,1), C=p(b,-1), D=p(a,-1);
    quad(mat,A,B,C,D);
    for(const [a1,b1] of [[A,B],[B,C],[C,D],[D,A]]) {
      quad(mat,b1,a1,[a1[0],a1[1],v-.184],[b1[0],b1[1],v-.184]);
    }
  };
  for(const h of [y+.97,y+3.16]) {
    bar(m.frame,[5.08,h,z-.162],[19.3,h,z-.162],.098,.136);
    for(const x of [6.21,9,11.7,14.24,17.69]) bar(m.steel,[x,h,V+.036],[x,h,z-.14],.082);
  }
  line(m.jade,4.82,[.42,1.833],[2.672,4.083],1.05,0);
  line(m.jade,4.82,[2.97,2.975],[4.198,1.748],1.06,0);
  line(m.jade,4.82,[1.549,1.791],[2.831,.51],1.81,0);
  const script=(x:number, strokes:number[][])=>{
    strokes.forEach(([a,b,c,d,w],i)=>line(m.deep,x,[4.35*a,4.53*b],[4.35*c,4.53*d],w,.003*i));
  };
  script(10.12,[
    [.12,.786,.804,.836,.309],[.18,.649,.764,.702,.309],[.056,.477,.942,.549,.381],
    [.536,.998,.346,.514,.393],[.36,.538,.022,.18,.39],[.578,.539,.997,.268,.421],
    [.496,.469,.474,.028,.349],[.497,.043,.323,.092,.263],[.241,.338,.33,.249,.283],
    [.37,.221,.103,.046,.326],[.748,.372,.598,.234,.274],[.59,.213,.878,.069,.344],
  ]);
  script(15.04,[
    [.534,.986,.612,.906,.34],[.18,.796,.871,.854,.36],[.19,.832,.096,.246,.382],
    [.098,.278,.016,.061,.35],[.305,.678,.834,.694,.281],[.812,.707,.789,.402,.337],
    [.213,.533,.987,.562,.306],[.285,.408,.81,.432,.291],[.543,.782,.519,.041,.363],
    [.533,.056,.395,.093,.269],[.285,.321,.381,.23,.286],[.443,.208,.2,.056,.317],
    [.831,.364,.649,.232,.295],[.628,.237,.958,.057,.348],
  ]);
}

export function taikangTower(k:Kit) {
  for(let i=0;i<4;i++) {
    const face=elevation(i);
    glazing(k,i,face);
    shades(k,face);
  }
  crown(k);
  eastSign(k);
}
