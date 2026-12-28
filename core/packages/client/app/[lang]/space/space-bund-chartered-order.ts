import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { both, series, tau, type Bay, type Chartered, type Elevation } from './space-bund-chartered-kit';

function ionic(c: Chartered, u: number) {
  const { front: f, m } = c;
  const base = 5.299;
  // The two free-standing, very slightly tapered shafts have plain drums.
  // The bright spiral is a raised bead, not a silhouette on the stone.
  const lathe = (pairs: Point[], mat: THREE.Material) =>
    f.add(new THREE.LatheGeometry(pairs.map(p=>new THREE.Vector2(...p)),28),mat,u,base,-.119);
  f.box(u,base+.165,-.127,1.741,.33,1.665,m.course);
  lathe([[.76,.298],[.852,.332],[.889,.402],[.858,.453],[.747,.471],[.735,.547],
    [.81,.609],[.803,.672],[.722,.692],[.704,.754]],m.relief);
  lathe([[.71,.715],[.683,.913],[.667,4.33],[.633,8.989],[.597,11.06],[.63,11.116]],m.order);
  for (const h of [1.765,3.48,5.192,6.912,8.626,10.343]) {
    const r = .69-.0079*h;
    lathe([[r+.005,h-.013],[r+.003,h+.001],[r+.006,h+.021]],m.granite);
  }
  lathe([[.626,11.028],[.679,11.122],[.732,11.144],[.739,11.228],[.683,11.271],[.755,11.353],
    [.841,11.412],[.851,11.512],[.815,11.598],[.794,11.658]],m.relief);
  f.box(u,16.962,-.119,1.809,.255,1.715,m.course);
  f.box(u,17.091,-.119,1.951,.117,1.805,m.relief);
  for (const i of series(18)) {
    const a = (i+.5)*tau/18;
    f.add(new THREE.SphereGeometry(.078,6,4).scale(1,1.37,1),m.relief,u+.765*Math.cos(a),16.705,-.119+.765*Math.sin(a));
  }
  for (const s of both) {
    const x = u+s*.629;
    for (const z of [-1.012,.839]) {
      f.disc(x,16.834,z-.085,.292,.304,m.course,22);
      f.disc(x,16.834,z+.066,.244,.033,m.under,21);
      f.disc(x,16.834,z+.116,.06,.094,m.relief);
      const spiral = series(34).map(i => {
        const a = Math.PI*.58-i*.327, r=.263-i*.00666;
        return new THREE.Vector3(x+s*r*Math.cos(a),16.834+r*Math.sin(a),z+.095);
      });
      f.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral),34,.029,5),m.relief,0,0,0);
    }
  }
}

function metalwork(c: Chartered, u: number) {
  const { m, front: f } = c;
  // Three bronze spandrels above the banking hall, each with a pair of
  // opposed palmettes and the remains of the painted, panelled border.
  f.box(u,11.191,-1.584,4.744,12.79,.306,m.black);
  for (const [lo,hi] of [[5.232,6.863],[7.639,12.043],[14.493,17.071]]) {
    const h = hi-lo, y = (lo+hi)/2;
    for (const j of [-1,0,1]) {
      const x = u+j*1.068;
      f.sash(x,y,-1.176,1.044,h,j===1 && u===0 ? m.amber : m.blue,2,h>3 ? [.116,.697,.766,.93] : [.8],.055);
      f.moulding(x,y,-1.083,1.007,h-.093,.053,m.iron,.035);
    }
    for (const s of both) {
      f.box(u+s*1.656,y,-1.279,.107,h,.526,m.iron);
      f.box(u+s*1.696,y,-1.018,.04,h,.036,m.bronze);
    }
  }
  for (const y of [6.973,7.486,12.212,14.302]) {
    f.box(u,y,-1.222,3.382,.186,.594,m.iron);
    f.box(u,y+.094,-.927,3.407,.037,.092,m.black);
  }
  f.box(u,13.253,-1.339,3.38,1.953,.463,m.iron);
  f.moulding(u,13.34,-1.05,2.826,.731,.122,m.black,.115);
  f.moulding(u,13.34,-.98,2.75,.662,.071,m.bronze,.026);
  for (const s of both) {
    f.disc(u+s*.846,13.345,-1.048,.213,.179,m.black);
    for (let i=0; i<5; i++) {
      const a = (i-2)*.409;
      const tip = u+s*(.53+.691*Math.cos(a));
      f.prism([[u+s*.346,13.33],[tip,13.4+.264*Math.sin(a)],
        [tip+s*.046,13.304+.286*Math.sin(a)]],-1.03,.085,m.bronze);
    }
  }
}

function rails(f: Elevation, c: Chartered, u: number, y: number, d: number, w: number, count: number, balcony: boolean) {
  const { m } = c;
  for (const h of [.084,.22,.906]) f.box(u,y+h,d,w,.039,.068,m.black);
  f.box(u,y+.966,d,w+.075,.057,.092,m.iron);
  for (let i=0;i<=count;i++) {
    const x=u+(i/count-.5)*w;
    const post=i===0||i===count||i===count/2;
    const r=post?.061:.028;
    f.box(x,y+.521,d,r,1.058,r,m.black);
    if (post) {
      f.box(x,y+.984,d,.115,.157,.098,m.bronze);
      f.add(new THREE.OctahedronGeometry(.084),m.iron,x,y+1.121,d);
    } else if (balcony) {
      f.disc(x,y+.503,d,.054,.052,m.bronze,6);
    }
    if (balcony && i%2===0 && i<count) {
      const q=x+w/count;
      for (const s of both) {
        f.line([q,y+.259],[q+s*w/count,y+.561],d+.039,.022,.036,m.iron);
        f.line([q,y+.851],[q+s*w/count,y+.561],d+.039,.022,.036,m.iron);
      }
    }
  }
}

function wings(c: Chartered, u: number) {
  const { m, front: f } = c;
  f.sash(u,6.289,-.306,1.701,1.996,m.silk,2,[.251,.767]);
  f.sash(u,10.001,-.346,1.681,4.303,m.amber,2,[.39,.719,.952]);
  f.sash(u,15.651,-.282,1.61,2.736,m.blue,2,[.58,.713]);
  f.moulding(u,15.634,.002,1.652,2.78,.125,m.under,.053);
  f.box(u,14.174,.061,2.002,.113,.29,m.course);
  for (const s of both) {
    for (const x of [-.481,0,.481]) {
      const mx = u+x, a = 10.987;
      f.line([mx-.23,a+.21*s],[mx+.23,a-.21*s],-.198,.029,.024,m.iron);
      f.line([mx-.23,a+.653+.21*s],[mx+.23,a+.653-.21*s],-.198,.029,.024,m.iron);
    }
    const x=u+s*1.194;
    f.box(x,10.041,.079,.323,4.899,.287,m.course);
    f.box(x,10.211,.234,.163,3.763,.034,m.granite);
    f.disc(x,11.675,.285,.096,.123,m.relief);
    f.box(x,12.411,.17,.408,.244,.322,m.relief);
    f.box(x,6.994,.24,.394,.681,.612,m.course);
    f.prism([[x-.153,7.128],[x+.153,7.128],[x+.113,6.381],[x-.113,6.381]],.153,.318,m.relief);
    f.box(x,7.184,.383,.486,.129,.752,m.relief);
    f.box(x,6.391,.324,.325,.124,.339,m.under);
    f.box(u+s*1.364,13.365,.177,.258,.236,.342,m.relief);
    // Balcony returns run back to the stone, not through the window.
    for (const h of [7.859,8.572]) f.box(u+s*1.473,h,.853,.05,.061,1.338,m.iron);
  }
  f.box(u,7.34,.713,3.274,.248,1.673,m.course);
  f.box(u,7.53,.713,3.381,.137,1.777,m.relief);
  f.box(u,7.651,.719,3.281,.092,1.726,m.under);
  rails(f,c,u,7.682,1.52,2.951,16,true);
  f.moulding(u,10.026,.084,1.771,4.553,.258,m.relief,.133);
  f.box(u,12.424,.161,2.822,.252,.455,m.course);
  f.box(u,12.681,.201,3.033,.242,.582,m.under);
  f.box(u,12.826,.221,3.311,.122,.692,m.relief);
  f.prism([[u-1.68,12.919],[u+1.68,12.919],[u,13.479]],-.053,.483,m.course);
  for(const s of both) {
    f.line([u,13.567],[u+s*1.86,12.98],.315,.168,.637,m.relief);
    f.line([u,13.411],[u+s*1.41,12.945],.449,.053,.084,m.under);
  }
  f.disc(u,13.644,.329,.16,.353,m.relief);
}

export function charteredOrder(c: Chartered) {
  const { front: f, m } = c;
  const wall: Bay[] = [[0,13.754,5.246,17.358]];
  for (const sign of both) {
    const u = sign*11.347;
    wall.push([u,1.65,5.276,7.369],[u,1.65,7.723,12.165],[u,1.603,14.238,17.023]);
    wings(c,u);
    f.box(sign*7.986,11.28,.027,2.212,12.021,.265,m.granite);
    f.moulding(sign*7.986,11.09,.158,1.909,11.119,.077,m.course,.058);
    f.box(sign*7.986,17.223,.111,2.44,.108,.492,m.relief);
    f.box(sign*7.986,16.98,.091,2.274,.324,.344,m.course);
    f.box(sign*6.872,11.33,-.789,.164,12.19,1.694,m.under);
    for (const y of [17.511,17.83]) f.box(sign*7.986,y,.081,2.398,.146,.431,m.course);
  }
  f.course(-14.998,14.998,5.274,18.589,0,.527,wall,m.stone);
  f.box(0,17.978,-.377,13.933,1.434,2.317,m.granite);
  f.box(0,17.308,-.435,14.102,.213,2.52,m.relief);
  for (const x of [-5.016,0,5.016]) metalwork(c,x);
  for (const s of both) {
    ionic(c,s*2.516);
    f.box(s*2.516,11.271,-1.254,1.637,12.293,.486,m.iron);
    rails(f,c,s*5.078,5.314,.026,3.398,17,false);
    f.disc(s*2.516,17.858,.819,.244,.07,m.course,20);
    f.disc(s*2.516,17.858,.868,.173,.039,m.granite,18);
  }
}

export function charteredAttic(c: Chartered) {
  const { m, front: f } = c;
  const openings: Bay[] = [];
  for (const s of both) {
    const u = s*11.347;
    openings.push([u,1.892,19.15,21.971]);
    f.sash(u,20.563,-.311,1.909,2.844,m.glass,4,[.236,.488,.738,.864],.047);
    f.moulding(u,20.553,.035,1.928,2.866,.177,m.course,.099);
    const plaque=s*7.997;
    f.moulding(plaque,20.58,.083,1.685,2.353,.133,m.course,.11);
    f.box(plaque,20.551,.013,1.692,2.361,.17,m.granite);
    f.box(plaque,19.941,.132,1.481,.124,.253,m.relief);
    for (let k=-4;k<=4;k++) {
      const a=k*.317;
      f.line([plaque,20.02],[plaque+.699*Math.sin(a),20.147+.988*Math.cos(a)],.143,.065,.113,m.course);
    }
    f.disc(plaque,20.162,.211,.221,.172,m.relief);
    f.box(plaque,22.09,.143,1.98,.139,.47,m.relief);
  }
  for (const u of [-4.96,0,4.96]) {
    openings.push([u,3.758,19.083,21.838]);
    f.sash(u,20.436,-.494,3.762,2.744,m.glass,8,[.217,.426,.593,.849],.046);
    for (const s of both) {
      const x=u+s*1.154;
      f.box(x,20.441,-.108,.473,2.609,.542,m.course);
      f.box(x,21.753,-.079,.671,.187,.777,m.relief);
      f.box(x,19.183,-.105,.55,.178,.687,m.relief);
    }
  }
  for (const s of both) {
    const x=s*2.478;
    f.box(x,20.572,.075,.751,2.986,.228,m.course);
    f.moulding(x,20.447,.195,.467,2.352,.087,m.relief,.048);
    for (let k=0;k<3;k++) f.box(x,21.764+k*.132,.194,.61+.089*k,.101,.095+k*.196,m.relief);
  }
  f.course(-14.998,14.998,18.556,23.526,-.037,.591,openings,m.stone);
  for (const [y,count,w] of [[18.806,76,30.09],[22.779,81,30.545]]) {
    for (const i of series(count)) {
      f.box(((i+.5)/count-.5)*w,y,.114,.188,.163,.443,m.course);
    }
  }
  f.box(0,22.453,.004,18.228,.342,.415,m.course);
  f.box(0,22.612,.102,18.363,.088,.533,m.relief);
  rails(f,c,0,23.521,.016,14.167,40,true);
}
