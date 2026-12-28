import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { inscription } from './space-shanghai-jinmao-suite-poem';
import { cloth, mould, orchid, overhead, pillow } from './space-shanghai-jinmao-suite-detail';
import type { Vec3 } from './space-state';

// Local origin at the walnut headwall. Positive Z runs to the foot of the
// bed. Dimensions are fitted to Hyatt's SHAGH-P190 Grand Suite photograph.
const centre = 2.776;

function duvet(k: Studio) {
  const { m } = k;
  // A continuous billowed coverlet. The foot falls nearly vertically;
  // the free corners hang past the tucked sides. The turned-back top edge
  // is a second, shorter piece with a rolled end and two rows of stitching.
  const sheet = (u: number, v: number): Vec3 => {
    const s = (u - .5) * 2, a = Math.abs(s);
    const side = Math.max(0, (a - .795) / .205);
    const foot = Math.max(0, (v - .819) / .181);
    const along = Math.min(v, .819);
    const bend = (q: number) => Math.sin(q * pi / 2);
    const crease = .014 * Math.sin(s * 5.6 + v * 3.7)
      + .007 * Math.sin(s * 13.2 + v * 7.2) * Math.cos(12 * v + 3.6 * s)
      + .004 * Math.sin(v * 26 - s * 9.4);
    const fold = .027 * Math.sin(6.7 * v + 3.1 * s) + .011 * Math.sin(41 * v + 8 * s);
    return [
      Math.sign(s) * (1.11 * Math.min(a,.795) + .144 * bend(side) + side * fold * .65),
      .703 + crease - .023 * a*a - .027 * v*v - .28 * Math.pow(side,1.67)
        - .247 * Math.pow(foot,1.58) + .136 * side*foot,
      .499 + 1.954 * along + .139 * bend(foot) + .014 * foot * Math.sin(15 * s) - .012 * s*s,
    ];
  };
  // With u increasing right and v towards the foot, the woven front faces up.
  cloth(k,m.duvet,34,26,sheet);
  cloth(k,m.duvet,34,7,(u,v)=>{
    const [x,y,z] = sheet(u,.154*v);
    return [x + .018*(u-.5), y+.015+.013*Math.sin(pi*v), z-.034+.009*Math.cos(u*9)];
  });
  for (const t of [.147,.151]) k.strip(m.silk,34,(u,hi)=>{
    const [x,y,z] = sheet(u,t+(hi?.001:0));
    return [x+.018*(u-.5),y+.021,z-.034+.009*Math.cos(u*9)];
  });
  k.strip(m.duvet,34,(u,hi)=>{
    const [x,y,z] = sheet(u,0);
    return [x+.018*(u-.5),y+(hi?.016:-.032),z-.034+.009*Math.cos(u*9)];
  });
  // The foot has a soft return over the tucked sheet, with a short
  // double-thickness hem to catch the light at the corners.
  k.strip(m.duvet,34,(u,hi)=>{
    const [x,y,z] = sheet(u,1);
    return hi ? [x,y,z] : [.993*x,y-.016,z-.003];
  });
  k.strip(m.silk,34,(u,hi)=>{
    const [x,y,z] = sheet(u,1);
    return hi ? [.993*x,y-.016,z-.003] : [.987*x,y-.01,z-.047];
  });
  for (const s of both) k.strip(m.silk,26,(u,hi)=>{
    const [x,y,z] = sheet(s>0?1:0,s>0?u:1-u);
    return [x-.025*s*(hi?1:0),y+(hi?.009:0),z];
  });
}

function bedside(k: Studio, side: number) {
  const { m, box, place, ball } = k;
  place(side*1.382,0,.01,0,()=>{
    // Floating walnut drawer, shadow gap, recessed bottom lip and an
    // individually angled bedside screen with rocker switches.
    box(m.walnut,0,.478,.245,.826,.181,.477,.012);
    mould(k,m.maple,0,.58,.25,.833,.027,.493);
    mould(k,m.wenge,0,.47,.489,.785,.147,.012);
    mould(k,m.maple,0,.483,.501,.756,.108,.017);
    mould(k,m.gold,0,.409,.507,.768,.008,.018);
    mould(k,m.bronze,0,.384,.288,.729,.021,.364);
    place(-side*.237,.595,.34,.16*side,()=>{
      mould(k,m.piano,0,.01,0,.167,.021,.104);
      box(m.smoke,0,.062,0,.176,.101,.021,.005,-.67);
      box(m.satin,-.017,.069,.007,.118,.062,.005,0,-.67);
      for (const v of [-1,0,1]) box(m.gold,.063,.063+v*.017,.018-v*.013,.018,.012,.006,0,-.67);
      box(m.grey,-.019,.079,.005,.091,.018,.004,0,-.67);
    });
    mould(k,m.bronze,side*.27,.739,.015,.091,.122,.017);
    mould(k,m.satin,side*.27,.74,.025,.073,.093,.007);
    for (const v of both) mould(k,m.piano,side*.27+.013*v,.751,.03,.006,.017,.004);
    if(side>0) orchid(k,.169,.595,.23,1.29);
    else {
      k.turn(m.glass,-.149,.595,.267,[[.039,0],[.079,.016],[.087,.062],[.062,.085],[.056,.085],[.074,.047]],1,16);
      k.disc(m.gold,-.149,.605,.267,.08,.012);
      for(let j=0;j<7;j++) {
        const a=j*2.39996;
        ball(m.duvet,-.149+.043*Math.cos(a),.689,.267+.041*Math.sin(a),.037,.04,.029,6,.2,a*.41);
      }
    }
  });
}

function headwall(k: Studio) {
  const { m, box, place } = k;
  box(m.ruby,0,1.307,-.04,3.629,2.615,.08);
  for(let j=-3;j<=3;j++)mould(k,m.wenge,.452*j,1.358,.0005,.004,2.505,.003);
  for(const s of both) {
    mould(k,m.wenge,s*1.842,1.345,.068,.093,2.69,.337);
    mould(k,m.walnut,s*1.809,1.324,.164,.039,2.636,.257);
    mould(k,m.bronze,s*1.781,1.831,.161,.051,.4,.137);
    box(m.glow,s*1.745,1.831,.184,.084,.359,.129,.021);
    for (const y of [1.653,2.009])mould(k,m.gold,s*1.742,y,.183,.095,.018,.137);
    overhead(k,s*.427,2.575,.239,.047);
    bedside(k,s);
  }
  mould(k,m.walnut,0,2.641,.112,3.722,.136,.386);
  mould(k,m.gold,0,2.573,.034,3.588,.011,.014);
  inscription(k);
  // Seal inlays sit outside the poem, without reproducing an artist's mark.
  for(const [x,y] of [[1.185,2.126],[-1.183,1.584]]) {
    mould(k,m.gold,x,y,.006,.058,.098,.005);
    for(const i of [-1,1])mould(k,m.walnut,x+.013*i,y,.01,.015,.078,.004);
    for(const i of [-1,0,1])mould(k,m.gold,x,y+i*.022,.014,.036,.006,.003);
  }
  // Headboard and a low upholstered base carried on four tapered legs.
  box(m.linen,0,.741,.071,1.933,.831,.113,.047);
  box(m.linen,0,.258,1.162,1.914,.19,2.052,.034);
  for(const s of both) for(const z of [.234,2.107]) {
    place(.898*s,0,z,.072*s,()=>{
      box(m.linen,0,.091,0,.067,.178,.061,.007,0,-s*.064);
      mould(k,m.bronze,.005*s,.01,0,.068,.02,.062);
    });
  }
  box(m.duvet,0,.474,1.161,1.882,.281,2.039,.097);
  box(m.silk,0,.611,.43,1.862,.061,.604,.029);
  for(const s of both) {
    pillow(k,m.duvet,[s*.467,.699,.463],.921,.564,.211,-1.433,s*.013,true);
    pillow(k,m.duvet,[s*.465,.884,.374],.881,.572,.201,-1.292,s*.025,true);
  }
  duvet(k);
}

function readingCorner(k: Studio) {
  const { m, box, disc, rod, place } = k;
  // Glazed ochre ginger jar tucked into the slim window-side display niche.
  mould(k,m.wenge,6.996,1.291,.622,.109,2.582,.53);
  mould(k,m.maple,6.924,1.312,.619,.024,2.61,.473);
  mould(k,m.walnut,6.817,.457,.619,.294,.908,.498);
  mould(k,m.glass,6.793,.94,.617,.334,.022,.485);
  mould(k,m.walnut,6.789,2.522,.617,.349,.085,.508);
  overhead(k,6.776,2.479,.621,.042);
  k.turn(m.ochre,6.765,.958,.626,[[.064,0],[.076,.012],[.093,.084],[.094,.134],[.088,.165],
    [.057,.182],[.056,.197],[.065,.201],[.032,.217],[.021,.221],[.014,.238],[.004,.239]],1,18);
  disc(m.bronze,6.765,.965,.626,.079,.022);
  // Desk-height cantilever lamp and low slipper chair, both turned from
  // the mullion so that a sitting guest looks into the room.
  disc(m.bronze,5.971,.018,.379,.133,.036);
  rod(m.bronze,[5.971,.021,.379],[5.971,1.167,.379],.018);
  rod(m.gold,[5.971,1.126,.379],[5.954,1.126,.706],.018);
  box(m.gold,5.954,1.122,.629,.067,.038,.24,.011);
  mould(k,m.glow,5.954,1.095,.63,.057,.015,.222);
  place(5.632,0,.79,-.396,()=>{
    for(const a of both) for(const b of both) {
      box(m.wenge,.312*a,.105,b*.281,.054,.209,.044,.007,-b*.13,.113*a);
    }
    box(m.wenge,0,.203,0,.699,.068,.579,.018);
    box(m.grey,0,.331,0,.739,.223,.678,.071);
    box(m.grey,0,.597,-.274,.71,.551,.142,.061,-.125);
    pillow(k,m.ochre,[.012,.601,-.137],.594,.297,.149,-.166,-.062);
  });
}

export function bedroom(k: Studio) {
  k.place(7.003,0,centre,pi/2,()=>headwall(k));
  readingCorner(k);
}
