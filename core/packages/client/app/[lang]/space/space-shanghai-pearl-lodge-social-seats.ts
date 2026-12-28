import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { frame, pair, tau, theatre, rugHeight, type SocialKit } from './space-shanghai-pearl-lodge-social-kit';

// The chair shell is a side section through an S-shaped recliner. Its
// projecting lower half surrounds a separate pair of calf cradles.
function recliner(k: SocialKit, f: Face) {
  const { m, add, drum, box, orb, beam, shade } = k;
  shade(f(0,0,0),.437,.693);
  drum(m.black,f(0,.048,-.027),.358,.089,24,.338);
  box(f,m.black,[.669,.152,1.083],[0,.153,-.026],.061);
  box(f,m.nickel,[.647,.117,.922],[0,.218,-.078],.04);
  box(f,m.ink,[.608,.165,.694],[0,.352,.081],.071,-.083);
  box(f,m.black,[.632,.763,.219],[0,.657,-.384],.093,-.447);
  box(f,m.ink,[.539,.571,.129],[0,.689,-.319],.058,-.418);
  box(f,m.ink,[.376,.15,.091],[0,.828,-.343],.035,-.382);
  box(f,m.frost,[.72,.145,.696],[0,.282,.055],.053);
  box(f,m.ink,[.454,.278,.213],[0,1.063,-.463],.098,-.226);
  box(f,m.black,[.438,.073,.192],[0,1.182,-.493],.035,-.227);
  for (const s of pair) {
    // Define x as -depth before rotating this section into the seat.
    const shell = new THREE.Shape();
    shell.moveTo(.696,.553);
    shell.bezierCurveTo(.812,.813,.725,1.114,.531,1.166);
    shell.bezierCurveTo(.292,1.235,.334,.841,.224,.709);
    shell.bezierCurveTo(.057,.439,-.183,.592,-.346,.631);
    shell.bezierCurveTo(-.542,.68,-.673,.457,-.565,.342);
    shell.bezierCurveTo(-.359,.146,-.016,.127,.259,.188);
    shell.bezierCurveTo(.469,.236,.648,.411,.696,.553);
    const thickness = .092;
    const shape = new THREE.ExtrudeGeometry(shell,{
      depth:thickness,curveSegments:5,bevelEnabled:true,bevelThickness:.019,bevelSize:.018,bevelSegments:2,
    });
    shape.translate(0,0,-thickness/2).rotateY(Math.PI/2);
    add(f,m.frost,[s*.355,0,0],shape);
    // Dark cushions wrap over each shoulder and continue down to the palm.
    box(f,m.ink,[.143,.308,.244],[s*.236,.819,-.274],.063,-.337);
    box(f,m.black,[.103,.123,.617],[s*.298,.524,.133],.048,.073);
    box(f,m.ink,[.115,.061,.428],[s*.293,.58,.076],.03,.091);
    const side = frame(f,s*.419,0,0,-s*tau/4);
    const trim = new THREE.CatmullRomCurve3([
      [.489,1.101],[.384,1.057],[.27,.782],[.103,.602],
      [-.099,.568],[-.328,.651],[-.491,.615],[-.598,.474],
    ].map(([x,y])=>new THREE.Vector3(x*s,y,0)));
    add(side,m.black,[0,0,.003],new THREE.TubeGeometry(trim,19,.012,5,false));
    // A polished inset control on the outer side, angled toward the hand.
    orb(side,m.nickel,[-s*.188,.361,.006],[.159,.045,.015],12);
    orb(side,m.black,[-s*.192,.361,.016],[.131,.031,.009],12);
    for (const x of [-.037,0,.037]) {
      box(side,x ? m.silver : m.iris,[.024,.009,.005],[-s*.19+x,.361,.027]);
    }
    // Inclined boot trays extend beyond the armrests.
    box(f,m.frost,[.275,.361,.392],[s*.142,.337,.575],.084,-.392);
    box(f,m.black,[.244,.361,.27],[s*.142,.379,.587],.089,-.392);
    box(f,m.ink,[.153,.112,.184],[s*.142,.427,.689],.053,-.392);
    for (const j of pair) {
      box(f,m.ink,[.063,.244,.25],[s*.142+j*.094,.446,.558],.03,-.392);
    }
    for (const d of [-.211,-.01,.18]) {
      beam(m.black,f(s*.184,.429+.082*d,d),f(s*.204,.438+.082*d,d+.11),.009);
    }
  }
}

export function loungeChair(k: SocialKit, f: Face) {
  const { m, box, drum, shade, beam } = k;
  shade(f(0,0,0),.374,.383);
  drum(m.nickel,f(0,.0215),.283,.043,24,.216);
  drum(m.silver,f(0,.137),.057,.179,12);
  drum(m.black,f(0,.214),.14,.035,16,.18);
  box(f,m.cream,[.684,.175,.657],[0,.302,.012],.074);
  box(f,m.cream,[.576,.118,.532],[0,.418,.078],.055,-.069);
  box(f,m.cream,[.697,.584,.187],[0,.542,-.256],.083,-.181);
  box(f,m.cream,[.534,.325,.124],[0,.663,-.154],.056,-.177);
  for (const s of pair) {
    box(f,m.cream,[.124,.324,.62],[s*.298,.409,.039],.052,-.071);
    beam(m.gilt,f(s*.327,.244,-.172),f(s*.327,.244,.306),.011);
  }
}

function sideLamp(k: SocialKit, f: Face) {
  const { m, drum, lathe, shade, box, beam } = k;
  shade(f(0,0),.224);
  drum(m.black,f(0,.018),.174,.035,16,.162);
  drum(m.gilt,f(0,.252),.021,.463,10);
  drum(m.gilt,f(0,.481),.224,.027,24,.217);
  drum(m.wine,f(0,.499),.204,.012,24);
  drum(m.black,f(0,.532),.073,.049,16,.068);
  lathe(f,m.iris,[0,.556,0],[[.057,0],[.078,.045],[.064,.122],[.033,.166],[.003,.172]],9);
  for (let i=0;i<9;i++) {
    const t = i*tau/9;
    const p = frame(f,0,0,0,t);
    beam(m.cool,p(.073,.599),p(.061,.677),.006);
    box(p,m.lilac,[.024,.019,.023],[.057,.671,.026],0,.493);
  }
}

export const cinemaU = -1.04;
export function seats(k: SocialKit) {
  for (const s of pair) {
    recliner(k,frame(theatre,cinemaU+s*.688,rugHeight,.011,s*.058));
    sideLamp(k,frame(theatre,cinemaU+s*1.515,rugHeight,.044));
    loungeChair(k,frame(theatre,cinemaU+s*1.428,rugHeight,1.712,Math.PI-s*.826));
  }
  // A third, lower drinks table has a gooseneck reading light.
  const f = frame(theatre,cinemaU,rugHeight,1.103);
  const { m, drum, beam, orb } = k;
  drum(m.black,f(0,.015),.139,.029,16);
  drum(m.gilt,f(0,.211),.017,.379,8);
  drum(m.gilt,f(0,.414),.234,.029,24);
  drum(m.black,f(0,.449),.073,.041,16,.066);
  const lamp = [[.031,.454],[.039,.583],[.018,.685],[-.047,.729],[-.133,.702]];
  for (let j=1;j<lamp.length;j++) beam(m.black,f(lamp[j-1][0],lamp[j-1][1]),f(lamp[j][0],lamp[j][1]),.009,6);
  orb(f,m.black,[-.136,.701,0],[.041,.024,.032],10);
  orb(f,m.warm,[-.137,.689,0],[.029,.014,.024],8);
}
