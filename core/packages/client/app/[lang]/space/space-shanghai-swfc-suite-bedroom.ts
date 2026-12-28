import * as THREE from 'three';
import { bedLinen } from './space-bund-regent-interiors-linen';
import { guestService } from './space-bund-regent-interiors-service';
import { furniture } from './space-bund-regent-interiors-furniture';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { plain, hotelTV, artwork, taskLamp } from './space-shanghai-swfc-suite-detail';

// The fluted wall stands back from the bedside controls. Its reverse holds
// the living-room television. The window return partly screens the tea vase.
function king(k: Studio) {
  const { m, place, box, turn, rod } = k;
  const { cushion } = furniture(k);
  // Long, solid ash battens cast distinct stripes on the darker backing.
  plain(k,m.piano,0,1.542,-.06,3.523,3.084,.084);
  for (let i = -23; i <= 23; ++i) {
    const x = .0746 * i;
    k.tone(.88 + .12 * Math.sin(7.1*i), () => {
      k.add(m.walnut,new THREE.BoxGeometry(.045,3.09,.058,1,9,1),x,1.552,.005);
    });
  }
  place(0,1.815,.039,0,() => artwork(k,.72,.782,'ink'));
  box(m.linen,0,.691,.134,2.118,1.032,.195,.079);
  box(m.wenge,0,.118,1.181,1.84,.23,1.971,.039);
  box(m.grey,0,.244,1.184,1.993,.213,2.022,.063);
  box(m.duvet,0,.487,1.182,1.99,.319,2.043,.071);
  box(m.silk,0,.631,1.189,1.99,.118,2.029,.048);
  bedLinen(k, m.silk);
  // Two taller sham pillows have curved pinched corners above the bolsters.
  for (const s of both) {
    place(.331*s, 1.038, .685, .032*s, () =>
      cushion(m.duvet,0,0,0,.682,.665,.235,-.19,-.037*s,18,m.silk));
    const u = 1.39*s;
    plain(k,m.wenge,u,.067,.346,.618,.132,.518);
    box(m.washed,u,.346,.354,.638,.468,.57,.009);
    box(m.satin,u,.589,.355,.644,.022,.579,.007);
    plain(k,m.wenge,u,.5,.645,.385,.159,.018);
    plain(k,m.wenge,u,.601,.514,.384,.006,.267);
    for (const i of both) {
      const p = u+i*.088;
      plain(k,m.silver,p,.502,.655,.155,.127,.009);
      for (let j=0; j<3; j++) {
        const y=.538-j*.035;
        plain(k,m.washed,p,y,.662,.114,.032,.005);
        plain(k,m.smoke,p,y,.665,.032,.005,.002);
      }
    }
    plain(k,m.washed,u,.837,.051,.224,.117,.031);
    for (const a of both) {
      plain(k,m.smoke,u+.051*a,.838,.068,.071,.064,.006);
      for (const i of both)
        plain(k,m.silver,u+.051*a+.013*i,.839,.072,.005,.017,.003);
    }
    if (s < 0) {
      // A narrow taper suspended from a fine cord, inside the window recess.
      rod(m.smoke,[u,3.099,.369],[u,1.536,.369],.006);
      turn(m.bronze,u,1.373,.369,[[.026,0],[.028,.014],[.012,.169],[.004,.182]],1,10);
      k.disc(m.wick,u,1.372,.369,.02,.005);
      place(u+.042,.6,.22,-.091,() => {
        turn(m.satin,0,0,0,[[.06,0],[.079,.021],[.095,.089],[.082,.172],[.046,.242],[.039,.257],
          [.032,.255],[.04,.236],[.048,.19]],1,18);
        k.strip(m.smoke,15,(t,up) => {
          const a=pi*(t-.5), y=.132+.082*Math.cos(3*t)+.004*(up ? 1 : 0);
          const r = .088-.032*Math.sin((y-.11)*9);
          return [r*Math.sin(a),y,.008+r*Math.cos(a)];
        });
      });
      place(u-.008,.601,.502,.126,() => {
        plain(k,m.cabernet,0,.016,0,.267,.031,.176);
        plain(k,m.silk,0,.014,.002,.26,.019,.179);
        plain(k,m.bronze,-.023,.033,-.017,.119,.002,.007);
      });
    } else {
      guestService(k).nightstand(u);
      plain(k,m.bronze,u,1.756,.104,.344,.759,.139);
      plain(k,m.glow,u,1.76,.192,.318,.724,.092);
      for (const a of both) {
        plain(k,m.bronze,u,1.755+.364*a,.199,.327,.016,.102);
        plain(k,m.walnut,u+.157*a,1.755,.234,.008,.723,.012);
      }
      plain(k,m.silk,u,1.378,.202,.263,.008,.083);
    }
  }
}

function writingTable(k: Studio) {
  const { m, place, rod, box, turn } = k;
  const { cushion } = furniture(k);
  // A dark lacquer writing table with the seat facing the ten-light window.
  plain(k,m.wenge,0,.722,0,2.735,.066,.825);
  plain(k,m.piano,0,.76,0,2.713,.015,.806);
  for (const s of both) {
    plain(k,m.piano,0,.682,.347*s,2.517,.086,.032);
    for (const t of both) {
      const x=1.262*s, z=.343*t;
      rod(m.wenge,[x,.016,z],[x,.689,z],.062,.062,false);
      plain(k,m.bronze,x,.016,z,.065,.032,.065);
    }
  }
  taskLamp(k,-1.052,.7675,.117,1);
  // Japanese iris and two long leaves in a porcelain brush pot.
  place(1.073,.7675,-.152,0,() => {
    turn(m.satin,0,0,0,[[.046,0],[.071,.009],[.075,.091],[.057,.107],[.049,.107],[.051,.037]],1,14);
    for (let i = 0; i < 3; ++i) {
      const x = .059*Math.cos(i*2.39), z=.042*Math.sin(i*2.39), y=.319+.051*Math.cos(i*2.87);
      rod(m.leaf,[0,.025,0],[x,y,z],.004);
      k.ball(m.leaf,-x,.176,-z,.015,.105,.008,7,.21*Math.sin(i),4*x);
      place(x,y,z,2.89*i,() => {
        for (let j=0; j<5; ++j) place(0,0,0,j*2*pi/5,() => {
          k.ball(j%3?m.petal:m.silk,.024,.008,0,.031,.013,.017,6,0,.357);
        });
        k.ball(m.ochre,0,.019,0,.014,.014,.014,6);
      });
    }
  });
  place(.066,.7675,.011,-.037,() => {
    plain(k,m.walnut,0,.008,0,.651,.016,.437);
    plain(k,m.silk,0,.017,0,.365,.003,.283);
    for (let i=0; i<5; ++i)
      plain(k,m.grey,-.027,.019,-.087+i*.013,.227+.035*Math.cos(7*i),.001,.003);
    rod(m.piano,[.247,.024,-.047],[.209,.024,.116],.012);
    rod(m.bronze,[.247,.024,-.047],[.244,.024,-.036],.013);
  });
  place(.723,.7675,.167,.049,() => {
    plain(k,m.cabernet,0,.011,0,.298,.022,.243);
    plain(k,m.silk,0,.011,.004,.294,.015,.243);
    plain(k,m.bronze,0,.023,-.063,.117,.002,.009);
  });
  place(-.15,0,.747,pi,() => {
    for (const i of both) for (const j of both) {
      rod(m.wenge,[i*.272,.009,j*.248],[i*.211,.426,j*.191],.037,.037,false);
    }
    cushion(m.grey,0,.449,0,.641,.156,.559,.025,0,14);
    turn(m.grey,0,.417,0,[[.273,0],[.297,.241],[.321,.344],[.323,.385],[.314,.407],
      [.294,.417],[.256,.403],[.246,.377],[.209,.078],[.211,.041]],.894,24,pi*1.153,.4235*pi);
    for (const s of both) box(m.grey,.273*s,.635,.066,.086,.394,.061,.029,-.064,.067*s);
  });
}

export function suiteBedroom(k: Studio) {
  const { m, place, box } = k;
  place(5.807,0,2.712,pi/2,() => king(k));
  place(1.641,0,4.69,0,() => writingTable(k));
  place(1.97,1.882,6.077,pi,() => artwork(k,1.813,1.412,'river'));
  // Low equipment chest opposite the bed. Pale drawers are recessed
  // between narrow bronze shadow gaps and a floating dark plinth.
  place(.147,0,2.322,-pi/2,() => {
    plain(k,m.wenge,0,.064,.269,2.172,.123,.429);
    plain(k,m.walnut,0,.332,.277,2.244,.429,.49);
    for (let i=-1; i<=1; ++i) for (let j=0; j<2; ++j) {
      const x=.739*i, y=.232+.206*j;
      plain(k,m.washed,x,y,.539,.73,.198,.032);
      plain(k,m.bronze,x,y+.039,.563,.229,.011,.021);
    }
    box(m.washed,0,.57,.286,2.269,.053,.552,.013);
    hotelTV(k,0,.5965,.252,0);
    const { books } = furniture(k);
    books(-.841,.597,.315,2);
    k.turn(m.satin,.879,.597,.317,[[.061,0],[.087,.02],[.091,.109],[.033,.178],
      [.021,.25],[.017,.25],[.019,.2]],1,15);
    for (let i=0;i<3;++i) {
      const x=.875+.138*Math.cos(i*2.36), y=1.066+.121*Math.cos(i*3.75);
      k.rod(m.leaf,[.88,.817,.318],[x,y,.353],.004);
      k.ball(m.leaf,x,y,.35,.021,.083,.009,6,-.19,-.4*Math.cos(i*3.1));
    }
  });
}
