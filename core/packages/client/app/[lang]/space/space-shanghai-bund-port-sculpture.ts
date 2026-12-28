import * as THREE from 'three';
import type { Members } from './space-shanghai-tower-members';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { hall, pairs, seq, type Port } from './space-shanghai-bund-port-kit';

// The paired white elephants are a wayfinding landmark at the north doors.
// Both face the forecourt. The trunks turn inwards above the stone bases.
export function elephants({ g, m, ball, box, drum }: Port) {
  for (const s of pairs) {
    const x = s*3.92, z = -19.42;
    const at = (u: number,y: number,v: number): Vec3 => [x+s*u,hall+y,z+v];
    box(m.marble,at(0,.079,0),[1.17,.158,2.18]);
    box(m.white,at(0,.174,0),[1.108,.061,2.113]);
    for (const k of pairs) {
      for (const j of pairs) {
        const leg = j*.486+.062*k;
        drum(m.white,at(k*.264,.558,leg),.157,.724,.197,10);
        ball(m.white,at(k*.264,.305,leg-.028),[.178,.129,.209],0,8);
        ball(m.white,at(k*.264,.924,leg),[.207,.431,.278],0,8);
      }
      ball(m.white,at(.37*k,1.197,-.531),[.136,.358,.309],-.47*k*s,9);
      ball(m.marble,at(.425*k,1.21,-.615),[.079,.258,.181],-.47*k*s,7);
      ball(m.satin,at(k*.209,1.286,-.904),[.036,.029,.039],0,6);
      ball(m.shadow,at(k*.216,1.286,-.929),[.018,.016,.018],0,5);
      const a = at(k*.178,1.055,-.868), b = at(k*.207,.907,-1.044);
      m.marble.strut(a,b,.072,6);
      m.marble.strut(b,at(k*.203,.913,-1.151),.046,6);
    }
    ball(m.white,at(0,1.066,.056),[.47,.527,.821],0,12);
    ball(m.white,at(0,1.227,-.633),[.353,.423,.39],0,12);
    for (const k of pairs) ball(m.white,at(k*.106,1.475,-.684),[.175,.194,.232],0,8);

    const path = [[0,1.27,-.89],[0,1.088,-.963],[.035,.83,-1.025],[.069,.588,-1.018],
      [.036,.431,-1.027],[-.059,.35,-1.07],[-.191,.397,-1.097],[-.239,.472,-1.098]];
    const spline = new THREE.CatmullRomCurve3(path.map(([a,b,c])=>new THREE.Vector3(...at(a,b,c))));
    const trunk = new THREE.TubeGeometry(spline,15,1,9,false);
    const p = trunk.getAttribute('position');
    for (let i=0; i<16; i++) {
      const t=i/15, centre=spline.getPointAt(t), radius=.058+.123*(1-t)**2.17;
      for (let j=0; j<=9; j++) {
        const k=i*10+j;
        const v=new THREE.Vector3().fromBufferAttribute(p,k).lerp(centre,1-radius);
        p.setXYZ(k,v.x,v.y,v.z);
      }
    }
    trunk.computeVertexNormals();
    g.add(trunk,m.white.material);
    ball(m.white,at(-.239,.472,-1.098),[.058,.048,.058],0,6);
    m.white.chain([at(.02,1.147,.771),at(.088,.754,.826),at(.142,.584,.772)],.057,7);
  }
}

// Blue-and-white floor vases flank the lift bank. Vary the white slip over
// the cobalt glaze by shaping the waves in the ceramic itself, with no maps.
export function urn(port: Port, x: number, z: number) {
  const { g, drum, m } = port;
  const profile: Plan = [[.18,.075],[.204,.109],[.193,.209],[.237,.57],[.301,.95],
    [.297,1.038],[.266,1.131],[.17,1.213],[.111,1.251],[.101,1.408],[.156,1.512],
    [.175,1.539],[.181,1.567],[.15,1.568],[.092,1.449],[.082,1.279]];
  // The porcelain pieces stand well above the polished gate housings.
  const height=1.294, width=1.21;
  drum(m.bronze,[x,hall+.075,z],.276,.091,.281,16);
  for (const j of seq(4)) {
    const a = j*Math.PI/2+.66;
    drum(m.bronze,[x+.21*Math.cos(a),hall+.021,z+.21*Math.sin(a)],.058,.042,.061,6);
  }
  drum(m.dark,[x,hall+1.284*height,z],.082*width,.014,.082*width,12);
  g.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r*width,y*height)),20),
    m.blue.material,[x,hall,z]);
  const radiusAt = (y:number) => {
    const i = profile.slice(0,13).findIndex(([,v])=>v>=y);
    const [a,h] = profile[i-1], [b,k] = profile[i];
    return a+(b-a)*(y-h)/(k-h)+.0032;
  };
  const band = (mat: Members, y: number, thick: number, wave: number, phase = 0) => {
    function edge(i: number, top: boolean): Vec3 {
      const a=Math.PI*i/18;
      const v=y+(top ? thick : 0)+wave*(Math.sin(4*a+phase)+.4*Math.cos(7*a+phase));
      return [x+radiusAt(v)*width*Math.cos(a),hall+height*v,z+radiusAt(v)*width*Math.sin(a)];
    }
    for (const i of seq(36)) mat.quad(edge(i,false),edge(i,true),edge(i+1,true),edge(i+1,false));
  };
  for (const y of [.125,.177,.236,.495,.955,1.008,1.148,1.243,1.418,1.513]) band(m.white,y,.014,0);
  for (const [y,h,w] of [[.299,.056,.027],[.411,.033,.024],[.593,.066,.037],
    [.72,.051,.021],[.83,.072,.029],[1.07,.037,.025],[1.294,.07,.014]]) band(m.white,y,h,w,y*12);
}

export function ficus({m,ball,drum}: Port, [x,y,z]: Vec3, scale=1) {
  drum(m.dark,[x,y+.197*scale,z],.219*scale,.394*scale,.313*scale,12);
  drum(m.bronze,[x,y+.373*scale,z],.316*scale,.029*scale,.322*scale,12);
  drum(m.shadow,[x,y+.394*scale,z],.284*scale,.02*scale,.284*scale,12);
  for (const i of seq(8)) {
    const t=2.4*i, a=Math.cos(t)*scale, b=Math.sin(t)*scale;
    const h=y+scale*(1.385+i*.103);
    const tip: Vec3 = [x+.26*a,h,z+.26*b];
    m.bronze.strut([x+.034*a,y+.399*scale,z+.034*b],tip,.036*scale,5);
    for (let j=0; j<4; j++) {
      const u=t+j*2.1;
      const at: Vec3 = [tip[0]+.143*scale*Math.cos(u),h+(.078*j-.096)*scale,tip[2]+.143*scale*Math.sin(u)];
      ball((i+3*j)%5===0 ? m.bud : m.foliage,at,[.23*scale,.098*scale,.117*scale],-u,5,.51);
    }
  }
}
