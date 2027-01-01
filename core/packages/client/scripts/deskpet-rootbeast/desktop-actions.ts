// Additional shots for the desktop and video review. All distances are in B2 model space.
import type { Rig } from '../../lib/rootbeast3d/rig';
import { b2Angle } from '../../lib/rootbeast3d/b2';
import { ball, box, ease, group, pulse, star, TAU, tube } from '../../lib/rootbeast3d/kit';

function gallop(r: Rig, phase: number, speed: number) {
  const beat = phase * TAU, spring = Math.sin(beat);
  r.actor.position.y += .13 * spring ** 2 * speed;
  r.body.rotation.x += .13 * Math.cos(beat) * speed;
  r.tail.rotation.z += .31 * Math.sin(beat - .6) * speed;
  [r.left,r.right,r.backLeft,r.backRight].forEach((foot,i) => {
    const sign = i === 0 || i === 3 ? 1 : -1;
    foot.position.z += .33 * sign * Math.cos(beat) * speed;
    foot.position.y += .19 * Math.max(0, sign * spring) * speed;
    foot.rotation.x -= .6 * sign * spring * speed;
  });
}

function review(r: Rig, success: boolean) {
  const sparks = Array.from({length:8},(_,i) => star(r.stage, [0xffba21,0xff5064,0x21bafa][i%3],0,0,0,.094));
  // A little puff of breath drifts away after the shoulders drop.
  const sigh = group(r.stage);
  ball(sigh,0x98c5ec,0,0,0,.14,.1,.09);
  ball(sigh,0x98c5ec,-.1,.07,0,.09);
  ball(sigh,0x98c5ec,.13,-.01,0,.063);
  r.span = 4.1;
  return (t: number) => {
    const run = 1 - ease(.08,.24,t);
    gallop(r,t*12,run);
    r.actor.rotation.y -= .73*run;
    r.actor.position.x = .42 * run;
    r.lookY = pulse(.14,.23,.37,t);
    r.body.position.y -= .14*pulse(.13,.21,.3,t);
    sparks.forEach((spark,i) => {
      const angle = i/8*TAU, u = ease(.24,.52+i*.012,t);
      spark.visible = success;
      spark.position.set(Math.cos(angle)*1.69*u,1.37+.68*Math.sin(angle)*u+.86*Math.sin(Math.PI*u),.65);
      spark.rotation.y = angle+u*TAU;
      spark.scale.setScalar(pulse(.24,.36,.54+i*.01,t));
    });
    sigh.visible = !success;
    if (success) {
      const jump = pulse(.23,.343,.46,t) + .55*pulse(.46,.545,.63,t);
      const arms = pulse(.213,.34,.77,t);
      r.actor.position.y += jump * .56;
      r.actor.rotation.z = .14*arms*Math.sin(4*TAU*t);
      r.body.rotation.y = .34 * pulse(.2,.39,.75,t);
      r.open = arms;
      r.blush = pulse(.25,.5,.94,t);
      r.left.position.y += .58*arms;
      r.right.position.y += .58*arms;
      r.lids = Math.max(r.lids,pulse(.38,.46,.52,t));
      r.tail.rotation.z += arms * .36 * Math.sin(5*TAU*t);
    } else {
      const sit = ease(.2,.39,t), exhale = pulse(.39,.53,.77,t);
      r.body.rotation.x += .27 * sit - .12 * ease(.76,.94,t);
      r.body.rotation.y += .18 * Math.sin(TAU*t*3)*exhale;
      r.body.position.y -= .13 * sit;
      r.smile -= 2 * sit - .64*ease(.77,.98,t);
      r.lookY -= .91 * sit;
      r.open = .39*exhale;
      r.lids = Math.max(r.lids, ease(.29,.37,t)-ease(.58,.7,t));
      r.tail.rotation.z -= .91 * sit;
      r.brow = -.64 * sit;
      sigh.position.set(-.63-exhale*.29-ease(.4,.75,t)*.53,.54+.35*ease(.42,.75,t),1.37);
      sigh.scale.setScalar(exhale);
    }
  };
}

export function desktopAction(id: string, r: Rig) {
  if (id.startsWith('recon-')) return review(r,id === 'recon-success');
  if (id === 'review-stride' || id === 'review-brake') return (t: number) => {
    // One stride, or a single stop with the front paws planted on the line.
    r.actor.rotation.y -= .48;
    r.body.rotation.y = .19;
    r.lookX = -.9;
    r.lids = 0;
    if (id === 'review-stride') {
      gallop(r, t, 1);
      const lift = Math.sin(TAU * t) ** 2;
      r.actor.position.y += .055 * lift;
      r.body.position.y -= .03 * (1 - lift);
      r.tail.rotation.z -= .14 * lift;
      r.body.rotation.z = .085 * Math.sin(TAU * t);
      r.open = .25 + .32 * lift;
      return;
    }
    // The tail overshoots the stop. Look back at the viewer, then hold.
    const dip = pulse(0, .16, .42, t);
    const glance = ease(.33, .79, t);
    r.body.scale.y = 1 - .105 * dip - .08 * glance;
    r.body.position.y = .94 - .16 * dip - .12 * glance;
    r.body.rotation.x = .055 * dip - .045 * glance;
    r.body.rotation.y += .44 * glance;
    r.body.rotation.z = -.13 * pulse(.39, .67, 1, t) - .055 * glance;
    r.left.position.z += .12;
    r.right.position.z += .12;
    r.tail.rotation.z = .76 * dip - .42 * pulse(.18, .4, .65, t) + .13 * pulse(.45, .67, .9, t);
    r.lids = pulse(.02, .16, .29, t);
    r.lookX += 1.5 * ease(.21, .49, t);
    r.blush = glance;
  };
  if (id === 'run') return (t: number) => {
    gallop(r, 4*t, 1);
    r.actor.rotation.y -= .56;
    r.body.rotation.y += .22;
    r.open = .36;
    r.lookX = -.72;
  };
  if (id === 'exit-sleep') {
    const blanket = group(r.stage);
    box(blanket,0x544cc4,0,0,0,2.52,.75,1.12,.24);
    box(blanket,0xa295ff,0,.28,0,2.56,.22,1.15,.109);
    for (let i=-2;i<=2;i++) star(blanket,0xffda68,.44*i,-.04,.567,.101);
    return (t: number) => {
      const curl = ease(.17,.74,t);
      r.lids = ease(.14,.47,t);
      r.body.rotation.z = -.14*curl;
      r.body.position.y -= .13*curl;
      r.tail.rotation.z -= .8*curl;
      r.open = pulse(.07,.29,.53,t)*.72;
      const lift = ease(.29,.77,t);
      blanket.visible = lift > 0;
      blanket.scale.set(.78+.22*lift,lift,1);
      blanket.position.set(0,.22*lift+.085*pulse(.61,.76,.96,t),1.2);
      r.left.position.y += .42*curl;
      r.right.position.y += .42*curl;
      r.left.position.z += .47*curl;
      r.right.position.z += .47*curl;
    };
  }
  if (id === 'dizzy-recover') {
    const ring = group(r.stage,0,2.16,0);
    for (let i=0;i<3;i++) star(ring,0xffc439,Math.cos(i*TAU/3)*1.13,0,Math.sin(i*TAU/3)*1.13,.128);
    return (t: number) => {
      const shake = 1-ease(.12,.83,t);
      ring.rotation.set(.23,t*TAU*2,.16);
      ring.scale.setScalar(shake);
      r.body.rotation.z = shake*.18*Math.sin(3*TAU*t);
      r.lids = shake;
      r.smile = 1-2*shake;
      r.brow = -shake;
    };
  }
  if (id.startsWith('edge-') || id === 'exit-hop' || id === 'enter') {
    const leave = id === 'exit-hop', edge = id.startsWith('edge-');
    const trails = [-1,1].map(s => tube(r.stage,0x67cafd,[[1.09*s,.27,0],[1.29*s,.37,0],[1.41*s,.56,0]],.027));
    return (t: number) => {
      const u = leave ? 1-t : t;
      const fly = id === 'edge-leave' ? pulse(.1,.34,.62,t) : 1-ease(0,.47,u);
      const hop = pulse(.47,.63,.8,u);
      const tuck = pulse(.33,.47,.58,u) + .4*pulse(.72,.8,.93,u);
      const squash = 1-.14*tuck;
      r.actor.scale.set(1+.055*tuck,squash,1);
      r.actor.position.y = (edge ? .175 : .34)*fly+.13*hop;
      r.actor.rotation.z = (edge ? .18 : -.16)*fly;
      r.body.rotation.y = edge ? -.39*fly : .18*hop;
      r.left.position.y += fly*.28;
      r.right.position.y += fly*.28;
      r.left.rotation.y = r.right.rotation.y = b2Angle;
      r.open = .45*fly;
      r.tail.position.x = .38;
      r.tail.rotation.z += .32*Math.sin(TAU*2*u)*(1-u);
      r.lids = pulse(.404,.47,.53,u);
      trails.forEach(node=>{ node.visible = u>.46 && u<.685; node.position.y = (u-.46)*1.5; });
    };
  }
  throw new Error('Unknown action '+id);
}
