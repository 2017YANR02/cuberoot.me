import * as THREE from 'three';
import { type Kit, type Frame, type Batch, signs, pi } from './space-shanghai-pudong-porsche-kit';
import { monitors, planter, roundTable, settee } from './space-shanghai-pudong-porsche-furniture';

function chair({m}: Kit, f: Frame, cover: Batch) {
  f.rounded(cover,0,.474,.013,.531,.096,.509,.093,1);
  f.rounded(cover,0,.751,-.202,.516,.519,.085,.039,1);
  f.line(m.chrome,[0,.089,0],[0,.429,0],.075,6);
  for(let i=0;i<4;i++) {
    const leg=f.at(0,0,0,(i+.5)*pi/2);
    leg.line(m.ink,[0,.103,0],[.29,.024,0],.041);
  }
}

function glassRun({m}: Kit, f: Frame, width: number, panels: number) {
  f.panel(m.clear,-width/2,width/2,.088,3.098);
  f.box(m.ink,0,.043,0,width,.086,.092);
  f.box(m.ink,0,3.127,0,width,.163,.098);
  for(let j=0;j<=panels;j++) f.box(m.graphite,(j/panels-.5)*width,1.585,0,.044,3.053,.081);
  for (const y of [1.095,1.161]) f.box(m.ceiling,0,y,0,width,.024,.021);
}

function conference(k: Kit, f: Frame) {
  const {m}=k;
  // Full-height low-iron walls with an open doorway and a folded leaf.
  glassRun(k,f.at(8.484,0,-23.962,pi/2),8.311,6);
  glassRun(k,f.at(8.484,0,-17.35,pi/2),1.963,2);
  const leaf=f.at(9.206,0,-19.798);
  glassRun(k,leaf,1.416,1);
  leaf.box(m.chrome,.527,1.016,.062,.038,.653,.06);
  f.box(m.ceiling,14.445,1.602,-16.338,12.028,3.2,.199);
  const screen=f.at(14.403,0,-16.467,pi);
  screen.box(m.ink,0,1.738,.043,3.524,1.993,.103);
  screen.panel(m.display,-1.68,1.68,.811,2.663,.103);
  screen.box(m.ink,0,.667,.119,3.201,.084,.138);
  screen.box(m.timber,0,.312,.334,4.166,.593,.576);
  const table=f.at(13.596,0,-21.456);
  table.rounded(m.rug,0,.009,0,8.906,.023,5.09,.338,3);
  table.rounded(m.timber,0,.749,0,5.862,.091,1.865,.414,4);
  table.box(m.graphite,0,.795,0,4.37,.019,.154);
  for(const s of signs) {
    table.rounded(m.ink,s*1.798,.386,0,.471,.714,1.162,.161);
    for(const i of [-1.5,-.5,.5,1.5]) {
      const x=i*1.247;
      chair(k,table.at(x,.019,1.384*s,s>0?pi:0),m.fabric);
      table.box(m.ceiling,x,.807,s*.631,.306,.023,.203);
      table.box(m.ink,x+.161,.819,s*.581,.011,.009,.146);
    }
    table.box(m.ink,0,2.449,s*.503,4.381,.112,.086);
    table.box(m.lamp,0,2.389,s*.503,4.348,.024,.065);
    for (const x of [-1.698,1.698]) table.line(m.chrome,[x,2.49,s*.503],[x,3.21,s*.503],.012);
  }
  planter(k,f.at(9.717,0,-26.692),.281,1.269);
  planter(k,f.at(19.156,0,-17.864),.403,1.844);
}

function miniature({m}:Kit, f:Frame, colour:Batch, shape:number) {
  // Side silhouettes in relief on individual shelves. Wheel faces are
  // intentionally open to the back of the niche to save hidden geometry.
  // The silhouettes recall the 356 roadster, the 1963 coupe, the 917
  // short-tail and the returning LMP1 prototype. Years refer to milestones
  // from the marque's museum, independent of any tenant directory.
  const profile=new THREE.Shape();
  if (shape===0) {
    profile.moveTo(-.474,.061).quadraticCurveTo(-.524,.174,-.342,.183)
      .lineTo(-.114,.173).lineTo(-.093,.219).lineTo(-.059,.219).lineTo(-.05,.144)
      .lineTo(.102,.144).quadraticCurveTo(.156,.203,.295,.177)
      .quadraticCurveTo(.47,.151,.467,.061).closePath();
  } else if (shape===1) {
    profile.moveTo(-.493,.058).lineTo(-.526,.101).lineTo(-.394,.156).lineTo(-.192,.17)
      .lineTo(-.043,.278).lineTo(.089,.278).quadraticCurveTo(.215,.241,.346,.162)
      .lineTo(.469,.142).lineTo(.498,.056).closePath();
    m.ink.quad(f.p(-.139,.177,.227),f.p(.266,.168,.227),f.p(.086,.254,.227),f.p(-.03,.254,.227));
  } else {
    profile.moveTo(-.53,.046).quadraticCurveTo(-.34,.174,-.194,.156)
      .lineTo(-.045,.228).lineTo(.088,.226).lineTo(.225,.164)
      .lineTo(.504,shape===2?.172:.134).lineTo(.518,.041).closePath();
    m.ink.quad(f.p(-.171,.152,.227),f.p(.193,.155,.227),f.p(.067,.213,.227),f.p(-.044,.211,.227));
    f.box(m.ink,-.006,.041,.107,1.04,.027,.269);
    if(shape===3){
      f.box(m.ink,.427,.173,.122,.036,.189,.218);
      f.box(m.red,.437,.266,.117,.113,.023,.291);
    }
  }
  f.add(colour,new THREE.ExtrudeGeometry(profile,{depth:.226,curveSegments:3,bevelEnabled:false}));
  for(const s of signs) {
    const x=s*.318;
    for(let i=0;i<8;i++) {
      const a=i*pi/4, b=a+pi/4;
      m.ink.triangle(f.p(x,.081,.231),f.p(x+.081*Math.cos(a),.081+.081*Math.sin(a),.231),
        f.p(x+.081*Math.cos(b),.081+.081*Math.sin(b),.231));
    }
    f.box(m.chrome,x,.081,.239,.041,.041,.015);
  }
}

function archive(k: Kit, f: Frame) {
  const {m}=k, a=f.at(-7.664,0,-7.825,pi/2), trophies=f.at(7.678,0,-7.531,-pi/2);
  a.box(m.ceiling,0,1.576,.073,9.284,3.126,.147);
  a.box(m.ink,0,.387,.218,9.254,.762,.43);
  a.box(m.chrome,0,.807,.241,9.272,.084,.477);
  a.box(m.lamp,0,2.482,.149,9.27,.052,.065);
  a.box(m.red,0,1.55,.151,9.07,.028,.058);
  const years=['1948','1963','1970','2014'];
  for(let i=0;i<4;i++) {
    const slot=a.at((i-1.5)*2.18,0,.166);
    slot.text(m.ink,years[i],0,1.923,0,.779,.196,.018);
    slot.box(m.red,0,1.655,.061,.022,.231,.015);
    slot.box(m.edge,0,1.009,.151,1.564,.042,.348);
    miniature(k,slot.at(0,1.03,.026),[m.chrome,m.gold,m.red,m.pearl][i],i);
  }
  trophies.box(m.ink,0,1.52,.102,7.878,3.04,.209);
  trophies.box(m.timber,0,.458,.289,7.928,.913,.589);
  trophies.box(m.pearl,0,.947,.318,7.991,.1,.638);
  trophies.box(m.pearl,0,2.477,.275,7.995,.122,.595);
  trophies.box(m.lamp,0,2.407,.415,7.822,.044,.116);
  trophies.panel(m.clear,-3.906,3.906,.973,2.466,.564);
  for (const j of [-3,-1,1,3]) trophies.box(m.edge,j*1.302,1.698,.387,.038,1.509,.367);
  for(let i=-3;i<=3;i++) {
    const cup=trophies.at(i*.952,.999,.374);
    const finish=i%2===0?m.gold:m.edge, h=i===0?.894:i%2===0?.621:.486;
    cup.box(m.chrome,0,.05,0,.333,.101,.336);
    cup.box(m.ink,0,.13,0,.24,.101,.234);
    cup.disk(finish,0,.33,0,.036,.306,8,.108);
    cup.disk(finish,0,.467+h*.28,0,.171,h*.58,10,.045);
    cup.disk(finish,0,.472+h*.58,0,.167,.042,10,.177);
    cup.box(m.gold,0,.142,.118,.182,.053,.016);
    if (i%2===0) for (const side of signs) {
      const h0=.445+h*.58, reach=.26+Math.abs(i)*.009;
      cup.line(finish,[side*.16,h0,0],[side*reach,h0-.009,0],.025,6);
      cup.line(finish,[side*reach,h0-.009,0],[side*.219,h0-.171,0],.027,6);
      cup.line(finish,[side*.219,h0-.171,0],[side*.094,h0-.231,0],.024,6);
    }
  }
  // Publication rack inspired by the rows of covers facing the lounge.
  const rack=f.at(8.244,0,-15.416,pi/2);
  rack.box(m.ink,0,1.563,0,3.833,3.106,.192);
  for(let j=0;j<3;j++) {
    const h=.711+j*.621;
    rack.box(m.ceiling,0,h,.174,3.8,.04,.204);
    for(let i=0;i<9;i++) {
      const x=(i-4)*.411, paint=[m.red,m.edge,m.display,m.ochre,m.rug,m.timber][(i+j*2)%6];
      rack.panel(paint,x-.164,x+.164,h+.023,h+.503,.147);
      rack.panel(i%2?m.pearl:m.ink,x-.131,x+.117,h+.389,h+.448,.152);
      rack.panel(j===1?m.red:m.graphite,x-.129,x+.069,h+.076,h+.092,.152);
    }
  }
  for (const s of signs) {
    const pair=f.at(16,0,s*2.425-6.156,pi/2);
    settee(k,pair,2.331,m.fabric,false);
    roundTable(k,pair.at(0,0,1.336),.521,m.ink);
  }
}

function pantry(k: Kit,f: Frame) {
  const {m}=k, a=f.at(0,0,-13.237,pi);
  a.box(m.ink,0,1.531,.034,13.914,3.061,.073);
  a.box(m.timber,0,.487,.432,11.54,.931,.806);
  a.box(m.pearl,0,.952,.463,11.668,.061,.902);
  a.box(m.timber,0,2.443,.248,11.49,.71,.368);
  a.box(m.lamp,0,2.069,.393,11.406,.052,.05);
  for (let i=-6;i<=6;i++) {
    a.box(m.graphite,.891*i,.469,.839,.019,.82,.028);
    a.box(m.chrome,.891*i+.121,.783,.86,.166,.012,.04);
  }
  const machine=a.at(-2.833,.987,.47);
  machine.box(m.ink,0,.311,0,.631,.621,.461);
  machine.box(m.chrome,0,.472,.23,.56,.24,.038);
  machine.box(m.display,0,.482,.258,.31,.124,.021);
  machine.box(m.edge,0,.029,.303,.536,.054,.194);
  for(const s of signs) {
    machine.disk(m.pearl,s*.134,.119,.327,.079,.126,10,.066);
    machine.line(m.chrome,[s*.134,.217,.307],[s*.134,.371,.307],.038,6);
  }
  a.box(m.chrome,2.39,.983,.446,.852,.019,.441);
  a.box(m.ink,2.39,.992,.446,.69,.014,.328);
  a.line(m.edge,[2.39,1.024,.209],[2.39,1.314,.209],.04,6);
  a.line(m.edge,[2.39,1.309,.211],[2.39,1.309,.414],.042,6);
  const bar=a.at(0,0,3.891);
  bar.rounded(m.timber,0,.537,0,6.994,1.073,.921,.186);
  bar.rounded(m.pearl,0,1.093,0,7.244,.075,1.266,.233);
  for(const x of [-2.72,-1.36,0,1.36,2.72]) {
    const stool=bar.at(x,0,1.031);
    stool.disk(m.graphite,0,.041,0,.214,.079,8);
    stool.line(m.chrome,[0,.053,0],[0,.737,0],.059,6);
    stool.disk(m.ochre,0,.753,0,.24,.111,10);
    stool.line(m.graphite,[0,.263,0],[0,.263,.171],.026);
    stool.line(m.chrome,[-.146,.26,.175],[.146,.26,.175],.033);
    bar.line(m.ink,[x,2.236,0],[x,3.213,0],.012);
    bar.disk(x===0?m.ochre:m.fabric,x,2.231,0,.31,.099,14);
    bar.disk(m.lamp,x,2.176,0,.272,.02,12);
  }
  const lounge=f.at(-2.447,0,-22.853);
  lounge.rounded(m.rug,0,.009,0,7.406,.021,4.387,.328);
  for(const s of signs) settee(k,lounge.at(s*2.27,.018,0,s*pi/2),2.842,m.fabric,true);
  for(const s of signs)roundTable(k,lounge.at(s*.346,.018,s*.667),s===1?.57:.393,s===1?m.pearl:m.timber);
  for (const x of [-9.329,5.761]) planter(k,f.at(x,0,-21.378),.312,1.439);
}

function studio(k: Kit,f: Frame) {
  const {m}=k;
  // Bench runs are set perpendicular to the glass. Each end retains
  // generous circulation and a standing viewpoint by the corner glass.
  for (const v of [-23.627,-18.282]) {
    const bench=f.at(12.022,0,v);
    bench.box(m.ceiling,0,.764,0,6.963,.084,1.679);
    bench.box(m.fabric,0,1.029,0,6.842,.521,.064);
    for(const x of [-3.36,0,3.36]) {
      bench.box(m.chrome,x,.682,0,.11,.089,1.641);
      for(const s of signs) {
        bench.box(m.edge,x,.353,s*.687,.084,.711,.071);
        bench.box(m.graphite,x,.028,s*.687,.134,.055,.269);
      }
    }
    for(const s of signs)for(let i=-1;i<=1;i++) {
      const x=i*2.259;
      monitors(k,bench.at(x,.81,s*.194,s>0?0:pi),i===0);
      chair(k,bench.at(x,0,s*1.192,s>0?pi:0),m.rug);
    }
  }
  const pod=f.at(14.253,0,-7.341);
  glassRun(k,pod.at(-3.75,0,-1.126,pi/2),6.018,5);
  glassRun(k,pod.at(-3.75,0,3.764,pi/2),.741,1);
  glassRun(k,pod.at(0,0,4.125),7.521,6);
  pod.box(m.timber,0,1.603,-4.124,7.564,3.206,.123);
  pod.box(m.fabric,3.713,1.603,0,.143,3.206,8.228);
  pod.box(m.ink,0,1.728,-4.032,2.209,1.272,.072);
  pod.panel(m.display,-1.062,1.062,1.129,2.327,-3.993);
  roundTable(k,pod,1.197,m.ceiling,.783);
  for(let i=0;i<5;i++) {
    const seat=pod.at(0,0,0,i*2*pi/5);
    chair(k,seat.at(0,0,-1.56),i%2?m.ochre:m.rug);
  }
}

export function offices(k: Kit, upper: Frame, lower: Frame) {
  conference(k,upper);
  archive(k,upper);
  pantry(k,lower);
  studio(k,lower);
}
