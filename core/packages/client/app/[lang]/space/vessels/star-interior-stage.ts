import * as THREE from 'three';
import { box, mesh, rod, type ShipKit } from './kit';
import { levels, rounded, slab } from './star-decks';
import type { fittings, Salon } from './star-interior-furniture';

// The Philharmonic's 2024 launch and the indoor events confirm live music
// and projection. This is one possible set, with no show graphics or score.
// https://whlyj.sh.gov.cn/yshd/20240909/abef649a19ee49b5b5be8e3d99282d92.html
// https://www.jfdaily.com/staticsg/res/html/web/newsDetail.html?id=924493
const sides=[-1,1];

// Original abstract artwork on the LED wall. Vertex colours pass through
// the vessel's shared lamp batch, so no screen texture or rendering loop.
export function lightWall(g:THREE.Group,m:Salon,ride=false) {
  const screen=new THREE.PlaneGeometry(4.91,1.837,ride?9:44,ride?6:18);
  const p=screen.attributes.position, rgb=new THREE.BufferAttribute(new Float32Array(3*p.count),3);
  const tint=new THREE.Color();
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i);
    const wave=y-.24*Math.sin(1.87*x)-.12*Math.cos(3.51*x);
    const crest=Math.exp((ride?-21:-80)*wave*wave), wash=Math.exp(-3.1*wave*wave);
    tint.setRGB(.035+.22*wash+.66*crest,.061+.31*wash+.45*crest,.188+.42*wash+.12*crest);
    rgb.setXYZ(i,tint.r,tint.g,tint.b);
  }
  screen.setAttribute('color',rgb);
  mesh(g,m.silk,screen).position.set(0,1.344+(ride?levels[0]+.267:0),-13.482);
}

function keyboard(g:THREE.Group,m:Salon) {
  const k=new THREE.Group();
  k.position.set(-1.55,0,-11.16);
  k.rotation.y=.48;
  g.add(k);
  for(const s of sides) {
    rod(k,m.frame,[s*.437,0,0],[-s*.437,.676,0],.022);
    for(const h of [.019,.677])rod(k,m.frame,[s*.429,h,-.18],[s*.429,h,.18],.019);
    box(k,m.frame,[s*.241,.18,-.591],[.039,.398,.042]);
    box(k,m.frame,[s*.241,.021,-.591],[.044,.042,.346]);
  }
  box(k,m.walnut,[0,.417,-.591],[.598,.086,.363]);
  box(k,m.night,[0,.728,0],[1.149,.108,.386]);
  box(k,m.indigo,[0,.785,.104],[.178,.006,.056]);
  // Five octaves and the upper C of a portable stage keyboard.
  for(let i=0;i<36;i++) {
    const x=(i-17.5)*.024;
    box(k,m.pearl,[x,.794,-.082],[.022,.028,.192]);
    if(i<35 && i%7!==2 && i%7!==6)
      box(k,m.night,[x+.012,.827,-.048],[.014,.038,.119]);
  }
}

function cello(g:THREE.Group,m:Salon) {
  const c=new THREE.Group();
  c.position.set(1.46,0,-11.529);
  c.rotation.y=-.43;
  g.add(c);
  // Two mirrored bouts, a narrow waist, arched ribs and separate bridge.
  const profile=new THREE.Shape();
  profile.moveTo(0,.18);
  profile.bezierCurveTo(.238,.18,.26,.406,.16,.493);
  profile.bezierCurveTo(.074,.506,.091,.638,.148,.651);
  profile.bezierCurveTo(.2,.775,.124,.89,0,.89);
  profile.bezierCurveTo(-.124,.89,-.2,.775,-.148,.651);
  profile.bezierCurveTo(-.091,.638,-.074,.506,-.16,.493);
  profile.bezierCurveTo(-.26,.406,-.238,.18,0,.18);
  const ribs=new THREE.ExtrudeGeometry(profile,{depth:.103,bevelEnabled:false,curveSegments:6});
  mesh(c,m.teak,ribs).position.z=-.052;
  rod(c,m.steel,[0,0,0],[0,.205,0],.007);
  box(c,m.walnut,[0,1.032,-.011],[.053,.402,.061]);
  box(c,m.night,[0,.889,.069],[.062,.611,.023]);
  box(c,m.night,[0,.292,.065],[.055,.182,.024]);
  box(c,m.pearl,[0,.511,.082],[.101,.023,.066]);
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.012;
    rod(c,m.steel,[x,.374,.081],[x,.52,.115],.0019,4);
    rod(c,m.steel,[x,.52,.115],[x,1.163,.087],.0019,4);
    rod(c,m.night,[0,1.153+.025*i,0],[i%2?.076:-.076,1.153+.025*i,0],.011,6);
  }
  for(const s of sides) {
    rod(c,m.walnut,[s*.16,0,.092],[0,.429,-.104],.019);
    rod(c,m.night,[s*.099,.439,.053],[s*.091,.581,.053],.008,6);
  }
  rod(c,m.walnut,[0,.371,-.091],[0,.003,-.25],.02);
}

function musicStand(g:THREE.Group,m:Salon,x:number,z:number,angle:number) {
  const k=new THREE.Group();
  k.position.set(x,0,z);
  k.rotation.y=angle;
  g.add(k);
  for(let i=0;i<3;i++) {
    const t=i*Math.PI*2/3;
    rod(k,m.frame,[0,.174,0],[.243*Math.sin(t),.009,.243*Math.cos(t)],.011,6);
  }
  rod(k,m.frame,[0,.084,0],[0,.965,0],.014,6);
  box(k,m.frame,[0,1.018,0],[.46,.306,.026],[.48,0,0]);
  box(k,m.frame,[0,.894,-.098],[.46,.025,.09],[.48,0,0]);
}

export function stage(kit:ShipKit,m:Salon,chair:ReturnType<typeof fittings>['chair']) {
  const g=kit.part('star-bandstand','interior','弧形演奏台','Curved stage',[0,1,-6.3]);
  const floor=levels[0];
  const riser=rounded(3.57,-13.82,-9.483,1.074,7);
  slab(g,m.walnut,riser,floor+.207,.207);
  slab(g,m.amber,rounded(3.578,-13.828,-9.475,1.082,7),floor+.214,.021);
  slab(g,m.teak,riser,floor+.267,.053);
  slab(g,m.walnut,rounded(1.77,-9.484,-9.127,.156,4),floor+.136,.136);
  const back=new THREE.Group();
  back.position.y=floor+.267;
  g.add(back);
  box(back,m.walnut,[0,1.268,-13.679],[6.748,2.536,.218]);
  box(back,m.brass,[0,1.344,-13.537],[5.031,1.956,.095]);
  lightWall(back,m);
  for(const s of sides) {
    // Faceted side panels stand behind the radiused corners of the stage.
    const wing=new THREE.Group();
    wing.position.set(s*4.041,floor,-13.274);
    wing.rotation.y=-s*.448;
    g.add(wing);
    box(wing,m.walnut,[0,1.401,0],[1.52,2.802,.134]);
    box(wing,m.sea,[0,1.436,.077],[1.337,2.463,.045]);
    for(const edge of sides) {
      box(wing,m.brass,[edge*.612,1.435,.11],[.021,2.346,.022]);
      box(wing,m.brass,[0,1.435+edge*1.167,.11],[1.238,.028,.021]);
    }
    for(let i=-3;i<=3;i++) {
      const h=2.021-.043*i*i;
      box(wing,i%2===0?m.warm:m.brass,[i*.131,1.403,.123],[.029,h,.034]);
    }
    for(let i=0;i<7;i++) {
      const x=s*(2.604+i*.111);
      box(back,i===2?m.warm:m.teak,[x,1.262,-13.493],[.054,2.516,.177]);
    }
    // Compact suspended speaker stacks and a front wedge monitor.
    box(back,m.frame,[s*2.941,2.427,-12.224],[.084,.252,.093]);
    for(let i=0;i<3;i++)box(back,m.night,[s*2.941,2.243-i*.141,-12.224],
      [.454,.132,.254],[.059*i,0,0]);
    box(back,m.frame,[s*2.62,.152,-10.179],[.52,.202,.394],[.268,0,0]);
    for(const x of [.81,1.981]) {
      rod(back,m.frame,[s*x,2.537,-9.981],[s*x,2.267,-10.162],.122,10);
      rod(back,m.warm,[s*x,2.267,-10.162],[s*x,2.246,-10.176],.092,10);
    }
  }
  const band=kit.part('star-stage-instruments','interior','键盘与大提琴','Keyboard and cello',[.3,2.4,-7.2]);
  const set=new THREE.Group();
  set.position.y=back.position.y;
  band.add(set);
  keyboard(set,m);
  cello(set,m);
  chair(set,1.73,0,-12.125,2.731,m.night);
  chair(set,2.642,0,-11.995,2.582,m.night);
  musicStand(set,m,.764,-10.845,-.34);
  musicStand(set,m,2.251,-11.246,-.51);
  rod(set,m.night,[0,0,-10.363],[0,.036,-10.363],.151,12);
  rod(set,m.steel,[0,.036,-10.363],[0,1.423,-10.363],.012);
  rod(set,m.frame,[0,1.394,-10.306],[0,1.455,-10.546],.025);
}
