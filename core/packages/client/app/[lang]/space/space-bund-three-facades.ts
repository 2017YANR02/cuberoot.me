import { between, front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { arch, axisCentres, seq, shift, pair, type Kit, type Opening } from './space-bund-three-kit';
import { galleryPane } from './space-shanghai-bund03-cut';
import { keyStone, volute } from './space-bund-three-doors';

// Heights from the rectified river elevation. A small T-shaped casement,
// a segmental fanlight and pairs of round heads occupy different storeys.
const levels = [
  [7.808,11.152,11.152], [12.911,16.036,16.036], [17.812,20.389,21.03],
  [23.736,25.435,25.435], [26.671,29.206,29.532],
];
export type Bay = { x: number; kind: 'field' | 'centre' | 'return' | 'oriel' | 'portico' | 'wing' };

// The pair of narrow sidelights at the clipped corner reads as one opening
// at street level. Above the fourth floor each light has its own round head.
export function windows(bay: Bay, level: number, corner: boolean): Opening[] {
  const { x, kind } = bay;
  if (kind === 'centre') {
    const w = corner ? 1.628 : 1.422, offset = corner ? 1.61 : 1.428, side = corner ? .842 : .719;
    return [
      {x:x-offset,w:side,rise:level===4?side/2:0},
      {x,w,rise:level===4?w/2:0},
      {x:x+offset,w:side,rise:level===4?side/2:0},
    ];
  }
  if (level >= 3 && kind === 'field') {
    return pair.map(s => ({x:x+s*.536, w:.817, rise:level===4?.4085:0}));
  }
  const w = kind==='return'?1.11:kind==='portico'?2.091:kind==='wing'?1.432:1.733;
  const rise = level === 4 ? Math.min(.54,w/2) : level === 2 ? (kind === 'wing' ? .71 : .26) : 0;
  return [{ x, w, rise }];
}

function casement(k: Kit, f: Face, w: number, lo: number, top: number, cap: number, rise: number,
  level: number, seed: number, ornate: boolean, clear: boolean) {
  const { m, opening, strip, relief, stroke, oval, arc } = k;
  const pane = clear ? m.clear : seed%9 < 2 ? m.lit : seed%5 < 2 ? m.sky : m.glass;
  const depth = level===2?.411:level>=3?.292:.384;
  const z = -depth+.056, spring = top-rise, h = spring-lo;
  const lower = level<3;
  opening(f,w,lo,top,rise,cap,depth,pane,m.reveal,level===2?8:10);
  for (const s of pair) strip(f,s*(w/2-.035),lo+h/2,z,.069,h,m.sash);
  strip(f,0,lo+.041,z+.002,w,.076,m.sash);
  if (rise>0) {
    arc(f,w,top,rise,-.06,.064,z+.005,0,m.sash,level===2?8:10);
    if (level===4) {
      arc(f,w,top,rise,.031,.085,.033,0,m.trim,10);
      strip(f,0,spring-.028,z+.047,w,.074,m.iron);
      relief(f,0,top+.033,.104,.126,.243,.156,m.trim);
    }
  } else strip(f,0,top-.034,z+.002,w,.069,m.sash);
  if(w>1.09 || level===4) {
    // Two chamfered sides meet the pane. Both ends of the centre bar
    // disappear into the sash frame or arched head.
    const a = lower ? .041 : .0255;
    strip(f,0,(lo+top)/2,z+.04,2*a,top-lo,m.sash);
    for (const h of pair) {
      const u=h*a, back=h*(a+.014), start=h<0 ? top : lo, end=h<0 ? lo : top;
      k.quad(f(back,start,-depth),f(back,end,-depth),f(u,end,z+.04),f(u,start,z+.04),m.sash);
    }
  }
  const bar = spring - (level===4?.425:level===3?.526:level===0?1.341:level===1?.877:.337);
  strip(f,0,bar,z+.033,w,.079,m.sash);
  if (level<=1 || level===3) {
    if(level<2) for (const i of seq(level===0?2:1)) {
      strip(f,0,bar+(i+1)*(spring-bar)/(level===0?3:2),z+.012,w,.043,m.sash);
    }
    for (const s of pair) if(w>1.069) strip(f,s*w*.25,(spring+bar)/2,z+.014,.035,spring-bar,m.sash);
    if (level===0 && !ornate) relief(f,0,bar-.067,.051,w+.167,.124,.31,m.trim);
  } else if (level===2 && ornate) {
    // Crossed diagonals, an iron roundel and a rectangular lower light.
    const cy = bar+.285;
    oval(f,0,cy,z+.054,.213,.202,.031,m.iron,0,12);
    for (const s of pair) {
      strip(f,s*.529,cy-.024,z+.044,.029,.471,m.iron);
      stroke(f,[[-.41*s,bar],[.386*s,bar+.555]],z+.048+.003*s,.037,m.iron);
    }
    const { point } = arch(w,top,rise);
    arc(f,w,top,rise,.013,.077,.061,.092,m.reveal,8);
    for (const s of pair) {
      const t = s===1?.809:.191;
      const a = point(t-.084), b = point(t+.084);
      k.section(f,[a,b,[b[0]+s*.289,21.033],[a[0]+s*.289,21.033]],.101,.153,m.trim);
    }
    keyStone(k,f,top-.033,.204,.964);
  }
  if (level<4) {
    relief(f,0,lo-.043,.106,w+.116,.106,.3,m.trim);
  } else strip(f,0,lo-.028,.044,w+.116,.064,m.trim);
}

// The lower two friezes are panels between the projecting piers. Small
// vertical strings of beads flank each square tablet, as in the main facade.
function tablet(k: Kit, f: Face, y: number) {
  const { m,relief,strip } = k;
  strip(f,0,y,.009,1.766,1.43,m.granite);
  relief(f,0,y+.03,.125,.711,1.16,.134,m.trim);
  strip(f,0,y-.571,.031,.735,.032,m.reveal);
  for (const s of pair) {
    strip(f,s*.638,y+.018,.016,.111,1.031,m.reveal);
    for (const i of seq(7)) strip(f,s*.638,y-.407+i*.146,.041,.089,.116,m.trim);
  }
  relief(f,0,y-.712,.197,1.833,.112,.27,m.trim);
  strip(f,0,y-.799,.113,1.733,.059,m.reveal);
}

function fieldDetails(k: Kit, f: Face) {
  const { m, relief, strip } = k;
  relief(f,0,7.105,.129,.713,.337,.197,m.trim);
  relief(f,0,7.473,.187,.429,.468,.2,m.granite);
  relief(f,0,7.671,.214,.688,.117,.238,m.bead);
  for(const s of pair) {
    strip(f,s*.156,7.469,.203,.039,.271,m.trim);
    strip(f,s*.531,25.956,.056,.566,.439,m.reveal);
    relief(f,s*.529,26.013,.129,.478,.373,.091,m.trim);
    relief(f,s*.902,14.484,.051,.079,14.359,.094,m.granite);
    strip(f,s*.948,14.482,.013,.028,14.359,m.reveal);
  }
  tablet(k,f,12.033);
  tablet(k,f,16.928);
  relief(f,0,26.553,.143,1.992,.191,.298,m.trim);
  strip(f,0,26.341,.018,1.959,.054,m.reveal);
}

function capital(k: Kit, f: Face, u: number, grand = false) {
  const { m,relief,oval,stroke,section } = k;
  const a = shift(f,u);
  if(grand) {
    relief(a,0,20.139,.239,.834,2.207,.251,m.granite);
    relief(a,0,20.505,.297,.546,1.277,.149,m.trim);
    relief(a,0,20.782,.353,.366,.539,.147,m.granite);
    relief(a,0,20.966,.38,.563,.117,.112,m.trim);
    relief(a,0,20.166,.372,.377,.391,.152,m.bead);
    section(a,[[-.515,21.251],[.515,21.251],[0,21.515]],.324,.208,m.trim);
    return;
  }
  relief(a,0,20.442,.197,.671,1.224,.148,m.granite);
  relief(a,0,20.475,.227,.49,.986,.145,m.trim);
  oval(a,0,20.665,.264,.153,.153,.049,m.reveal,0);
  section(a,[[-.054,20.596],[.054,20.596],[.039,20.283],[.087,20.146],
    [0,20.087],[-.087,20.146],[-.039,20.283]],.304,.111,m.trim);
  for (const h of pair) stroke(a, [[0,20.649],[.031*h,20.559],[.193*h,20.228],[.192*h,20.17],[.121*h,20.138]],
    .283+.003*h,.042,m.granite);
}

// Work from individual culled faces on the exposed side of the railing,
// with solid handrails, return panels and a curved projecting floor.
export function ironBalcony(k: Kit, f: Face, y: number, width: number, z: number) {
  const { g,m,box,relief,stroke,oval } = k;
  const h = .955, w = width/2;
  const edge = [[-w,-.045],[-w,z*.649],[-w*.522,z], [w*.522,z],[w,z*.649],[w,-.045]] as const;
  const outline: Plan = edge.map(([x,d])=>planPoint(f,x,d));
  g.extrude({points:outline}, y-.194,.194,m.granite);
  for(const i of seq(outline.length-1)) {
    const a=outline[i],b=outline[i+1],v=length(a,b),face=front(b,a);
    for(const dy of [.083,h-.077,h]) box(face,0,y+dy,0,v-.003,i%2?.036:.042,.049,m.iron);
    const count=Math.ceil(v/.492);
    for(const j of seq(count)) {
      const sw=v/count,c=(j+.5)*sw-v/2;
      box(face,c-sw/2,y+h/2,0,.03,h,.041,m.iron);
      for(const hand of pair) {
        stroke(face,[[c-.404*sw*hand,y+.111],[c+.323*sw*hand,y+h-.109]],.01+.003*hand,.022,m.iron);
      }
      oval(face,c,y+.486,.018,sw*.333,.312,.028,m.iron,0,10);
    }
  }
  for(const s of pair) {
    box(f,s*.256*width,y+.495,z,.057,.991,.062,m.iron);
    relief(f,s*.26*width,y-.287,.421,.232,.364,.461,m.trim);
  }
  oval(f,0,y+.805,z+.043,.319,.311,.043,m.iron,0,16);
  stroke(f,[[-.486,y+.892],[0,y+.693],[.486,y+.892]],z+.046,.035,m.iron);
}

function cornerPiers(k: Kit, f: Face, w: number, x: number, corner: boolean) {
  const { m,relief,box,arc,section } = k;
  const pitch = corner ? 3.022 : 2.567;
  for(const s of pair) {
    const u=x+pitch*s, size=corner?w/2-pitch:.579;
    for(const i of seq(17)) {
      relief(f,u,7.436+i*.844,i%2?.17:.101,size*2,.826,.232,i%2?m.trim:m.granite);
    }
    for (const i of seq(7)) {
      relief(f,u,24.12+i*.799,i%2?.147:.227,size*2,.776,.252,i%2?m.granite:m.trim);
    }
    const post=x+s*(corner?1.002:.918);
    for(const [lo,hi] of [[7.701,11.211],[12.857,16.049],[17.796,20.462],[23.656,25.911]]) {
      relief(f,post,(lo+hi)/2,.064,.177,hi-lo,.223,m.trim);
      relief(f,post,hi-.105,.113,.237,.198,.247,m.trim);
    }
    capital(k,f,u,true);
    relief(f,u,29.323,.274,.739,.918,.182,m.granite);
    relief(f,u,29.528,.315,.44,.455,.202,m.trim);
    relief(f,u,29.798,.332,.564,.156,.166,m.bead);
    if(!corner) {
      const base=w*.5-.664;
      for(const i of seq(17)) {
        relief(f,s*base,7.431+i*.844,i%2?.126:.079,1.304,.825,.228,m.granite);
      }
      for (const i of seq(7)) relief(f,s*base,24.139+i*.791,.114,1.277,.772,.163,m.granite);
      capital(k,f,s*base,true);
    }
  }
  relief(f,x,7.706,.22,4.102,.124,.271,m.trim);
  relief(f,x,9.745,.174,3.917,.17,.445,m.trim);
  relief(f,x,11.159,.129,4.113,.122,.249,m.trim);
  relief(f,x,20.721,.226,3.916,.213,.314,m.bead);
  for (const y of [11.941,16.927]) {
    relief(f,x,y,.041,1.477,1.512,.142,m.trim);
    for(const s of pair) relief(f,x+s*.856,y,.073,.134,1.622,.178,m.trim);
  }
  if (corner) ironBalcony(k,shift(f,x),17.744,4.733,.777);
  ironBalcony(k,shift(f,x),26.572,corner?4.737:4.107,.831);
  if (!corner) {
    const a = shift(f,x);
    box(a,0,31.164,-.09,6.047,.962,.463,m.stone);
    box(a,0,31.611,-.092,6.24,.196,.64,m.trim);
    box(a,0,31.337,.122,2.077,1.498,.519,m.granite);
    section(a,[[-.936,30.301],[.936,30.301],[.865,31.927],[-.865,31.927]],.412,.142,m.trim);
    arc(a,2.163,30.817,.516,.008,.13,.586,.423,m.trim);
    keyStone(k,a,30.367,.618,.861);
    k.oval(a,0,30.748,.663,.206,.204,.061,m.bead,.198,14);
    k.oval(a,0,30.748,.668,.109,.106,.048,m.reveal);
    for(const hand of pair) {
      volute(k,a,hand*.393,30.641,.648,.112,hand);
      relief(a,hand*2.321,31.143,.192,.421,.604,.162,m.granite);
      relief(a,hand*2.321,31.211,.249,.263,.464,.073,m.trim);
      relief(a,hand*2.321,31.456,.281,.431,.073,.156,m.bead);
    }
  }
}

// The two projecting oriels either side of the order are polygonal, with
// separate side panes, lintels and parapet instead of a painted box.
function oriel(k: Kit, f: Face) {
  const { m,g,box,relief } = k;
  const points: Plan = [[-1.389,-.078],[-.898,.831],[.898,.831],[1.389,-.078]].map(([u,z])=>planPoint(f,u,z));
  for(const [i,y] of [23.731,26.58].entries()) {
    g.extrude({points},y-.32,.326,m.trim);
    const top = i===0?25.618:29.19;
    for(const j of seq(3)) {
      const a=points[j],b=points[j+1],w=length(a,b),face=front(b,a);
      k.strip(face,0,(y+top)/2,-.049,w,top-y,m.glass);
      for(const s of pair) {
        relief(face,s*(w/2-.054),(y+top)/2,.09,.109,top-y+(j===1?.01:0),.186,m.trim);
      }
      if(j===1) relief(face,0,(y+top)/2,.039,.074,top-y,.13,m.iron);
      box(face,0,top-.36,.009,w,j===1?.062:.052,.091,m.sash);
      relief(face,0,top+.472,.063,w+.023,j===1?.975:.96,.198,m.granite);
    }
  }
  g.extrude({points:[planPoint(f,-1.501,-.089),planPoint(f,-.968,.978),
    planPoint(f,.968,.978),planPoint(f,1.501,-.089)]},30.051,.229,m.trim);
}

function order(k: Kit, f: Face) {
  const { m,box,relief,lathe,arc,oval,section } = k;
  for(const x of [-4.164,-1.806,1.806,4.164]) {
    const z=.157;
    box(f,x,7.326,z,1.312,.741,1.141,m.granite);
    box(f,x,7.704,z,1.35,.131,1.199,m.trim);
    lathe(f(x,0,z), [[.632,7.707],[.649,7.81],[.597,7.904],[.57,7.934],[.574,8.013],
      [.529,8.097],[.5,8.166],[.479,13.172],[.42,20.198],[.453,20.246],[.444,20.344],
      [.535,20.512],[.556,20.602],[.601,20.674]],m.shaft,18);
    for(const s of pair) volute(k,f,x+s*.504,20.657,z+.498,.198,s);
    for(const [y,w] of [[20.901,1.281],[21.064,1.432],[21.237,1.513]]) box(f,x,y,z,w,.183,w*.873,m.trim);
  }
  for(const s of pair) {
    const a=shift(f,s*6.027);
    arc(a,1.679,11.891,.531,.046,.152,.393,.418,m.trim);
    relief(a,0,11.121,.211,2.023,.181,.349,m.trim);
    oval(a,0,11.389,.414,.169,.169,.082,m.trim,.188);
    relief(a,0,16.279,.287,2.104,.243,.329,m.trim);
    oval(a,0,16.83,.281,.232,.232,.123,m.trim,.209);
    arc(a,1.432,20.389,.71,.042,.137,.194,.307,m.trim);
    for(const h of pair) relief(a,h*1.062,14.081,.235,.608,14.285,.286,m.stone);
    section(a,[[-1.316,25.753],[1.316,25.753],[0,26.27]],.28,.323,m.trim);
    relief(f,4.176*s,27.466,.281,.793,7.485,.312,m.granite);
    relief(f,1.816*s,27.466,.233,.551,7.422,.261,m.trim);
  }
  // The central entablature breaks upward between the projecting oriels.
  const curve=arch(6.885,24.816,1.209);
  for(const i of seq(24)) {
    const a=curve.point(i/24),b=curve.point((i+1)/24);
    k.quad(f(a[0],23.473,.722),f(b[0],23.473,.722),f(...b,.722),f(...a,.722),m.granite);
  }
  arc(f,6.885,24.816,1.209,.01,.249,.999,1.046,m.trim,24);
  arc(f,6.885,24.816,1.209,.276,.076,1.049,0,m.bead,24);
  arc(f,3.417,31.499,1.516,-.022,.224,.621,.59,m.granite,16);
  relief(f,0,31.401,.089,8.978,1.197,.538,m.granite);
  relief(f,0,32.021,.271,9.141,.201,.739,m.trim);
  for(const h of pair) {
    relief(f,h*1.879,30.79,.371,.409,2.507,.424,m.trim);
    relief(f,h*3.932,31.193,.312,1.059,1.782,.738,m.trim);
  }
}

export function upper(k: Kit, faceIndex: number, bays: Bay[]) {
  const { f,w }=k.sides[faceIndex], corner=faceIndex===3;
  const { m,infill,relief,strip }=k;
  let start=6.452;
  for (const [i,[bottom,top,cap]] of levels.entries()) {
    const lower = corner && i===0 ? 6.81 : start;
    strip(f,0,(lower+bottom)/2,0,w,bottom-lower,i===3?m.granite:m.stone);
    const slots = bays.flatMap(b => windows(b,i,corner).map(opening=>({...opening,b})));
    infill(f,w,slots,bottom,cap);
    for (const [index,{x,w:width,rise=0,b}] of slots.entries()) {
      casement(k,shift(f,x),width,bottom,top,cap,rise,i,faceIndex*29+index*17+i*5,
        b.kind==='field'||b.kind==='oriel', galleryPane(faceIndex, i, index));
    }
    start=cap;
  }
  strip(f,0,(start+30.219)/2,0,w,30.219-start,m.granite);
  for(const [i,{x,kind}] of bays.entries()) {
    if (kind==='field'||kind==='oriel') {
      fieldDetails(k,shift(f,x));
      const last=bays[i-1];
      if(last && (last.kind==='field'||last.kind==='oriel')) {
        const pier=(last.x+x)/2;
        relief(f,pier,14.482,.18,1.018,15.138,.226,m.stone);
        capital(k,f,pier);
        relief(f,pier,26.807,.144,.59,6.952,.177,m.stone);
        relief(f,pier,29.471,.147,.232,.636,.123,m.trim);
      }
      if(kind==='oriel') oriel(k,shift(f,x));
    }
    if (kind==='centre') cornerPiers(k,f,w,x,corner);
  }
  if (faceIndex===4) {
    const portico=bays.find(b=>b.kind==='portico')!;
    order(k,shift(f,portico.x));
    for (const s of pair) {
      const edge = w/2-.562;
      relief(f,s*edge,14.088,.138,1.079,14.638,.247,m.stone);
      relief(f,s*edge,26.789,.144,1.063,6.801,.201,m.granite);
      capital(k,f,s*edge,true);
    }
  }
}

// On the service elevations the stair windows interrupt the main grid.
// Follow the different south-wall structural centres on the gallery plan.
export function service(k: Kit) {
  const { m,strip,relief,infill,opening }=k;
  for (const index of [0,1]) {
    const { f,w }=k.sides[index];
    const dims=index===0?[4.115,4.115,4.115,5.18,4.42,3.37]:
      [4.765,2.555,3.43,3.43,3.43,3.43,3.675,3.65,3.505,4.34,4.23,3.24,3.24,3.24,3.24,3.24,3.645,3.75,4.265,3.84];
    const centres=axisCentres(w,dims);
    const rows=[[1.276,4.879],[7.89,10.84],[12.94,15.726],[17.867,20.217],[23.719,25.62],[26.677,29.114]];
    let bottom=-.114;
    for (const [i,[lo,hi]] of rows.entries()) {
      strip(f,0,(bottom+lo)/2,0,w,lo-bottom,i?m.stone:m.plinth);
      const slots=centres.flatMap((x,j)=>{
        if ((index===0 && (j===3||j===4||j===5)) || (index===1 && (j===0||j===8||j===9||j===15))) return [];
        const span=index===0?1.321:j<4?1.289:1.719;
        return [{x,w:span}];
      });
      infill(f,w,slots,lo,hi);
      for(const [j,{x,w:ww}] of slots.entries()) {
        const a=shift(f,x);
        opening(a,ww,lo,hi,0,hi,.184,(i*3+j*7)%11===2?m.lit:m.glass);
        strip(a,0,(hi+lo)/2,-.129,.049,hi-lo,m.iron);
        strip(a,0,hi-.43,-.123,ww,.062,m.iron);
        const edge=ww/2+.085;
        k.quad(a(-edge,lo,.107),a(edge,lo,.107),a(edge,lo),a(-edge,lo),m.trim);
        strip(a,0,lo-.062,.107,ww+.17,.121,m.granite);
      }
      bottom=hi;
    }
    strip(f,0,(bottom+30.219)/2,0,w,30.219-bottom,m.stone);
    for(const u of index===0?[2,4]:[3,8,14,18]) {
      const x=between([centres[u],0],[centres[u+1],0],.5)[0];
      relief(f,x,15.127,.112,.145,29.86,.144,m.copper);
      for(const y of [6.182,12.195,17.143,24.583]) relief(f,x,y,.153,.18,.074,.142,m.roof);
    }
    if(index===0) {
      relief(f,5.425,1.875,.03,3.042,3.84,.116,m.shade);
      for(const j of seq(10)) strip(f,5.425,.063+j*.384,.079,2.955,.283,m.iron);
    }
  }
}
