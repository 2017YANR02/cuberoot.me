import { between, front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import {
  arc, floor, galleryLength, horizontal, linkDepth, pair, pavement, rect, series, terrace, turn, type House,
} from './space-bund-fenghua-kit';
import { capital, doorPair, fan, sash } from './space-bund-fenghua-detail';

function oldSide(h: House, f: Face, span: number, count: number) {
  const {m,skin,box,pane,post}=h;
  const pitch=(span-1.645)/count, holes: Plan[]=[];
  for (const i of series(count)) {
    const x=(i-(count-1)/2)*pitch;
    const clr=(j:number)=>(i*3+j*2)%5===2?m.warm:m.sky;
    if (count===6 && !i) {
      for (const s of pair) sash(h,f,holes,x+s*.784,.532,1.451,4.507,.58,clr(0),1);
    } else sash(h,f,holes,x,.769,1.45,4.274,.793,clr(0),1);
    box(f,x,1.381,.023,i===0&&count===6?2.953:1.838,.113,.451,m.stone);
    sash(h,f,holes,x,.872,6.992,9.126,.873,clr(1),1);
    sash(h,f,holes,x,.973,11.882,14.625,0,clr(2));
    sash(h,f,holes,x,.961,15.912,17.89,.973,clr(3),1);
    sash(h,f,holes,x,.912,21.928,23.204,.914,clr(4),1);
    for (const y of [6.912,11.823,15.837,21.861]) box(f,x,y,.026,2.17,.122,.358,m.stone);
    box(f,x,14.709,.018,2.156,.205,.428,m.trim);
    for (const k of [-1,1]) pane(f,x+k*.936,6.645,.021,.073,.381,m.fired);
    for (const j of series(8)) {
      const gap=pitch-1.563;
      if (i && (i!==1 || count!==6))
        box(f,x-pitch/2,.469+.536*j,.009,gap,.511,.056,m.fired);
    }
  }
  skin(f,rect(0,span,-.126,terrace),0,m.brick,holes);
  for (const i of series(count+1)) {
    const x=(i-count/2)*pitch;
    const w=i===0 || i===count ? .707 : .526;
    for (const [lo,hi] of [[6.304,10.932],[11.211,19.797],[20.32,24.917]]) {
      box(f,x,(lo+hi)/2,.068,w,hi-lo,.164,m.fired);
      capital(h,f,x,hi-.04,.126,w);
    }
    if (i!==1 && i!==count-1) continue;
    const u=x+(i===1?-.388:.388);
    post(f,u,.178,.181,.066,19.643,m.bronze);
    for (const y of [1.21,4.2,8.364,13.048,16.437,19.562])
      box(f,u,y,.116,.151,.086,.223,m.bronze);
  }
}

// The general Bund paving stops north of this block. Keep these stone
// aprons within the mapped footpaths, with a continuous tread at each door.
function doorApron(h: House, f: Face, x: number, width: number, depth: number) {
  const {m,box,pane}=h;
  const top=pavement+.008, p=horizontal(f);
  box(f,x,top-.111,depth/2,width,.222,depth,m.paving);
  const courses=5, row=depth/courses, cols=Math.round(width/1.14), pitch=width/cols;
  for (const i of series(courses)) {
    if (i) pane(p,x,-i*row,top+.003,width,.014,m.slate);
    for (let j=i%2 ? .5 : 1; j<cols; j++)
      pane(p,x+(j-cols/2)*pitch,-(i+.5)*row,top+.003,.014,row-.014,m.slate);
  }
  pane(p,x,-depth+.049,top+.004,width,.087,m.stone);
}

function northGate(h: House, f: Face, x: number, holes: Plan[]) {
  const {m,box,strip,skin,pane,print,jamb}=h;
  doorApron(h,f,x,10.28,2.36);
  const portal=rect(x,2.547,.073,4.193);
  holes.push(portal);
  jamb(f,portal,.274,-.862,m.cream);
  for (const s of pair) {
    box(f,x+s*1.799,2.518,.161,.866,5.175,.43,m.trim);
    for (const i of series(7)) pane(f,x+s*(1.461+i*.107),2.498,.379,.028,3.78,m.stone);
    capital(h,f,x+s*1.8,4.892,.336,.804,true);
    box(f,x+s*1.82,.441,.133,.943,.746,.677,m.stone);
    for (const y of [1.24,1.913,2.586,3.259,3.932])
      box(f,x+s*1.366,y,.074,.21,.659,.452,m.trim);
  }
  box(f,x,4.553,.136,2.723,.702,.449,m.trim);
  fan(h,f,x,4.876,.267,1.488,m.white,m.cream);
  const crown=arc(x,4.876,2.217,2.084,26);
  skin(f,crown,.228,m.trim);
  strip(f,crown,.25,.219,m.cream,.174);
  strip(f,arc(x,4.876,1.546,1.538,24),.266,.097,m.stone,.057);
  print(f,'1906',x,6.653,.283,.926,.203,m.ink);
  print(f,'22',x,4.545,.367,.443,.347,m.brass);
  for (const i of series(3))
    box(f,x,pavement+.065+i*.15,.632-i*.364,2.532,.17,.364,m.stone);
  box(f,x,floor-.167,-.561,2.536,.334,.566,m.marble);
  doorPair(h,f,x,floor+.009,-.807,2.468,2.766,true);
  box(f,x,3.459,-.791,2.55,.087,.155,m.bronze);
  pane(f,x,3.817,-.813,2.538,.712,m.glass);
  for (const s of pair) box(f,x+s*.631,3.828,-.775,.042,.695,.073,m.bronze);
}

// The secondary entrance opens into the third bay of the inner street.
// Preserve the slight divergence between Xinyong'an Road and the central
// passage when cutting its door and aligning the transverse hall.
function warehouse(h: House, f: Face, span: number, count: number, north = false) {
  const {skin,box,m,flare}=h;
  const holes: Plan[]=[];
  const step=span/count;
  const door=(linkDepth+10)*Math.hypot(1,flare)-span/2;
  if (north) northGate(h,f,door,holes);
  for (const i of series(count)) {
    const x=step*(i+.5)-span/2;
    const mat=(j:number)=>(i*7+3*j)%11<4?m.warm:m.sky;
    const nearDoor=north && Math.abs(x-door)<2.98;
    if (!nearDoor) sash(h,f,holes,x,.788,1.483,4.171,.777,mat(0),north?1:0);
    if (!north || Math.abs(x-door)>2.31) sash(h,f,holes,x,.85,6.94,8.713,.85,mat(1));
    else if (Math.abs(x-door)<1.6) sash(h,f,holes,door,.843,7.277,8.836,.843,m.sky,1);
    sash(h,f,holes,x,.845,11.214,13.897,0,mat(2));
    sash(h,f,holes,x,.851,15.412,17.288,.857,mat(3));
    sash(h,f,holes,x,.858,20.288,22.201,.866,mat(4));
    if (north && !nearDoor) {
      for (const y of [1.412,6.859,11.156,15.364])
        box(f,x,y,.017,2.146,.115,.328,m.stone);
    }
  }
  skin(f,rect(0,span,-.118,terrace+.342),0,m.fired,holes);
  skin(f,rect(0,span,terrace-.06,terrace+.342),-.067,m.brick,[],true);
  for (const i of series(count+1)) {
    const x=step*(i-count/2);
    if (north && Math.abs(x-door)<2.244) continue;
    const w=i===0 || i===count ? .341:.592;
    const u=x-(i===0 ? -.173 : i===count ? .173 : 0);
    box(f,u,11.947,.056,w,23.868,.176,m.brick);
    if (north) capital(h,f,u,23.803,.159,w);
  }
  for (const y of [5.742,10.333,19.039,24.009,terrace-.26,terrace+.342]) {
    const mat=y>terrace?m.slate:m.stone;
    if (north && y===5.742) {
      for (const s of pair) {
        const w=span/2-s*door-2.22;
        box(f,door+s*(2.22+w/2),y,.103,w,.22,.413,mat);
      }
    } else box(f,0,y,.103,span+.151,.224,.412,mat);
  }
}

function pavilion(h: House) {
  const {g,m,east,box,pane,post}=h;
  // Flat roof terrace and a set-back polygonal glazed pavilion as seen
  // from above. The paved area continues around both angled corners.
  const pavilion: Plan=[[-8.81,-6.614],[6.517,-6.614],[9.269,-8.719],[9.269,-20.211],
    [-6.614,-23.232],[-8.81,-15.64]].map(p=>planPoint(east,p[0],p[1]));
  for (const [i,p] of pavilion.entries()) {
    const q=pavilion[(i+1)%pavilion.length],f=front(q,p);
    const w=length(p,q), n=Math.ceil(w/1.287);
    for (const j of series(n)) {
      const u=w*((j+.5)/n-.5);
      pane(f,u,terrace+1.597,-.021,w/n+.004,3.199,i===0&&j%4===1?m.warm:m.sky);
      box(f,u-w/(2*n),terrace+1.608,0,.062,3.208,.094,m.iron);
    }
    box(f,0,terrace+.138,.018,w,.267,.157,m.slate);
    box(f,0,terrace+2.865,.014,w,.063,.116,m.iron);
    box(f,0,terrace+3.224,.068,w+.171,.278,.41,m.slate);
  }
  g.extrude({points:pavilion},terrace+3.193,.157,m.paving);
  box(east,0,terrace+3.49,-14.811,13.76,.346,10.759,m.stone);
  box(east,0,terrace+3.693,-14.811,13.873,.077,10.889,m.paving);
  for (const i of series(5)) {
    box(east,12.481,terrace+.546,-11.363-i*2.029,2.446,1.072,1.71,m.slate);
    post(east,12.481,terrace+1.076,-11.363-i*2.029,.693,.073,m.iron,.703,20);
    for (const s of pair) box(east,12.481+s*.482,terrace+1.166,-11.363-i*2.029,.044,.041,1.601,m.stone);
  }
  for (const x of [-10.434,-5.332,5.328,10.269]) {
    post(east,x,terrace,-3.911,.314,.08,m.iron);
    post(east,x,terrace+.071,-3.911,.061,.661,m.iron);
    post(east,x,terrace+.714,-3.911,.528,.043,m.timber,.528,16);
    for (const s of pair) {
      box(east,x+s*.902,terrace+.444,-3.911,.513,.09,.501,m.timber);
      box(east,x+s*1.122,terrace+.679,-3.911,.067,.487,.489,m.timber);
      for (const j of pair) box(east,x+s*.903,terrace+.212,-3.911+j*.211,.338,.433,.046,m.iron);
    }
  }
}

export function envelope(h: House) {
  const {g,m,plan,wings,box,pane,gallery}=h;
  const [se,ne,nw,sw]=plan, [,,rearN,clipped,rearS]=wings;
  doorApron(h,h.east,0,2*h.half,2.703);
  oldSide(h,front(nw,ne),length(nw,ne),6);
  oldSide(h,front(se,sw),length(se,sw),8);
  warehouse(h,front(rearN,nw),length(rearN,nw),13,true);
  warehouse(h,front(rearS,clipped),length(rearS,clipped),9);
  warehouse(h,front(sw,rearS),length(sw,rearS),12);
  warehouse(h,front(clipped,rearN),length(clipped,rearN),1);
  for (const [a,b] of [[se,ne],[ne,nw],[sw,se]]) {
    const f=front(b,a), span=length(a,b);
    for (const [y,height,depth,mat] of [
      [6.264,.166,.293,m.stone],[6.352,.067,.357,m.trim],
      [10.979,.121,.246,m.stone],[11.127,.192,.311,m.trim],
      [19.915,.231,.263,m.shade],[20.058,.088,.42,m.stone],[20.221,.189,.532,m.shade],
      [24.998,.162,.334,m.shade],[25.113,.116,.401,m.stone],[25.265,.157,.525,m.shade],
      [25.419,.214,.673,m.stone],
    ] as const) box(f,0,y,depth*.45,span+.48*depth,height,depth,mat);
    box(f,0,25.911,-.14,span,.953,.288,m.brick);
    box(f,0,26.396,-.119,span+.091,.094,.377,m.fired);
    pane(f,0,26.742,-.143,span,.681,m.glass);
    box(f,0,27.09,-.152,span+.04,.057,.093,m.slate);
    const n=Math.ceil(span/1.371);
    for (const i of series(n)) box(f,(i/n-.5)*span,26.741,-.148,.048,.697,.07,m.slate);
  }
  const rear=front(sw,nw);
  box(rear,0,25.378,-.161,length(sw,nw),1.654,.338,m.brick);
  box(rear,0,26.206,-.139,length(sw,nw),.097,.456,m.stone);
  // Inset the slab edges behind the brickwork. The atrium opening is
  // physically cut out of the roof all the way to the painted end wall.
  const inset = (ring: Plan): Plan => {
    const centre = between(ring[0],ring[2],.5);
    return ring.map(p=>between(p,centre,.002));
  };
  g.extrude({points:inset(plan)},terrace-.228,.228,m.paving);
  const cut=rect(0,4.55,-galleryLength-.042,.037).map(([x,z])=>planPoint(gallery,x,z));
  g.extrude({points:inset(wings),holes:[cut]},terrace-.172,.172,m.slate);
  for (const s of pair) for (const i of series(3)) {
    const x=s*9.268,z=-6.463-12.316*i;
    box(gallery,x,terrace+.708,z,5.415,1.417,5.284,m.paving);
    box(gallery,x,terrace+1.47,z,5.478,.171,5.362,m.slate);
    for (const k of series(5))
      box(gallery,x,terrace+.312+k*.174,z+2.662,4.712,.112,.076,m.iron);
    const side=turn(gallery,-s,x-s*2.714,z);
    box(side,0,terrace+.687,0,4.57,.896,.066,m.iron);
  }
  pavilion(h);
}
