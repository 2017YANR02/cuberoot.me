import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { bar, ceiling, downlight, patch, reedLamp } from './space-shanghai-jhotel-sky-detail';

// Each pod has a continuous fractured relief. Neighbouring triangles
// meet on one set of points around the radiused sides, so the ice does
// not float in front of a separate cabinet or leave open mitres.
function facetedGlass(k: Studio, width: number) {
  const { m } = k;
  const corners: Vec3[] = [];
  const side = width/2-.008;
  const curve = .107;
  for (let j=0; j<6; j++) corners.push([-side,0,-.365+j*.66/6]);
  for (let j=0; j<4; j++) {
    const a=j*pi/8;
    corners.push([-side+curve*(1-Math.cos(a)),0,.295+curve*Math.sin(a)]);
  }
  for (let j=0; j<15; j++) corners.push([(side-curve)*(2*j/15-1),0,.402]);
  for (let j=0; j<4; j++) {
    const a=j*pi/8;
    corners.push([side-curve*(1-Math.sin(a)),0,.295+curve*Math.cos(a)]);
  }
  for (let j=0; j<=6; j++) corners.push([side,0,.295-j*.66/6]);
  const noise = (i: number, j: number) => .5+.5*Math.sin(23.147*i+71.513*j+Math.sin(i*j));
  const rows = Array.from({length: 8}, (_,j) => corners.map(([x,,z],i): Vec3 => {
    const top = j/7;
    const edge = !i || i===corners.length-1;
    const h = .119 + .824*top + (j===0 || j===7 ? 0 : .091*(noise(i,j)-.5));
    const factor = j===0 || j===7 || edge ? 0 : 1;
    const toward = corners[Math.min(i+1,corners.length-1)];
    const jitter = factor*(noise(j,i+7)-.5)*.825;
    const cut = factor*(noise(i+3,j)-.48);
    return [x*(.976+.024*top)+jitter*(toward[0]-x)+x*cut*.036,h,
      z*(.943+.057*top)+jitter*(toward[2]-z)+cut*.094];
  }));
  const solids=[m.tea,m.olive,m.olive,m.silver,m.olive,m.jade,m.olive,m.tea,m.crystal];
  const groups = new Map<THREE.Material,number[]>();
  for (let j=1; j<rows.length; j++) for (let i=1; i<corners.length; i++) {
    const a=rows[j-1][i-1], b=rows[j-1][i], c=rows[j][i-1], d=rows[j][i];
    const pair = noise(i,j)>.5 ? [[a,b,c],[b,d,c]] : [[a,b,d],[d,c,a]];
    for (const [t,points] of pair.entries()) {
      const surface = solids[(j+23*i+t*7+Math.floor(11*noise(i+3,t+j)))%solids.length];
      const triangles = groups.get(surface) ?? [];
      triangles.push(...points.flat());
      groups.set(surface,triangles);
    }
  }
  for (const [material,positions] of groups) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
    g.computeVertexNormals();
    k.add(material,g);
  }
}

function glassDesk(k: Studio, x: number, z: number, heading: number, middle: boolean) {
  const { m, box, disc } = k;
  k.place(x,0,z,heading,() => {
    const w = 1.583;
    box(m.silver, 0, .06, 0, w-.145, .118, .672, .049);
    bar(k, m.glow, 0, .116, 0, w-.101, .039, .708);
    box(m.tea, 0, .543, 0, w-.096, .815, .663, .057);
    facetedGlass(k,w);
    box(m.silver, 0, .948, .017, w-.02, .029, .826, .011);
    box(m.jade, 0, .984, .016, w, .051, .856, .022);
    box(m.washed, -.117, 1.018, -.085, .45, .018, .225, .008);
    box(m.jade, -.117, 1.092, -.069, .068, .142, .045, .013, -.18);
    box(m.jade, -.117, 1.198, -.073, .443, .253, .029, .011, -.18);
    box(m.smoke, -.117, 1.199, -.09, .416, .235, .008, 0, -.18);
    bar(k, m.smoke, -.124, 1.023, -.304, .37, .021, .109);
    for (let j=-2; j<=2; j++) bar(k,m.silver,-.124,1.035,-.304+j*.018,.33,.002,.004);
    if (!middle) {
      box(m.smoke, .435, 1.057, .055, .201, .083, .196, .02, .21);
      box(m.piano, .407, 1.097, .06, .069, .059, .212, .022, .15);
      bar(k,m.tea,.489,1.102,.003,.072,.006,.032);
      for (const side of both) disc(m.piano, .408, 1.104-side*.013, .063+side*.083, .046, .061);
    } else {
      disc(m.gold,.415,1.028,.172,.079,.035);
      k.ball(m.silver,.415,1.062,.172,.067,.045,.067,9);
      disc(m.smoke,.415,1.117,.172,.014,.024);
    }
  });
}

// Freestanding wire figures. Bare ribs sweep continuously from the waist
// into the skirts. The suspended silhouettes are fixed to the reveal.
function dancer(k: Studio, x: number, z: number, heading: number, reverse: number, hung = false) {
  const { m, strip, tube, ball, disc } = k;
  k.place(x,hung ? 1.364 : 0,z,heading,() => {
    const s=reverse;
    const point = (a: number, f: number): Vec3 => {
      const r = .077 + .392*(1-f**1.72) + .026*Math.sin(a*4+f*8)*(1-f);
      return [r*Math.cos(a)-s*.226*(1-f)**2, .086+f*1.062+.066*(1-f)*Math.cos(a+.31), .838*r*Math.sin(a)];
    };
    for (let j=0; j<28; j++) {
      const t=j*pi/14;
      strip(m.smoke, 6, (f,hi) => point(t+f*1.231+(hi?.032:0),f));
      strip(m.bronze, 6, (f,hi) => point(t-f*1.267-(hi?.027:0),f));
    }
    for (let j=0; j<10; j++) strip(m.smoke, 22, (u,hi) => point(-u*pi*2,j*.108+(hi?.009:0)));
    const leg = (p: Vec3[]) => tube(m.smoke,p,.022,6);
    leg([[-.064,.018,.07], [-.021,.168,.054], [.029,.58,.023], [-.031,1.136,.02]]);
    leg([[.309*s,.072,-.163],[.213*s,.266,-.061],[.093*s,.481,-.042],[.011,1.145,-.014]]);
    if (!hung) {
      disc(m.smoke,-.066,.014,.073,.066,.023,.043,1,10);
      for (const a of [-.6,1.46,3.43]) {
        const [u,v,w] = point(a,0);
        k.rod(m.bronze,[u-.012,.008,w],[u,v,w],.014,.015,false);
      }
    } else {
      for (const d of both) {
        const x = .071*s+.119*d;
        k.rod(m.silver,[x,1.437,.007],[x+d*.079,ceiling-1.364,.007],.006,.006,false);
      }
    }
    ball(m.smoke, .038*s,1.291,0,.112,.191,.068,8,0,-s*.215);
    for (const d of both) {
      k.rod(m.smoke,[.071*s,1.439,0],[.151*d+.066*s,1.437,.007],.041);
    }
    k.rod(m.bronze,[.067*s,1.419,0],[.048*s,1.568,.026],.052);
    ball(m.smoke,.033*s,1.61,.033,.074,.096,.079,9,0,.25*s);
    ball(m.bronze,.059*s,1.684,-.016,.052,.046,.051,7);
    const arm = (path: Vec3[]) => {
      tube(m.smoke,path,.018,8);
      const [u,v,w]=path[path.length-1];
      ball(m.bronze,u,v,w,.021,.045,.015,6,0,s*.441);
    };
    arm([[.183*s,1.439,0],[.359*s,1.548,.052],[.422*s,1.746,.074],[.336*s,1.916,.094],[.197*s,1.984,.131]]);
    if (s>0) arm([[-.092,1.428,.008],[-.211,1.6,-.041],[-.191,1.822,.014],[.01,1.937,.063]]);
    else arm([[.101,1.438,.004],[.242,1.426,.046],[.42,1.496,.062],[.555,1.484,.14]]);
  });
}

export function reception(k: Studio) {
  const { m, place } = k;
  place(5.641,0,6.771,-1.353,() => {
    for (let i=-1; i<=1; i++) glassDesk(k,i*1.611, i===0 ? .105 : .008, i*.008, i===0);
  });
  reedLamp(k,4.944,9.462, -1.31);
  reedLamp(k,5.778,4.029,-1.31);
  dancer(k,4.663,2.482,-1.19,1);
  dancer(k,6.827,10.595,-1.837,-1);
  dancer(k,2.038,7.375,-1.104,1,true);
  dancer(k,1.342,6.165,-1.42,-1,true);
  // Low marble credenza and book-matched panels to the side of the desk.
  place(7.31,0,11.567,pi,() => {
    bar(k,m.mirror,0,.391,0,3.876,.764,.401);
    bar(k,m.shell,0,.819,0,3.946,.083,.455,.5);
    for (let n=0; n<4; n++) {
      const x = (n-1.5)*.955;
      bar(k,m.shell,x,.435,.213,.924,.655,.033,.345);
      bar(k,m.bronze,x,2.49,-.151,.952,2.843,.068);
      bar(k,m.shell,x,2.484,-.106,.914,2.794,.048,.475);
    }
  });
}

// Five enamel figures share a shallow plinth at the end of the glass gallery.
function chromaticGroup(k: Studio) {
  const { m, place, tube, ball, disc } = k;
  place(17.704,0,7.765,pi/2,() => {
    disc(m.silver,0,.034,0,.928,.069,.382,1.01,28);
    // Cross the bowed ochre and turquoise poses behind the upright
    // figures. Each section of the torso is normal to its own spine.
    const poses: Vec3[][] = [
      [[-.667,.621,.057],[-.619,.721,.111],[-.548,.861,.098],[-.425,.961,.106],[-.286,1.034,.091],[-.212,1.031,.042]],
      [[-.268,.632,.061],[-.241,.736,.113],[-.244,.896,.101],[-.217,1.128,.098],[-.331,1.396,.122],[-.456,1.464,.052]],
      [[-.045,.616,.062],[-.081,.727,.115],[-.051,.908,.092],[-.019,1.193,.108],[-.109,1.416,.118],[-.172,1.514,.044]],
      [[.193,.632,.064],[.148,.719,.111],[.092,.853,.09],[.105,1.062,.117],[.263,1.233,.113],[.309,1.169,.049]],
      [[.646,.621,.057],[.679,.739,.117],[.694,.887,.091],[.614,1.174,.107],[.491,1.367,.115],[.405,1.482,.044]],
    ];
    for (const [i,paint] of [m.gold,m.leaf,m.river,m.tea,m.garnet].entries()) {
      const spine = poses[i], base = [-.728,-.361,-.025,.262,.579][i];
      const z = [-.156,.107,-.036,-.166,.096][i];
      place(0,.071,z,0,() => {
        for (const d of both) {
          const foot = base + d*.083;
          tube(paint,[[foot,.02,.037], [spine[0][0]+d*.079,.351,.01],
            [spine[1][0]+d*.061,.723,0]],.043,5);
          ball(paint,foot,.025,.044,.064,.029,.094,7);
        }
        const angle = (n: number) => {
          const prev = spine[Math.max(0,n-1)], next = spine[Math.min(spine.length-1,n+1)];
          return Math.atan2(next[0]-prev[0],next[1]-prev[1]);
        };
        patch(k,paint,12,spine.length-1,(j,n) => {
          const [u,y,r] = spine[n], a = pi*j/6, t = angle(n);
          return [u+r*Math.cos(a)*Math.cos(t),y-r*Math.cos(a)*Math.sin(t),-.85*r*Math.sin(a)];
        });
        const tip = spine.length-1, [u,y] = spine[tip], t = angle(tip);
        ball(paint,u+.077*Math.sin(t),y+.077*Math.cos(t),0,.078,.108,.082,9,0,-t);
      });
    }
  });
}

export function bridge(k: Studio) {
  const { m, place } = k;
  // Recessed lift doors alternate with fluted, laminated light boxes.
  for (const s of both) {
    place(14.965,0,7.765+s*1.522,s===1 ? pi : 0, () => {
      for (let i=0; i<5; i++) {
        const x = 1.37*(i-2);
        const door = i%2===1;
        bar(k, m.mirror, x,2.071,0, 1.366,4.155,.114,.7);
        if (door) {
          for (const d of both) {
            bar(k,m.silver,x+.311*d,1.575,.061,.612,3.133,.036,.674);
            bar(k,m.mirror,x+.611*d,1.582,.086,.048,3.161,.065);
            bar(k,m.bronze,x+.518*d,1.58,.081,.008,3.09,.014);
          }
          bar(k,m.smoke,x,3.235,.077,.373,.122,.019);
          for (const d of both) {
            k.rod(m.glow,[x,3.262,.091],[x+.04*d,3.214,.091],.009,.008,false);
          }
          bar(k,m.mirror,x,3.629,.074,1.179,.528,.036);
        } else {
          for (const y of [1.008,3.028]) {
            bar(k,m.frost,x,y,.06,1.264,1.944,.048,.575);
            bar(k,m.glass,x,y,.092,1.277,1.975,.013);
            for (const side of both) bar(k,m.glow,x+.61*side,y,.098,.019,1.927,.015);
          }
          bar(k,m.silver,x,2.024,.136,1.314,.038,.067);
          bar(k,m.bronze,x,1.118,.111,.12,.312,.032);
          for (const y of [1.063,1.175]) k.add(m.glow,new THREE.CylinderGeometry(.02,.02,.014,9).rotateX(pi/2),x,y,.134);
        }
        bar(k,m.mirror,x,.085,.107,1.376,.166,.075);
        bar(k,m.gold,x,4.078,.084,1.366,.048,.071);
        bar(k,m.washed,x,4.115,.38,1.369,.066,.563);
      }
    });
    bar(k,m.bronze,14.988,.003,7.765+s*1.164,6.972,.006,.021);
    bar(k,m.silver,14.988,.003,7.765+s*1.109,6.972,.006,.016);
    bar(k,m.glow,14.986,4.086,7.765+s*.843,6.977,.037,.042);
  }
  for (let n=0;n<7;n++) {
    const x=12.012+n*.998;
    bar(k,m.silver,x,4.128,7.765,.987,.081,1.634,.47);
    for (const d of both) bar(k,m.mirror,x+d*.48,4.088,7.765,.011,.01,1.634);
    if (n%2===0) downlight(k,x,7.765,4.087);
  }
  for (const s of both) {
    bar(k,m.glow,18.429,2.078,7.765+s*.681,.093,4.126,1.328,.552);
    bar(k,m.glow,18.373,2.044,7.765+s*1.31,.03,4.028,.039);
    bar(k,m.silver,18.356,2.07,7.765+s*.016,.067,4.153,.031);
  }
  bar(k,m.mirror,18.354,2.339,7.765,.077,.045,2.73);
  chromaticGroup(k);
}
