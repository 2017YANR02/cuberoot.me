import { localFace, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { at, cap, cornerWindow, course, indices, line, pitch, sides, terrace, type Metropole } from './space-shanghai-bund-metropole-kit';
import { furnishing, type Furniture } from './space-shanghai-bund-metropole-furnishing';
import { cylPlant } from './space-shanghai-bund-metropole-entry';

const floor=terrace+.015;
const ceiling=terrace+pitch-.142;
const head=localFace(.728,-3.276,-Math.PI/2);
const desk=localFace(3.765,-7.783,0);

// Interlocking pairs of five-to-one boards, clipped against the diagonal
// window wall. Tiny dark joints reveal the continuous subfloor below.
function parquet(k:Metropole) {
  const inset=.0084, pitch=.143, ratio=5, step=pitch*Math.SQRT1_2;
  const clip=(ring:Plan, dist:(p:Point)=>number):Plan=>{
    const out:Plan=[];
    for (let j=0;j<ring.length;j++) {
      const a=ring[j], b=ring[(j+1)%ring.length], d=dist(a), e=dist(b);
      if (d>=0) out.push(a);
      if ((d>0&&e<0)||(d<0&&e>0)) {
        const t=d/(d-e);
        out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
      }
    }
    return out;
  };
  for (let col=-1;col<8;col++) for (let row=-46;row<5;row++) {
    for (const mirrored of [false,true]) {
      const a=col*ratio+row+(mirrored?ratio:0),b=col*ratio-row;
      const u=mirrored?1:ratio, v=mirrored?ratio:1;
      const p=(i:number,j:number):Point=>[(i+j)*step,(i-j)*step];
      let ring:Plan=[p(a+inset,b+inset),p(a+u-inset,b+inset),
        p(a+u-inset,b+v-inset),p(a+inset,b+v-inset)];
      ring=clip(ring,([x])=>x-.581);
      ring=clip(ring,([x])=>7.07-x);
      ring=clip(ring,([,z])=>z+7.931);
      ring=clip(ring,([,z])=>-.19-z);
      ring=clip(ring,([x,z])=>3.889-x-z);
      if (ring.length>=3) k.deck(ring,floor,k.m.wood);
    }
  }
}

function roomShell(k: Metropole, furn: Furniture) {
  const {m,box,deck}=k;
  const outline:Plan=[[.581,-.19],[4.079,-.19],[7.07,-3.181],[7.07,-7.931],[.581,-7.931]];
  deck(outline,floor-.004,m.nero);
  parquet(k);
  const h=ceiling-floor, y=floor+h/2;
  box(line,.634,y,-4.021,.188,h,7.816,m.cream);
  const {x,width,sill,height}=cornerWindow;
  const lower=terrace+sill, upper=lower+height;
  const recessed=localFace(x,-.267,Math.PI);
  for (const [a,b] of [[.514,x-width/2],[x+width/2,4.08]]) {
    box(line,(a+b)/2,y,-.166,b-a,h,.183,m.cream);
    for (const rise of [.991,1.038]) box(line,(a+b)/2,floor+rise,-.267,b-a,.046,.046,m.cream);
  }
  for (const [a,b] of [[floor,lower],[upper,ceiling]]) box(line,x,(a+b)/2,-.166,width,b-a,.183,m.cream);
  for (const s of sides) {
    box(recessed,s*(width/2-.024),lower+height/2,-.162,.053,height,.079,m.sash);
    box(recessed,0,lower+height/2+s*(height/2-.024),-.159,width,.049,.082,m.sash);
    furn.curtain(recessed,s*.59,.117,floor+.036,ceiling-.112,.298,m.taupe);
  }
  box(recessed,0,lower+height/2,-.127,.039,height,.044,m.sash);
  box(recessed,0,lower+height*.819,-.116,width,.053,.069,m.sash);
  box(recessed,0,lower-.026,-.044,width+.176,.056,.305,m.wood);
  box(recessed,0,ceiling-.101,.119,1.509,.153,.223,m.cream);
  box(line,3.808,y,-7.895,6.516,h,.219,m.cream);
  box(line,3.808,floor+.091,-7.778,6.48,.155,.046,m.wood);
  box(line,2.331,floor+.091,-.246,3.494,.155,.055,m.wood);
  for (const shift of [.745,.822]) box(line,shift,floor+.064,-4.015,.089,.122,7.471,m.wood);
  for (const [rise,depth] of [[.991,.069],[1.038,.037],[2.56,.122],[2.613,.074]]) {
    box(line,.732,floor+rise,-4.036,depth,.047,7.517,m.cream);
    if (rise>2) box(line,2.344,floor+rise,-.263,3.362,.047,depth,m.cream);
    box(line,4.579,floor+rise,-7.786,4.926,.047,depth,m.cream);
  }
  k.contact(line,.769,floor,-4.011,.152,7.657);
  k.contact(line,3.796,floor,-7.81,6.456,.131);
  k.contact(line,2.359,floor,-.225,3.382,.091);
  // Seal the two corner joints behind the lined window reveals.
  box(line,4.047,y,-.231,.146,h,.188,m.cream);
  box(line,6.961,y,-3.207,.222,h,.344,m.cream);
  const diagonal=course(cap[1],cap[2]);
  const f=at(diagonal.f,0,-.359,Math.PI);
  for (const n of [-1,1]) {
    const x=n*diagonal.span/4;
    for (const s of sides) {
      box(f,x+s*.501,floor+1.54,-.041,.04,1.537,.084,m.sash);
      box(f,x,floor+1.534+s*.753,-.032,1.037,.048,.067,m.sash);
    }
    box(f,x,floor+.76,.004,1.309,.059,.24,m.wood);
  }
  for (const i of [-1,0,1]) furn.curtain(f,i*1.971,.077,floor+.013,ceiling-.145,i?.681:.759,m.taupe);
  box(f,0,ceiling-.109,.075,4.499,.183,.214,m.cream);
  box(f,0,ceiling-.185,.187,4.414,.023,.029,m.brass);
  furn.cove(localFace(3.522,-4.758,0),5.078,5.449,ceiling);
  for (const s of sides) for (const i of [-1,0,1]) {
    k.cyl(line,3.552+s*2.037,ceiling-.025,-4.746+i*1.959,.065,.065,.036,m.glow,10);
  }
  box(line,3.964,ceiling-.054,-7.608,2.466,.044,.173,m.taupe);
  for (const i of indices(3)) box(line,3.964,ceiling-.078,-7.661+i*.052,2.403,.023,.02,m.nero);
}

function bedside(k: Metropole,f: Face, furn: Furniture,s: number) {
  const {m,box,cyl,bar}=k;
  k.contact(f,0,floor,.338,.594,.561);
  for (const d of sides) {
    box(f,d*.286,floor+.303,.338,.048,.587,.581,m.wood);
  }
  box(f,0,floor+.532,.311,.631,.221,.608,m.wood);
  box(f,0,floor+.659,.319,.686,.045,.64,m.nero);
  box(f,0,floor+.537,.624,.513,.137,.031,m.cream);
  box(f,0,floor+.54,.659,.127,.043,.044,m.brass);
  cyl(f,0,floor+.703,.238,.141,.141,.031,m.brass);
  k.oval(f,0,floor+.879,.238,.108,.189,.108,m.sash);
  cyl(f,0,floor+1.07,.238,.018,.026,.18,m.brass,10);
  cyl(f,0,floor+1.247,.238,.158,.222,.287,m.plum,20);
  cyl(f,0,floor+1.111,.238,.216,.216,.021,m.glow,20);
  k.lights(f,0,floor+1.083,.243);
  // Separate adjustable reading lamps reach over both bedside tables.
  bar(f,[-s*.288,floor+1.032,.031],[-s*.288,floor+1.47,.117],.036,m.brass,true);
  bar(f,[-s*.288,floor+1.47,.117],[-s*.491,floor+1.451,.366],.034,m.brass,true);
  cyl(f,-s*.491,floor+1.401,.366,.042,.102,.157,m.brass,12);
  cyl(f,-s*.491,floor+1.318,.366,.093,.093,.019,m.glow,12);
  if (s===1) furn.flowers(f,-.169,floor+.687,.481,.453);
}

function king(k: Metropole, furn: Furniture) {
  const {m,box}=k;
  const f=head;
  k.contact(f,0,floor,1.167,1.909,2.114);
  k.contact(f,0,floor,2.583,1.411,.416);
  for (const j of [-1,0,1]) {
    const h=j===0?1.768:1.624;
    box(f,j*.71,floor+h/2,.06,.729,h,.128,m.wood);
    box(f,j*.71,floor+h/2,.137,.652,h-.101,.064,m.taupe);
  }
  for (const s of sides) bedside(k,at(f,s*1.426,0),furn,s);
  box(f,0,floor+.185,1.167,1.925,.302,2.146,m.wood);
  furn.cushion(f,0,floor+.411,1.159,1.957,.302,2.18,m.linen);
  furn.cushion(f,0,floor+.617,1.229,2.021,.213,2.151,m.linen);
  // The cover hangs over the rails. Deep folds are geometry, not decals.
  for (const s of sides) {
    furn.cushion(f,s*.945,floor+.484,1.307,.209,.403,1.979,m.linen);
    for (const j of [0,1])
      furn.cushion(f,s*.468,floor+.904-.071*j,.433+.192*j,.898,.497,.266,m.linen,-.389-j*.136,-s*.038);
    furn.cushion(f,s*.327,floor+.865,.907,.643,.39,.214,m.blue,-.313,.05*s);
    box(f,s*.327,floor+.889,1.012,.624,.051,.03,m.plum);
  }
  furn.cushion(f,0,floor+.733,1.864,2.009,.047,.546,m.taupe);
  for (const s of sides) {
    box(f,0,floor+.754,1.864+s*.213,1.946,.016,.023,m.plum);
    furn.cushion(f,s*1.031,floor+.478,1.865,.067,.589,.549,m.taupe);
    for (const t of sides) box(f,s*1.066,floor+.491,1.864+t*.213,.021,.498,.028,m.plum);
  }
  for (const s of sides) {
    box(f,s*.667,floor+.197,2.583,.07,.356,.437,m.sash);
    box(f,s*.667,floor+.369,2.583,.083,.038,.473,m.brass);
  }
  furn.cushion(f,0,floor+.427,2.582,1.604,.179,.505,m.plum);
  const tray=at(f,.512,2.857);
  k.cyl(tray,0,floor+.041,0,.204,.221,.051,m.brass,16);
  k.bar(tray,[0,floor+.06,.147],[0,floor+.749,.147],.026,m.brass);
  k.cyl(tray,0,floor+.714,-.026,.248,.236,.04,m.brass,16);
  k.oval(tray,.03,floor+.753,-.053,.164,.049,.088,m.ivory);
  for (const i of indices(3))
    k.oval(tray,-.053+i*.081,floor+.826,-.067,.054,.058,.055,[m.leaf,m.rose,m.taupe][i],7);
  const rug=at(f,0,1.462);
  for (const s of sides) {
    box(rug,s*1.364,floor+.007,.011,.661,.011,2.324,m.plum);
    for (const t of sides) {
      box(rug,s*(1.365+t*.277),floor+.015,.011,.035,.011,2.236,m.taupe);
      box(rug,s*1.367,floor+.016,.011+t*1.114,.552,.009,.031,m.taupe);
    }
    for (const n of indices(10)) {
      const x=s*(n%2===0?1.293:1.434),z=(n-4.5)*.211-.076;
      for (const a of sides) {
        box(rug,x,floor+.016,z+.126*(a+1)/2,.252,.008,.035,m.taupe);
        box(rug,x+a*.109,floor+.017,z+.067,.036,.007,.128,m.taupe);
      }
    }
  }
}

function writingDesk(k: Metropole, furn: Furniture) {
  const {m,box,cyl,bar}=k;
  const f=desk;
  k.contact(f,1.681,floor,.309,2.125,.59);
  k.contact(f,-.517,floor,.383,1.743,.538);
  box(f,-2.403,floor+1.107,.028,1.121,2.21,.098,m.wood);
  box(f,-2.403,floor+1.11,.079,.909,2.018,.027,m.taupe);
  box(f,-2.403,floor+1.139,.097,.819,1.866,.029,m.wood);
  box(f,-2.814,floor+1.031,.123,.088,.237,.026,m.brass);
  box(f,-2.748,floor+1.055,.171,.184,.031,.044,m.brass);
  box(f,1.681,floor+.431,.309,2.14,.815,.614,m.wood);
  box(f,1.677,floor+.849,.299,2.228,.045,.656,m.nero);
  for (const s of sides) {
    box(f,1.681+s*.524,floor+.44,.631,1.014,.697,.025,m.wood);
    box(f,1.681+s*.113,floor+.546,.673,.094,.041,.035,m.brass);
  }
  box(f,1.684,floor+1.399,.226,1.402,.827,.085,m.nero);
  box(f,1.684,floor+.931,.241,.467,.118,.105,m.sash);
  k.plane(f,1.684,floor+1.411,.272,1.339,.746,m.blue);
  box(f,-.517,floor+.787,.383,1.874,.064,.782,m.wood);
  for (const s of sides) for (const t of sides) box(f,-.517+s*.857,floor+.396,.381+t*.298,.045,.773,.055,m.wood);
  furn.chair(at(f,-.439,1.169,Math.PI+.261),floor,m.taupe,.715);
  furn.print(f,-.514,floor+1.759,.023,1.26,.767,1);
  cyl(f,-1.243,floor+.835,.259,.123,.131,.034,m.brass);
  bar(f,[-1.24,floor+.852,.259],[-1.24,floor+1.287,.267],.024,m.brass,true);
  bar(f,[-1.24,floor+1.287,.267],[-1.006,floor+1.291,.345],.023,m.brass,true);
  cyl(f,-1.024,floor+1.239,.343,.087,.116,.117,m.glow,16);
  k.lights(f,-1.024,floor+1.164,.352);
  for (const j of indices(3)) {
    const book=at(f,-.512+j*.014,.446,.077*j);
    box(book,0,floor+.848+j*.046,0,.346,.042,.201,j===1?m.plum:m.blue);
    box(book,0,floor+.849+j*.046,.101,.325,.031,.011,m.linen);
  }
  furn.flowers(f,.237,floor+.825,.256,.924);
}

function terraceTree(k:Metropole) {
  const {cyl,m,bar}=k;
  const f=localFace(10.279,-7.479,0);
  cyl(f,0,terrace+.312,0,.304,.189,.624,m.taupe,12);
  cyl(f,0,terrace+.618,0,.318,.306,.047,m.brass,12);
  cyl(f,0,terrace+.644,0,.291,.294,.018,m.wood,12);
  bar(f,[0,terrace+.641,0],[0,terrace+1.481,0],.034,m.wood);
  for (const i of indices(12)) {
    const b=at(f,0,0,i*2.39996);
    const y=terrace+.887+.047*i;
    const length=.476-.153*(i%3)/2;
    bar(b,[0,y,0],[length,y+.398,0],.019,m.wood);
    for (const j of indices(3)) {
      const t=.47+j*.229;
      const twig=at(b,length*t,0,j%2===0?.94:-.81);
      const h=y+t*.398;
      bar(twig,[0,h,0],[.204,h+.211,0],.012,m.wood);
      for (const q of indices(7)) {
        const leaf=at(twig,.032*q,0,q*2.39996), v=h+.033*q;
        const d=q%2===0?.043:-.043;
        ribbon(k.g,[leaf(0,v,0),leaf(.089,v+.089,-d)],[leaf(.086,v+.049,d),leaf(.183,v+.077,0)],m.leaf);
      }
    }
  }
}

function terraceTea(k: Metropole,furn: Furniture) {
  const {m,cyl,box}=k;
  const table=localFace(9.645,-2.324,0);
  cyl(table,0,terrace+.046,0,.254,.284,.091,m.brass,16);
  cyl(table,0,terrace+.371,0,.137,.224,.607,m.taupe,16);
  cyl(table,0,terrace+.714,0,.482,.343,.096,m.cream,20);
  cyl(table,0,terrace+.768,0,.489,.488,.036,m.brass,20);
  cyl(table,0,terrace+.793,0,.463,.464,.017,m.ivory,20);
  box(table,.066,terrace+.823,-.091,.423,.028,.228,m.cream);
  for (const s of sides) {
    furn.glass(table,s*.222,terrace+.803,.186,s===1?m.plum:m.blue);
    furn.chair(at(table,s*.93,.014,s*1.592),terrace,m.linen,.728,true);
    for (const j of indices(2)) {
      cyl(table,.061+s*.076,terrace+.856+j*.036,-.091,.055,.055,.032,j?m.cream:m.wood,8);
    }
  }
  furn.flowers(table,-.263,terrace+.801,-.144,.615);
  cylPlant(k,line,11.631,terrace,-5.973,.326);
  cylPlant(k,line,10.834,terrace,-6.736,.25);
  cylPlant(k,line,8.191,terrace,1.636,.268);
  terraceTree(k);
}

export function suite(k: Metropole) {
  const furn=furnishing(k);
  roomShell(k,furn);
  king(k,furn);
  writingDesk(k,furn);
  terraceTea(k,furn);
}
