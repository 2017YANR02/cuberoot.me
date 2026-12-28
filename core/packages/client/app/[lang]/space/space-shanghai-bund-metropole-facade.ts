import { type Face, type Plan, type Point } from './space-shanghai-block';
import {
  arch, at, cornerWindow, course, eaves, indices, landingZ, lobby, pitch, second, sides,
  terrace, wingEaves, type Mat, type Metropole,
} from './space-shanghai-bund-metropole-kit';

export type Bay = [x: number, width: number];

export function facadeKit(k: Metropole) {
  const { m,box,plane,strap,relief,reveal } = k;
  // The rear face of a parapet or a room is separately oriented. A
  // walkable door uses wall returns on either side and an open threshold.
  function screen(f: Face, w: number, y0: number, y1: number, holes: Plan[], mat: Mat,
    depth=.216, back?: Mat) {
    const shell: Plan = [[-w/2,y0],[w/2,y0],[w/2,y1],[-w/2,y1]];
    relief(f,shell,0,0,mat,holes);
    if (back) relief(at(f,0,-depth,Math.PI),shell,0,0,back,holes.map(h=>h.map(([x,y])=>[-x,y])));
    for (const loop of holes) reveal(f,loop,0,-depth,mat);
  }
  function glazing(f: Face, x: number, sill: number, w: number, h: number, z: number, mat: Mat, tall=false) {
    const mid=sill+h/2;
    plane(f,x,mid,z,w+.012,h+.012,mat);
    for (const sign of sides) {
      plane(f,x+sign*(w/2-.024),mid,z+.009,.049,h,m.steel);
      plane(f,x,mid+sign*(h/2-.023),z+.008,w,.047,m.steel);
    }
    if (tall) {
      for (const t of [.283,.536,.853]) box(f,x,sill+h*t,z+.019,w,.051,.087,m.steel);
      box(f,x,sill+.375,z+.024,w-.04,.75,.072,m.black);
      for (const n of indices(6)) plane(f,x,sill+.056+n*.051,z+.064,w-.093,.029,m.steel);
      plane(f,x,sill+.527,z+.062,w-.156,.302,m.sash);
    } else {
      plane(f,x,sill+h*.428,z+.016,.043,h*.849,m.sash);
      plane(f,x,sill+h*.819,z+.022,w,.051,m.steel);
      plane(f,x,sill+.063,z+.018,w-.026,.092,m.sash);
    }
  }
  function choice(i: number) {
    const slot=(i*41+Math.floor(i/3)*9+3)%23;
    return slot<4?m.lit:slot<11?m.silk:m.cool;
  }
  // A full-height continuous reveal follows each mullion. The piers
  // are flush with the street plinth and step out above the frieze.
  function facade(f: Face, w: number, bays: Bay[], start: number, count: number, high: number, seed: number,
    kind: 'street' | 'front' | 'rear' | 'setback'='street', through?: (x: number, floor: number)=>boolean) {
    const bottom=start===0?second:second+start*pitch;
    const holes: Plan[]=[];
    for (let i=0;i<count;i++) {
      const floor=second+pitch*(start+i), y=floor+cornerWindow.sill;
      for (const [j,[x,b]] of bays.entries()) {
        const h=kind==='rear'?1.419:cornerWindow.height;
        holes.push([[x-b/2,y],[x+b/2,y],[x+b/2,y+h],[x-b/2,y+h]]);
        const panel=through?.(x,floor)?m.glass:choice(seed+37*j+i*5+Math.floor(seed/(i+2)));
        glazing(f,x,y,b,h,-.197,panel);
        if (kind!=='rear') box(f,x,y-.029,-.052,b+.036,.079,.315,m.stone);
      }
    }
    screen(f,w,bottom,high,holes,kind==='rear'?m.granite:m.stone,.209);
    if (kind==='rear') return;
    for (const [j,[x,b]] of bays.entries()) {
      if (!j) continue;
      const prev=bays[j-1], a=prev[0]+prev[1]/2, b1=x-b/2;
      const rise=high-bottom-(kind==='front'?.018:.48);
      box(f,(a+b1)/2,bottom+rise/2,-.011,Math.min(b1-a-.036,.31),rise,.245,m.fin);
    }
  }
  function ground(f: Face, w: number, bays: Bay[], clear: boolean) {
    const lo=1.063, hi=4.89;
    const cuts: Plan[]=bays.map(([x,b])=>[[x-b/2,lo],[x+b/2,lo],[x+b/2,hi],[x-b/2,hi]]);
    screen(f,w,0,second,cuts,m.granite,.267,m.cream);
    for (const [x,b] of bays) {
      glazing(f,x,lo,b,hi-lo,-.192,clear?m.glass:m.window,true);
      if (clear) {
        for (const s of sides) box(f,x+s*(b/2-.068),3.08,-.284,.076,3.719,.125,m.sash);
        box(f,x,1.657,-.287,b,.654,.119,m.cream);
        box(f,x,1.992,-.299,b+.063,.053,.157,m.ivory);
      }
    }
    box(f,0,.328,.014,w,.27,.064,m.stone);
    box(f,0,5.292,.075,w+.021,.366,.217,m.ornament);
    box(f,0,5.082,.103,w+.027,.058,.202,m.stone);
    frieze(f,w,5.30,.194,.29);
  }
  // Applied diamonds above the plinth. The edge facets are lighter
  // than the recessed border behind them, even on the shaded return.
  function frieze(f: Face, w: number, y: number, z: number, h: number) {
    const count=Math.max(1,Math.round(w/(h*1.327)));
    for (const j of indices(count)) {
      const x=(j+.5)*w/count-w/2;
      plane(f,x,y,z,w/count*.916,h,m.stone);
      const a:Point=[x,y+h*.475], b:Point=[x+h*.4,y], d:Point=[x,y-h*.475], e:Point=[x-h*.4,y];
      relief(f,[a,b,d,e],z+.007,0,m.ornament);
      strap(f,d,e,z+.015,.029,m.fin);
      strap(f,d,b,z+.015,.023,m.fin);
    }
  }
  function capital(f: Face, x: number, y: number, w: number) {
    box(f,x,y,.045,w,1.234,.13,m.stone);
    for (const s of sides) {
      for (const t of [.142,.299]) box(f,x+s*w*t,y,.123,.078,1.107,.124,m.ornament);
      for (const i of indices(3)) {
        const u=x+s*w*.422,v=y-.423+i*.196;
        relief(f,indices(8).map(j=>[u+.089*Math.cos(j*Math.PI/4),v+.087*Math.sin(j*Math.PI/4)]),.116,.064,m.fin);
      }
    }
    box(f,x,y+.11,.144,.512,.084,.117,m.ornament);
    box(f,x,y+.395,.142,.315,.323,.118,m.ornament);
    box(f,x,y-.232,.143,.074,.621,.129,m.ornament);
  }
  function archRail(f: Face, w: number, y: number, detailed: boolean) {
    const a=w/2, high=y+.577;
    box(f,0,y+.035,-.181,w,.048,.067,m.steel);
    for (const s of sides) {
      barLine(s*a,high,s*.126,y+.059);
      barLine(s*.303,y+.036,0,y+.279);
      // Spirals flanking a chevron, viewed from inside the terrace too.
      const curl=indices(16).map((i):Point=>{
        const a=i*.53,r=.135-i*.007;
        return [s*(w*.326+r*Math.sin(a)), y+.177+r*Math.cos(a)];
      });
      for (const [j,p] of curl.entries()) if (j) {
        const q=curl[j-1];
        k.bar(f,[p[0],p[1],-.187],[q[0],q[1],-.187],.016,m.steel);
      }
    }
    for (const j of indices(4)) box(f,0,y+.243+.031*j,-.19,w*(.347+.061*j),.016,.034,m.steel);
    if (detailed) {
      for (const n of [-1,0,1]) {
        const curl=indices(16).map((i):Point=>{
          const t=i*.487, r=(n?.078:.103)*(1-i*.051);
          return [(n||1)*((n?.414:0)*w+r*Math.sin(t)), y+(n?.392:.139)+r*Math.cos(t)];
        });
        for (const [i,p] of curl.entries()) if (i) {
          const q=curl[i-1];
          k.bar(f,[p[0],p[1],-.185],[q[0],q[1],-.185],.014,m.steel);
        }
      }
      for (const s of sides) barLine(s*.478*w,y+.044,s*.478*w,y+.526);
    }
    function barLine(x: number, a: number, u: number, b: number) {
      k.bar(f,[x,a,-.19],[u,b,-.19],.027,m.steel);
    }
  }
  function openLoggia(f: Face, span: number, bays: Bay[], lo=terrace, hi=35.76, detailed=false) {
    const sill=lo+.745, peak=hi-.74;
    screen(f,span,lo,hi,bays.map(([x,w])=>arch(x,sill,w,peak,w*.5)),m.stone,.292,m.granite);
    for (const [x,w] of bays) archRail(at(f,x,0),w,sill,detailed);
    box(f,0,hi-.061,-.135,span,.126,.432,m.ornament);
    box(f,0,lo+.196,-.298,span,.326,.173,m.stone);
    box(f,0,lo+.376,-.311,span,.052,.203,m.ornament);
  }
  return {screen,glazing,facade,ground,frieze,capital,openLoggia};
}
export type Elevations = ReturnType<typeof facadeKit>;

export function streetWings(k: Metropole, e: Elevations) {
  const { m,box,fore,rear }=k;
  function wing(f: Face, span: number, n: number, seed: number, extension=false) {
    const w=span/n;
    for (let j=0;j<n;j++) {
      const face=at(f,(j-(n-1)/2)*w,0);
      const pitchX=w>12?2.17:1.564;
      const edge=w/2-(w>12?1.429:1.146);
      const bays: Bay[]=extension&&j===0?
        [[-edge,1.003],[-1.107,1.048],[1.107,1.048],[edge,1.003]]:
        [[-edge,1.003],[-pitchX,1.048],[0,1.048],[pitchX,1.048],[edge,1.003]];
      const top=(extension?wingEaves:eaves)+1.18;
      e.ground(face,w,bays,false);
      e.facade(face,w,bays,0,extension?6:7,top,seed+13*j);
      for (const s of sides) {
        const end=s*(w/2-.266);
        const h=top-second+.367;
        box(face,end,second+h/2,.097,.514,h,.294,m.fin);
        if (!extension) e.capital(face,s*edge,top-.638,1.02);
        box(face,end,top+.408,.037,.562,.095,.461,m.ornament);
      }
      box(face,0,top-.064,-.083,w,.144,.346,m.stone);
      box(face,0,top-.614,-.204,w,1.229,.16,m.stone);
    }
  }
  wing(k.jiangxi.f,k.jiangxi.span,1,11);
  const front=course(k.eastTip,k.seam), annex=course(k.seam,k.east);
  wing(front.f,front.span,1,25);
  wing(annex.f,annex.span,2,38,true);
  for (const s of sides) {
    const points = s===1?fore.slice(5):fore.slice(0,5).reverse();
    for (const j of indices(4)) {
      const {f,span}=s===1?course(points[j],points[j+1]):course(points[j+1],points[j]);
      if (j===2) {
        box(f,0,18.156,-.102,span+.047,36.312,.446,m.fin);
        k.uplight(f,0,5.548,.127,span+.017,26.84,m.fin,26.84);
        box(f,0,5.323,.186,span+.021,.329,.197,m.ornament);
        e.frieze(f,span,5.33,.296,.289);
        box(f,0,5.507,.239,.307,.077,.173,m.steel);
        box(f,0,5.55,.234,.284,.025,.142,m.glow);
        box(f,0,35.471,-.146,span+.056,.13,.555,m.ornament);
        continue;
      }
      const edge=j===3, x=edge?-.061*s:0;
      const aperture: Bay[]=[[x,edge?1.019:1.108]];
      e.ground(f,span,aperture,!edge);
      e.facade(f,span,aperture,0,edge?7:9,edge?eaves+1.181:terrace,44+s*17+j,edge?'street':'front');
      if (edge) {
        e.capital(f,x,eaves+.528,1.047);
        box(f,0,eaves+.564,-.187,span,1.267,.142,m.stone);
        box(f,0,eaves+1.127,-.081,span+.083,.135,.379,m.ornament);
        const rise=eaves+1.571-second;
        box(f,s*(span/2-.403),second+rise/2,.043,.798,rise,.352,m.fin);
      } else {
        e.openLoggia(f,span,[[0,1.258]]);
        if (j===0) box(f,-s*(span/2-.119),20.622,.036,.239,30.377,.208,m.fin);
      }
    }
  }
  // Service facades are divided by the actual back-alley changes of bearing.
  for (const i of indices(rear.length-1)) {
    const {f,span}=course(rear[i+1],rear[i]);
    const edge=i<2?eaves:wingEaves;
    const levels=i<2?7:6;
    const n=Math.max(1,Math.floor((span-1.1)/2.774));
    const bays:Bay[]=indices(n).map(j=>[(j-(n-1)/2)*(span-1.37)/n,j%4===1?.824:1.131]);
    e.ground(f,span,bays,false);
    e.facade(f,span,bays,0,levels,edge+.763,i*11,'rear');
    box(f,0,edge+.357,-.119,span,.83,.214,m.roof);
    box(f,0,edge+.789,-.084,span,.094,.311,m.granite);
    for (const s of sides) {
      const u=s*(span/2-.712);
      box(f,u,(edge+1.392)/2,.048,.091,edge-.781,.098,m.roof);
      for (const j of indices(levels)) box(f,u,second+j*pitch,.051,.15,.092,.116,m.sash);
    }
  }
  // A cut in the raised lobby floor leaves the last five risers uncovered.
  const z=fore[4][1];
  const notch:Plan=[[-2.217,z],[-2.217,landingZ],[2.217,landingZ],[2.217,z]];
  const slab=[...fore.slice(0,5),...notch,...fore.slice(5),...rear.slice().reverse()];
  k.deck(slab,lobby,m.ivory);
  k.deck(k.outline,second-.157,m.cream,true);
  k.deck(k.outline,second,m.wood);
  // The two eastern bays lose a full row of windows behind the Fuzhou
  // Road shoulder. Their recessed roof rooms keep the eighth level.
  k.deck([...fore,k.seam,...rear.slice(0,3).reverse()],eaves,m.roof);
  k.deck([k.seam,...rear.slice(2).reverse()],wingEaves,m.roof);
  const step=course(k.seam,rear[2]);
  box(step.f,0,wingEaves+(pitch+.828)/2,-.103,step.span,pitch+.848,.213,m.stone);
  box(step.f,0,eaves+.831,-.09,step.span,.106,.312,m.ornament);
}
