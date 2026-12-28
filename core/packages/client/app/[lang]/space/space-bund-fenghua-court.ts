import { front, ribbon, type Face, type Plan } from './space-shanghai-block';
import {
  arc, floor, galleryLength, horizontal, light, linkDepth, pair, rect, reverse, series, shift, turn,
  type House,
} from './space-bund-fenghua-kit';
import { capital, grating } from './space-bund-fenghua-detail';
import { pendant, sconce } from './space-bund-fenghua-lobby';

const pitch=4;
const count=galleryLength/pitch;
const glassLine=5.781;
const spring=25.708;

// Shells and rosettes are exposed on the red brick upper storeys. The
// relief gets shallower on the smaller fans of the innermost balcony.
function shell(h: House, f: Face, x: number, y: number) {
  const {m,skin,strip}=h;
  skin(f,arc(x,y,1.283,1.273,12),.027,m.white);
  strip(f,arc(x,y,.778,.768,12),.038,.082,m.cream,.045);
  for (const j of series(9)) {
    const a=(j+.5)*Math.PI/9,c=Math.cos(a),s=Math.sin(a);
    skin(f,[[x+c*.103,y+s*.103],[x+c*.667-s*.068,y+s*.667+c*.068],
      [x+c*.667+s*.068,y+s*.667-c*.068]],.055,m.cream);
  }
  for (const i of series(5)) {
    const a=(i+.5)*Math.PI/5;
    skin(f,arc(x+1.017*Math.cos(a),y+1.017*Math.sin(a),.109,.109,6,0,2*Math.PI).slice(0,6),.061,m.cream);
  }
}

function arcade(h: House, side: number) {
  const {m,box,pane,skin,jamb,strip,gallery}=h;
  const f=turn(gallery,-side,side*2.128,0);
  const centre=-side*galleryLength/2;
  // The buff ground arcade, continuous ashlar on the next tier and
  // brick-and-plaster loggias above have different reveals and balustrades.
  for (const i of series(count+1)) {
    const x=-side*pitch*i;
    box(f,x,3.266,-.364,.877,5.216,.678,m.cream);
    box(f,x,1.287,-.352,1.025,1.269,.84,m.marble);
    box(f,x,1.949,-.352,1.071,.106,.891,m.white);
    box(f,x,5.244,-.342,1.203,.162,.899,m.marble);
    box(f,x,5.417,-.334,1.392,.169,1.008,m.cream);
    for (const j of series(6)) pane(f,x,2.314+j*.489,-.023,.871,.014,m.stone);
    box(f,x,1.999,.054,.394,.021,.079,m.lamp);
    box(f,x,7.992,.039,.579,4.547,.214,m.cream);
    capital(h,f,x,10.129,.098,.643);
    sconce(h,f,x,7.716,.142);
    box(f,x,17.981,.01,.439,14.432,.184,m.white);
    for (const y of [14.811,19.813,24.806])
      box(f,x,y,.058,.647,.186,.249,m.white);
  }
  for (const [y,height,depth,mat] of [
    [5.733,.557,.941,m.marble],[6.084,.212,1.064,m.cream],
    [10.261,.243,.889,m.trim],[10.467,.173,1.086,m.white],[10.653,.226,1.29,m.marble],
    [15.105,.39,1.203,m.white],[20.044,.33,1.154,m.white],[24.969,.384,1.062,m.white],
    [25.495,.404,1.202,m.white],
  ] as const) box(f,centre,y,-.391,galleryLength+.153,height,depth,mat);

  for (const [j,[lo,hi,sill,top,rise]] of [
    [5.791,10.532,6.443,8.674,1.295],
    [10.631,15.124,10.983,13.438,1.29],
    [15.181,20.185,15.716,18.243,1.29],
    [20.121,25.618,20.604,23.126,1.28],
  ].entries()) {
    const holes: Plan[]=[];
    for (const i of series(count)) {
      const x=-side*(i+.5)*pitch;
      const opening=light(x,1.29,sill,top,rise,j?8:12);
      holes.push(opening);
      jamb(f,opening,0,-.533,j?m.shade:m.marble);
      if (j && j!==2) shell(h,f,x,top);
      if (!j || j===2) strip(f,arc(x,top,1.347,rise+.069,12),.008,.122,j?m.white:m.cream,.079);
      pane(f,x,(lo+hi)/2,-2.595,pitch+.006,hi-lo+.018,m.marble);
      pane(f,x,(sill+top)/2,-2.568,2.052,top-sill,(i+j)%3?m.sky:m.warm);
      pane(f,x,(sill+top)/2,-2.537,.072,top-sill,m.iron);
      grating(h,f,x,sill,-.142,2.596,!j && !(i%3));
      if (j) {
        box(f,x,top,.04,2.772,.13,.284,m.white);
        pane(f,x,top+1.529,.031,.213,.426,m.white);
      }
    }
    const wall=rect(centre,galleryLength,lo,hi);
    skin(f,wall,0,j?m.brick:m.cream,holes);
    skin(f,wall,-.533,m.marble,holes,true);
    const shelf=side*3.519;
    box(gallery,shelf,sill-.131,-galleryLength/2,2.791,.253,galleryLength,m.marble);
    box(gallery,shelf,hi-.153,-galleryLength/2,2.824,.272,galleryLength,m.white);
  }
}

// Drape the chain over the same two tapered sections as the display neck.
// A narrow raised ridge catches light even at an oblique viewing angle.
function necklace(h: House, f: Face, x: number, y: number, z: number, high: boolean) {
  const {m,g,post,skin}=h;
  post(f,x,y,z,.151,.361,m.marble,.25,10);
  post(f,x,y+.36,z,.249,.202,m.marble,.092,10);
  const row=(shift: number, lift: number)=>series(9).map(i=>{
    const t=(i-4)/4, a=t*1.227;
    const d=.19+.253*t*t+shift;
    const r=(d<.36 ? .151+.099*d/.361 : .249-.157*(d-.36)/.202)+lift;
    return f(x+r*Math.sin(a),y+d,z+r*Math.cos(a));
  });
  const ridge=row(0,.015);
  ribbon(g,row(.014,-.009),ridge,m.brass);
  ribbon(g,ridge,row(-.014,-.009),m.brass);
  const gem=(w:number):Plan=>[[x-w,y+.143],[x,y+.218],[x+w,y+.143],[x,y+.076]];
  skin(f,gem(.056),z+.212,m.brass);
  skin(f,gem(.034),z+.216,high ? m.green : m.azure);
}

// Recessed boutique windows and a brass hanging rail at the far side of
// the north and south walks. The aisle stays open between the square piers.
function shops(h: House, s: number) {
  const {m,box,pane,post,gallery:g}=h;
  const f=turn(g,-s,s*glassLine,0);
  const lo=s===1?floor:floor+.42;
  const width=glassLine-2.04;
  box(g,s*(2.04+width/2),5.672,-20,width+.016,.257,galleryLength,m.white);
  if (s===1) box(g,3.907,lo-.138,-20,3.748,.276,galleryLength,m.marble);
  else {
    for (const j of series(3)) {
      box(g,-(2.193+j*.32),floor+.07+j*.14,-20,.32,.14,galleryLength,m.marble);
      box(g,-(2.05+j*.32),floor+.117+j*.14,-20,.042,.029,galleryLength-.015,m.trim);
    }
    box(g,-4.387,lo-.219,-20,2.788,.438,galleryLength,m.paving);
  }
  for (const i of series(count)) {
    const x=-s*pitch*(i+.5);
    if (s===1 && i===2) continue;
    const centre=(lo+4.632)/2;
    box(f,x,5.082,.01,pitch,.934,.188,m.marble);
    for (const d of [-1.917,0,1.917]) box(f,x+d,centre,0,.094,4.632-lo,.144,m.iron);
    box(f,x,4.586,0,3.726,.114,.162,m.bronze);
    box(f,x,3.755,.013,3.796,.067,.088,m.bronze);
    box(f,x,lo+.131,.004,3.783,.256,.104,m.iron);
    box(f,x,4.735,.079,1.063,.034,.069,m.lamp);
    if (i%3===0) {
      pane(f,x,centre,-.047,pitch,4.66-lo,m.warm);
      continue;
    }
    pane(f,x,centre,-.042,pitch,4.66-lo,m.glass);
    box(f,x,lo+.206,-1.059,3.951,.411,2.028,m.cream);
    box(f,x,4.491,-.997,3.988,.244,2.07,m.marble);
    pane(f,x,centre,-1.983,4.042,4.671-lo,m.timber);
    for (const j of pair) box(f,x+j*1.966,centre,-1.01,.048,4.598-lo,2.012,m.stone);
    if (i%2===0) {
      // Jewellery busts and a necklace on alternating levels.
      for (const j of [-1,0,1]) {
        const u=x+j*.891, y=lo+(j===0?1.31:1.048);
        post(f,u,lo+.388,-.944,.311,y-lo-.388,m.ink,.311,8);
        necklace(h,f,u,y,-.944,j===0);
      }
    } else {
      box(f,x,3.417,-.985,2.97,.054,.05,m.brass);
      for (const j of pair) box(f,x+j*1.456,3.899,-.985,.037,.996,.035,m.brass);
      for (const j of series(6)) {
        const a=x+(j-2.5)*.419;
        const y=lo+.819+.374*Math.cos(i+j*.84);
        h.strip(f,[[a-.205,3.124],[a,3.429],[a+.204,3.124]],-.968,.027,m.brass);
        h.skin(f,[[a-.2,y],[a+.201,y],[a+.168,3.093],[a,3.192],[a-.163,3.093]],
          -.963,[m.trim,m.marble,m.green,m.timber,m.stone,m.white][j]);
      }
    }
  }
}

function crossPassage(h: House) {
  const {m,box,pane,skin,wings,gallery,northWidth,flare}=h;
  const f=turn(gallery,1,0,-10);
  const line=northWidth+(10+linkDepth)*flare;
  const run=line-.86-glassLine;
  const depth=(u:number)=>line+flare*u-.843*Math.hypot(1,flare);
  const slab: Plan=[[-2,-glassLine],[2,-glassLine],[2,-depth(2)],[-2,-depth(-2)]];
  skin(horizontal(f),slab,floor,m.marble);
  skin(horizontal(f),slab,5.548,m.white,[],true);
  const portal=shift(front(wings[2],wings[1]),(linkDepth+10-46.65/2)*Math.hypot(1,flare));
  skin(reverse(portal,-.843),rect(0,4.307,.48,5.812),0,m.cream,[rect(0,2.533,.564,4.176)]);
  for (const s of pair) {
    const side=turn(f,-s,s*1.979,glassLine), w=depth(s*2)-glassLine;
    const u=s*w/2;
    pane(side,u,3.097,0,w+.035,4.918,m.marble);
    box(side,u,.901,.061,w,.471,.144,m.cream);
    for (const j of series(6)) {
      const a=s*(1.081+j*1.184);
      box(side,a,1.24,.234,1.09,1.172,.371,m.timber);
      box(side,a,1.843,.242,1.131,.105,.412,m.timber);
      box(side,a,1.086,.538,1.109,.097,.43,m.timber);
      box(side,a+s*.482,.887,.537,.132,.46,.396,m.ink);
    }
  }
  for (const i of series(3)) pendant(h,f,0,5.532,glassLine+run*(i+.5)/3,.772);
  for (const s of pair) pane(horizontal(f),s*1.094,-glassLine-run/2,floor+.004,.046,run-.319,m.ink);
}

function lanternRoof(h: House) {
  const {m,box,g,skin,gallery:f}=h;
  const curve=arc(0,spring,2.29,2.093,20);
  const inside=arc(0,spring,2.218,2.016,20), crest=arc(0,spring,2.323,2.121,20);
  const line=(p: Plan,z: number)=>p.map(([x,y])=>f(x,y,z));
  ribbon(g,line(curve,.028),line(curve,-galleryLength-.029),m.glass);
  for (const s of pair) {
    box(f,s*2.371,24.941,-20,.235,1.69,galleryLength+.222,m.white);
    box(f,s*2.31,spring,-20,.337,.218,galleryLength+.247,m.stone);
  }
  box(f,0,spring+2.101,-20,.082,.071,galleryLength+.279,m.slate);
  for (const i of series(21)) {
    const z=-2*i;
    ribbon(g,line(crest,z+.081),line(crest,z-.081),m.slate);
    ribbon(g,line(inside,z-.081),line(inside,z+.081),m.white);
    h.band(f,inside,crest,z+.081,m.white);
    h.band(reverse(f,z-.081),inside,crest,0,m.white);
  }
  for (const z of [0,-galleryLength]) {
    box(f,0,spring-.039,z,4.674,.133,.242,m.stone);
    skin(f,curve,z,m.white);
    skin(f,curve,z-.013,m.marble,[],true);
  }
}

// The overlook on the fourth floor connects the two loggias. Keep all
// three openings aligned with their floors and leave the lightwell clear.
function overlook(h: House) {
  const {gallery:f,box,m}=h;
  const y=15.716, roof=19.628;
  const wall=rect(0,12.34,10.245,25.637);
  const openings=[rect(0,4.28,y,roof),...pair.map(s=>rect(3.685*s,1.97,y,roof))];
  h.skin(f,wall,.239,m.cream,openings);
  h.skin(f,wall,.069,m.white,openings,true);
  for (const p of openings) h.jamb(f,p,.239,.069,m.marble);
  box(f,0,y-.137,1.474,9.419,.274,2.948,m.marble);
  box(f,0,roof+.124,1.474,9.452,.248,2.948,m.white);
  box(f,0,(roof+y)/2,2.869,9.436,roof-y,.126,m.cream);
  for (const s of pair) {
    box(f,s*4.717,(roof+y)/2,1.479,.111,roof-y,2.954,m.marble);
    sconce(h,reverse(f,2.796),s*2.691,17.699,0);
  }
  grating(h,f,0,y,.241,4.383);
}

export function atrium(h: House) {
  const {gallery:f,box,pane,m}=h;
  box(f,0,floor-.219,-20,4.066,.438,galleryLength,m.marble);
  for (const s of pair) {
    arcade(h,s);
    shops(h,s);
    box(f,s*4.047,5.54,-.04,3.492,9.779,.12,m.marble);
  }
  crossPassage(h);
  lanternRoof(h);
  pane(f,0,12.967,-40.079,12.306,25.336,m.cream);
  overlook(h);
  box(f,0,.764,-39.899,4.046,.212,.231,m.white);
}
