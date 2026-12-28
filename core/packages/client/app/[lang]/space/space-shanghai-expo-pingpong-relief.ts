import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Museum } from './space-shanghai-expo-pingpong-kit';

// The lobby bas-relief is metal, not a photographic billboard. In local relief
// coordinates each sample has a centre and a half-width. The front surfaces
// swell away from the marble in three successive planes of movement.
type Sample = [x:number,y:number,halfWidth:number];

export function players(s:Museum) {
  const {m,g,strip,orb,beam}=s;
  function pose(z:number) {
    const at=(x:number,y:number,out=0):Vec3=>[x,y,16.079+z+out];
    function mould(points:Sample[],lift=0,height=.51) {
      const rows:Vec3[][]=[];
      for(let j=0;j<=5;j++) {
        const a=j*Math.PI/5;
        rows.push(points.map(([x,y,r],i):Vec3=>{
          const [ux,uy]=points[Math.max(i-1,0)], [vx,vy]=points[Math.min(i+1,points.length-1)];
          const dx=vx-ux, dy=vy-uy, length=Math.hypot(dx,dy);
          return at(x+r*dy/length*Math.cos(a),y-r*dx/length*Math.cos(a),r*height*Math.sin(a)+lift);
        }));
        if(j)strip(m.chrome,rows[j-1],rows[j]);
      }
      for(const j of [0,5])strip(m.steel,rows[j],rows[j].map(([x,y])=>[x,y,16.071]));
    }
    function head(x:number,y:number,r:number) {
      orb(m.chrome,at(x,y,.052),r*.887,r*1.122,r*.68,11);
      orb(m.steel,at(x-.024,y+r*.478,.069),r*.849,r*.699,r*.598,10);
      mould([[x+r*.63,y+r*.454,.023],[x+r*.935,y-.046,.04],[x+r*.677,y-r*.324,.017]],r*.525,.69);
      orb(m.steel,at(x-r*.479,y-.023,r*.798),r*.166,r*.271,r*.15,7);
      beam(m.slate,at(x+r*.381,y+r*.121,r*.836),at(x+r*.741,y+r*.194,r*.717),.013);
      beam(m.steel,at(x+r*.372,y-r*.42,r*.717),at(x+r*.689,y-r*.422,r*.581),.017);
    }
    function bat(x:number,y:number,r:number,dx:number,dy:number) {
      const blade=new THREE.CylinderGeometry(r,r,.069,18).rotateX(Math.PI/2).scale(.874,1,.81);
      blade.rotateZ(-Math.atan2(dx,dy));
      g.add(blade,m.chrome,at(x,y,.101));
      beam(m.chrome,at(x+dx*.627,y+dy*.627,.094),at(x+dx*1.1,y+dy*1.1,.094),.081,.06);
    }
    return {mould,bat,head};
  }

  const a=pose(.024);
  a.mould([[-14.33,2.834,.081],[-14.48,2.614,.28],[-14.37,2.31,.279],[-14.59,1.953,.18],[-14.536,1.728,.28]]);
  a.head(-14.259,2.919,.159);
  a.mould([[-14.54,2.611,.13],[-14.853,2.318,.127],[-14.844,2.119,.109],[-14.6,2.273,.089],[-14.378,2.41,.067]],.103);
  a.bat(-14.215,2.409,.128,-.182,-.064);
  a.mould([[-14.497,2.66,.114],[-14.135,2.81,.119],[-13.734,2.8,.082],[-13.465,2.948,.036]]);
  a.mould([[-14.562,1.81,.205],[-14.746,1.362,.155],[-14.749,1.11,.105],[-14.658,.774,.116],[-14.767,.525,.075],[-14.946,.482,.043]]);
  a.mould([[-14.379,1.779,.202],[-13.967,1.556,.192],[-13.78,1.174,.108],[-13.959,.748,.124],[-14.089,.585,.054]],.076);

  const b=pose(.12);
  b.mould([[-13.187,2.636,.074],[-13.219,2.494,.285],[-13.377,2.284,.315],[-13.508,1.96,.205],[-13.713,1.743,.289]]);
  b.head(-13.092,2.776,.178);
  b.mould([[-13.405,2.442,.141],[-13.754,2.611,.113],[-14.123,2.424,.08],[-14.358,2.418,.046]],.043);
  b.mould([[-12.953,2.542,.123],[-12.649,2.272,.119],[-12.39,2.159,.093],[-12.096,2.242,.069],[-11.963,2.212,.039]]);
  b.mould([[-13.737,1.78,.233],[-14.08,1.44,.179],[-14.376,1.232,.112],[-14.472,.875,.131],[-14.598,.611,.073],[-14.795,.595,.053]],.097);
  b.mould([[-13.573,1.748,.212],[-13.125,1.842,.195],[-12.748,1.427,.123],[-12.629,1.116,.094],[-12.474,.998,.049]],.081);
  b.bat(-11.756,2.104,.158,-.21,.103);

  const c=pose(.214);
  c.mould([[-11.974,3.559,.098],[-12.081,3.326,.344],[-12.008,3.103,.323],[-12.192,2.715,.232],[-12.239,2.371,.311]]);
  c.mould([[-12.232,3.276,.063],[-12.061,3.177,.176],[-11.843,3.316,.034]],.143);
  c.head(-11.909,3.687,.209);
  c.mould([[-12.241,3.298,.151],[-12.582,3.178,.133],[-12.913,3.087,.093],[-13.354,3.09,.101],[-13.91,3.232,.064],[-14.077,3.294,.071]],.087);
  c.bat(-14.287,3.463,.229,.294,-.17);
  c.mould([[-11.796,3.376,.148],[-11.435,3.412,.133],[-11.116,3.566,.094],[-10.703,3.743,.098],[-10.344,3.901,.05]],.046);
  c.mould([[-10.367,3.883,.054],[-10.257,3.943,.089],[-10.156,3.989,.049]],.064);
  for(let k=0;k<4;k++)beam(m.chrome,[-10.253,3.951+.03*k,16.403],[-10.079+.026*k,3.948+.051*k,16.403],.022,.031);
  c.mould([[-12.287,2.413,.258],[-12.539,2.066,.219],[-12.854,1.608,.14],[-13.271,1.344,.166],[-13.679,.932,.086],[-13.896,.656,.057]],.101);
  c.mould([[-12.143,2.384,.238],[-11.705,2.312,.213],[-11.527,2.187,.14],[-11.317,1.733,.141],[-11.238,1.295,.078],[-11.407,1.168,.071]]);
  c.mould([[-12.173,2.622,.16],[-12.112,2.399,.231],[-11.909,2.274,.153]],.137);
}
