import type { Vec3 } from './space-state';
import type { Plan } from './space-shanghai-block';
import { cx, cz, diagonal, type Kit, type Drawing } from './space-shanghai-bund13-kit';
import { paintedJunks } from './space-shanghai-bund13-junks';

const pi = Math.PI;
type Mat = Kit['m']['gold'];
type Profile = [radius: number, height: number, color: Mat];

// The four triangular corner bays contain a winged caduceus. The paired
// snakes cross on alternating planes, below the wing tips and gilt staff.
function caduceus(d: Drawing, emblem: Drawing, m: Kit['m']) {
  const {shape,disc,line,petal} = d;
  const surround = (a: number, z: number, mat: Mat) =>
    shape(mat, [[-1.44*a,-.537*a],[1.44*a,-.537*a],[0,.903*a]],z);
  surround(1,.006,m.caramel);
  surround(.976,.01,m.milk);
  surround(.871,.014,m.sea);
  surround(.846,.018,m.plaster);
  disc(m.milk,0,-.052,.413,.413,.022,40);
  disc(m.limestone,0,-.052,.388,.388,.024,40);
  for (let j=0;j<64;j++) {
    const t=j*pi/32, u=Math.cos(t), v=Math.sin(t);
    line(m.sea,[[u*.352,v*.352-.052],[u*.382,v*.382-.052]],.012,.028);
  }
  disc(m.milk,0,-.052,.346,.346,.031,40);
  emblem.line(m.ochre,[[0,-.358],[0,.271]],.021,.035);
  for(const y of [-.343,.247]) emblem.disc(m.gold,0,y,.025,.025,.04,10);
  for(const sign of [-1,1]) {
    const snake:Plan=[[sign*.104,-.317],[sign*.146,-.309],[sign*.158,-.27],[sign*.137,-.226]];
    for(let j=0;j<=23;j++) {
      const t = j/23;
      snake.push([sign*.114*(1-t*.69)*Math.cos(t*pi*3.1),-.206+.425*t]);
    }
    emblem.line(m.ochre,snake,.021,.042+sign*.001);
    emblem.disc(m.gold,.101*sign,-.316,.023,.012,.045);
    emblem.disc(m.caramel,.096*sign,-.314,.004,.004,.049,6);
    for(let j=0;j<6;j++) {
      const t=j/5;
      emblem.petal(m.ochre,[sign*(.124+.038*t),-.117-.013*t],
        [sign*(.158+.118*t),.198-.157*t],.032,.038,.019);
      emblem.petal(m.ochre,[sign*(.057+.033*t),-.173],
        [sign*(.13+.132*t),-.093-.074*t],.039,.037,.014);
    }
    for(const [a,b] of [[.648,-.277],[.69,-.195],[.59,-.127]])
      line(m.ochre,[[a*sign,b],[.676*sign,-.245]],.018,.024);
    line(m.ochre,[[.676*sign,-.245],[.513*sign,-.277],[.451*sign,-.218]],.018,.024);
    for(let j=0;j<8;j++) petal(m.ochre,[sign*.677,-.266],
      [sign*.677+.117*Math.cos(j*pi*.25),-.266+.117*Math.sin(j*pi*.25)],.065,.025,.02);
    disc(m.gold,sign*.677,-.266,.032,.032,.047,10);
    petal(m.ochre,[.47*sign,-.247],[.398*sign,-.037],.071,.027,.015);
    petal(m.ochre,[.729*sign,-.274],[.965*sign,-.339],.072,.027,.018);
  }
  for (let j=-2;j<=2;j++) petal(m.ochre,[0,.364],[j*.053,.54-.034*Math.abs(j)],.054,.027,.014);
}

export function maritimeVault(k: Kit) {
  const {m,draw,tri,patch} = k;
  // A stepped octagonal cove and sloping mosaic frieze are carried by a
  // square frame. Keep the central field high and completely unobstructed.
  const courses: Profile[] = [
    [4.102,3.887,m.plaster],[4.056,3.887,m.milk],[4.052,3.865,m.caramel],
    [4.023,3.841,m.gold],[3.963,3.843,m.ochre],[3.932,3.874,m.caramel],
    [3.927,3.927,m.milk],[3.906,3.946,m.milk],[3.901,4.061,m.plaster],
    [3.881,4.083,m.milk],[3.756,4.114,m.plaster],[3.734,4.138,m.gold],
    [3.698,4.138,m.caramel],[2.57,4.852,m.ochre],[2.515,4.865,m.milk],
    [2.501,4.873,m.caramel],[2.444,4.881,m.wave],[2.424,4.881,m.milk],
    [2.406,4.881,m.ochre],[2.148,4.881,m.gold],[2.129,4.881,m.sea],
    [2.083,4.881,m.wave],[1.852,4.881,m.mist],[1.82,4.881,m.ochre],
    [1.781,4.881,m.sail],[1.759,4.881,m.wave],
  ];
  for(let i=0;i<8;i++) {
    const a=i*pi/4,c=Math.cos(a),s=Math.sin(a);
    const at=(u:number,y:number,r:number):Vec3=>[cx+s*r-c*u,y,cz+c*r+s*u];
    for(let j=1;j<courses.length;j++) {
      const [r0,y0]=courses[j-1], [r1,y1,mat]=courses[j];
      patch(mat,at(-r0*diagonal,y0,r0),at(r0*diagonal,y0,r0),at(r1*diagonal,y1,r1),at(-r1*diagonal,y1,r1));
    }
    const [r0,y0]=courses[courses.length-1];
    tri(m.mist,at(-r0*diagonal,y0,r0),at(r0*diagonal,y0,r0),[cx,y0,cz]);
    const panel = (u:number,v:number,h=0):Vec3=>{
      const t=.057+v*.879, r=3.698-1.128*t;
      return at(u*(r*diagonal-.095)/1.2,4.138+.714*t-.844*h,r-.535*h);
    };
    const f=draw(panel);
    f.rect(m.gold,0,.5,2.49,1.065,.0014);
    f.rect(m.black,0,.5,2.459,1.046,.0032);
    paintedJunks(draw((u,v,h=0)=>panel(u,v,h+.005)),m,i);

    const cove=draw((u,v,h=0)=>at(u,4.083+.031*v-.968*h,3.881-.125*v-.24*h));
    const fan=draw((u,v,h=0)=>at(u,4.881-h,2.406-.258*v));
    for(let j=-5;j<=5;j++) {
      const x=j*.166;
      for(let t=-2;t<=2;t++) {
        const v=Math.abs(t);
        fan.petal(j%2?m.sea:m.sail,[x,.888],[x+t*.034,.108+v*.096],.034,.005,.009);
      }
      fan.disc(m.ochre,x,.872,.032,.106,.014,8);
    }
    const vent=draw((u,v,h=0)=>at(u,3.952+v,3.906-v*.041-h));
    for(let j=-5;j<=5;j++) {
      const x=j*.276;
      for(let t=-4;t<=4;t++) vent.rect(m.shadow,x+t*.022,.05,.008,.078,.005);
      for(let t=-2;t<=2;t++) {
        const off=t*.021;
        cove.petal(m.ochre,[x,.025],[x+off,.95-Math.abs(t)*.089],.025,.005,.009);
        cove.petal(m.ochre,[x+.115,.106],[x+.115+off,.955-Math.abs(t)*.099],.024,.005,.011);
      }
      cove.disc(m.caramel,x,.18,.016,.13,.017,7);
    }
    const reed=draw((u,v,h=0)=>at(u,3.843-h,4.021-v));
    for(let j=-7;j<=7;j++) {
      const u=j*.212;
      reed.shape(m.caramel,[[u-.082,.011],[u-.046,.001],[u+.088,.017],[u+.063,.053],[u-.088,.039]],.004);
      reed.line(m.gold,[[u-.077,.027],[u+.055,.037]],.007,.007);
    }
  }
  // Close only the four spandrels between the octagon and the square.
  for(let j=0;j<4;j++) {
    const a=pi*.5*j,c=Math.cos(a),s=Math.sin(a);
    const corner=(u:number,v:number,h=0):Vec3=>[cx+c*u-s*v,3.887-h,cz+s*u+c*v];
    tri(m.plaster,corner(4.102,4.102*diagonal),corner(4.102,4.102),corner(4.102*diagonal,4.102));
    const cartouche=(u:number,v:number,h=0)=>corner(3.33+(u+v)*Math.SQRT1_2,3.33+(v-u)*Math.SQRT1_2,h);
    caduceus(draw(cartouche),draw((u,v,h=0)=>cartouche(-u,-.104-v,h)),m);
  }
}
