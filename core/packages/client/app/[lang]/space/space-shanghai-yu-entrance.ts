import inscriptions from './space-shanghai-inscriptions.json';
import { frame, offset, type Finish, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { rock, shrub, tree } from './space-shanghai-yu-flora';
import { roof } from './space-shanghai-yu-roof';

const sides = [-1, 1] as const;
const quarter = Math.PI / 2;

// The outer lintel and the three tablets are read from right to left.
// The inscription on the boulder, added in 1999, runs the other way.
function tablet(k: YuKit, f: YFrame, name: string, p: V, w: number, h: number, ink: Finish, back: Finish) {
  const at = offset(f, ...p);
  k.panel(back, at, [0, 0, 0], [w, h, .09]);
  for (const s of sides) {
    k.panel('ebony', at, [0, s*h/2, 0], [w+.055, .045, .13]);
    k.panel('ebony', at, [s*w/2, 0, 0], [.042, h, .13]);
    for (const t of sides) {
      const x=s*(w/2-.066),y=(.068-h/2)*t;
      k.line('gold',[at(x-.157*s,y,.057),at(x,y,.057),at(x,y+t*.115,.057)],.026);
    }
  }
  k.sign(at, Array.from(name).reverse().join(''), [0, 0, .046], w*.87, h*.76, ink, null);
}

function column(k: YuKit, f: YFrame, x: number, z: number, y: number, top: number, radius: number, m: Finish) {
  k.post('granite', f(x,y,z), radius*1.35, .08, 8);
  k.post('stone', f(x,y+.08,z), radius*1.27, .115, 8, radius*1.06);
  k.post(m, f(x,y+.195,z), radius, top-y-.195, 10, radius*.95);
  k.panel(m, f, [x,top-.14,z], [radius*2.45,.22,radius*2.45]);
}

// Perforated horizontal fretwork, also used under the projecting tie beams.
function fret(k: YuKit, f: YFrame, [x,y,z]: V, w: number, h: number, m: Finish, cells: number) {
  const pitch = w/cells, r = Math.min(.043, h*.14);
  for (const s of sides) k.panel(m, f, [x,y+s*h*.5,z], [w,r*1.42,r*1.85]);
  for (let i=0; i<cells; i++) {
    const u = x-w*.5+pitch*(i+.5);
    k.line(m, [f(u-pitch/2,y,z),f(u,y+h/2,z),f(u+pitch/2,y,z),f(u,y-h/2,z)], r, 4, true);
  }
}

function pierWindow(k: YuKit, f: YFrame, w: number, h: number, sill: number, gap: number, height: number, style: 'ice'|'diamond'|'grid') {
  const side = (w-gap)/2;
  k.panel('plaster', f, [0,sill*.5,0], [w,sill,.28]);
  k.panel('plaster', f, [0,(h+sill+height)/2,0], [w,h-sill-height,.28]);
  for (const s of sides) {
    k.panel('plaster', f, [s*(gap+side)/2,sill+height*.5,0], [side,height,.28]);
    k.panel('granite', f, [0,sill+height*(1+s)*.5,0], [gap+.1,.052,.315]);
    k.panel('granite', f, [s*gap*.5,sill+height*.5,0], [.052,height,.315]);
  }
  k.lattice(f, [0,sill+height*.5,0], gap,height,style,'tile',null);
}

// Slender limestone lions above a pierced arch at the outside of the gate.
// Their long necks bend in opposite directions towards the visitor.
function stoneLion(k: YuKit, f: YFrame, side: number) {
  k.panel('granite',f,[0,.116,0],[.796,.232,.863]);
  k.panel('stone',f,[0,.271,0],[.749,.089,.812]);
  for (const s of sides) {
    k.panel('stone',f,[s*.286,.486,0],[.131,.357,.586]);
    k.panel('marble',f,[s*.282,.361,-.011],[.164,.089,.649]);
  }
  const point = (j: number, z: number, r: number) => f(r*Math.cos(j*Math.PI/12),.648+r*Math.sin(j*Math.PI/12),z);
  for (let i=0; i<12; i++) {
    for (const t of sides) {
      const z=t*.293;
      k.quad('stone',point(i,z,.222),point(i+1,z,.222),point(i+1,z,.352),point(i,z,.352));
      k.beam('marble',point(i,z,.262),point(i+1,z,.262),.036);
    }
    for (const r of [.222,.352]) k.quad('stone',point(i,-.293,r),point(i+1,-.293,r),point(i+1,.293,r),point(i,.293,r));
  }
  k.post('stone',f(0,.934,0),.316,.126,10,.286);
  k.post('stone',f(0,1.048,0),.29,.524,10,.194);
  k.post('marble',f(0,1.434,0),.238,.053,10,.27);
  const head=offset(f,-side*.065,1.696,.056,side*.161);
  k.ball('stone',head(0,0,0),[.259,.288,.257],10,6);
  k.ball('granite',head(0,-.049,.212),[.19,.045,.064],8,4);
  k.ball('stone',head(0,-.111,.173),[.188,.063,.11],8,4);
  for (const s of sides) {
    k.beam('stone',f(s*.127,1.418,.129),f(s*.157,1.079,.262),.107,7);
    k.ball('marble',f(s*.155,1.058,.232),[.117,.065,.14],7,4);
    k.ball('stone',head(s*.206,.136,-.047),[.086,.088,.115],7,4);
    k.ball('stone',head(s*.076,.015,.205),[.131,.069,.119],8,4);
    k.line('marble',[head(s*.197,.145,.164),head(s*.109,.177,.197),head(s*.03,.127,.241)],.047,6);
    k.ball('granite',head(s*.111,.097,.217),[.037,.029,.037],6,4);
    for (let i=0; i<3; i++) {
      k.ball('stone',head(s*.211,.038-.074*i,.036),[.059,.071,.082],6,4);
      k.ball('marble',f(s*(.105+.046*i),1.049,.338),[.025,.031,.033],5,3);
    }
  }
  k.ball('granite',head(0,.058,.306),[.073,.033,.035],7,4);
  k.ball('marble',f(0,1.37,.217),[.064,.065,.054],7,4);
}

// The 1290 cast lions are seated on low bronze plinths, with a cub and a ball.
function ironLion(k: YuKit, f: YFrame, cub: boolean) {
  const m='ebony', high='wood', dark='black', y=.68;
  k.panel('granite', f, [0,.17,0], [.87,.34,1.04]);
  k.panel(m, f, [0,.36,0], [.91,.09,1.075]);
  k.panel(m, f, [0,(.405+y)/2,0], [.75,y-.405,.89]);
  k.panel(high, f, [0,y-.032,0], [.82,.064,.97]);
  fret(k, f, [0,(.405+y)/2,.454], .67,.137,high,4);
  const q = offset(f,0,y,0), turn = cub ? 1 : -1;
  const shape = (color: Finish, x: number, a: number, z: number, u: number, v: number, d: number, n=7) =>
    k.ball(color, q(x,a,z), [u,v,d], n,4);
  shape(m,0,.38,-.13,.295,.39,.34,9);
  shape(m,0,.68,.012,.268,.352,.269,9);
  shape(m,0,.99,.17,.32,.323,.31,10);
  for (const s of sides) {
    shape(m,s*.207,.21,-.18,.136,.212,.24);
    shape(m,s*.211,.061,-.044,.139,.077,.193);
    const yPaw = s===turn ? .283 : .076;
    k.line(m,[q(s*.188,.665,.095),q(s*.214,.408,.156),q(s*.179,yPaw,.301)],.162,7);
    shape(high,s*.18,yPaw,.324,.106,.082,.122);
    shape(m,s*.24,1.21,.094,.105,.132,.089);
    shape(high,s*.122,1.055,.423,.105,.075,.066);
    shape('ebony',s*.122,1.055,.476,.041,.038,.033,6);
    shape(high,s*.105,.948,.45,.117,.062,.094);
    k.line(m,[q(s*.218,1.138,.392),q(s*.139,1.151,.436),q(s*.046,1.103,.468)],.057);
    k.line(high,[q(s*.157,.955,.404),q(s*.207,.913,.36),q(s*.151,.776,.391),q(s*.068,.737,.441)],.036);
    k.post('wood',q(s*.124,.85,.478),.009,.055,6,.026);
    for (let i=0; i<4; i++) {
      const a = (i+.5)*Math.PI/4;
      shape(m,s*.298*Math.sin(a),1+.306*Math.cos(a),.13,.074,.087,.097,6);
      shape(high,s*.29*Math.sin(a),1+.293*Math.cos(a),.213,.044,.036,.032,6);
    }
    for (let j=0; j<3; j++) shape(m,s*(.128+j*.052),yPaw-.016,.421,.028,.042,.048,5);
  }
  shape(m,0,.997,.502,.095,.053,.05);
  shape(dark,0,.856,.414,.178,.069,.074);
  shape(high,0,.794,.392,.18,.073,.108);
  k.line(m,[q(-.23,.76,.143),q(0,.663,.269),q(.23,.76,.143)],.041,6);
  shape(high,0,.62,.272,.054,.057,.046);
  if (cub) {
    shape(m,.181,.105,.285,.143,.1,.156);
    shape(high,.187,.177,.39,.102,.094,.085);
    for (const s of sides) shape(dark,.187+s*.054,.194,.455,.017,.016,.018,5);
  } else {
    shape(m,-.18,.117,.299,.137,.138,.137);
    const arc = Array.from({length:10},(_,i) => q(-.18+.134*Math.cos(i*.2*Math.PI),.117,.299+.134*Math.sin(i*.2*Math.PI)));
    k.line(high,arc,.016,4,true);
  }
}

// The brick gate has five relief fields contained in a continuous cornice.
// A small stepped bracket stack below each projecting rafter carries its roof.
function gateFace(k: YuKit, f: YFrame, street: boolean) {
  for (const y of [3.14,3.254,3.99,4.127,4.358]) {
    k.panel(y===3.254 ? 'granite' : 'stone',f,[0,y,.853],[3.96,.079,.157]);
  }
  for (const y of [3.19,4.06]) fret(k,f,[0,y,.929],3.86,.087,'granite',27);
  for (const s of sides) {
    k.panel('stone',f,[s*1.587,1.49,.819],[.373,2.78,.081]);
    for (const t of sides) k.panel('marble',f,[s*1.587+t*.135,1.49,.865],[.019,2.68,.024]);
    k.panel('granite',f,[s*.7,3.626,.817],[.319,.529,.061]);
    k.panel('granite',f,[s*1.372,3.626,.817],[.853,.529,.061]);
    // Miniature carved landscapes: a forked tree, figures and two sloping banks.
    const a = offset(f,1.372*s,3.62,.875);
    k.line('stone',[a(-.37,-.22,0),a(-.2,-.122,.02),a(.13,-.192,.02),a(.394,-.09,0)],.067);
    k.line('stone',[a(s*.245,-.16,0),a(s*.305,.063,0),a(s*.181,.208,0)],.056);
    k.line('stone',[a(-s*.373,.015,0),a(-s*.24,.172,.01),a(s*.153,.122,.013)],.048);
    for (const t of sides) {
      const u = t*.093;
      k.post('stone',a(u,-.158,.012),.063,.181,6,.032);
      k.ball('marble',a(u,.053,.019),[.044,.053,.043],6,3);
      k.line('stone',[a(u,-.018,.019),a(0,-.065,.017),a(-t*.032,.052,.017)],.033);
    }
    k.line('stone',[-.22,-.106,.02,.14,.23].map((y,i)=>f(s*.7+.069*Math.sin(i*2),3.626+y,.868)),.056);
  }
  for (let i=-4; i<=4; i++) {
    const x=i*.422;
    k.panel('stone',f,[x,4.48,.88],[.165,.179,.233]);
    k.panel('granite',f,[x,4.656,.962],[.124,.153,.396]);
    for (const s of sides) {
      k.beam('stone',f(x,4.49,.959),f(x+s*.147,4.681,1.06),.092);
      k.panel('stone',f,[x+s*.135,4.733,1.064],[.112,.1,.195]);
    }
  }
  k.panel('stone',f,[0,4.829,1.063],[4.185,.142,.205]);
  k.panel('marble',f,[0,3.626,.825],[.951,.552,.061]);
  if (street) {
    k.sign(f,inscriptions.yuGate[1],[-.228,3.626,.858],.356,.329,'granite',null);
    k.sign(f,'豫',[.228,3.626,.858],.356,.329,'granite',null);
  }
}

function gateCrest(k: YuKit, f: YFrame) {
  // Fret panels rise above the shadow of the drip tiles. The raised central
  // panel and two smaller end groups cast distinct silhouettes at street level.
  for (const s of sides) {
    const q=offset(f,0,0,0,s>0 ? 0 : Math.PI);
    const crest=(x:number,h:number)=>q(x,5.145+h+.157*(x/2.24)**2+
      .418*Math.max(0,(Math.abs(x)-1.207)/1.11)**2.5,1.107);
    for (let j=0; j<24; j++) {
      const x=4.564*(j/24-.5), u=x+4.564/24;
      k.beam('granite',crest(x,0),crest(u,0),.085);
      k.beam('tileLight',crest(x,.215),crest(u,.215),.076);
      k.beam('tileEdge',crest(x,j%2 ? .21 : 0),crest(u,j%2 ? 0 : .21),.048);
    }
    for (const t of sides) {
      const x=t*1.014;
      k.panel('tileLight',q,[x,5.281,1.095],[.136,.445,.219]);
      k.line('tileEdge',[q(x,5.166,1.115),q(x+t*.152,5.399,1.064),q(x+t*.141,5.574,1.014)],.087);
      k.ball('granite',q(x,5.581,1.058),[.097,.105,.084],7,4);
      k.panel('granite',q,[t*1.834,4.149,.915],[.095,.265,.101]);
      for (let i=0; i<4; i++) {
        const y=4.137+i*.039;
        k.panel('tileLight',q,[t*1.844,y,.947],[.152-i*.023,.029,.107]);
      }
      k.line('stone',[q(t*2.288,5.775,1.061),q(t*2.33,5.939,1.093),q(t*2.386,6.058,1.08)],.074);
    }
  }
  k.panel('granite',f,[0,4.91,0],[4.011,.109,2.044]);
  k.panel('tileEdge',f,[0,5.762,0],[4.525,.159,.132]);
}

function gateWall(k: YuKit, f: YFrame, s: number) {
  const end: P=s<0 ? [-1128,2727.5] : [-1106.3,2719.7];
  const [x,,z]=f(1.73*s,0,0), len=Math.hypot(end[0]-x,end[1]-z);
  const q=frame(x,z,Math.atan2((end[1]-z)*s,(end[0]-x)*s));
  // Two heights of coping join the lower perimeter walls at the corners.
  for (const [a,b,h] of [[0,2.907,3.93],[2.907,len,s<0 ? 3.04 : 2.68]]) {
    const u=s*(a+b)/2, w=b-a;
    k.panel('plaster',q,[u,h/2,0],[w,h,.411]);
    k.panel('granite',q,[u,.184,0],[w,.37,.463]);
    k.panel('tileEdge',q,[u,.406,0],[w,.078,.478]);
    k.panel('stone',q,[u,h-.114,0],[w,.243,.456]);
    k.panel('tileEdge',q,[u,h-.23,0],[w,.065,.493]);
    k.panel('tile',q,[u,h+.052,0],[w+.035,.112,.637]);
    k.panel('tileEdge',q,[u,h+.171,0],[w+.051,.164,.206]);
    const n=Math.round(w/.19);
    for (let j=0; j<n; j++) {
      const p=s*(a+(j+.5)*w/n);
      k.beam('tileEdge',q(p,h+.096,-.339),q(p,h+.096,.339),.091,5);
      k.tri('tileLight',q(p-.066,h+.093,.332),q(p,.011+h,.344),q(p+.066,h+.093,.332));
    }
    k.panel('amber',q,[u,h-.049,-.239],[w-.03,.015,.014]);
  }
  const post=offset(q,s*2.951,0,0);
  k.panel('stone',post,[0,1.998,0],[.226,3.933,.462]);
  k.panel('tile',post,[0,3.957,0],[.355,.156,.683]);
  if (s>0) {
    // Street number and protected-site tablet next to the eastern reveal.
    const plaque=offset(q,1.53,1.404,.239);
    k.panel('jade',plaque,[0,.616,0],[.397,.254,.067]);
    k.sign(plaque,'279',[0,.657,.036],.337,.121,'gold',null);
    k.sign(plaque,'豫园老街',[0,.546,.036],.274,.054,'lime',null);
    k.panel('stone',plaque,[0,0,0],[.845,.575,.091]);
    k.panel('lime',plaque,[0,0,.047],[.762,.505,.022]);
    k.sign(plaque,'豫园',[0,.016,.06],.423,.138,'jade',null);
    for (const t of sides) {
      k.panel('granite',plaque,[0,t*.161,.063],[.55,.015,.017]);
      for (const v of sides) k.ball('granite',plaque(t*.384,.249*v,.05),[.014,.014,.011],5,3);
    }
  }
}

function entranceGate(k: YuKit) {
  const f = frame(-1116.3,2723,Math.atan2(-7.8,21.7));
  for (const s of sides) {
    gateWall(k,f,s);
    k.panel('stone',f,[s*1.583,1.438,0],[.484,2.876,1.634]);
    k.panel('granite',f,[s*1.583,.143,0],[.523,.286,1.762]);
    k.panel('tileLight',f,[s*1.583,2.803,0],[.513,.122,1.681]);
    for (let j=1; j<6; j++) k.panel('paving',f,[s*1.345,j*.411+.172,0],[.017,.014,1.615]);
    // Fully opened timber leaves sit behind the reveals.
    k.panel('ebony',f,[s*1.312,1.41,-.188],[.072,2.81,1.28]);
    for (const y of [.349,1.44,2.54]) k.panel('wood',f,[s*1.265,y,-.189],[.044,.1,1.244]);
    stoneLion(k,offset(f,s*2.008,0,1.362,s*.177),s);
  }
  k.panel('granite',f,[0,2.99,0],[3.8,.266,1.7]);
  k.panel('stone',f,[0,3.995,0],[3.786,1.785,1.624]);
  for (const s of sides) {
    const a = offset(f,0,0,0,s===1 ? 0 : Math.PI);
    gateFace(k,a,s===1);
    fret(k,a,[0,2.989,.861],3.73,.185,'stone',18);
  }
  roof(k,f,4.77,2.85,4.99,.717,{style:'gable',kick:.61,detail:2,wood:'granite'});
  gateCrest(k,f);
}

function floweringPlum(k: YuKit, f: YFrame, s: number) {
  k.post('jade',f(0,.017,0),.246,.303,10,.424);
  k.post('granite',f(0,.318,0),.452,.058,10);
  k.post('moss',f(0,.374,0),.41,.015,10);
  k.line('bark',[f(0,.35,0),f(-s*.106,.656,0),f(s*.075,.935,0),f(.019,1.24,0)],.078,6);
  for (let i=0; i<9; i++) {
    const a = i*2.4, h = .78+i*.053, r = .62-.033*i;
    const p = (t: number, v: number, j=0) => f(s*r*t*Math.cos(a+j),h+v,r*t*Math.sin(a+j));
    const stemX=h<.935 ? -.106+.181*(h-.656)/.279 : .075-.056*(h-.935)/.305;
    k.line('bark',[f(s*stemX,h,0),p(.48,.165),p(.59,.339),p(1,.53),p(1.085,.74)],.029);
    k.line('bark',[p(.59,.339),p(.88,.477,.285),p(1.066,.58,.4)],.017);
    for (let j=0; j<5; j++) {
      const b = j>2 ? p(1,.436+j*.038,.37) : p(.83+j*.12,.475+j*.12);
      k.ball((i+j)%3 ? 'pink' : 'flower',b,[.051,.06,.047],5,3);
    }
  }
}

// Blue-and-white earthenware pots and long, swept blades beside the stairs.
function lily(k: YuKit, f: YFrame, pot=true) {
  const h=pot ? .308 : .014;
  if (pot) {
    k.post('marble',f(0,.049,0),.152,.242,9,.214);
    k.post('blue',f(0,.112,0),.174,.079,9,.198);
    k.post('blue',f(0,.281,0),.236,.027,9);
    k.post('moss',f(0,h,0),.209,.011,9);
  }
  for (let i=0; i<23; i++) {
    const t=i*2.4, height=.311+.207*Math.cos(i*17.54)**2, reach=.172+.332*Math.sin(i*.636)**2;
    const p=(r: number,a: number,d: number) => f(r*Math.cos(t)-d*Math.sin(t),a+h,r*Math.sin(t)+d*Math.cos(t));
    const blade=i%5 ? i%2 ? 'leaf' : 'pine' : 'grass';
    const a=p(.112,.211,0),b=p(.524*reach,height,0),tip=p(reach,height*.37,0);
    for (const s of sides) {
      const elbow=p(.612*reach,height-.069,s*.044);
      k.tri(blade,p(.03,0,0),a,elbow);
      k.tri(blade,a,b,elbow);
      k.tri(blade,b,tip,elbow);
    }
  }
}

function courtEdges(k: YuKit, f: YFrame) {
  // A continuous, level flagstone apron. The broad joint pattern changes
  // to the finer parquet along the side passage leading to the iron lions.
  k.panel('granite',f,[0,.016,13.407],[16.728,.056,14.266]);
  for (let i=-8; i<=8; i++) for (let j=0; j<15; j++) {
    const x=i*.983, z=6.757+j*.95;
    k.panel((i*17+j*11)%13 ? 'paving' : 'stone',f,[x,.048,z],[.974,.016,.942]);
  }
  for (const s of sides) {
    k.panel('stone',f,[s*8.472,.023,13.41],[.214,.083,14.3]);
    k.panel('granite',f,[s*8.473,.071,13.41],[.064,.016,14.3]);
    const curb=offset(f,s*7.43,0,20.426,-.061);
    k.panel('granite',curb,[0,.119,0],[4.886,.243,1.589]);
    k.panel('moss',curb,[0,.251,0],[4.712,.041,1.398]);
    tree(k,curb(s*.761,.229,.024),s<0 ? 7.419 : 8.115,6.458,'camphor',914+s);
    rock(k,curb(-s*.806,.711,-.02),[.612,.563,.628],663+s,0);
    for (let i=-2; i<=2; i++) shrub(k,curb(.929*i,.251,-.193),.479+.23*Math.sin(i*42.18),1.121,839+s+7*i);
    for (const x of [2.757,5.195]) lily(k,offset(f,s*x,0,x<4 ? 7.635 : 7.21));
  }
  // Narrow stone border, matching the chequered paving of the covered walk.
  const path=offset(f,10.948,0,1.315);
  for (const s of sides) k.panel('stone',path,[s*1.116,.016,0],[.206,.064,16.158]);
  for (let i=0; i<40; i++) for (const s of sides) {
    k.panel('granite',path,[.483*s,.034,i*.397-7.789+s*.098],[1.068,.028,.038]);
  }
}

function forecourt(k: YuKit, f: YFrame) {
  // The door and hall axes differ by a few degrees. The stone sits on the
  // diagonal approach, with a path on either side and a clear cross-aisle.
  const q = offset(f,.873,0,13.918,-.078);
  courtEdges(k,f);
  for (const s of sides) {
    rock(k,q(s*.681,.276,-.025),[.682,.319,.771],142+s,0);
    rock(k,q(s*.425,.227,.462),[.544,.257,.413],80+s,0);
    floweringPlum(k,offset(f,s*3.43,0,8.355),s);
  }
  rock(k,q(0,.298,-.061),[.716,.326,.757],153,0);
  const rim: P[] = [[-1.27,.89],[-1.064,.591],[-.608,.467],[.24,.537],[.81,.468],[1.194,.632],
    [1.292,1.04],[1.179,1.536],[.995,1.919],[.54,2.01],[.369,1.867],[-.06,2.112],
    [-.58,2.231],[-.856,2.089],[-.899,1.868],[-1.15,1.594],[-1.299,1.423]];
  const ring = (scale: number, z: number, jitter: number) => rim.map(([x,y],i) =>
    q(x*scale*.941,1.246+(y-1.374)*scale*.931,z+jitter*Math.cos(11*i+.4)));
  const rings = [ring(.684,.646,0),ring(.803,.608,.041),ring(.922,.493,.064),ring(1,.054,.134),
    ring(.942,-.33,.081),ring(.731,-.558,.065)];
  for (let i=0; i<rim.length; i++) {
    const j=(i+1)%rim.length;
    k.tri('rockDark',q(0,1.276,.646),rings[0][i],rings[0][j]);
    k.tri('rock',q(0,1.321,-.694),rings[5][j],rings[5][i]);
    for (let n=0; n<rings.length-1; n++) {
      const color = i<5 || (n+i)%6===0 || !n && i%4 ? 'rockDark' : i>8 && (n+i)%3===0 ? 'rockLight' : 'rock';
      k.quad(color,rings[n][i],rings[n+1][i],rings[n+1][j],rings[n][j]);
    }
  }
  k.sign(q,'海上名园',[.021,1.344,.648],1.226,.326,'gold',null);
  // The paved edge beside the stone has two trained, weeping saplings.
  for (const s of sides) {
    const u = offset(f,s*5.66,0,9.319);
    k.panel('granite',u,[0,.123,0],[.886,.246,.909]);
    k.panel('moss',u,[0,.249,0],[.735,.016,.764]);
    k.post('bark',u(0,.256,0),.097,2.332,8,.047);
    for (let j=0; j<21; j++) {
      const a=j*2.399, r=.691+.309*Math.cos(8*j);
      const b=(t: number,y: number,d=0) => u(r*t*Math.cos(a)-d*Math.sin(a),y,r*t*Math.sin(a)+d*Math.cos(a));
      const h=1.753+.314*Math.sin(j);
      k.line('bark',[b(0,2.509),b(.417,2.756),b(.813,2.73),b(1,2.286),b(1.068,h)],.021);
      k.spray('leaf',b(.312,2.722,-.121),b(1.022,2.394,-.255),b(1.022,2.394,.255),b(.312,2.722,.121));
      k.spray(j%4 ? 'leaf' : 'bamboo',b(.941,2.57,-.185),b(1.1,h-.118,-.253),b(1.1,h-.118,.253),b(.941,2.57,.185));
    }
  }
}

// Octagonal palace lamps have a cage and corner pendants around the silk.
function palaceLamp(k: YuKit, f: YFrame, x: number, z: number, y: number, top: number) {
  k.beam('ebony',f(x,y+.385,z),f(x,top,z),.031);
  k.lantern(f(x,y,z),.276,.785,'silk');
  for (const s of sides) k.post('wood',f(x,y+s*.29-.02,z),.287,.04,8);
  for (let i=0; i<6; i++) {
    const a=i*Math.PI/3, u=x+.264*Math.cos(a), v=z+.264*Math.sin(a);
    k.beam('wood',f(u,y-.311,v),f(u,y+.311,v),.024);
    k.beam('red',f(u,y-.291,v),f(u,y-.71,v),.036);
  }
}

// Repeating broken horizontals on the red balustrades of both halls.
function fretRail(k: YuKit, f: YFrame, w: number, h: number) {
  const n = Math.max(2,Math.round(w/.535)), step=w/n;
  for (let j=0; j<=4; j++) {
    const y = h*j/4, r = j===0 || j===4 ? .081 : .038;
    k.panel('wine',f,[0,y,0],[w,r,r+.024]);
    if (j===4) break;
    for (let i=0; i<n; i++) {
      const x=step*(i+(j%2 ? .715 : .298))-w/2;
      k.panel('wine',f,[x,y+h/8,0],[.044,h*.25,.071]);
    }
  }
  for (const s of sides) k.panel('wood',f,[s*w/2,.5*h,0],[.069,h+.1,.089]);
}

function screen(k: YuKit, f: YFrame, width: number, height: number, leaves: number, m: Finish, glass: Finish|null) {
  const w=width/leaves, bottom=height*.275, transom=height*.827;
  for (let i=0; i<leaves; i++) {
    const x=(i+.5)*w-width/2;
    k.panel(m,f,[x,bottom/2,0],[w-.005,bottom,.124]);
    k.panel(m==='wood' ? 'ebony' : 'wood',f,[x,bottom/2,.067],[w-.12,bottom-.175,.04]);
    k.lattice(f,[x,(bottom+transom)/2,0],w-.007,transom-bottom,'grid',m,glass);
  }
  k.lattice(f,[0,(transom+height)/2,0],width,height-transom,'diamond',m,glass);
}

function chair(k: YuKit, f: YFrame) {
  for (const s of sides) {
    for (const t of sides) k.panel('ebony',f,[s*.288,.223,t*.228],[.068,.446,.068]);
    k.line('wood',[f(s*.3,.483,.185),f(s*.3,.676,.205),f(s*.3,.72,-.203),f(s*.3,.435,-.213)],.062);
    k.line('wood',[f(0,1.021,-.29),f(s*.183,.983,-.3),f(s*.266,.801,-.296),f(s*.281,.438,-.28)],.061);
  }
  k.panel('wood',f,[0,.45,0],[.686,.093,.599]);
  k.panel('ebony',f,[0,.687,-.274],[.382,.389,.073]);
  k.ball('wood',f(0,.809,-.221),[.171,.172,.038],8,4);
}

function sansuiInterior(k: YuKit, f: YFrame) {
  const floor=.6;
  // Three staggered plaques line up from the south, in front of the essay.
  k.panel('lime',f,[0,2.57,-3.968],[5.345,3.94,.15]);
  k.panel('ebony',f,[0,2.515,-3.845],[2.474,2.605,.112]);
  k.panel('plaster',f,[0,2.515,-3.773],[2.349,2.465,.049]);
  k.panel('stone',f,[0,2.515,-3.74],[1.968,2.188,.02]);
  // The manuscript is represented by ruling on paper, without invented text.
  for (let i=-10; i<=10; i++) k.panel('marble',f,[i*.091,2.535,-3.721],[.054,1.964+.042*Math.cos(i*14),.02]);
  for (const s of sides) {
    column(k,f,s*2.681,-3.898,floor,4.663,.163,'ebony');
    column(k,f,s*2.681,1.956,floor,4.663,.169,'ebony');
    for (const z of [-2.31,-.959,.56,2.03]) {
      chair(k,offset(f,s*4.38,floor,z,s*quarter));
      palaceLamp(k,f,s*3.754,z,3.638,4.598);
    }
    chair(k,offset(f,s*1.75,floor,-1.987));
    for (const z of [-3.537,-2.944]) k.panel('ebony',f,[s*1.728,1.046,z],[.118,.895,.128]);
    k.post(s<0 ? 'wood' : 'blue',f(s*1.432,1.572,-3.235),.138,.319,8,.219);
    k.post('jade',f(s*1.432,1.891,-3.235),.218,.218,8,.081);
  }
  k.panel('wood',f,[0,1.498,-3.218],[4.017,.152,.82]);
  fret(k,f,[0,1.331,-2.9],3.429,.185,'ebony',11);
  k.panel('wood',f,[0,1.335,-1.938],[2.365,.128,.766]);
  for (const s of sides) for (const t of sides) k.panel('ebony',f,[s*1.052,.945,-1.938+t*.292],[.117,.692,.111]);
  // Recede in three planes to retain the sightline under each preceding
  // board, including at ordinary standing eye height on the entrance sill.
  tablet(k,f,'三穗堂',[0,3.553,-3.535],3.23,.832,'black','plaster');
  tablet(k,f,inscriptions.yuSpirit,[0,4.012,-1.113],3.197,.759,'gold','wood');
  tablet(k,f,'城市山林',[0,4.276,.937],2.954,.72,'gold','blue');
  for (const z of [-3.732,-1.295,.757,2.044,3.934]) k.panel('ebony',f,[0,4.567,z],[12.126,.211,.22]);
  for (const s of sides) {
    for (const [z,y] of [[-3.535,3.939],[-1.113,4.364],[.937,4.55]]) {
      k.line('wood',[f(s*1.012,y,z),f(s*1.012,4.564,z),f(s*1.012,4.564,z-.151)],.063);
    }
    for (const z of [-.184,1.256]) {
      k.panel('wood',f,[s*4.328,1.273,z],[.678,.113,.583]);
      for (const t of sides) k.panel('ebony',f,[s*4.328+t*.268,.911,z],[.072,.622,.411]);
    }
  }
}

function stairs(k: YuKit, f: YFrame, w: number) {
  for (let i=0; i<3; i++) {
    k.panel('stone',f,[0,.075*(3-i),.188+i*.376],[w,.15*(3-i),.376]);
    k.panel('marble',f,[0,.15*(3-i)-.025,.368+i*.376],[w+.024,.057,.092]);
    if (w>3) for (const t of sides) k.panel('granite',f,[t*(.78+i*.17),.15*(3-i)-.048,.377+i*.376],[.017,.177,.058]);
  }
  for (const s of sides) {
    const x=s*(w*.5+.106);
    k.beam('granite',f(x,.54,-.041),f(x,.047,1.217),.213,4,.188);
  }
}

function warrior(k: YuKit, f: YFrame, s: number) {
  k.post('tileEdge',f(0,0,0),.204,.115,8);
  k.post('granite',f(0,.097,0),.21,.318,7,.129);
  k.ball('tileLight',f(0,.461,0),[.161,.162,.111],7,4);
  k.ball('stone',f(0,.646,0),[.096,.112,.092],7,4);
  k.post('tileEdge',f(0,.69,0),.119,.137,7,.06);
  k.line('tileEdge',[f(s*.083,.526,0),f(s*.207,.356,.031),f(-s*.139,.412,.116)],.083,6);
  k.line('tileLight',[f(-s*.087,.512,0),f(-s*.194,.466,.076),f(-s*.238,.542,.121)],.089,6);
  k.beam('granite',f(-s*.069,.101,.143),f(-s*.405,.897,.114),.038,6);
  if (s<0) k.post('tileLight',f(.395,.851,.113),.052,.185,6,.004);
  else k.line('stone',[f(-.386,.844,.112),f(-.48,.918,.105),f(-.546,1.085,.104)],.089,6);
}

function sansui(k: YuKit, f: YFrame) {
  k.panel('stone',f,[0,.249,0],[16.414,.518,12.412]);
  k.panel('granite',f,[0,.539,0],[16.635,.062,12.555]);
  k.panel('paving',f,[0,.585,0],[16.494,.03,12.49]);
  stairs(k,offset(f,0,0,6.225),5.27);
  for (let i=-8; i<=8; i++) k.panel('granite',f,[i*.93,.601,0],[.011,.009,12.389]);
  for (let j=-6; j<=6; j++) k.panel('granite',f,[0,.602,j*.93],[16.362,.01,.012]);
  for (const x of [-7.715,-6.124,-2.76,0,2.76,6.124,7.715]) k.panel('granite',f,[x,.239,6.211],[.019,.479,.023]);
  for (const s of sides) {
    // Five bays, with a leak window in each folded end of the verandah.
    for (const t of sides) {
      const z=5.854*t;
      for (const x of [2.81,6.165,7.889]) column(k,f,s*x,z,.6,4.672,.15,'wood');
      pierWindow(k,offset(f,s*7.027,.6,z),1.655,3.854,1.275,.989,1.46,t>0 ? 'ice' : 'diamond');
      pierWindow(k,offset(f,s*7.889,.6,t*5.005,quarter),1.65,3.854,1.275,1.024,1.46,t>0 ? 'diamond' : 'ice');
      if (t>0) {
        fretRail(k,offset(f,s*4.481,.832,z),3.248,1.118);
        for (const x of [3.023,4.481,5.937]) k.panel('wood',f,[s*x,.719,z],[.107,.239,.158]);
      }
      k.panel('wood',f,[s*4.48,4.043,z],[3.363,.164,.173]);
      fret(k,f,[s*4.48,3.855,z],3.36,.216,'ebony',10);
      column(k,f,s*6.057,t*4.045,.6,4.726,.173,'ebony');
    }
    k.panel('wood',f,[0,4.48,s*5.854],[16.094,.438,.256]);
    k.panel('ebony',f,[0,4.712,s*5.854],[16.447,.156,.361]);
    k.panel('wood',f,[s*7.889,4.48,0],[.267,.421,11.782]);
    k.panel('ebony',f,[s*7.889,4.712,0],[.339,.147,12.155]);
    for (const t of sides) {
      const x=2.817*s;
      k.line('wood',[f(x,3.779,t*5.854),f(x-s*.388,4.028,t*5.854),f(x-s*.925,4.245,t*5.854)],.126);
      for (const u of [2.81,6.165,7.889]) {
        const a=offset(f,s*u,4.26,t*5.854);
        k.panel('ebony',a,[0,.019,0],[.494,.197,.344]);
        k.panel('wood',a,[0,.191,0],[.807,.145,.388]);
        k.panel('wood',a,[0,.283,t*.138],[.217,.193,.685]);
      }
    }
    const side = offset(f,7.889*s,.6,0,-quarter*s);
    for (const z of [-4.14,4.14]) column(k,side,z,0,0,4.014,.153,'wood');
    k.rail(side,[-4.117,0],[4.117,0],0,1.01,'wood','beauty');
    fret(k,side,[0,3.456,0],8.183,.39,'wood',19);
    screen(k,offset(f,s*6.028,.6,0,-quarter*s),8.016,3.92,8,'wood',null);
    screen(k,offset(f,s*4.435,.6,4.071),3.097,3.92,4,'wood',null);
    // The rear bays remain open on both sides of the central screen.
    screen(k,offset(f,s*5.597,.6,-4.009),.818,3.9,1,'wood','paper');
    fret(k,f,[s*3.932,4.221,-4.05],2.31,.33,'wood',6);
    for (const u of [1.004,2.813]) {
      k.lantern(f(s*u,3.757,6.528),.455,.655);
      k.line('wood',[f(s*u,4.071,6.528),f(s*u,4.523,6.528),f(s*u,4.523,5.875)],.049);
    }
  }
  // A blue-grey underside is visible between the close, parallel rafters.
  k.panel('tileLight',f,[0,4.77,0],[13.022,.082,9.276]);
  for (let i=-19; i<=19; i++) k.panel('ebony',f,[i*.329,4.692,0],[.11,.104,9.277]);
  sansuiInterior(k,f);
  roof(k,f,18.125,13.96,4.836,4.069,{style:'xie',kick:.98,detail:2,wood:'wood'});
  fret(k,f,[0,9.017,0],11.374,.239,'tileEdge',32);
  for (const s of sides) {
    warrior(k,offset(f,5.921*s,8.98,0),s);
    // White gable fields above the east and west verandahs.
    const g=offset(f,s*6.293,6.7,0,-s*quarter);
    for (const t of sides) {
      k.line('tileEdge',[g(t*2.98,-.512,0),g(t*1.662,.154,0),g(0,1.28,0)],.091);
      k.line('tileLight',[g(t*.661,.155,0),g(t*.53,-.047,0),g(t*.148,.012,0),g(0,.279,0)],.095);
    }
  }
}

// Vase-shaped openings at the two ends of the short gallery. The reveal
// follows the same profile as the trim, leaving the entire opening traversable.
function vaseDoor(k: YuKit, f: YFrame) {
  const jamb: P[] = [[.596,0],[.569,.128],[.621,.301],[.818,.769],[.876,1.231],
    [.849,1.482],[.708,1.751],[.488,2.023],[.463,2.219],[.542,2.331],[.541,2.42]];
  const half=1.462, depth=.144;
  for (const s of sides) {
    for (let i=1; i<jamb.length; i++) {
      const [x,y]=jamb[i-1],[u,v]=jamb[i];
      for (const t of sides) k.quad('plaster',f(s*x,y,t*depth),f(s*half,y,t*depth),f(s*half,v,t*depth),f(s*u,v,t*depth));
      k.quad('plaster',f(s*x,y,-depth),f(s*x,y,depth),f(s*u,v,depth),f(s*u,v,-depth));
    }
    k.line('granite',jamb.map(([x,y])=>f(s*x,y,.16)),.068);
    k.panel('granite',f,[s*1.029,.069,0],[.854,.138,.34]);
  }
  k.panel('plaster',f,[0,2.674,0],[half*2,.508,depth*2]);
  k.panel('granite',f,[0,2.425,.164],[1.16,.069,.078]);
  for (const s of sides) k.panel('plaster',f,[s*half,1.328,0],[.039,2.656,.288]);
}

function gallery(k: YuKit, f: YFrame) {
  k.panel('stone',f,[0,.292,0],[11.363,.584,2.841]);
  k.panel('stone',f,[0,.592,0],[11.445,.032,2.87]);
  for (let i=-7; i<=7; i++) k.panel('granite',f,[i*.741,.607,0],[.009,.009,2.832]);
  for (const s of sides) {
    const g=offset(f,s*5.425,0,0,-s*quarter);
    stairs(k,offset(g,0,0,.26),1.511);
    vaseDoor(k,offset(g,0,.6,0));
    k.panel('wood',f,[0,3.425,s*1.337],[11.58,.224,.198]);
    k.panel('granite',f,[0,.614,s*1.299],[10.778,.015,.129]);
    k.panel('ebony',g,[0,3.413,.176],[3.097,.148,.289]);
    for (const t of sides) {
      k.panel('stone',g,[t*1.207,.364,.174],[.573,.725,.268]);
      k.panel('tileEdge',g,[t*1.207,.738,.174],[.593,.071,.328]);
      lily(k,offset(g,t*1.246,.765,.162));
    }
    for (const t of sides) column(k,f,t*2.741,s*1.336,.6,3.513,.111,'wood');
    palaceLamp(k,f,s*3.298,0,2.942,3.582);
    for (const t of sides) {
      const length=2.473;
      fret(k,f,[t*4.029,3.139,s*1.336],length,.285,'wood',7);
    }
  }
  roof(k,f,11.82,3.34,3.585,.84,{style:'gable',kick:.078,detail:1});
}

// The two eaves at Juanyu follow the same stepped outline as the veranda.
// Both returns of the projecting central bay share their corners with the
// adjacent slopes. Treating them as separate roofs would bury the balcony.
function stepped(half: number, bay: number, rear: number, wing: number, front: number): P[] {
  return [[-half,rear],[half,rear],[half,wing],[bay,wing],[bay,front],[-bay,front],[-bay,wing],[-half,wing]];
}

function floorPlate(k: YuKit, m: Finish, f: YFrame, path: P[], bottom: number, depth: number) {
  k.slab(m,path.map(([x,z]): P => {
    const [u,,v]=f(x,0,z);
    return [u,v];
  }),bottom,depth);
}

function perimeter(f: YFrame, points: P[], draw: (side: YFrame, w: number, i: number) => void) {
  points.forEach(([x,z],i) => {
    const [u,v] = points[(i+1)%points.length];
    draw(offset(f,(x+u)/2,0,(z+v)/2,Math.atan2(z-v,x-u)),Math.hypot(u-x,v-z),i);
  });
}

function foldedEave(k: YuKit, f: YFrame, edges: P[], throat: P[], y: number, rise: number, kick: number) {
  const horn = (i: number) => i===3 || i===6 ? 0 : kick;
  edges.forEach(([x,z],i) => {
    const j=(i+1)%edges.length, [u,v]=edges[j], [a,b]=throat[i], [c,d]=throat[j];
    const n=2*Math.max(4,Math.round(Math.hypot(u-x,v-z)/.254));
    const point = (l: number, t: number, h: number, roll=false) => {
      const p=l/n, q=1-p, corner=(horn(i)*q**5+horn(j)*p**5)*(1-t)**2;
      const height=y+rise*t*(.38+.62*t)+corner+h+(roll && l%2 ? .054*(1-t*t) : 0);
      return f((x*q+u*p)*(1-t)+(a*q+c*p)*t,height,(z*q+v*p)*(1-t)+(b*q+d*p)*t);
    };
    const sections=[0,.22,.57,1];
    for (let l=0; l<n; l++) {
      for (let m=1; m<sections.length; m++) {
        const q=sections[m-1],t=sections[m];
        k.quad('tile',point(l,q,0,true),point(l,t,0,true),point(l+1,t,0,true),point(l+1,q,0,true));
        if (l%2===0) {
          k.quad('ebony',point(l,q,-.163),point(l+2,q,-.163),point(l+2,t,-.163),point(l,t,-.163));
          if (m===1) k.beam('wood',point(l,q,-.161),point(l,t,-.161),.065);
        }
      }
      k.quad(l%2 ? 'tileLight' : 'tileEdge',point(l,0,0,true),point(l+1,0,0,true),point(l+1,0,-.097),point(l,0,-.097));
      if (l%2) continue;
      k.quad('wood',point(l,0,-.097),point(l+2,0,-.097),point(l+2,0,-.163),point(l,0,-.163));
    }
    k.line('tileEdge',sections.map(t=>point(0,t,.061)),.172,6);
    if (horn(i)>0) {
      const tip=offset(f,x,y+horn(i),z);
      const dx=.064*Math.sign(x), dz=.071*Math.sign(z);
      k.line('tileEdge',[tip(0,0,0),tip(dx,.215,dz),tip(dx,.377,dz)],.112,6);
      k.post('tileLight',tip(dx,.356,dz),.061,.218,6,.007);
    }
  });
}

function upperRoof(k: YuKit, f: YFrame) {
  const lip=stepped(7.446,3.534,-3.721,3.576,4.988);
  const shoulder=stepped(5.186,2.32,-1.723,1.45,2.265);
  foldedEave(k,f,lip,shoulder,7.072,.98,1.073);
  floorPlate(k,'wood',f,shoulder,7.857,.195);
  const ridge = (x: number) => f(Math.max(-4.315,Math.min(4.315,x)),8.914,.033);
  shoulder.forEach(([x,z],i)=>{
    const [u,v]=shoulder[(i+1)%shoulder.length], a=f(x,8.052,z), b=f(u,8.052,v);
    if (x===u) k.tri('tile',a,b,ridge(u));
    else k.quad('tile',a,b,ridge(u),ridge(x));
    k.beam('tileEdge',a,ridge(x),.143,6);
    if (x!==u) {
      const n=Math.ceil(Math.abs(x-u)/.239);
      for (let j=1; j<n; j++) {
        const p=x+(u-x)*j/n;
        k.beam('tileEdge',f(p,8.059,z),ridge(p),.049);
      }
    }
  });
  k.panel('tileEdge',f,[0,8.964,.033],[8.807,.138,.213]);
  fret(k,f,[0,9.137,.033],8.735,.229,'tileLight',23);
  // The central ornamental gable curls over the balcony facing the pond.
  for (const s of sides) {
    const x=s*4.257;
    k.line('tileEdge',[f(x,9.08,.029),f(x+s*.236,9.271,.03),f(x+s*.279,9.542,.03)],.171,6);
    k.line('tileLight',[f(0,9.41,2.26),f(s*.328,9.326,2.26),f(s*.72,8.73,2.26),
      f(s*1.24,8.356,2.26),f(s*2.31,8.086,2.26)],.198,6);
    const outer = [[0,9.375],[.327,9.275],[.72,8.73],[1.24,8.356],[2.315,8.073]];
    for (let j=1; j<outer.length; j++) {
      const [a,b]=outer[j-1],[u,v]=outer[j];
      k.quad('tileEdge',f(s*a,8.038,2.257),f(s*a,b,2.257),f(s*u,v,2.257),f(s*u,8.038,2.257));
      k.quad('tile',f(s*a,b,2.257),f(s*a,8.932,.03),f(s*u,8.932,.03),f(s*u,v,2.257));
    }
    // A small pachyderm silhouettes each side crest.
    const at=offset(f,s*5.265,7.383,3.385);
    k.panel('tileEdge',at,[0,-.139,0],[.684,.41,.269]);
    k.ball('tileLight',at(0,.281,0),[.242,.151,.121],8,4);
    for (const t of sides) k.post('tileLight',at(t*.145,.064,0),.061,.224,6);
    k.ball('tileLight',at(s*.2,.328,0),[.107,.109,.138],7,4);
    k.line('tileLight',[at(.229*s,.337,0),at(.317*s,.23,0),at(.356*s,.116,0)],.061);
  }
}

// The upper balcony has a brick-pattern lattice framed with natural timber.
// The lighter courses stand out against the red spandrel behind them.
function balcony(k: YuKit, f: YFrame, w: number) {
  const n=Math.max(2,Math.round(w/.422)), pitch=w/n;
  for (let i=0; i<=5; i++) {
    k.panel(i===0 || i===5 ? 'wood' : 'cedar',f,[0,4.31+i*.118,0],[w,i===0 || i===5?.064:.022,.063]);
    if (i===5) continue;
    for (let j=0; j<n; j++) {
      const x=(j+(i%2 ? .254 : .746))*pitch-w*.5;
      k.beam('cedar',f(x,4.31+i*.118,0),f(x,4.31+(i+1)*.118,0),.024);
    }
  }
  for (let i=0; i<Math.ceil(w/2.6); i++) {
    const x=w*(i/Math.ceil(w/2.6)-.5);
    k.panel('wine',f,[x,4.614,0],[.106,.791,.108]);
    k.post('cedar',f(x,4.973,0),.081,.111,7,.048);
  }
}

function waterside(k: YuKit, f: YFrame) {
  const deck=stepped(7.094,3.244,-3.379,4.546,5.974);
  k.panel('stone',f,[0,.21,-.434],[13.826,.436,5.855]);
  floorPlate(k,'granite',f,deck,.354,.167);
  floorPlate(k,'paving',f,deck,.521,.079);
  perimeter(f,deck,(wall,w,i)=>{
    if (i===0) return;
    if (i===1 || i===7) {
      const g=offset(wall,0,0,0,i===1 ? 0 : Math.PI);
      pierWindow(k,offset(g,-w*.5+.985,.6,0),1.966,2.989,.94,1.006,1.165,'ice');
      k.rail(g,[-w*.5+1.98,0],[w*.5,0],.6,.97,'wood','beauty');
      return;
    }
    k.panel('plaster',wall,[0,.808,0],[w,.459,.164]);
    k.panel('stone',wall,[0,.621,0],[w,.094,.265]);
    k.panel('granite',wall,[0,.491,0],[w,.101,.229]);
    fretRail(k,offset(wall,0,1.054,0),w,.451);
    const n=Math.max(1,Math.round(w/2.23));
    for (let j=0; j<n+(i===2?1:0); j++) {
      const x=w*(j/n-.5);
      k.post('granite',wall(x,-.763,-.181),.182,1.033,9);
      k.panel('stone',wall,[x,.299,-.181],[.539,.155,.532]);
      column(k,wall,x,-.103,.6,3.38,.111,'wood');
      const reach=Math.min(.811,w*.41);
      for (const t of sides) {
        if (j===0 && t<0 || j===n && t>0) continue;
        k.line('wood',[wall(x,2.863,-.11),wall(x+t*.193,3.077,-.11),wall(x+t*reach,3.246,-.11)],.082);
      }
      k.panel('ebony',wall,[x,3.391,-.123],[.38,.161,.382]);
    }
    k.panel('wood',wall,[0,3.263,-.123],[w,.211,.192]);
    k.panel('ebony',wall,[0,3.421,-.16],[w,.182,.232]);
    fret(k,wall,[0,3.078,-.123],w,.174,'wood',Math.round(w/.321));
  });
  // The gallery remains open along the axis from the vase-door passage.
  for (const s of sides) {
    k.panel('wood',f,[s*6.926,3.26,.46],[.224,.25,8.058]);
    for (const z of [-3.202,.43]) column(k,f,s*6.926,z,.6,3.431,.117,'wood');
    screen(k,offset(f,s*5.927,.6,-.541,-quarter*s),5.357,2.917,5,'wood','glass');
    for (const z of [-3.121,2.096]) {
      column(k,f,s*1.635,z,.6,3.5,.127,'wood');
      screen(k,offset(f,s*3.839,.6,z),4.159,2.894,5,'wood',null);
    }
    for (const z of [-1.754,1.201]) palaceLamp(k,f,s*2.446,z,2.872,3.75);
    k.rail(f,[s*1.872,-2.979],[s*1.872,1.991],.6,.805,'ebony');
    const bank=offset(f,s*8.366,0,4.218);
    rock(k,bank(0,.612,0),[.956,.865,1.12],214+s,1);
    rock(k,bank(s*.774,.265,.174),[.782,.519,.961],664+s,0);
    shrub(k,bank(-s*.127,.168,-.865),.753,1.54,86+s);
    shrub(k,bank(s*.838,.469,.156),.823,1.278,89+s);
    tree(k,bank(s*1.213,0,-.78),5.452,4.946,s>0?'maple':'pine',928+s);
  }
  for (const z of [-3.121,2.096]) fret(k,f,[0,3.166,z],3.19,.291,'wood',8);
  tablet(k,offset(f,0,0,0,Math.PI),inscriptions.yuMountain,[0,3.213,3.257],2.576,.462,'marble','wood');
  const sill=stepped(6.42,2.992,-2.748,2.937,4.202);
  foldedEave(k,f,stepped(7.916,3.716,-3.804,5.126,6.578),sill,3.486,.731,.762);
  floorPlate(k,'ebony',f,sill,3.791,.431);
  k.panel('wood',f,[0,3.624,-.361],[12.218,.362,5.482]);
  perimeter(f,sill,(wall,w)=>balcony(k,wall,w));
  const upper=stepped(5.814,2.54,-2.352,2.242,3.543);
  perimeter(f,upper,(wall,w,i)=>{
    column(k,wall,-w/2,0,4.225,7.163,.101,'wine');
    k.panel('wine',wall,[0,4.607,0],[w,.777,.134]);
    k.panel('wood',wall,[0,6.824,0],[w,.506,.167]);
    const n=Math.round(w/.868);
    for (let j=0; j<n; j++) {
      const x=w*((j+.5)/n-.5);
      k.lattice(wall,[x,5.782,0],w/n-.006,1.631,'bar','wood',(j+i)%5 ? 'glass' : 'paper');
    }
    k.panel('ebony',wall,[0,6.96,0],[w+.183,.174,.297]);
    k.panel('wood',wall,[0,7.124,0],[w+.33,.198,.418]);
    k.panel('cedar',wall,[0,4.966,.077],[w,.056,.124]);
    k.panel('wood',wall,[0,6.661,.072],[w,.056,.124]);
    for (let j=0; j<n+1; j++) {
      k.panel('wine',wall,[(j/n-.5)*w,6.786,.129],[.102,.354,.189]);
    }
  });
  floorPlate(k,'ebony',f,upper,7.135,.629);
  upperRoof(k,f);
}

// Southern landward end of the walk to the rockery. Its north end meets
// the bridge on way 428179938 at [-1112.8, 2682], with no transverse rail.
function ironLionWalk(k: YuKit) {
  const len=Math.hypot(2.3,6.8), f=frame(-1112.8,2682,-Math.atan2(2.3,6.8));
  const gate=offset(f,0,0,len);
  k.panel('granite',f,[0,.023,len*.5],[2.349,.118,len]);
  k.panel('stone',f,[0,.101,len*.5],[2.323,.038,len]);
  for (let j=1; j<10; j++) k.panel('paving',f,[0,.12,len*j/10],[2.303,.006,.015]);
  roof(k,offset(f,0,0,(len-.85)/2,quarter),len-.85,3,2.9,.78,{style:'gable',kick:.024,detail:1});
  roof(k,gate,5.297,2.582,3.145,.911,{style:'gable',kick:.497,detail:1});
  for (const s of sides) {
    for (const z of [0,2.43,4.842,len]) column(k,f,s*.946,z,.12,z===len?3.217:2.929,.104,'wood');
    k.panel('wood',f,[s*.946,2.75,len*.5],[.137,.189,len]);
    k.rail(f,[s*.946,len-.525],[s*.946,.035],.12,.948,'wood','beauty');
    for (const z of [1.215,3.636,5.965]) {
      fret(k,offset(f,s*.946,0,z,quarter),[0,2.505,0],2.313,.262,'wood',7);
    }
    const at=offset(gate,s*2.197,0,0);
    pierWindow(k,at,2.364,3.149,1.237,1.135,1.139,'diamond');
    k.panel('granite',at,[0,.217,0],[2.396,.434,.337]);
    k.panel('tile',at,[s*.752,3.23,0],[1.046,.164,.518]);
    ironLion(k,offset(gate,s*1.514,0,1.048,s*.155),s<0);
  }
  k.panel('wood',gate,[0,2.823,0],[2.186,.516,.242]);
  fret(k,gate,[0,2.827,.126],1.819,.314,'ebony',7);
  for (const z of [1.748,4.565]) {
    k.panel('wood',f,[0,2.737,z],[1.987,.197,.215]);
    k.lantern(f(0,2.371,z),.148,.47,'silk');
    k.beam('wood',f(0,2.586,z),f(0,2.761,z),.034);
  }
  rock(k,gate(-3.342,.393,1.062),[.59,.505,.616],372,0);
  tree(k,gate(-3.631,0,.725),6.28,4.923,'maple',372);
}

export function entrance(k: YuKit): void {
  // Ways 428179901 and 428179902 share the south edge of the connecting
  // gallery. Coordinates and offsets use the surveyed hall axis in metres.
  const hall=frame(-1123.55,2702.35,-Math.atan2(4.4,16.4));
  entranceGate(k);
  forecourt(k,hall);
  sansui(k,hall);
  gallery(k,offset(hall,.403,0,-7.589));
  waterside(k,offset(hall,.403,0,-12.359,Math.PI));
  ironLionWalk(k);
}
