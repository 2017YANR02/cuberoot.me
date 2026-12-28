import { residenceWindow } from './space-shanghai-bund-palace-residence-plan';
import { length, type Face, type Plan, type Point } from './space-shanghai-block';
import {
  annex, arc, axis, both, eastTower, levels, line, north, rect, river, riverWidth,
  roofY, series, shell, shift, side, span, westTower, type Aperture, type Mat, type Studio,
} from './space-bund-palace-kit';

// Window centres measured off the second floor plan, checked against the
// November 2025 elevation. Consecutive pairs of canted bays are interrupted
// by a single flat, wider light. The western spacing is noticeably tighter.
export const bays = [3.72,8.68,13.44,18.36,23.27,28.16,43.26,48.40,52.78,57.08,61.83,66.72];
const pilasters = [1.69,6.2,11.06,15.9,20.82,25.71,45.83,50.59,54.93,59.46,64.275,68.99];
const oriel = (i: number) => ![2,5,6,9].includes(i);
const opening = (x: number, w: number, row: number, rise = 0): Aperture => ({
  x, w, lo: levels[row]+(row===4?.744:.79), hi: levels[row+1]-(row===5?1.39:.918), rise,
});

// A raised spiral with a splayed outer end, used on the segmental hoods and
// the scroll brackets. A single ribbon catches the bevel without tiny tubes.
export function volute(k: Studio, f: Face, x: number, y: number, z: number, r: number, dir: number,
  mat: Mat, phase = .34) {
  const p = (t: number, s: number) => {
    const radius = r*(1-.83*t+s*(.086-.035*t)), a=phase+t*8.85;
    return f(x+dir*radius*Math.cos(a),y+radius*Math.sin(a),z+s*r*.063);
  };
  const n=r>.2?23:15;
  for (const i of series(n)) {
    const a=i/n, b=(i+1)/n;
    if (dir>0) k.quad(p(a,-1),p(a,1),p(b,1),p(b,-1),mat);
    else k.quad(p(a,1),p(a,-1),p(b,-1),p(b,1),mat);
  }
}

// Triangular and segmental pediments share a stepped bed mould. The lower
// scrolled hoods belong only over projecting windows, never the flat ones.
export function pediment(k: Studio, f: Face, x: number, y: number, z: number, w: number, rise: number,
  style: 'scroll' | 'peak' | 'bow', mat = k.m.terra) {
  const { box, m, skin, plane, oval }=k;
  const peak=style==='peak', carved=style==='scroll';
  const r=w/2, n=peak?2:carved?10:12;
  const contour=(dy: number, trim = 0) => arc(x,y+dy,r-trim,rise-trim*.54,n);
  const lamp: Point|undefined=mat===m.terra?[x,y+rise+.39]:undefined;
  skin(f,contour(0),z+.048,mat,[],.071,true,mat,lamp);
  const raised=[...contour(.038),...contour(.148).reverse()];
  skin(f,raised,z+.135,mat,[],.148,true,mat,lamp);
  const lip=[...contour(.15),...contour(.203).reverse()];
  skin(f,lip,z+.163,mat,[],.038,true);
  const inset=[...contour(.026,.026),...contour(.026,.082).reverse()];
  skin(f,inset,z+.063,m.rebate);
  box(f,x,y-.032,z+.063,w+.17,.089,.22,mat);
  plane(f,x,y-.111,y-.077,z+.095,w-.24,m.rebate);
  if (carved) {
    const t=rise*.28;
    for (const s of both) {
      volute(k,f,x+s*w*.21,y+rise*.30,z+.095,t,-s,m.rebate,1.17);
      const branch: Plan=[[x+s*.033,y+.05],[x+s*w*.145,y+rise*.26],
        [x+s*w*.106,y+rise*.54],[x+s*.072,y+rise*.44]];
      skin(f,branch,z+.093,m.clay,[],.046,true);
      skin(f,[[x+s*w*.247,y+.09],[x+s*w*.339,y+rise*.137],[x+s*w*.303,y+rise*.329]],
        z+.087,m.rebate);
    }
    oval(f,x,y+rise*.38,z+.103,w*.092,rise*.46,m.rebate);
    oval(f,x,y+rise*.41,z+.111,w*.064,rise*.31,m.clay);
  }
}

export function sash(k: Studio, f: Face, l: Aperture, z: number, bars: number, mat: Mat, simple = false) {
  const { m, skin, plane, strip }=k;
  const { x,w,lo,hi,rise=0 }=l;
  const top=hi-rise, h=top-lo;
  if (rise>.27) {
    // A rectangular lower pane keeps its own full UV range for the curtains.
    plane(f,x,lo,top,z,w,mat);
    skin(f,arc(x,top,w/2,rise),z,mat);
  } else if (rise) skin(f,line(l),z,mat);
  else plane(f,x,lo,hi,z,w,mat);
  const edge=simple?.046:.078;
  for (const s of both) plane(f,x+s*(w-edge)/2,lo,top,z+.019,edge,m.oak);
  plane(f,x,lo,lo+edge,z+.025,w,m.oak);
  if (rise) {
    const band=[...arc(x,top,w/2,rise),...arc(x,top,w/2-edge,rise-edge).reverse()];
    skin(f,band,z+.024,m.oak);
  } else plane(f,x,hi-edge,hi,z+.026,w,m.oak);
  const light=rise>.27?top:top-h*.267;
  if (simple) plane(f,x,light-.036,light+.036,z+.028,w,m.oak);
  else strip(f,x,light-.041,light+.041,z-.009,z+.073,w+.019,m.oak,'horizontal');
  for (let i=1;i<=bars;++i) {
    const u=i/(bars+1), a=x+(u-.5)*w;
    const stop=top+rise*Math.sqrt(1-(2*u-1)**2);
    if (simple) plane(f,a,lo,stop,z+.036,.055,m.oak);
    else strip(f,a,lo-.007,stop+.007,z-.002,z+.068,.066,m.oak,'vertical');
  }
}

// Each casing is registered to its own aperture. The glass lies behind
// the actual wall cut, including on the sloping return of the Bund.
function light(k: Studio, f: Face, l: Aperture, row: number, style: 'bow' | 'flat' | 'tower' | 'oriel' | 'back',
  seed: number, depth = .223) {
  const { box, plane, skin, m }=k;
  const { x,w,lo,hi,rise=0 }=l;
  const simple=style==='back', projecting=style==='oriel', tower=style==='tower';
  const twinned=style==='bow' && row===5;
  const pane=(seed*13+row*7+(seed%4)*9)%17;
  const glow=simple?pane<2:pane<5;
  const mat=residenceWindow(row,seed)?m.clear:glow?m.glass[2]:m.glass[pane%2];
  sash(k,f,l,-depth+.004,w<1.85?1:2,mat,simple);
  const width=simple?.125:projecting?.178:tower?.137:twinned?.191:.167;
  if (simple) {
    plane(f,x,hi,hi+.18,.022,w+.35,m.clay);
    plane(f,x,lo-.105,lo+.022,.018,w+.31,m.terra);
    return;
  }
  const z=projecting?.081:.062;
  const color=row===5 || projecting?m.clay:m.terra;
  // The interior edge of each surround stops exactly on the punched
  // facing. Extending it into the jamb gives two coplanar brick returns.
  skin(f,line(l,width),z,color,[line(l)],z,true);
  if (row!==5) {
    for (const s of both) plane(f,x+(w/2+width-.024)*s,lo-.068,hi-rise,z+.013,.048,m.terra);
  }
  const sill=twinned||row===5&&style==='flat'&&w<1.4?w+.37:w+width*2+.137;
  box(f,x,lo-.065,.019,sill,.133,.285,m.terra);
  if (rise) {
    skin(f,[[x-.081,hi-.061],[x-.135,hi+width+.062],[x+.135,hi+width+.062],
      [x+.081,hi-.061]],z+.128,m.carve,[],.143,true);
  }
  if (row===4) {
    const type=tower||style==='flat'?'peak':'bow';
    pediment(k,f,x,hi+.171,.114,w+(tower?.48:.67),tower?.51:.78,type);
    for (const s of both) {
      box(f,x+s*(w/2+.13),hi-.09,.117,.15,.26,.176,m.terra);
      if (!tower) box(f,x+s*(w/2-.09),lo-.221,.087,.177,.284,.195,m.terra);
    }
  }
}

function bayWindow(k: Studio, f: Face, x: number, seed: number, riverBay = false) {
  const { m, quad, skin, plane, box }=k;
  const w=riverBay?2.62:2.44, z=.547, b=6.39, t=18.985;
  const face=shift(f,x,z);
  const bays=[1,2,3].map(row=>opening(0,w-1.014,row));
  skin(face,rect(0,w,b,t),0,m.clay,bays.map(l=>line(l)),.235,false,m.terra);
  for (const s of both) {
    const A=f(x+s*(w/2+.41),b), B=f(x+s*w/2,b,z);
    const C=f(x+s*w/2,t,z), D=f(x+s*(w/2+.41),t);
    if (s<0) quad(A,B,C,D,m.clay);
    else quad(B,A,D,C,m.clay);
  }
  quad(f(x-w/2,b,z),f(x-w/2-.41,b),f(x+w/2+.41,b),f(x+w/2,b,z),m.terra);
  quad(f(x-w/2,t,z),f(x+w/2,t,z),f(x+w/2+.41,t),f(x-w/2-.41,t),m.terra);
  for (const [i,l] of bays.entries()) {
    light(k,face,l,i+1,'oriel',seed,.235);
    plane(face,0,l.lo-.53,l.lo-.14,.024,l.w+.133,m.terra);
    for (const s of both) {
      box(face,s*(w/2-.074),(l.lo+l.hi)/2,.034,.126,l.hi-l.lo+.46,.125,m.terra);
      for (const d of [.11,.27]) plane(face,s*(w/2-.072),l.hi+d,l.hi+d+.059,.109,.19,m.clay);
    }
  }
  for (const h of [10.35,14.60,18.85]) {
    box(face,0,h-.166,-.213,w+.132,.279,.704,m.clay);
    box(face,0,h-.035,-.198,w+.306,.093,.785,m.terra);
    box(face,0,h+.059,-.211,w+.16,.088,.666,m.rebate);
  }
  // The lower scroll sits on the sill line of the floor above.
  pediment(k,face,0,10.237,.112,w-.16,.663,'scroll');
  if (riverBay) pediment(k,face,0,18.677,.102,w-.18,.754,'peak');
  else {
    for (const s of both) box(face,s*(w*.5-.073),19.199,.019,.182,.56,.204,m.clay);
    for (const u of series(9)) {
      const dx=(u-4)*(w-.36)/8;
      box(face,dx,19.197,-.044,.028,.375,.039,m.iron);
    }
    for (const y of [19.031,19.388]) box(face,0,y,-.043,w-.22,.044,.062,m.iron);
  }
  for (const [i,width] of [w-.57,w-.33,w-.15,w+.011].entries()) {
    box(f,x,6.084+.095*i,z*(.28+i*.044),width,.082,.362+.059*i,m.terra);
  }
}

function pier(k: Studio, f: Face, x: number, carved = false, width = 1.06) {
  const { box, plane, m, oval, skin }=k;
  const shaft=carved?m.carve:m.clay, cap=carved?m.pale:m.terra;
  const g=shift(f,x);
  box(g,0,23.474,.081,width,8.801,.343,shaft);
  for (const s of both) {
    box(g,s*(width/2-.033),23.384,.235,.077,7.843,.103,cap);
    for (let y=19.93; !carved && y<26.82; y+=.61) {
      const a=s*(width/2+.119), b=s*(width/2-.017);
      const edge=s<0?[a,b]:[b,a];
      const point=(u: number,h: number) => g(u,h,u===a?.002:.228);
      k.quad(point(edge[0],y),point(edge[1],y),point(edge[1],y+.078),point(edge[0],y+.078),m.terra);
    }
  }
  for (const [h,scale,d] of [[19.08,1.19,.276],[19.31,1.14,.235],[19.445,1.03,.199],
    [27.033,1.06,.193],[27.184,1.18,.229],[27.409,1.295,.277],[27.555,1.197,.292]]) {
    box(g,0,h,d,width*scale,.141,d+.126,cap);
  }
  for (let i=0;i<4;++i) box(g,0,18.008+i*.17,.112+i*.037,width*(.681+i*.153),.154,.264+i*.089,cap);
  if (carved) {
    // Tapering wreaths below the capitals of the four central pilasters.
    plane(g,0,25.571,26.978,.256,.019,m.rebate);
    for (const [j,y] of [25.674,26.079,26.542].entries()) {
      const r=.127+.024*j;
      for (const i of series(6)) {
        const flower=(a: number,t: number): Point=>[Math.cos(a)*r*t,y+Math.sin(a)*r*t*1.073];
        const a=i*Math.PI/3+j*.367;
        skin(g,[flower(a,.213),flower(a+.483,.895),flower(a,1.349),flower(a-.483,.895)],.277,m.rebate);
        skin(g,[flower(a,.302),flower(a+.38,.828),flower(a,1.24),flower(a-.346,.898)],.312,m.pale);
      }
      oval(g,0,y,.331,r*.893,r*.931,m.carve,8);
    }
    for (const s of both) {
      volute(k,g,s*.12,26.839,.326,.114,-s,m.rebate);
      for (const y of [25.941,26.326]) {
        skin(g,[[0,y-.048],[.178*s,y+.036],[.246*s,y+.187],[.097*s,y+.085]],.292,m.carve);
      }
    }
  }
}

function drain(k: Studio, f: Face, x: number, head: number) {
  const { box, m, rod }=k;
  const d=.209;
  for (const [lo,hi,u] of [[.041,5.631,x],[6.278,18.381,x],[19.028,27.96,head]]) {
    box(f,u,(lo+hi)/2,d,.103,hi-lo,.127,m.iron);
    for (let h=lo+.31;h<hi;h+=2.75) box(f,u,h,d,.159,.063,.159,m.iron);
  }
  // The two broad cornices project beyond the straight runs. Offset
  // around them, returning beside the paired upper-storey pilasters.
  for (const y of [6.1,18.85]) {
    const u=y===6.1?x:head;
    rod(f,[x,y-.49,d],[x,y-.253,.419],.106,m.iron);
    rod(f,[x,y-.294,.419],[x,y+.021,.419],.108,m.iron);
    rod(f,[x,y-.021,.419],[u,y+.205,d],.106,m.iron);
  }
  box(f,head,27.751,.207,.231,.317,.286,m.iron);
  box(f,x,.019,.229,.126,.166,.203,m.iron);
}

function centre(k: Studio) {
  const { box, m, plane, skin }=k;
  const f=shift(north,axis);
  for (const s of both) {
    const p=shift(f,s*3.771);
    const slots = [1,2,3].map(i=>opening(0,.296,i));
    skin(p,rect(0,2.355,6.091,18.984),.24,m.clay,slots.map(l=>line(l)),.252,true,m.rebate);
    for (const [i,l] of slots.entries()) {
      plane(p,0,l.lo,l.hi,.019,l.w,m.glass[i===1?1:0]);
      if(i!==0) {
        const y=i===1?14.302:18.735;
        if(i===1) pediment(k,p,0,y,.273,1.5,.318,'peak');
        box(p,0,y-.14,.276,2.392,.22,.268,m.terra);
      }
    }
    box(p,0,23.495,.04,.424,8.741,.151,m.clay);
    for (const j of both) pier(k,p,j*.538,true,.672);
    pediment(k,p,0,18.574,.494,1.984,.698,'scroll');
    for (const j of both) {
      box(p,.49*j,19.463,.354,.268,.239,.315,m.iron);
      plane(p,.49*j,19.456,19.556,.52,.186,m.lamp);
    }
    skin(p,[[-.235,8.207],[-.235,8.541],[-.503,9.039],[-.503,9.581],
      [.503,9.581],[.503,9.039],[.235,8.541],[.235,8.207]],.342,m.carve,[],.189,true);
    for (const [y,w,h] of [[9.581,1.246,.091],[9.483,1.116,.062],[9.138,1.078,.082],[9.056,1.157,.061]]) {
      box(p,0,y,.372,w,h,.338,m.carve);
    }
    for (let j=-5;j<=5;++j) plane(p,.08*j,9.195,9.456,.358,.028,m.rebate);
    for (const t of both) {
      const u=(v:number)=>t*v;
      skin(p,[[u(.069),8.451],[u(.453),8.84],[u(.376),8.986],[u(.153),8.877]],
        .424,m.pale,[],.087,true);
      volute(k,p,u(.326),8.832,.444,.12,t,m.rebate);
      volute(k,p,u(.101),8.593,.458,.133,-t,m.rebate);
    }
    k.oval(p,0,8.795,.482,.169,.378,m.carve);
    k.oval(p,0,8.803,.499,.107,.281,m.pale);
  }
}

export function upperStoreys(k: Studio) {
  const { skin, m, box, course }=k;
  // Alternate between twin round heads and twin flat heads in the attic.
  // Beneath them the fifth floor has one large opening and one pediment.
  function elevation(f: Face, x: number, w: number, positions: number[], seed: number, east = false) {
    for (let row=1; row<=5; ++row) {
      const holes: Plan[]=[];
      const cut=(l: Aperture, style: Parameters<typeof light>[4], n: number) => {
        holes.push(line(l));
        light(k,f,l,row,style,n);
      };
      for (const [i,u] of positions.entries()) {
        const projection=east?i===0:oriel(i);
        const id=seed+i;
        if(row<=3 && projection) {
          if(row===1) bayWindow(k,f,u,id,east);
          // The existing projecting sash also needs a throat through the flat backing.
          if (residenceWindow(row,id)) holes.push(line(opening(u,(east?2.62:2.44)-1.014,row)));
        } else if(row===5 && !east && !projection) {
          for (const s of both) cut(opening(u+s*.915,1.436,row,.69),'bow',id+s);
        } else if(row===5 && projection) {
          for (const s of both) cut(opening(u+s*.827,1.268,row),'flat',id+s);
        } else {
          cut(opening(u, row===4?2.235:2.174,row,row===4?.138:0),projection?'bow':'flat',id);
        }
      }
      if (!east) {
        for (const s of both) cut(opening(axis+s*1.294,1.46,row,row===4?.127:0),'bow',19+s);
        cut(opening(.661,.848,row,row===5?.43:0),'tower',22);
      }
      const top=row===5?roofY:levels[row+1]-.098;
      skin(f,rect(x,w,levels[row]-.098,top),0,m.ivory,holes,.226,false,m.terra);
    }
  }
  elevation(north,span/2,span,bays,1);
  elevation(river,0,riverWidth,[-3.16,2.11],27,true);
  for (const x of pilasters) pier(k,north,x);
  for (const x of [-5.53,-.516,5.294]) pier(k,river,x,false,.917);
  for (const [x,head] of [[1.39,2.295],[11.081,10.405],[20.82,21.49],[30.231,30.231],
    [40.594,40.594],[50.59,51.214],[59.468,58.812],[69.64,69.64]]) drain(k,north,x,head);
  drain(k,river,-.512,-1.124);
  drain(k,river,5.459,4.633);
  centre(k);

  for (const tower of [eastTower,westTower]) {
    for (const [i,p] of tower.slice(1).entries()) {
      const f=side(tower[i],p), w=length(tower[i],p);
      const windows=series(5).map(j=>opening(0,Math.min(1.216,w*.486),j+1,j===4?.597:j===3?.12:0));
      skin(f,rect(0,w,6.002,roofY),0,m.ivory,windows.map(l=>line(l)),.224,false,m.terra);
      for (const [j,l] of windows.entries()) {
        light(k,f,l,j+1,'tower',38+i+(tower===westTower?5:0));
        if(j<4) box(f,0,l.lo-.368,.021,l.w+.252,.466,.081,m.clay);
      }
    }
  }
  // Whole-perimeter profiles. The tall dark strip in each cornice is the
  // recessed soffit, not a second strip painted onto its front.
  function storeyBands(points: Plan, top: number) {
    for (const [i,y] of levels.slice(1,top+1).entries()) {
      const major=i===0||i===3||i===5;
      const topStone=i===0?m.carve:m.terra;
      course(points,y,[[.009,-.497],[.078,-.412],[.078,-.328],[.131,-.29],
        [.131,-.204],[major?.35:.225,-.153],[major?.35:.225,-.062],[.01,-.035]],topStone);
      course(points,y,[[.011,-.221],[.167,-.208],[.167,-.181],[.019,-.163]],m.rebate);
      if(i===4) continue;
      if(i!==top-1) course(points,y,[[.008,.622],[.077,.638],[.077,.703],[.008,.744]],m.terra);
    }
  }
  storeyBands(shell,6);
  storeyBands(annex,4);
  for (const y of [6.061,10.295,14.538,18.773]) {
    course(shell,y,[[.01,-.044],[.141,-.034],[.141,.08],[.008,.116]],m.clay);
  }
  for (const f of [north,river]) {
    const w=f===north?span:riverWidth;
    const start=f===north?0:-w/2;
    box(f,start+w/2,27.539,.034,w,.58,.157,m.clay);
    box(f,start+w/2,27.584,.11,w+.053,.188,.248,m.terra);
    box(f,start+w/2,27.264,.036,w+.031,.092,.192,m.terra);
    const n=Math.floor(w/.294);
    for (const i of series(n)) k.strip(f,start+(i+.5)*w/n,27.329,27.503,.108,.222,.149,m.terra,'dentil');
  }
}

// The plan shows a wider stair landing in the south wall and a low, stepped
// west return next to the new office block. Back-of-house openings and
// finishes are estimates. The projection behind the stair stays in the lot.
export function serviceWalls(k: Studio) {
  const { skin, m, box }=k;
  function run(A: Point, B: Point, top: number, centres: number[], seed: number, main = false) {
    const w=length(A,B), f=side(A,B), wall=rect(0,w,6.002,levels[top]);
    const holes: Plan[]=[];
    for (const [i,x] of centres.entries()) {
      for (let row=1;row<top;++row) {
        const l=opening(x,main?2.61:row===5?1.55:1.768,row);
        holes.push(line(l));
        light(k,f,l,row,main?'flat':'back',seed+i,.162);
      }
    }
    skin(f,wall,0,m.ivory,holes,.164,false,m.terra);
    if (!main) {
      const doors=centres.map((x,i)=>({ x,w:i===1?2.12:1.28,lo:i===1?-.145:1.1,hi:3.712 }));
      skin(f,rect(0,w,-.73,6.002),0,m.ashlar,doors.map(l=>line(l)),.17);
      for (const [i,l] of doors.entries()) {
        if (i===1) {
          k.plane(f,l.x,l.lo,l.hi,-.156,l.w,m.iron);
          box(f,l.x,1.29,-.111,.038,2.57,.062,m.brass);
          for (const j of series(6)) k.plane(f,l.x,2.68+j*.128,2.7+j*.128,-.125,l.w-.27,m.shadow);
        } else sash(k,f,l,-.162,1,m.glass[0],true);
      }
    }
  }
  const [nw,sw,westWall,westBay,eastBay,eastWall]=shell.slice(-6);
  run(nw,sw,6,[-5.27,-.14,4.81],51);
  run(sw,westWall,6,[14.99,10.21,5.52,.87,-3.02,-6.81,-10.93,-15.04],55);
  run(westWall,westBay,6,[],64);
  run(westBay,eastBay,6,[-2.14,2.14],65);
  run(eastBay,eastWall,6,[],67);
  run(eastWall,shell[0],6,[-13.2,-8.2,-3.23,1.74,6.71,11.65],68);
  run(annex[0],annex[1],4,[.33],74,true);
  run(annex[1],annex[2],4,[-3.3,2.7],75);
  run(annex[2],annex[3],4,[.46],77);
}
