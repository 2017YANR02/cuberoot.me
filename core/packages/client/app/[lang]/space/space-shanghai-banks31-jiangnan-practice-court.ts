import { TorusGeometry } from 'three';
import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { infillLot, practiceCourtKey, terracottaAngle, terracottaLot, terracottaOrigin, workshopWheel }
  from './space-shanghai-banks31-jiangnan-ubpa-plan';

// The forked white leaf lamps frame both the C1 steps and the old B2
// entrance in the architect's account of the two buildings.
// https://www.area-arch.it/en/ubpa-b2-and-c1-pavilion/
function twinLeaf(k:Landscape,p:Point,angle:number,white:Members) {
  if(!k.clear(p,.44))return;
  const f=localFace(...p,angle);
  k.box(k.granite,0,.152,0,.728,.447,.732,f);
  k.post(k.steel,...p,.194,4.588,.182,.112,8);
  for(const side of signs) {
    const q=(u:number,t:number):Vec3=>{
      const curl=Math.sin(Math.PI*t);
      const w=.327*Math.pow(Math.max(.021,curl),.612);
      return f(side*(.087+.799*t)+w*u,3.532+1.94*t-side*u*.091,
        side*.167*curl+.079*curl*(1-u*u));
    };
    for(let n=0;n<7;n++) {
      const a=n/7,b=(n+1)/7;
      for(const [l,r] of [[-1,0],[0,1]]) {
        white.quad(q(l,a),q(r,a),q(r,b),q(l,b));
        white.quad(q(r,a),q(l,a),q(l,b),q(r,b));
      }
      k.steel.strut(q(0,a),q(0,b),.044);
      if(n>0)k.steel.strut(q(-1,a),q(1,a),.022);
    }
    k.light.strut(f(.119*side,3.332),f(side*.634,4.478,.054),.078);
    k.steel.strut(f(0,3.178),q(0,.28),.115);
  }
}

// An old machine with a large flywheel sits in the circular paving
// beside the double shed. Its dimensions are scaled from the tree
// guards and the nearby escalator. No historical model number assumed.
// https://www.thape.com/news_images/82/_10A4933_pd_%E5%89%AF%E6%9C%AC.jpg
function wheel(k:Landscape,iron:Members,white:Members) {
  const {box,g,steel,granite,paving}=k;
  const {x,z,w,d,angle}=workshopWheel;
  const f=localFace(x,z,angle);
  const ring=(r:number):Plan=>Array.from({length:52},(_,i):Point=>[
    x+Math.cos(i*Math.PI/26)*r,z+Math.sin(i*Math.PI/26)*r,
  ]);
  for(const [i,r] of [8.672,8.417,7.938,7.611,5.838,5.406,4.442,4.197].entries())
    k.fill(i%2===0 ? granite : paving,ring(r),-.072+i*.008);
  k.foundation(granite,0,.214,0,w,d,f);
  box(steel,0,.359,0,w-.228,.318,d-.216,f);
  for(const s of signs) {
    box(iron,.143,.718,s*.796,4.975,.52,.747,f);
    box(steel,1.723,1.346,s*.817,.928,1.047,.556,f);
    box(steel,-1.348,1.394,s*.777,.546,1.216,.452,f);
    box(iron,-1.386,2.074,s*.771,1.181,.498,.548,f);
    const centre=f(-1.131,2.044,s*1.021);
    const tire=new TorusGeometry(1.327,.159,7,32);
    tire.rotateY(-angle);
    g.add(tire,iron.material,centre);
    const band=new TorusGeometry(1.299,.041,5,32);
    band.rotateY(-angle);
    g.add(band,white.material,f(-1.131,2.044,s*1.166));
    for(let i=0;i<8;i++) {
      const t=Math.PI*i/4;
      iron.strut(centre,f(-1.131+Math.cos(t)*1.281,2.044+Math.sin(t)*1.281,s*1.021),.133);
    }
    iron.strut(f(-.495,1.764,s*.438),f(1.981,1.637,s*.478),.433,8);
    box(iron,1.742,1.875,s*.523,1.749,1.215,.855,f);
    for(let i=0;i<6;i++)box(steel,1.062+i*.263,1.96,s*.984,.111,.877,.134,f);
  }
  iron.strut(f(-1.131,2.044,-1.397),f(-1.131,2.044,1.397),.578,10);
  for(const s of signs)box(steel,-1.131,2.044,s*1.391,.409,.415,.081,f);
  for(let i=0;i<3;i++) {
    const u=1.237+i*.563;
    box(steel,u,2.624,0,.367,.45,1.757,f);
    box(iron,u,2.888,0,.476,.197,1.957,f);
  }
}

function planter(k:Landscape,p:Point,r:number,angle:number) {
  const f=localFace(...p,angle);
  for(const s of signs) {
    k.box(k.bark,0,.47,s*r,2*r+.133,.988,.144,f);
    k.box(k.bark,s*r,.47,0,.14,.973,2*r,f);
    for(let j=0;j<6;j++) {
      const u=(j-2.5)*r*.348;
      k.box(k.steel,u,.461,s*(r+.081),.058,.952,.05,f);
      k.box(k.steel,s*(r+.091),.461,u,.041,.952,.071,f);
    }
    k.box(k.granite,0,.991,s*r,2*r+.317,.118,.252,f);
    k.box(k.granite,s*r,.984,0,.23,.119,2*r-.137,f);
  }
  k.box(k.lawn,0,.763,0,2*r-.054,.21,2*r-.054,f);
  for(let i=0;i<5;i++) {
    const [x,z]=planPoint(f,.532*r*Math.cos(i*1.257),.532*r*Math.sin(i*1.257));
    k.crown(k.hedge,x,1.067,z,.62*r,.511);
  }
  k.tree(p,6.379,.868);
}

export const practiceCourt: ShanghaiSite = {
  key:practiceCourtKey,ways:[],requires:[terracottaLot,infillLot],
  build(lots,material,_font,roads) {
    const k=landscape('UBPA Terracotta Court',terracottaOrigin,terracottaAngle,lots,material,roads);
    const {paving,granite,lawn,strip,fill,alley,shrubs,box,light,steel}=k;
    const white=k.paint('White leaf blades',0xe6e5d8,.293,.375,.387);
    const iron=k.paint('Old iron',0x303835,.474,.643,.062);
    const sand=k.paint('Pale sandstone',0xb7a68f,.058,.847,.097,'promenade');
    k.pad(granite,[[-10.423,-36.558],[5.114,-34.231],[41.277,-29.115],[77.16,-29.722],
      [88.213,-6.837],[123.362,64.144],[141.989,104.267],[78.106,127.933],
      [68.742,153.334],[31.228,157.862],[18.476,138.477],[38.483,123.112],
      [18.792,106.774],[1.125,91.411],[-10.168,85.212]],-.143);
    fill(paving,[[-7.788,-29.325],[16.355,-25.123],[63.491,-20.662],[75.082,-19.937],
      [118.246,69.329],[135.428,103.348],[65.87,127.109],[58.976,151.668],[22.031,153.429],
      [36.678,121.732],[16.796,103.497],[-9.572,83.727]],-.102);
    // Striped paving overlaps the southern plaza below the existing
    // thresholds. The paths at the B1 garden and N2-5 remain level.
    fill(sand,[[21.334,139.946],[42.596,127.311],[59.239,118.126],[67.245,126.276],
      [75.923,156.657],[40.019,158.222],[12.454,155.829]],-.083);
    for(let n=0;n<9;n++) {
      const x=18.701+n*5.894;
      strip(n%2===0 ? paving : granite,[[x,154.492],[x+4.292,131.818]],2.936,-.061);
    }
    strip(paving,[[16.173,152.164],[37.967,154.016],[46.626,152.084],[70.138,143.663]],3.837,-.037);
    strip(granite,[[25.264,152.67],[39.312,153.829],[65.186,144.083]],.143,-.015);
    strip(granite,[[48.208,123.259],[41.086,149.893]],.514,-.031);
    for (const [x,z] of [[52.735,145.787],[67.478,137.712],[43.891,150.411]]) {
      if(!k.clear([x,z],.501))continue;
      box(steel,x,.358,z,.146,.94,.17);
      box(light,x,.848,z,.18,.218,.214);
    }

    // A narrow planted strip on the west, and the court between
    // the original workshop and the two parallel one-way roads.
    fill(lawn,[[-11.439,16.733],[-8.288,18.012],[-5.92,70.436],[-10.681,68.533]],-.013);
    alley([-10.309,18.876],[-8.972,66.797],6,6.762);
    shrubs([-9.659,19.781],[-8.615,64.484],1.518);
    for(const z of [11.694,30.582,54.388,69.132,79.329])k.lamp([-1.889,z],4.079);
    fill(lawn,[[-1.262,-24.213],[30.655,-18.632],[29.911,-11.898],[-1.617,-15.165]],-.013);
    fill(lawn,[[39.611,-17.918],[67.84,-18.377],[75.725,-4.441],[46.795,-4.52]],-.016);
    alley([.683,-20.788],[30.237,-16.012],4,6.517);
    alley([41.356,-12.946],[68.654,-13.426],4,7.266);
    shrubs([1.129,-17.926],[28.835,-14.947],1.643);
    shrubs([47.625,-6.378],[72.254,-6.195],1.728);
    strip(granite,[[33.739,-23.416],[35.131,3.438]],1.81,-.014);
    const walk:Plan=[[73.226,-18.567],[79.47,-5.836],[114.658,65.977],[131.726,102.354]];
    strip(granite,walk,4.352,-.035);
    strip(paving,walk,3.757,-.016);
    for(const [a,b,n] of [
      [[86.107,5.172],[92.671,18.414],2],
      [[99.076,32.916],[108.173,50.747],3],
      [[111.639,57.767],[126.918,89.091],5],
    ] as [Point,Point,number][]) {
      strip(lawn,[a,b],2.726,.029);
      alley(a,b,n,6.529);
    }
    fill(lawn,[[88.638,23.147],[93.846,23.439],[100.964,39.929],
      [100.573,48.668],[88.765,52.183]],.014);
    alley([91.545,26.212],[96.582,48.878],3,6.799);
    shrubs([90.761,29.738],[91.238,47.907],1.846);
    for(const p of [[81.846,-.739],[96.373,27.814],[106.931,48.817],[120.339,75.267]] as Plan)
      k.lamp(p,5.894);

    // The flywheel, tree boxes and lamps flank the entrance. Maintain
    // clear running space on both sides of the existing pedestrian road.
    strip(granite,[[1.476,88.016],[49.297,88.812],[85.274,85.803]],.341,-.028);
    strip(granite,[[44.621,89.433],[56.619,115.349]],.328,-.009);
    strip(granite,[[57.077,90.537],[67.476,117.126]],.374,-.013);
    fill(lawn,[[65.404,101.023],[80.913,101.036],[80.216,109.642],[74.871,113.834],
      [66.549,116.266],[62.037,106.427]],.022);
    shrubs([66.363,104.015],[78.613,103.689],1.277);
    alley([66.483,105.883],[78.896,105.934],2,5.463);
    shrubs([67.924,112.489],[75.51,110.459],1.618);
    wheel(k,iron,white);
    for(const [x,z,a] of [[14.213,95.731,-.17],[48.772,86.32,-.292],
      [79.697,88.846,.13],[84.117,112.167,.571],[92.83,118.378,-.27],[85.611,45.368,1.312]])
      twinLeaf(k,[x,z],a,white);
    planter(k,[84.932,90.369],1.438,-.015);
    planter(k,[81.642,114.915],1.227,-.09);
    for(const [x,z] of [[63.921,101.401],[81.987,104.688],[79.882,111.859],[44.416,87.217],
      [97.77,116.35],[114.95,108.146]]) {
      if(!k.clear([x,z],.471))continue;
      box(steel,x,.411,z,.179,.986,.181);
      box(light,x,.932,z,.196,.187,.199);
    }
    return k.build();
  },
};
