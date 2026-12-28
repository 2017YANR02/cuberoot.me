import { box, library, loft, pad, panel, pi, plain, post, profile, rounded, signs, top, turn, width,
  type Studio } from './space-shanghai-raffles-one-kit';
import { lounge, mug, screen, swivel, tree, vase, volume, workstation } from './space-shanghai-raffles-one-fittings';
import type { Face } from './space-shanghai-block';

// Each bench has a pair of four-seat runs and an independent low cabinet
// facing the central aisle. The access to glazing remains continuous.
function desks(k: Studio) {
  const {m} = k;
  for (const s of signs) {
    const x = s<0 ? 15.422 : 21.289, centre = -5.854, pitch = 1.455, d=4*pitch;
    box(m.porcelain,x,.725,centre,1.548,.052,d);
    box(m.charcoal,x,.645,centre,.16,.086,d-.136);
    box(m.mist,x,.977,centre,.037,.452,d-.02);
    box(m.nickel,x,1.198,centre,.048,.036,d+.006);
    const outer = x-s*1.934;
    box(m.charcoal,outer,.05,centre,.478,.1,d-.127);
    box(m.taupe,outer,.567,centre,.507,.962,d);
    box(m.porcelain,outer,1.064,centre,.551,.045,d+.015);
    box(m.nickel,outer,1.106,centre,.107,.061,d);
    box(m.mist,outer,1.265,centre,.027,.26,d-.015);
    box(m.porcelain,outer,1.404,centre,.044,.024,d+.014);
    for (let i=0; i<9; i++) {
      const z = centre+(i-4)*d/8;
      box(m.porcelain,outer-s*.26,.565,z,.025,.94,.014);
      if (i%2===0) {
        box(m.porcelain,outer,1.244,z,.054,.317,.029);
        box(m.porcelain,x,.977,z,.052,.461,.029);
        box(m.porcelain,x,.362,z,1.503,.724,.055);
      }
      if (i<8) {
        box(m.charcoal,outer-s*.266,.921,z+.176,.022,.019,.167);
      }
    }
    for (let i=0; i<4; i++) {
      const z=centre+(i-1.5)*pitch;
      for (const dir of signs) {
        const n = i*2+(dir>0?1:0)+(s>0?8:0);
        const f = profile(x+dir*.269,z,-dir*pi/2);
        workstation(k,f,.752,n);
        swivel(k,profile(x+dir*(1.115+.036*(n%3)),z+.032*(i%2),dir*pi/2+.071*((n%4)-1)),true);
        if ((i+(dir+1)/2)%2===0) box(m.ink,-.403,.755,-.097,.173,.007,.044,f);
      }
    }
    // A short shared archive at the cross aisle leaves both bench ends open.
    const rear = profile(x,-11.323,pi);
    box(m.charcoal,0,.059,0,1.794,.117,.612,rear);
    box(m.porcelain,0,.546,0,1.85,.987,.626,rear);
    box(m.taupe,0,1.052,0,1.862,.041,.656,rear);
    for (let i=0; i<3; i++) {
      box(m.mist,(i-1)*.601,.542,-.319,.59,.862,.024,rear);
      box(m.nickel,(i-1)*.601,.908,-.34,.139,.014,.016,rear);
    }
    for (const side of signs) box(m.taupe,side*.901,1.199,0,.05,.292,.627,rear);
    box(m.taupe,0,1.198,.28,1.786,.301,.057,rear);
    for (let j=0; j<7; j++) volume(k,rear,-.704+j*.055,1.075,-.089,j+1);
    box(m.ink,.256,1.112,-.047,.553,.071,.423,rear);
    box(m.plaster,.256,1.218,-.047,.586,.179,.418,rear);
    box(m.mist,.26,1.328,-.054,.533,.052,.381,rear);
    box(m.ink,.26,1.207,-.263,.421,.046,.025,rear);
    box(m.cyan,.472,1.27,-.264,.066,.019,.018,rear);
  }
  box(m.walnut,18.405,1.611,-12.865,2.482,3.224,.171);
  box(m.wenge,18.405,.091,-12.722,2.39,.182,.185);
  for (const s of signs) {
    box(m.bronze,18.405+s*1.198,1.603,-12.71,.029,3.203,.089);
    box(m.nickel,18.405+s*.73,1.582,-12.758,.029,3.114,.062);
  }
  tree(k,13.541,0,-9.222,1.338,m.nickel);
}

function cupboard(k: Studio, f: Face) {
  const {m}=k;
  box(m.walnut,0,1.593,0,4.423,3.19,.278,f);
  box(m.ink,0,1.731,.142,2.616,2.353,.078,f);
  for(let i=0; i<5; i++) {
    const y=.566+i*.558;
    box(m.wenge,0,y,.27,2.598,.042,.34,f);
    if (i>0) box(m.warm,0,y-.027,.364,2.522,.014,.036,f);
    for (const sign of signs) box(m.wenge,sign*1.277,y+.249,.277,.036,.488,.321,f);
    if (i===4) continue;
    for (let j=0; j<5; j++) volume(k,f,(i%2===0 ? -.946 : .56)+j*.057,y+.021,.289,j+i+2);
    const x = i%2===0 ? .568 : -.45;
    post(m.bronze,x,y+.058,.249,.102,.068,8,.084,f);
    if (i===1) {
      loft(m.ivory,f,x,.249,rounded(.182,.172,.042),[[y+.093,.83],[y+.165,1],[y+.35,.59]]);
    } else {
      const ring = Array.from({length:17},(_,j) => f(x+.131*Math.sin(j*pi/8),y+.218+.131*Math.cos(j*pi/8),.263));
      m.bronze.chain(ring,.027,5);
    }
  }
}

// Two panels of low relief in the muted sand and graphite colours from
// the published office image. The two layers continue across the gap.
function landscape(k: Studio) {
  const {m}=k;
  const f = profile(library-.086,-4.614,pi/2);
  const tide = (u:number, row:number) => 1.97-.121*row+.105*Math.sin(u*2.4+row)+.043*Math.cos(u*8.37-row)
      +.029*Math.sin(u*21.353+row*2.171);
  for (const sign of signs) {
    const centre = sign*1.027;
    box(m.bronze,centre,1.942,0,2.012,.944,.035,f);
    panel(m.ivory,centre,1.942,.024,1.984,.911,f);
    for (let row=0; row<3; row++) {
      const paint = [m.taupe,m.walnut,m.wenge][row], z=.027+.006*row;
      for(let i=0; i<30; i++) {
        const a=centre-.981+1.962*i/30, b=centre-.981+1.962*(i+1)/30;
        paint.quad(f(a,1.491,z),f(b,1.491,z),f(b,tide(b,row),z),f(a,tide(a,row),z));
      }
    }
  }
}

function privateOffice(k: Studio) {
  const {m}=k;
  cupboard(k,profile(.192,-4.812,-pi/2));
  landscape(k);
  const desk = profile(2.089,-4.952,-pi/2);
  loft(m.wenge,desk,0,0,rounded(2.725,1.114,.116),[[.656,.969],[.724,1],[.781,.999]]);
  box(m.wenge,0,.386,.452,2.519,.512,.135,desk);
  for (const i of signs) {
    box(m.charcoal,1.229*i,.041,0,.255,.083,.934,desk);
    box(m.wenge,1.236*i,.37,0,.257,.61,.978,desk);
    box(m.bronze,1.236*i,.081,0,.264,.027,.986,desk);
  }
  box(m.leather,0,.789,-.123,1.016,.015,.623,desk);
  const dev=turn(desk,-.092,.132,pi);
  workstation(k,dev,.799,8);
  mug(k,desk,.866,.785,-.148,m.porcelain);
  box(m.taupe,-.871,.793,.054,.291,.024,.409,desk);
  box(m.porcelain,-.862,.813,.058,.277,.016,.38,desk);
  swivel(k,profile(1.169,-4.991,-pi/2+.081));
  for(const i of signs) swivel(k,profile(3.211,-4.89+i*.527,pi/2-i*.088));

  // Deep executive sofa facing the desk, with a pair of loose cushions.
  const sofa=profile(5.796,-4.785,pi/2);
  box(m.charcoal,0,.147,0,3.53,.184,.714,sofa);
  for (const s of signs) for (const t of signs) post(m.nickel,s*1.592,.038,t*.275,.024,.076,8,.025,sofa);
  pad(m.leather,sofa,0,.272,0,3.686,.207,.88,20,.287);
  pad(m.leather,sofa,0,.537,-.33,3.584,.626,.24,20,.226);
  for (const i of signs) {
    pad(m.leather,sofa,i*1.748,.428,.021,.195,.456,.818);
    pad(m.leather,sofa,i*.81,.391,.077,1.59,.14,.686);
    pad(m.leather,sofa,i*.81,.62,-.169,1.579,.431,.214);
    pad(m.ivory,turn(sofa,i*1.34,-.013,-i*.284),0,.653,0,.447,.408,.196,16);
  }
  const coffee=profile(4.463,-4.464,pi/2);
  loft(m.ink,coffee,0,0,rounded(1.459,.477,.152),[[0,.848],[.258,1]]);
  loft(m.stone,coffee,0,0,rounded(1.616,.574,.218),[[.257,.975],[.286,1],[.311,1]]);
  vase(k,4.448,.313,-4.837,.277);
  mug(k,coffee,.194,.312,0,m.ivory);
  lounge(k,profile(1.783,-1.346,-pi*.712),m.taupe);
  post(m.charcoal,2.437,.036,-1.847,.178,.072);
  post(m.nickel,2.437,.266,-1.847,.021,.398);
  post(m.walnut,2.437,.472,-1.847,.237,.035,16);
  tree(k, .659,0,-.862,1.542,m.ink);
}

function meeting(k: Studio) {
  const {m}=k;
  const x=28.716, z=-3.156;
  const shape=rounded(5.77,1.678,.335,4);
  loft(m.wenge,plain,x,z,shape,[[.651,.972],[.711,1]]);
  loft(m.walnut,plain,x,z,shape,[[.711,1.002],[.749,1],[.762,.997]]);
  for (const s of signs) {
    loft(m.charcoal,plain,x+s*1.734,z,rounded(.397,1.081,.17),[[0,.911],[.054,1],[.684,.826]]);
    box(m.nickel,x+s*.861,.764,z,1.357,.012,.157);
    box(m.ink,x+s*.861,.771,z,1.281,.006,.011);
    for(let j=0; j<4; j++) {
      const u = x+(j-1.5)*1.234;
      swivel(k,profile(u,z+s*1.213,s>0 ? pi : 0));
      if ((j+s)%3===0) continue;
      box(m.leather,u,.766,z+.528*s,.449,.008,.315);
      box(m.stone,u-.044,.774,z+.532*s,.209,.008,.267);
      box(m.bronze,u+.122,.779,z+.527*s,.012,.012,.15);
      if(j%2!==0) mug(k,plain,u+.338,.763,z+s*.482,m.ivory);
    }
    swivel(k,profile(x+s*3.311,z,s*pi*.5));
  }
  const wall=profile(width-.108,z,pi/2);
  box(m.walnut,0,1.606,0,5.535,3.195,.122,wall);
  for (const s of signs) for (let i=0; i<10; i++) {
    box(m.wenge,s*(1.588+i*.114),1.609,.074,.028,3.171,.028,wall);
  }
  screen(k,turn(wall,0,.12,0),2.482,1.416,1.691,true);
  box(m.ink,0,2.441,.131,.314,.069,.099,wall);
  box(m.charcoal,0,.875,.117,1.572,.081,.099,wall);
  box(m.wenge,0,.371,.304,3.135,.649,.54,wall);
  for (let i=0; i<5; i++) box(m.walnut,(i-2)*.624,.36,.582,.614,.573,.037,wall);
  box(m.stone,0,.706,.306,3.172,.04,.589,wall);
  for (const s of signs) box(m.warm,s*1.49,1.623,.071,.019,3.111,.016,wall);
  tree(k,32.945,0,-.956,1.501,m.ink);
  for (const y of [.768,.791]) post(m.charcoal,28.709,y,-3.157,.118,.018,12);
  top(m.opal,28.685,28.719,-3.187,-3.131,.802);
}

export function studios(k: Studio) {
  privateOffice(k); desks(k); meeting(k);
}
