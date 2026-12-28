import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Plan } from './space-shanghai-block';
import { barFront, salonEnd, type Woodwork } from './space-shanghai-bund-club-bar-kit';

const east = 8.7, west = 40.1;
const shifts = [[east,0],[21.675,0],[22.047,.278],[24.753,.278],[25.125,0],[west,0]];
const z = barFront;

// A 31.4 m principal run and 2.6 m return in plan. One solid marble slab
// follows both chamfers of the projecting centre and turns the west corner.
function joinery(k: Woodwork) {
  const { m, box, plaque, border, slab, line } = k;
  function profile(inset: number): Plan {
    const a = east+inset, b = west-inset;
    return [[a,z-.842+inset],[a,z-inset],[21.675,z-inset],[22.047,z+.278-inset],
      [24.753,z+.278-inset],[25.125,z-inset],[b,z-inset],
      [b,.27+inset],[west-.769+inset,.27+inset],[west-.769+inset,z-.842+inset]];
  }
  slab(m.wenge,profile(.154),-.007,1.07);
  slab(m.walnut,profile(.118),.026,.129);
  slab(m.maple,profile(.111),.156,.036);
  slab(m.walnut,profile(.068),.914,.118);
  slab(m.maple,profile(.035),1.031,.048);
  slab(m.shell,profile(0),1.076,.059);
  for (let j=1; j<shifts.length; ++j) {
    const [a,az] = shifts[j-1], [b,bz] = shifts[j];
    k.span([a,z+az],[b,z+bz],w=>{
      const centre = j===3, end = j===1||j===5;
      const n = centre ? 5:Math.round(w/.851);
      const size = w/n;
      box(m.walnut,0,.846,-.108,w,.103,.113);
      box(m.maple,0,.944,-.042,w,.026,.034);
      box(m.bronze,0,1.013,-.048,w,.017,.037);
      k.sheet(m.frost,0,.926,-.05,w-.072,.013);
      for (let i=0;i<n;++i) {
        const x = (i+.5)*size-w/2;
        if (centre && i===2) continue;
        for (const [y,h] of (centre ? [[.362,.287],[.669,.274]]:[[.51,.572]])) {
          border(m.walnut,x,y,-.152,size-.052,h,.043,.028);
          k.sheet(m.walnut,x,y,-.149,size-.137,h-.092);
        }
      }
      if (end) {
        const units = Math.ceil(w/2.18);
        line(m.gold,[-w/2+.147,.206,.049],[w/2-.147,.206,.049],.044);
        for (let i=0;i<=units;++i) {
          const x = (i/units-.5)*(w-.294);
          line(m.bronze,[x,.345,-.172],[x,.203,.05],.041);
          box(m.wenge,x,.539,-.114,.104,.752,.084);
          box(m.maple,x,.564,-.064,.055,.373,.041);
          k.turn(m.walnut,x,.722,-.052,[[.028,0],[.064,.041],[.047,.127],[.089,.202]],1,6);
        }
        box(m.wenge,0,.982,-.051,w,.058,.042);
        for (let i=0;i<units*8;++i) {
          const x = (i+.5)*w/(units*8)-w/2;
          plaque(m.maple,[[x-.046,.963],[x+.022,.963],[x+.055,1.001],[x-.015,1.001]],-.028);
        }
      }
      if (centre) {
        for (const s of both) box(m.walnut,s*(w/2-.021),.554,-.116,.134,.749,.126);
        plaque(m.walnut,[[0,.201],[.338,.516],[0,.843],[-.338,.516]],-.101);
        plaque(m.wenge,[[0,.25],[.277,.516],[0,.788],[-.277,.516]],-.091);
        k.carving(m.maple,0,.516,-.078,.082);
      }
    });
  }
  for (const side of both) {
    const x = side<0 ? east:west;
    k.place(x,0,z,(-side)*pi/2,()=>{
      const d = side<0 ? .417:-1.309;
      border(m.walnut,-d,.508,-.153,side<0 ? .58:2.314,.585);
    });
  }
}

export function votive(k: Woodwork, x: number, y: number, d: number) {
  const { m, disc } = k;
  disc(m.crystal,x,y+.033,d,.041,.065,.041,1.1,8);
  disc(m.wick,x,y+.072,d,.022,.015,.022,.86,7);
}

function silver(k: Woodwork, x: number, z: number) {
  const { m, turn, disc, line } = k;
  k.place(x,1.135,z,0,()=>{
    k.box(m.bronze,0,.006,0,.409,.012,.249);
    turn(m.silver,-.037,.012,.014,[[.039,0],[.056,.143],[.056,.158],[.046,.179],
      [.025,.195],[.026,.222],[.002,.224]],1,10);
    for (const s of both) {
      const u = s>0 ? .09:-.144;
      turn(m.silver,u,.012,.04,[[.029,0],[.009,.042],[.012,.054],[.032,.106],[.03,.109]],1,8);
      disc(m.piano,u,.114,.04,.026,.002,.026,1,8);
    }
    disc(m.crystal,.142,.074,-.05,.038,.124,.038,1.15,9);
    for (let i=0;i<3;++i) {
      const u = .106+.042*i;
      line(i===1 ? m.gold:m.silver,[.142,.061,-.05],[u,.192+i*.018,-.048],.009);
    }
  });
}

function torch(k: Woodwork, x: number) {
  const { m, turn, line } = k;
  k.place(x,1.135,2.471,0,()=>{
    turn(m.bronze,0,0,0,[[.141,0],[.141,.035],[.065,.059],[.025,.119],[.018,.572],
      [.061,.653],[.023,.704],[.021,.838]],1,9);
    for (const s of [-1,0,1]) {
      const y = s===0 ? .936:.682, u = s*.217;
      if (s) {
        line(m.gold,[0,.472,0],[u*.867,.49,0],.021);
        line(m.gold,[u*.867,.49,0],[u,.627,0],.018);
      }
      k.disc(m.glow,u,y,0,.093,.189,.093,.74,8);
      k.disc(m.gold,u,y-.092,0,.095,.014,.095,1,8);
      k.disc(m.bronze,u,y-.125,0,.028,.069,.028,1,6);
    }
  });
}

function rawBar(k: Woodwork) {
  const { m, box, border, sheet, add } = k;
  k.place(salonEnd-.13,0,4.382,pi/2,()=>{
    box(m.wenge,0,1.376,.088,5.844,2.77,.216);
    box(m.walnut,0,2.797,.16,5.981,.147,.37);
    sheet(m.shell,0,1.579,.213,5.302,1.993,false,.48);
    border(m.gold,0,1.829,.222,5.077,1.412,.042,.024);
    sheet(m.piano,0,1.939,.239,4.959,1.031);
    k.sign('OYSTER',0,2.157,.252,1.493,.219);
    for (const s of both) {
      box(m.bronze,s*2.496,1.218,1.014,.034,.469,.032);
      box(m.bronze,s*2.496,1.211,.323,.034,.462,.032);
    }
    k.carving(m.gold,-1.192,2.214,.265,.101);
    k.carving(m.gold,1.192,2.214,.265,.101);
    box(m.shell,0,.462,.536,5.57,.949,.867);
    box(m.wenge,0,.074,.58,5.642,.152,.934);
    box(m.gold,0,.927,.581,5.717,.062,.997);
    box(m.shell,0,.967,.599,5.728,.064,1.074);
    for (const d of both) {
      box(m.walnut,d*2.765,1.847,.19,.197,1.758,.362);
      box(m.gold,d*2.769,1.017,.205,.256,.081,.493);
      const glass = new THREE.PlaneGeometry(.761,.443).rotateY(pi/2);
      add(m.glass,glass,d*2.523,1.231,.637);
    }
    k.pane(0,1.224,1.018,5.049,.449);
    k.pane(0,1.451,.63,5.055,.789,true);
    box(m.silver,0,1.462,.628,5.141,.032,.844);
    box(m.glow,0,1.429,.907,4.889,.025,.039);
    for (const d of [-1.78,-.585,.585,1.78]) {
      box(m.aqua,d,1.032,.648,1.16,.067,.673);
      for (let i=0;i<10;++i) {
        const x=d+(i%5-2)*.222+.027*Math.sin(i*11+d), h=1.082+.022*Math.cos(i*27+d);
        const z=.482+.302*Math.floor(i/5);
        add(m.crystal,new THREE.OctahedronGeometry(.084).scale(1.46,.45,1.79),x,h,z);
        add(m.shell,new THREE.OctahedronGeometry(.063).scale(1.19,.44,1.7).rotateY(i),x,h+.033,z);
      }
    }
  });
}

export function counter(k: Woodwork) {
  joinery(k);
  rawBar(k);
  for (const x of [9.03,38.786]) torch(k,x);
  for (const x of [12.21,17.112,21.693,25.106,30.247,36.627]) silver(k,x,2.283);
  for (let i=0;i<14;++i) votive(k,9.83+i*2.143,1.135,2.684);
}
