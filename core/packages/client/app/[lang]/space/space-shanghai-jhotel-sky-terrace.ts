import { between, type Plan, type Point } from './space-shanghai-block';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import { bar, pavilionCentre, terrace } from './space-shanghai-jhotel-sky-detail';
import { jhotelSkyWindow } from './space-shanghai-jhotel-sky-plan';

function trimToLevel(arc: Plan, z: number) {
  const i = arc.findIndex(p => p[1] < z);
  const a = arc[i-1], b = arc[i];
  return between(a, b, (z-a[1])/(b[1]-a[1]));
}

// The original transoms and original outer posts are retained. End glazing
// returns from the reveal of B to the inside face of A at both ends.
function deck(k: Studio, line: Plan, wall: Plan) {
  const { m, span } = k;
  const low = line[jhotelSkyWindow.terraceStart-jhotelSkyWindow.start];
  const high = line[line.length-1];
  const west = wall.slice(105,125);
  const front = [trimToLevel(west, low[1]), ...west.filter(([,z]) => z < low[1] && z > high[1]), trimToLevel(west, high[1])];
  const left: Point = [1.48,low[1]], right: Point = [2.701,high[1]];
  const edge: Plan = [right, [1.554,-6.18], [1.48,-3.147], left];
  const y = terrace;
  const deckPlan = [...front,...edge];
  for (const [i,a] of deckPlan.entries()) {
    const b = deckPlan[(i+1)%deckPlan.length];
    k.strip(m.shell,1,(t,down) => {
      const [x,z] = t ? b : a;
      return [x,down ? -.09 : y,z];
    });
  }
  k.deck(m.shell,deckPlan,y,true,.517);
  for (let i = 1; i < front.length; i++) {
    const a = front[i-1], b = front[i];
    span(a,b,w => {
      bar(k, m.shell, 0, y+.168, -.222, w+.026, .337, .487);
      bar(k, m.shell, 0, y+.351, -.218, w+.021, .049, .574);
      bar(k, m.mirror, 0, y+.314, .017, w+.001, .026, .051);
    });
  }
  for (const [a,b] of [[front[0], left], [front[front.length-1],right]]) {
    span(a,b,w => {
      k.pane(0, (4.171+y)/2, 0, w, 4.171-y);
      bar(k, m.silver, 0, y+.02, 0, w, .046, .06);
      bar(k, m.mirror, 0, 4.17, 0, w, .08, .102);
      for (const s of both) bar(k, m.mirror, s*(w/2-.023), (4.19+y)/2, 0, .067, 4.19-y, .073);
    });
  }
  // Solid shoes close each end of the glass balustrade.
  for (const [x,z] of [[1.48,1.861],[1.48,3.883],...edge.slice(0,3)]) {
    bar(k,m.mirror,x,y+.533,z,.036,1.071,.036);
  }
  // Four 145 mm rises, 350 mm going. The upper landing is part of the terrace.
  for (let i=0; i<3; i++) {
    const x = 2.355-i*.35, h = (i+1)*y/4;
    bar(k, m.shell, x, h/2-.033, .876, .35, h+.006, 1.944);
    bar(k, m.shell, x+.014, h-.017, .876, .378, .034, 1.95);
    bar(k, m.glow, x+.179, h-.045, .876, .031, .014, 1.932);
    bar(k, m.gold, x+.168, h+.001, .876, .013, .004, 1.932);
  }
  bar(k, m.glow, 1.492, y-.039, .876, .024, .018, 1.942);
  bar(k, m.gold, 1.476, y+.003, .876, .019, .006, 1.949);
  for (let i=0; i<2; i++) {
    span(edge[i],edge[i+1], w => {
      k.pane(0, y+.535, 0, w, 1.02);
      bar(k, m.gold, 0, y+1.055, 0, w+.007, .039, .051);
      bar(k, m.mirror, 0, y+.027, 0, w+.007, .066, .044);
    });
  }
  span([1.48,1.85],left,w => {
    k.pane(0, y+.545, 0, w, 1.05);
    bar(k, m.gold, 0, y+1.06, 0, w, .047, .063);
    bar(k, m.mirror, 0, y+.034, 0, w, .075, .044);
  });
}

// Woven bronze piers. Flat ribbons carry the fine cross wires, with solid
// corner rods and joint bands around the square cages.
function lattice(k: Studio) {
  const { m, strip } = k;
  bar(k, m.shell, 0, .057, 0, .348, .138, .348);
  bar(k, m.mirror, 0, .127, 0, .322, .018, .322);
  bar(k, m.gold, 0, 3.49, 0, .321, .09, .321);
  for (let i=0; i<4; i++) k.place(0,0,0,i*pi/2,() => {
    bar(k, m.gold, -.142, 1.79, .142, .011, 3.334, .011);
    for (let n=-3; n<=3; n++) {
      const x = n*.0355;
      strip(m.gold, 1, (u, high) => [x+.004*(u-.5), high ? 3.45 : .134, .142]);
    }
    for (let n=0; n<62; n++) {
      const y = .151+n*.0537;
      strip(n%3 ? m.mirror : m.gold, 1, (u,high) => [(u-.5)*.284, y+(high?.0035:0), .141]);
    }
    for (const y of [.32, 1.014, 1.071, 2.14, 2.2, 3.25]) {
      bar(k, m.gold, 0, y, .144, .288, .011, .012);
    }
  });
}

function rotunda(k: Studio) {
  const { m, disc, slab, rod } = k;
  const [x,z] = pavilionCentre;
  k.place(x,terrace,z,0,() => {
    const radius = 1.523;
    const point = (a: number, r = radius): Point => [r*Math.cos(a),r*Math.sin(a)];
    // The circular reveal projects slightly out from the flat landing.
    const arc = Math.acos((1.48-x)/1.685);
    const outer = samples(24, t=>point(arc*(1-2*t),1.685));
    slab(m.shell, outer, -terrace-.051, terrace+.049);
    k.strip(m.glass, 24, (t,high) => {
      const [u,v] = point(arc*(1-2*t),1.661);
      return [u, high ? 1.056 : .013,v];
    });
    for (const i of [0,6,12,18,24]) {
      const [u,v] = outer[i];
      bar(k,m.mirror,u, .539,v,.026,1.06,.026);
    }
    for (const y of [.048,1.068]) for (let j=1; j<outer.length; j++) {
      const [u,v] = outer[j-1], [a,b] = outer[j];
      rod(m.gold, [u,y,v], [a,y,b], .048,.041,false);
    }
    disc(m.bronze, 0, .034, 0, 1.64, .047, 1.64, 1.002, 48);
    // Radial, back-lit floor panels. Split the light into wedges to avoid
    // the enormous rectangle of automatic sources from a single full disc.
    for (let n=0; n<8; n++) {
      const start = pi*n/4;
      const fan = samples(6,u=>point(start+.005+u*(pi/4-.01),1.614));
      slab(m.glow, [[0,0], ...fan], .0577, .005);
      const [u,v]=point(start,1.16);
      disc(m.bronze,u,.065,v,.055,.008,.055,1,10);
      disc(m.wick,u,.07,v,.033,.008,.033,1,10);
    }
    for (let n=0; n<6; n++) {
      const a=(n+.5)*pi/3, b=a+pi/3;
      const [u,v]=point(a);
      k.place(u,.062,v,a,() => lattice(k));
      const arch = (t: number, r: number): [number,number,number] => {
        const [x0,z0] = point(a,r), [x1,z1] = point(b,r);
        return [(x0+x1)/2+Math.cos(t*pi)*(x0-x1)/2, 2.86+.69*Math.sin(t*pi),
          (z0+z1)/2+Math.cos(t*pi)*(z0-z1)/2];
      };
      for (const d of [-.083,0,.083]) {
        const spring = samples(10,t=>arch(t, radius+d));
        for (let i=1;i<spring.length;i++) rod(m.mirror,spring[i-1],spring[i],.012,.014,false);
      }
      // Tie all three curved ribs at their shared section stations.
      for (let i=1; i<10; i++) {
        rod(m.gold, arch(i/10, radius-.083), arch(i/10, radius+.083), .008, .014, false);
      }
    }
  });
}

export function skyPavilion(k: Studio, line: Plan, wall: Plan) {
  deck(k, line, wall);
  rotunda(k);
}
