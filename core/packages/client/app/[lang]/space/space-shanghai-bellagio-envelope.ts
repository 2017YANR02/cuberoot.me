import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, localFace, panel, planPoint, sides, wall, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import { ground, lago, king, levels, pane, type Hotel } from './space-shanghai-bellagio-kit';

type Opening = 'arrival' | 'restaurant' | 'bedroom';
type Run = [a: Point,b: Point,bays: number,opening?: Opening];
const lowBands: [number,number][] = [[0,1],[1,3],[3,5]];
const highBands: [number,number][] = [[5,8],[8,10]];

function bay(h: Hotel, face: Face, left: number, width: number, from: number, to: number, seed: number, balcony: boolean) {
  const {g,m}=h;
  const bottom=levels[from], top=levels[to], height=top-bottom;
  const broad=from===0 || from===5;
  const w=width*(broad?.712:to<=5?.559:.621);
  // Black bronze spandrels sit behind the deep stone jambs. The uninterrupted
  // two- and three-storey slots are a distinct feature of this hotel.
  pane(g,face,width+.013,height+.013,[left+width/2,bottom+height/2,-.386],m.iron);
  for (let row=from;row<to;row++) {
    const y=levels[row], span=levels[row+1]-y;
    const occupied=((row*53+seed*73+row*seed*17)%127)<43;
    const sill=y+(row===0?.18:.379);
    const view=span-(row===0?.9:1.15);
    const x=left+width*.5;
    pane(g,face,w,view,[x,sill+view*.5,-.361],occupied?m.lit:m.night);
    for (const sign of [-1,1]) {
      pane(g,face,.061,view,[x+sign*w*.262,sill+view*.5,-.305],m.iron);
    }
    pane(g,face,w,.068,[x,sill+.738*view,-.298],m.iron);
    if (row>from) pane(g,face,w,.049,[x,y-.27,-.28],m.gold);
  }
  const side=(width-w)/2;
  for (const direction of [-1,1]) {
    const jamb=left+width/2+direction*w/2;
    const edge=jamb+direction*side;
    const cheek: Plan=[planPoint(face,jamb,-.416),planPoint(face,jamb,.081),planPoint(face,edge,.081)];
    wall(g,direction===1?cheek.reverse():cheek,bottom,top,m.stone,undefined,false);
  }
  if (from===3 && balcony) {
    // Short iron Juliet balconies above the two-storey podium windows.
    const x=left+width*.5,y=levels[4];
    panel(g,face,[width+.007,.84,.583],[x,y-.272,-.082],m.stone);
    panel(g,face,[w+.164,.191,.827],[x,y+.16,.286],m.iron);
    panel(g,face,[w+.108,.063,.075],[x,y+1.132,.648],m.iron);
    for(const sign of [-1,1]) {
      panel(g,face,[.061,.935,.063],[x+sign*w*.5,y+.702,.648],m.iron);
    }
    pane(g,face,w,.79,[x,y+.694,.637],m.glass);
    for(let i=-2;i<=2;i++) pane(g,face,.041,.826,[x+i*w/6,y+.688,.656],m.iron);
  }
  if (from===1 || from===5 || from===8) {
    const x=left+width/2;
    pane(g,face,w+.2,.108,[x,bottom+.17,-.009],m.trim);
    if (seed%3===0 && from===8) {
      panel(g,face,[w+.455,.179,1.03],[x,bottom+.138,.135],m.trim);
      for (const y of [.317,1.09]) panel(g,face,[w+.322,.055,.068],[x,bottom+y,.596],m.iron);
      for (let j=-3;j<=3;j++) pane(g,face,.045,.731,[x+w*j*.156,bottom+.699,.598],m.iron);
    }
  }
}

// Returns are deliberately kept in the plan, including the short offset at
// each side of the river colonnade and both northern service recesses.
function elevation(h: Hotel, run: Run, start: number, end: number, seed: number, sharedJambs=false) {
  const {g,m}=h, [a,b,count,opening]=run;
  const face=front(a,b), w=length(a,b);
  if (!count) {
    panel(g,face,[w+.042,levels[end]-levels[start]+.021,.61],
      [0,(levels[start]+levels[end])/2,-.248],m.stone);
    return;
  }
  const pitch=w/count;
  for (const [lo,hi] of (start<5?lowBands:highBands)) {
    const from=Math.max(lo,start), to=Math.min(hi,end);
    if (from>=to) continue;
    const cut=from===0 && opening==='arrival' || from===5 && opening==='restaurant' || from===8 && opening==='bedroom';
    if (cut && to===from+1) continue;
    const first=cut?from+1:from;
    for (let i=0;i<count;++i) {
      bay(h,face,-w/2+i*pitch,pitch,first,to,seed*17+i,[9,12,14,18,20].includes(seed));
    }
    const bottom=levels[first], top=levels[to];
    const storey=first===0;
    for (let i=0;i<=count;i++) {
      const u=(i-count*.5)*pitch;
      const endPier=i===0||i===count;
      // The adjacent runs already own both jambs of these collinear bays.
      if (endPier && (opening==='arrival' || sharedJambs)) continue;
      const width=(endPier?.47:.272)*Math.min(1,pitch*.24);
      panel(g,face,[width,top-bottom-.193,.41],[u,(top+bottom)/2,.089],storey?m.iron:m.pier);
      if (!storey && (endPier || first===5 || first===1)) {
        pane(g,face,width*.85,.086,[u,bottom+.224,.303],m.amber);
      }
    }
    panel(g,face,[w+.015,.233,.68],[0,top-.083,-.071],m.trim);
    const reveal=to===1 || to===8 || to===3;
    if (reveal) {
      panel(g,face,[w+.026,.222,.974],[0,top-.285,.047],m.pier);
      panel(g,face,[w+.031,.062,.093],[0,top-.168,.445],m.amber);
    }
  }
}

function podium(h: Hotel) {
  const {g,m,ring}=h;
  const p:Plan=[...ring.slice(0,8),[53.88,-25.28],[53.88,-15.45],[53.88,13.05],[53.88,21.92],
    [47.25,31.44],...ring.slice(24)];
  // The diagonal chord under the lantern intersects the octagon. It is
  // intentionally hidden below the dining room, not a second facade.
  const bays=[10,0,6,0,8,0,8,2,1,5,0,0,5,0,3,0,6,0,3,0,5];
  g.extrude({points:p},0,ground,m.stone);
  g.extrude({points:p},lago-.386,.386,m.pavers);
  sides(p,(a,b,i,w)=>{
    elevation(h,[a,b,bays[i],i===9?'arrival':undefined],0,5,i);
    const f=front(a,b);
    if (i!==11) {
      panel(g,f,[w,.28,.832],[0,lago-.14,.023],m.trim);
      if (w>3) {
        panel(g,f,[w,.053,.134],[0,lago-.357,.393],m.iron);
        panel(g,f,[w,.068,.109],[0,lago-.446,.344],m.amber);
      }
    }
    if (i===16) colonnade(h,f,w);
    if (i===12 || i===20) {
      const half=i===12?1:-1;
      const width=w*.71;
      panel(g,f,[width,.17,1.33],[-half*(w-width)/2,4.37,.678],m.iron);
      for (let k=0;k<5;k++) {
        const x=width*(k/4-.5)-half*(w-width)/2;
        g.beam(f(x,4.41,1.13),f(x,5.1,.12),.047,m.gold);
      }
    }
  });
}

function colonnade({g,m}:Hotel, f:Face, w:number) {
  for (let i=-3;i<=3;i++) {
    const u=i*w/6;
    panel(g,f,[.962,16.022,.85],[u,13.598,.63],m.pier);
    for (const s of [-1,1]) {
      panel(g,f,[.13,15.82,.247],[u+s*.37,13.58,1.125],m.trim);
      panel(g,f,[.042,15.54,.032],[u+s*.251,13.47,1.083],m.iron);
    }
    for (const y of [5.59,21.56]) {
      panel(g,f,[1.27,.49,1.23],[u,y,.629],m.trim);
      panel(g,f,[1.47,.103,1.38],[u,y+.248,.62],m.gold);
    }
    panel(g,f,[.65,.081,.181],[u,5.96,1.12],m.amber);
    if (i===3) continue;
    panel(g,f,[w/6-.083,.12,3.67],[u+w/12,4.31,1.806],m.iron);
    panel(g,f,[w/6-.19,.068,.087],[u+w/12,4.264,3.628],m.gold);
    panel(g,f,[w/6-.31,.055,.19],[u+w/12,4.237,3.186],m.amber);
    g.beam(f(u,6.32,1.15),f(u,4.37,3.66),.074,m.iron);
  }
  panel(g,f,[w+.64,.277,1.31],[0,21.96,.541],m.trim);
}

// The central guest-room bays set back twice. The ninth-floor suite shares
// its real aperture with the room itself, as does the restaurant below.
function upper(h:Hotel, font:Font, recessed:boolean) {
  const {g,m}=h, top=recessed?10:8, low=recessed?8:5;
  const terraceZ=recessed?12:16.37, inlet=recessed?41.95:39.68;
  const p:Plan=[
    [-53.8,-20.46],[-32.87,-20.46],[-32.87,-23.52],[3.63,-23.52],
    [3.63,-25.54],[36.94,-25.54],[36.94,-22.68],[45.26,-22.68],
    [45.26,-9.09],[inlet,-9.09],[inlet,4.75],[45.26,4.75],[45.26,18.18],
    [32.17,18.18],[32.17,16.51],[21.18,16.51],[21.18,17.53],[8.73,17.53],
    [8.73,terraceZ],[3.15,terraceZ],[-3.15,terraceZ],[-16.51,terraceZ],
    [-16.51,16.92],[-29.15,16.92],[-29.15,14.58],[-40.39,14.58],[-40.39,16.02],[-53.8,16.02],
  ];
  const bays=[5,0,8,0,7,0,2,3,1,3,1,3,3,0,0,0,3,0,1,1,3,0,3,0,3,0,3,8];
  sides(p,(a,b,i,w)=>{
    const opening=i===19 && recessed?'bedroom':i===16 && !recessed?'restaurant':undefined;
    elevation(h,[a,b,bays[i],opening],low,top,i+29,i===19);
    const f=front(a,b);
    if (i===9 && !recessed) {
      panel(g,f,[6.745,.412,2.11],[0,31.15,.749],m.trim);
      panel(g,f,[6.477,1.089,.094],[0,31.91,1.677],m.glass);
      panel(g,f,[6.589,.083,.107],[0,32.48,1.677],m.iron);
      for (let j=-2;j<=2;j++) panel(g,f,[.067,1.194,.079],[1.603*j,31.941,1.67],m.iron);
      for(const side of [-1,1]) panel(g,f,[.081,1.109,1.966],[3.201*side,31.919,.75],m.glass);
    }
    if (i===14) {
      panel(g,f,[w-.19,levels[top]-levels[low]-.16,.103],[0,(levels[top]+levels[low])/2,.118],m.pier);
      if (recessed) {
        panel(g,f,[8.823,2.976,.17],[0,37.161,.176],m.pier);
        wordmark(g,f,font,'BELLAGIO',[0,37.84,.261],8.387,1.102,m.mint,{slant:.066,depth:.087,weight:0,spacing:.065});
        wordmark(g,f,font,'SUNING 苏宁',[0,36.33,.264],6.658,.701,m.lamp,{depth:.093,weight:0,curveSegments:2});
      } else {
        for (const s of [-1,1]) {
          panel(g,f,[1.216,8.46,.137],[4.11*s,27.09,.193],m.iron);
          for (let j=0;j<3;j++) pane(g,f,.9,2.24,[4.11*s,24.63+j*2.66,.266],m.night);
        }
      }
    }
    if (recessed) {
      panel(g,f,[w+.233,.52,.888],[0,43.374,.059],m.trim);
      panel(g,f,[w+.079,.102,.146],[0,43.753,.088],m.violet);
    }
  });
  if (recessed) g.extrude({points:p},43.17,.29,m.pavers);
  else {
    // Leave a full-size terrace in front of the river view room.
    g.box([25.26,.328,4.58],[-3.89,king-.164,14.178],m.pavers);
    g.box([2.41,.31,13.89],[40.785,king-.155,-2.17],m.trim);
    for (const x of [-16.48,-3.71,3.74,8.69]) {
      g.box([.131,1.278,4.51],[x,king+.639,14.21],m.glass);
      g.box([.147,.06,4.54],[x,king+1.266,14.214],m.iron);
    }
    for (let i=0;i<=15;i++) {
      g.box([.067,1.153,.081],[-16.46+i*1.675,king+.576,16.394],m.iron);
    }
    g.box([25.196,.078,.108],[-3.897,king+1.151,16.394],m.gold);
    pane(g,localFace(-3.897,16.396,0),25.096,1.052,[0,king+.575,0],m.glass);
  }
}

function crown({g,m}:Hotel, x:number,z:number) {
  // Lavender glass lanterns wrap the stepped corners of the roof.
  for (let dir=0;dir<4;dir++) {
    const face=localFace(x,z,dir*Math.PI/2);
    pane(g,face,5.807,1.529,[0,44.71,2.9035],m.violet);
    for (let j=-3;j<=3;j++) {
      pane(g,face,.161,1.73,[j*.923,44.71,2.919],m.trim);
    }
  }
  g.box([6.263,.467,6.262],[x,43.716,z],m.stone);
  g.box([6.126,.184,6.124],[x,45.56,z],m.trim);
  g.box([4.226,.28,4.227],[x,45.772,z],m.pavers);
}

function roof(h:Hotel) {
  const {g,m}=h;
  for (const x of [-50.93,-25.68,-19.23,11.72,18.38,35.09,42.41]) {
    const z=x< -30?12.98:x<0?13.92:x<30?14.52:15.22;
    crown(h,x,z);
  }
  for (const [x,z] of [[-50.88,-17.45],[-29.86,-20.61],[6.65,-22.48],[33.94,-22.54],[42.37,-19.64]]) crown(h,x,z);
  for (const x of [-38,-18,2,22]) {
    g.box([18.67,2.62,7.29],[x,44.71,-12.95],m.pavers);
    for (let i=0;i<15;i++) {
      g.box([.14,.175,7.58],[x+1.29*(i-7),46.05,-12.95],m.iron);
    }
    for (let i=0;i<5;i++) {
      g.box([18.96,.159,.142],[x,46.173,-15.923+1.48*i],m.iron);
    }
    for(const s of [-1,1]) g.box([19.197,1.76,.41],[x,44.284,-12.95+s*4.09],m.leaf);
  }
  // The roof garden and service grilles are separated by an open walkway.
  for (let i=-3;i<=3;i++) {
    const x=11*i;
    for (const z of [-5.14,8.71]) {
      g.box([10.95,.529,.883],[x,43.685,z],m.stone);
      g.box([10.89,1.241,.866],[x,44.469,z],m.leaf);
    }
    if (i%2===0) continue;
    const z=1.87;
    for (const side of [-1,1]) {
      for (const north of [-1,1]) g.box([.118,2.82,.128],[x+side*4.42,44.8,z+north*3.364],m.iron);
    }
    for (let j=-5;j<=5;j++) g.box([.281,.147,7.359],[x+.901*j,46.204,z],m.iron);
    for (const s of [-1,1]) g.box([9.52,.189,.107],[x,46.064,z+s*3.364],m.iron);
  }
}

export function envelope(h:Hotel, font:Font) {
  podium(h);
  upper(h,font,false);
  upper(h,font,true);
  roof(h);
}
