import { breakfastService } from './space-bund-regent-interiors-breakfast';
import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import type { Salon } from './space-bund-regent-interiors-salon';
import { diningCeiling } from './space-bund-regent-interiors-stair';

export function harmonia(k: Studio, f: Furniture, seats: Salon) {
  const { m, add, place, box, ball, disc, ring, rod } = k;
  const { sofa, spotlight, teaCup, pedestal, diningChair, candles, fruit, books, bottle, blooms } = f;
  const { dimSum, waffle, juice, croissant, pourOver } = breakfastService(k);
  const h = diningCeiling;

  function pier() {
    // The V-shaped blade bears on the upholstered partition, with the
    // underside, the two angled front returns and the reveal all present.
    const section = new THREE.Shape();
    section.moveTo(2.063,1.142);
    section.lineTo(2.333,1.142);
    section.lineTo(2.333,h);
    section.lineTo(1.988,h);
    section.lineTo(1.988,2.068);
    section.lineTo(1.033,h);
    section.lineTo(.541,h);
    section.closePath();
    const strut = new THREE.ExtrudeGeometry(section,{depth:2.912,bevelEnabled:false});
    add(m.plaster,strut,0,0,-1.533);
    box(m.bronze,2.171,1.231,-.076,.382,.046,2.938);
  }

  function booths() {
    for (let i = 0; i < 6; ++i) {
      const x = (i-2.5)*5.2;
      place(x,0,13.781,0,() => {
        sofa(1.522,0,pi/2,2.261,m.boucle,[m.linen,m.grey]);
        for (const s of both) {
          diningChair(-.441,.477*s,-pi/2,m.linen);
          const served=i===4 && s===-1;
          seats.placeSetting(.153,.764,.416*s,pi/2,served?'waffle':'breakfast');
          seats.placeSetting(.91,.764,.416*s,-pi/2,served?'dimSum':'breakfast');
          if (served) {
            place(.153,.764,.416*s,pi/2,waffle);
            place(.91,.764,.416*s,-pi/2,dimSum);
            juice(.464,.764,-.356);
            juice(.608,.764,-.451);
            pourOver(.531+.097*s,.765,s*.654);
          }
          teaCup(.531+.097*s,.765,s*.654);
        }
        pedestal(.531,0,.634,.759,m.shell,m.wenge,1.013);
        if (i%2) candles(.556,.763,.028,.217);
        else fruit(.562,.763,0);
        box(m.shale,2.19,.604,-.079,.202,1.19,2.927);
        box(m.linen,2.066,.825,-.075,.052,.65,2.873);
        box(m.bronze,2.106,1.179,-.075,.057,.035,2.902);
        for (const side of both) {
          const u=2.036+side*.149;
          rod(m.wenge,[u,.963,-1.543],[u,1.529,-1.543],.024);
          disc(m.glow,u,1.466,-1.543,.063,.177,.063,1,10);
          disc(m.gold,u,1.371,-1.543,.069,.025,.069,1,10);
        }
        box(m.bronze,2.032,1.167,-1.541,.338,.047,.05);
        box(m.wenge,2.191,.611,-1.54,.082,1.197,.105);
        pier();
        box(m.bronze,1.034,h-.24,.453,.04,.492,.04);
        rod(m.bronze,[1.034,h-.094,.45],[1.034,h-.094,1.913],.037);
        box(m.glow,.489,h-.071,1.733,1.97,.048,.051);
        spotlight(0,h,-.917,.812);
        spotlight(0,h,1.012,.812);
      });
    }
  }

  // The restaurant's polished, slightly folded ceiling reflects adjacent
  // stalls in triangular facets. Independent face normals keep the folds.
  function canopy() {
    const points: number[] = [];
    const grid = (i: number, j: number): Vec3 =>
      [-4.364+i*1.091,3.594+.087*Math.sin(i*2.374+j*3.595),-1.187+j*.791];
    for(let i=0;i<8;++i) for(let j=0;j<3;++j) {
      const a=grid(i,j),b=grid(i+1,j),c=grid(i,j+1),d=grid(i+1,j+1);
      points.push(...a,...b,...c,...c,...b,...d);
    }
    for (const j of [0,3]) {
      for (let i=0;i<8;i++) {
        const a=grid(i,j),b=grid(i+1,j);
        const u: Vec3=[a[0],h,a[2]],v: Vec3=[b[0],h,b[2]];
        if(j===3) points.push(...a,...b,...u,...u,...b,...v);
        else points.push(...b,...a,...u,...b,...u,...v);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(points.length/3*2),2));
    geo.computeVertexNormals();
    add(m.mirror,geo);
    for(const s of both) box(m.bronze,s*4.363,4.02,0,.033,.787,2.388);
    for (let i=0;i<8;++i) box(m.gold,-3.818+i*1.09,3.564,1.187,1.079,.016,.019);
    for (let i=0;i<5;i++) spotlight(-3.3+i*1.65,3.484,-.21,1.334);
  }

  function pineapple(x: number, y: number, z: number) {
    ball(m.pineapple,x,y+.143,z,.102,.167,.101,17);
    for (let i=0;i<8;++i) {
      const angle=i*pi*.25;
      place(x,y+.272,z,angle,() => {
        ball(m.leaf,.051,.094,0,.019,.118,.027,8,0,-.467);
      });
    }
  }
  function produce() {
    box(m.gold,0,.022,0,2.181,.044,.586,.018);
    for (let i=0;i<4;++i) {
      for(let j=0;j<11;++j) {
        const x = -.823+.17*j+.028*Math.sin(i*7+j);
        const z = -.192+.119*i+.017*Math.cos(i*3+j);
        const r = .062+.009*Math.sin(i*1.605+j*6);
        ball([m.cabernet,m.ochre,m.olive,m.maple][(i+j)%4],x,.102,z,r,r*.97,r,10);
        if (i%2===0) ball(m.leaf,x+.016,.101+r,z,.037,.006,.015,6,.16,.341);
      }
    }
    for (const s of both) pineapple(s*.803,.164,0);
    disc(m.wenge,0,.296,0,.048,.231);
    for (const y of [.31,.568]) {
      disc(m.bronze,0,y,0,.297,.046,.297,1.1,17);
      for (let i=0;i<9;++i) {
        const a=i*2*pi/9;
        const x = .221*Math.cos(a), z = .221*Math.sin(a);
        ball([m.cabernet,m.olive,m.ochre][i%3],x,y+.087,z,.072,.07,.071,10);
        ball(m.leaf,x+.01,y+.157,z,.031,.006,.013,6,.171,.341);
      }
    }
    disc(m.bronze,0,.641,0,.019,.426);
    ring(m.gold,0,.863,0,.048,.01,.053,true,12);
  }

  function counter(hot: boolean) {
    canopy();
    box(m.shale,0,.534,0,8.564,1.051,1.253,.069);
    box(m.wenge,0,.104,0,8.572,.195,1.264);
    box(m.shale,0,1.081,0,8.677,.081,1.369,.034);
    box(m.glow,0,1.016,.627,8.291,.024,.018);
    for (const side of both) box(m.bronze,0,.194,side*.641,8.556,.023,.018);
    for (let i=0;i<11;i++) {
      box(m.wenge,-3.915+i*.783,.599,-.641,.765,.728,.038);
      box(m.gold,-3.916+i*.783,.877,-.674,.219,.017,.035);
    }
    if (hot) {
      place(-1.903,1.127,.128,0,produce);
      for (const x of [1.061,2.676]) {
        for (const s of both) rod(m.bronze,[x+.289*s,2.24,0],[x+.289*s,3.694,0],.022);
        disc(m.shale,x,2.247,0,.612,.474,.402,1,21);
        disc(m.gold,x,2.029,0,.617,.031,.407,1,21);
        disc(m.glow,x,2.006,0,.526,.014,.331,1,20);
        box(m.ink,x,1.128,0,1.244,.018,.717);
        for (const s of both) {
          const u=x+.281*s;
          disc(m.bronze,u,1.254,0,.221,.224,.205,1.039);
          disc(m.piano,u,1.364,0,.224,.031,.211,1.098);
          ball(m.gold,u,1.408,0,.216,.049,.201,10);
          disc(m.wenge,u,1.476,0,.033,.061,.033,1.279,8);
          for(const side of both) box(m.wenge,u,1.299,side*.249,.113,.049,.093,.022);
        }
      }
    } else {
      for (let i=0;i<3;++i) {
        const x=1.615*(i-1);
        disc(m.walnut,x,1.161,0,.579,.075,.323);
        for (let j=0;j<6;j++) {
          const angle = pi*j/3;
          const u=x+.314*Math.cos(angle),v=.184*Math.sin(angle);
          if (i===1) croissant(u,1.199,v,.12*Math.sin(angle));
          else {
            ball(i?m.maple:m.bronze,u,1.253,v,.117,.054,.081,10,0,.067);
            for(const s of [-1,0,1]) ball(m.linen,u+.041*s,1.302-.004*Math.abs(s),v,.008,.004,.03,6,0,.09*s);
          }
        }
        for(const side of both) rod(m.gold,[x+.591*side,1.14,-.251],[x+.591*side,1.713,-.251],.018);
        k.pane(x,1.709,0,1.214,.664,true);
        box(m.gold,x,1.715,.332,1.223,.021,.023);
      }
      for (const x of [-3.333,3.333]) {
        box(m.mirror,x,1.483,0,.77,.709,.573,.027);
        box(m.ink,x,1.508,.292,.73,.592,.021);
        box(m.gold,x,1.683,.367,.48,.065,.175);
        for (const s of both) teaCup(x+.137*s,1.262,.397);
        box(m.shale,x,1.238,.409,.747,.053,.271);
      }
    }
    for(let i=0;i<8;++i) disc(m.satin,-3.873,1.137+i*.026,.278,.138,.029,.138,1.077,12);
    for (let i=0;i<5;++i) bottle(-3.466+.14*i,1.124,-.198,.227,m.tea);
  }

  function pantry() {
    box(m.wenge,0,2.124,0,5.806,4.24,.172);
    box(m.shale,0,.536,.382,5.688,1.055,.62);
    box(m.shell,0,1.094,.394,5.749,.061,.677);
    box(m.lacquer,0,2.641,.108,5.512,2.951,.079);
    for (const s of both) {
      box(m.walnut,2.012*s,2.648,.277,1.233,2.964,.417);
      box(m.bronze,2.322*s,2.358,.503,.016,1.177,.056);
      box(m.glow,1.252*s,2.533,.211,.031,2.719,.065);
      for (const y of [1.804,2.451,3.17]) {
        box(m.walnut,.603*s,y,.312,1.192,.031,.399);
        box(m.bronze,.604*s,y,.52,1.204,.031,.013);
      }
    }
    for(let i=0;i<7;i++) {
      const x=-1.006+i*.335;
      bottle(x,1.829,.325,.322+.07*Math.sin(i*4.3),i%2?m.tea:m.ruby);
      disc(m.satin,x,2.582,.304,.077,.213,.077,.696,10);
      disc(m.gold,x,2.697,.304,.066,.023,.066,1,10);
    }
    blooms(.677,1.128,.362,.175,27);
    for (let j=0;j<2;++j) for (let i=0;i<9;i++) disc(m.satin,-.616+.368*j,1.146+i*.026,.365,.147,.027,.147,1.061,12);
  }

  function innerTables() {
    for (const side of both) {
      place(10.156*side,0,-3.646,0,() => {
        box(m.walnut,0,2.157,0,9.764,4.304,.156);
        box(m.shell,0,1.006,.307,8.526,2.01,.513);
        box(m.glow,0,2.054,.565,8.511,.039,.088);
        for (let i=0;i<15;++i)
          box(m.bronze,-4.133+.591*i,2.983,.098,.045,2.734,.042);
        for (const x of [-2.98,0,2.98]) sofa(x,1.216,0,2.297,m.linen,[m.grey]);
      });
      for (const x of [7.094,10.149,13.131]) {
        pedestal(side*x,-1.123,.64,.749,m.wenge);
        for (const s of both) diningChair(side*x+.329*s,-.274,pi,m.grey);
        candles(side*x,.754,-1.123,.157);
        for(const s of both) seats.placeSetting(side*x,.751,-1.123+s*.421,s>0?0:pi,'breakfast');
      }
      for(const x of [7.243,12.138]) for(const z of [2.909,6.256]) {
        pedestal(side*x,z,.762,.761,m.shell);
        for (let i=0;i<4;++i) {
          const a=i*pi/2+.356;
          const u=Math.cos(a),v=Math.sin(a);
          diningChair(side*x+.963*u,z+.963*v,a+pi/2,m.grey);
          seats.placeSetting(side*x+.486*u,.762,z+.486*v,a-pi/2,'breakfast');
        }
        candles(side*x,.764,z,.21);
        spotlight(side*x,h,z,1.273);
      }
    }
    // Reception stand at the top of the stair, outside the clear landing.
    disc(m.jade,3.979,.567,.758,.433,1.122,.433,1.18,28);
    disc(m.jade,3.979,1.148,.758,.883,.057,.883,1,36);
    blooms(3.888,1.178,.682,.218,34);
    books(4.369,1.179,.739,2);
    candles(4.119,1.177,1.211,.178);
    box(m.lacquer,0,2.188,-3.789,7.88,4.165,.078);
    for(const x of [-1.873,1.873]) {
      box(m.bronze,x,1.578,-3.668,2.739,3.154,.081);
      for(const s of both) {
        box(m.walnut,x+.657*s,1.532,-3.589,1.292,3.064,.094);
        box(m.gold,x+.123*s,1.277,-3.514,.028,.581,.051);
      }
    }
  }
  place(0,5.1,0,0,() => {
    booths();
    place(8.473,0,9.849,0,() => counter(true));
    place(-8.473,0,9.849,0,() => counter(false));
    innerTables();
    place(15.34,0,9.251,pi/2,pantry);
    place(-15.34,0,9.251,-pi/2,pantry);
  });
}
