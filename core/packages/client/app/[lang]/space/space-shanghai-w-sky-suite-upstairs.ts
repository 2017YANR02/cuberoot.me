import { PlaneGeometry } from 'three';
import type { Material } from 'three';
import { both, radial, soffit, upper, type Suite } from './space-shanghai-w-sky-suite-kit';
import { chair } from './space-shanghai-w-sky-suite-salon';
import { spa } from './space-shanghai-w-sky-suite-bath';

function bedroom(k: Suite) {
  const { m, view, bar, coin, box, place, rod, ball, span, pane } = k;
  // Glazed partitions flank the main bedroom. The dressing room has a
  // separate entrance behind the bed, as in the second floor plan.
  const screen = (angle:number, outer:number, inner:number, wall:Material) => {
    span(radial(angle,outer),radial(angle,inner),w=>{
      if(wall===m.glass) pane(0,soffit*.5,0,w,soffit);
      else bar(wall,0,soffit*.5,0,w,soffit,.094);
      for (const side of both) bar(m.gold,side*w*.5,soffit*.5,0,.052,soffit,.074);
      bar(m.walnut,0,.069,0,w,.14,.084);
      bar(m.gold,0,soffit-.062,0,w,.081,.087);
    });
  };
  screen(-.266,25.942,22.22,m.glass);
  screen(-.266,20.709,16.109,m.walnut);
  screen(.004,26.32,20.778,m.glass);
  screen(.004,19.144,18.781,m.walnut);
  for (const [a,r,w] of [[-.266,21.464,1.531],[.004,19.958,1.689]]) view(a,r,()=>{
    bar(m.walnut,0,2.977,0,.135,.803,w);
    bar(m.gold,0,2.555,0,.166,.045,w);
    // Open sliding walnut door, left clear of the 1.5 m opening.
    bar(m.walnut,.08,1.251,-w,.069,2.521,w);
    bar(m.gold,.13,1.248,-w*.548,.048,.477,.029);
  });
  // Violet spill beneath the silver pier and a slender uplight at its cap.
  for (const y of [.182,soffit-.047]) {
    bar(m.violet,-.442,y,2.32,.023,.026,1.14);
    bar(m.violet,0,y,2.934,.846,.026,.021);
  }
  // A low upholstered wall and open dressing passage occupy different
  // radii. The king bed looks along the radius toward the Pearl Tower.
  view(-.132,21.532,()=>{
    bar(m.sand,0,.013,-.755,4.225,.026,3.448);
    bar(m.walnut,0,.779,.46,4.001,1.559,.24);
    bar(m.gold,0,1.557,.457,4.07,.037,.286);
    bar(m.gold,0,.167,.325,4.014,.024,.045);
    for (let i=-7;i<=7;i++) {
      box(i%3?m.mauve:m.mink,i*.263,1.007,.288,.254,1.028,.128,.046);
    }
    for (const sign of both) {
      const x = sign*1.549;
      bar(m.walnut,x,.414,-.009,.674,.318,.577);
      bar(m.nero,x,.586,-.028,.698,.066,.601);
      bar(m.gold,x,.417,-.308,.168,.014,.038);
      bar(m.piano,x,.834,.197,.325,.127,.032);
      for (let i=-2;i<=2;++i) bar(i===1?m.wick:m.gold,x+.058*i,.833,.169,.031,.057,.019);
      rod(m.gold,[x,1.282,.241],[x,1.282,-.034],.031);
      coin(m.gold,x,1.217,-.037,.083,.149,14,.117);
      coin(m.wick,x,1.131,-.037,.101,.019,12);
      coin(m.glass,x,.708,-.134,.056,.173,10,.046);
      coin(m.gold,x,.799,-.134,.061,.006,10);
      if (sign===1) {
        place(x+.171,.689,-.157,.081,()=>{
          box(m.piano,0,0,0,.139,.126,.191,.023);
          bar(m.silver,0,0,-.101,.105,.074,.009);
          for(let j=-1;j<=1;++j) bar(m.piano,.031*j,-.012,-.106,.019,.025,.011);
        });
      }
    }
    bar(m.piano,0,.119,-.953,1.915,.212,1.903);
    box(m.mauve,0,.258,-.952,2.186,.231,2.222,.106);
    box(m.duvet,0,.451,-.968,2.135,.287,2.161,.129);
    // A soft folded sheet drapes over both sides, with creases growing
    // wider at the foot of the bed. Light is baked after placement.
    const quilt = new PlaneGeometry(1,1,29,23);
    const p = quilt.attributes.position;
    for (let i=0; i<p.count; ++i) {
      const u=p.getX(i)*2, v=.5-p.getY(i);
      const sx=Math.max(0,Math.abs(u)-.804)/.196, tail=Math.max(0,v-.813)/.187;
      const x=1.275*u-.121*sx*sx*Math.sign(u);
      const z=-.452-1.933*v+.192*tail*tail;
      const folds=.015*Math.sin(19*u+3*v)+.007*Math.cos(32*u-11*v)+.006*Math.sin(v*36+u*8);
      p.setXYZ(i,x,.692+folds-.359*Math.max(sx*sx,tail*tail)-.085*Math.min(sx,tail),z);
    }
    // v increases toward the foot (-Z), so the face looks down on the
    // unrotated grid. Flip its winding before it enters the shared batch.
    const index = quilt.index!;
    for (let i=0;i<index.count;i+=3) {
      const n=index.getX(i+1);
      index.setX(i+1,index.getX(i+2));
      index.setX(i+2,n);
    }
    quilt.computeVertexNormals();
    k.add(m.duvet,quilt);
    for (const sign of both) {
      box(m.duvet,sign*.522,.827,-.012,1.001,.621,.275,.119,-.263,.037*sign);
      box(m.duvet,sign*.49,.782,-.316,.97,.307,.479,.133,-.152,-.037*sign);
      box(m.pattern,sign*.359,.883,-.51,.479,.476,.191,.078,-.221,.096*sign);
    }
    rod(m.piano,[-.42,.798,-.619],[.42,.798,-.619],.127);
    box(m.duvet,0,.716,-.711,2.107,.108,.238,.048);
    box(m.mink,0,.711,-1.721,2.153,.084,.451,.031);
    for (const sign of both) {
      box(m.mink,sign*1.124,.531,-1.721,.079,.362,.449,.036);
      bar(m.mauve,0,.758,-1.72+sign*.168,2.045,.009,.024);
    }
    // A pleated dumpling and two padded chopsticks on the foot runner.
    k.turn(m.duvet,0,.742,-1.698,[[.061,.005],[.18,.032],[.197,.117],[.124,.196],[.039,.221]],1,21);
    for (let i=0;i<11;++i) {
      const a=i*.5712;
      rod(m.duvet,[.122*Math.cos(a),.912,-1.698+.122*Math.sin(a)],
        [.031*Math.cos(a+.274),.975,-1.698+.031*Math.sin(a+.274)],.025);
    }
    ball(m.duvet,0,.976,-1.698,.045,.016,.047,8);
    for(const sign of both) {
      rod(m.fuchsia,[.19*sign,.832,-1.565],[.27*sign,.831,-1.682],.108);
      rod(m.piano,[.27*sign,.831,-1.682],[.688*sign,.835,-2.034],.104);
    }
  });
}

function dressing(k: Suite) {
  const { m, rod, bar, coin, view, box, place } = k;
  // A clear opening at x -2.8 to -1.5 joins the passage to the walk-in closet.
  bar(m.walnut,-4.01,soffit/2,7.441,2.329,soffit,.137);
  bar(m.walnut,.014,soffit/2,7.441,3.142,soffit,.137);
  bar(m.walnut,-2.191,2.971,7.441,1.359,.814,.137);
  bar(m.gold,-2.191,2.557,7.445,1.36,.043,.158);
  for (const [a,b] of [[-5.064,-2.917],[-1.494,1.54]]) {
    const width=b-a;
    for (let i=0;i<=12;++i) {
      bar(i%3?m.nero:m.gold,a+i*width/12,1.706,7.365,.014,3.273,.021);
    }
    bar(m.wick,(a+b)/2,3.245,7.331,width,.024,.036);
    bar(m.nero,(a+b)/2,.102,7.331,width,.191,.084);
  }
  bar(m.walnut,1.481,soffit/2,8.84,.132,soffit,2.823);
  for (const x of [-2.85,-1.551]) bar(m.gold,x,1.261,7.442,.039,2.551,.161);
  view(-.116,16.542,()=>{
    bar(m.walnut,0,1.451,0,4.752,2.905,.116);
    for (let i=-2;i<=2;++i) {
      bar(m.walnut,i*1.141,1.438,-.322,.067,2.89,.577);
      bar(m.gold,i*1.141,1.42,-.621,.018,2.824,.023);
    }
    for (const y of [.247,2.288,2.877]) bar(m.walnut,0,y,-.342,4.64,.062,.587);
    bar(m.wick,0,2.236,-.524,4.548,.021,.045);
    rod(m.gold,[-2.237,2.077,-.385],[2.241,2.077,-.385],.029);
    for(const x of [-1.969,-1.71,-1.451,-.841,-.582,-.324,.318,.641,.933]) {
      place(x,1.901,-.368,1.164,()=>{
        rod(m.gold,[0,.181,0],[0,.059,0],.016);
        for (const s of both) rod(m.walnut,[0,.082,0],[.226*s,-.046,0],.023,.026,false);
        if (x<-.9 || x>.7) return;
        box(x<0?m.duvet:m.mauve,0,-.62,0,.43,1.195,.153,.061,0,x*.049);
        for (const s of both) {
          box(x<0?m.duvet:m.mauve,s*.19,-.324,0,.106,.613,.137,.039,.023,s*.182);
          bar(m.mink,.049*s,-.646,.081,.024,1.004,.019);
        }
      });
    }
    // One carry-on with handle, wheels and brass lock straps.
    box(m.mauve,1.736,.748,-.414,.76,.912,.348,.097);
    for (const s of both) {
      bar(m.gold,1.736+s*.253,.741,-.591,.028,.837,.018);
      coin(m.piano,1.736+s*.251,.312,-.411,.046,.081,8);
      bar(m.silver,1.736+s*.12,1.231,-.413,.016,.077,.02);
    }
    bar(m.piano,1.736,1.266,-.411,.281,.033,.037);
    for (let i=0;i<3;++i) box(m.duvet,1.769,2.379+.123*i,-.411,.579,.122,.292,.033);
  });
  // Silvering faces towards the clothes rail. The city reuses one planar
  // reflection, restricted to the two coplanar sections of this panel.
  place(1.38,0,8.65,Math.PI/2,()=>{
    bar(m.gold,0,1.35,0,1.394,2.456,.048);
    for (const s of both) k.panel(m.spa,.337*s,1.35,.029,.663,2.374);
    bar(m.gold,0,1.35,.036,.014,2.385,.018);
  });
  bar(m.nero,-3.952,.764,7.813,1.379,.075,.569);
  for (const x of [-4.557,-3.347]) bar(m.gold,x,.383,7.823,.041,.769,.459);
  for (let i=0;i<3;++i) coin(m.gold,-4.351+i*.135,.889,7.833,.042,.169,9);
  box(m.mink,-3.921,.298,8.506,.628,.591,.441,.087);
}

function gallery(k: Suite) {
  const { m, view, bar, rod, coin, ring, place, ball } = k;
  view(.128,24.128,()=>{
    for (const side of both) place(side*.957,0,0,-side*.617,()=>chair(k,m.mauve));
    coin(m.nero,0,.683,.084,.424,.063,23);
    coin(m.gold,0,.332,.084,.044,.651,11,.059);
    coin(m.gold,0,.034,.084,.232,.057,16);
    for (const s of both) {
      coin(m.duvet,.184*s,.727,.194,.073,.019,12);
      coin(m.duvet,.184*s,.793,.194,.044,.119,11,.039);
      ring(m.gold,.184*s+.048,.789,.193,.023,.005,.024,true,9);
    }
    coin(m.gold,0,.802,-.146,.05,.181,9);
    for (let i=0;i<4;++i) {
      const x=.049*Math.sin(i*3.1);
      rod(m.leaf,[0,.853,-.147],[x,1.074+i*.031,-.122+i*.033],.006,.007,false);
      ball(m.pattern,x,1.085+i*.031,-.122+i*.033,.048,.049,.049,7);
    }
  });
  view(-.064,24.813,()=>{
    place(0,0,0,.652,()=>chair(k,m.mink));
    coin(m.gold,.701,.309,.281,.032,.591,9);
    coin(m.piano,.701,.027,.281,.193,.049,12);
    coin(m.nero,.701,.608,.281,.229,.048,18);

  });
  // Narrow desk between the first two mullions in the primary room.
  view(-.154,24.969,()=>{
    bar(m.nero,0,.761,0,1.697,.059,.588);
    for (const sign of both) {
      bar(m.gold,sign*.747,.369,0,.027,.736,.542);
      bar(m.walnut,sign*.45,.692,-.062,.46,.081,.399);
    }
    place(.047,.806,.014,.113,()=>{
      bar(m.fuchsia,0,.004,0,.367,.029,.243);
      bar(m.duvet,0,.019,0,.361,.012,.23);
      bar(m.gold,.212,.014,.025,.013,.013,.167);
    });
    coin(m.gold,.632,.815,-.034,.098,.046);
    rod(m.piano,[.632,.833,-.034],[.632,1.22,-.034],.022);
    rod(m.piano,[.632,1.219,-.034],[.395,1.219,.056],.023);
    coin(m.gold,.396,1.171,.055,.091,.111,12,.129);
    coin(m.wick,.395,1.107,.055,.116,.018,12);
    coin(m.mink,.197,.442,.547,.279,.112,16);
    coin(m.gold,.197,.221,.547,.039,.426,9);
    coin(m.piano,.197,.033,.547,.221,.053,13);
  });
}

export function privateFloor(k: Suite) {
  k.place(0,upper,0,0,()=>{
    bedroom(k);
    dressing(k);
    gallery(k);
    spa(k);
  });
}
