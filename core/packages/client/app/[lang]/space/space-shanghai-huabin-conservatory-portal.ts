import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Two lines from the front of the Tropicarium. The local sign font lacks
// three of these characters. Use the same square-cut stems throughout.
// Coordinates are in a 12-unit lettering grid, measured from the top.
const letters: Record<string, number[][]> = {
  热: [
    [1,3,5,3],[3,1,3,8,1.6,8],[1,6.3,5,4.8],[5,3,9.2,3,9.2,7.4,10,8,11,7,11,6],
    [7.1,.8,6.8,5,5,8],[5,4.7,8,7.1],[2,9,1,11.1],[4.1,9,4.6,11.1],[7,9,7.7,11.1],[9.7,9,11,11],
  ],
  带: [
    [.8,2.55,11.2,2.55],[2.8,1,2.8,4.3],[6,.7,6,4.3],[9.2,1,9.2,4.3],
    [1.25,7.2,1.25,5.35,10.75,5.35,10.75,7.2],[3.05,10.7,3.05,7.56,8.95,7.56,8.95,10.4,7.7,10.4],[6,5.55,6,11.5],
  ],
  植: [
    [.65,3.7,4.75,3.7],[2.75,.75,2.75,11.45],[2.65,4.2,.6,8.7],[2.95,5.1,4.6,7.6],
    [4.8,2.4,11.3,2.4],[8,.62,7.8,4.08],[5.83,10.55,5.83,4.18,10.03,4.18,10.03,10.55],
    [5.83,6.24,10,6.24],[5.83,8.38,10,8.38],[4.55,10.65,11.45,10.65],
  ],
  物: [
    [1.9,1.7,1.5,4,.8,5.8],[1.5,3.8,5.65,3.8],[3.85,.73,3.85,11.35],[.72,8.3,5.52,6.25],
    [7.15,.78,6.45,3.4,5.38,5.5],[6.82,3.22,11,3.22,10.55,10.64,8.9,10.64],
    [7.9,3.63,7.4,5.69,5.58,8.16],[9.59,3.65,8.9,7.18,6.47,10.75],
  ],
  馆: [
    [2.85,.7,2,3.4,.74,5.1],[2.25,3.12,4.85,3.12,4.12,5],[2.74,5,2.74,10.8,4.82,9.14],
    [7.64,.58,8.4,2.18],[5.68,4.08,5.68,2.48,11,2.48,11,4.08],
    [6.71,11.34,6.71,4.41,10.04,4.41,10.04,6.46,6.71,6.46],
    [6.71,8.28,10.47,8.28,10.47,11.42],[6.71,10.68,10.47,10.68],
  ],
  T: [[1,1,11,1],[6,1,6,11]],
  R: [[2,11,2,1,8,1,10,3,10,5,8,6.5,2,6.5],[7,6.5,10,11]],
  O: [[4,1,8,1,10,3,10,9,8,11,4,11,2,9,2,3,4,1]],
  P: [[2,11,2,1,8,1,10,3,10,5,8,7,2,7]],
  I: [[6,1,6,11]],
  C: [[10,3,8,1,4,1,2,3,2,9,4,11,8,11,10,9]],
  A: [[1,11,5,1,7,1,11,11],[3,7.8,9,7.8]],
  U: [[2,1,2,9,4,11,8,11,10,9,10,1]],
  M: [[1.5,11,1.5,1,3,1,6,8,9,1,10.5,1,10.5,11]],
};

// Butt-cut box sections leave slivers of sky at every change in angle.
// Meet the neighbouring strokes on their bisector, including the closed O.
function stem(ink: Members, path: Vec3[], width: number) {
  const last = path.length-1;
  const closed = path[0][0]===path[last][0] && path[0][1]===path[last][1];
  const normal = path.slice(1).map(([x,y],j) => {
    const a = x-path[j][0], b = y-path[j][1], len = Math.hypot(a,b);
    return [-b/len, a/len];
  });
  const edge = path.map(([x,y,z],i) => {
    const a = normal[i-1] ?? normal[closed ? last-1 : 0];
    const b = normal[i] ?? normal[closed ? 0 : last-1];
    const m = width*.5 / Math.max(.57,1+a[0]*b[0]+a[1]*b[1]);
    const point = (s: number, d = z): Vec3 => [x+s*(a[0]+b[0])*m,y+s*(a[1]+b[1])*m,d];
    return [point(1), point(-1), point(-1,-1.115), point(1,-1.115)];
  });
  for (let i=0; i<last; i++) {
    const a=edge[i], b=edge[i+1];
    for (let j=0; j<3; j++) ink.quad(a[j],a[j+1],b[j+1],b[j]);
  }
  if (!closed) {
    const [a,b,c,d]=edge[0], [e,f,g,h]=edge[last];
    ink.quad(a,d,c,b);
    ink.quad(e,f,g,h);
  }
}

export function conservatorySign(ink: Members, cord: Members) {
  function line(text: string, y: number, size: number, pitch: number, weight: number) {
    [...text].forEach((glyph,i) => {
      const x = (i-(text.length-1)/2)*pitch;
      for (const [n,stroke] of letters[glyph].entries()) {
        const path: Vec3[] = [];
        for (let j=0; j<stroke.length; j+=2)
          path.push([x+size*(stroke[j]-6), y+size*(6-stroke[j+1]), -1.092+n*.00045]);
        stem(ink,path,size*weight);
      }
    });
  }
  line('热带植物馆',4.127,.0232,.451,.97);
  line('TROPICARIUM',3.828,.0158,.1955,1.64);

  // The red centre of the silver ring is a woven diamond, with a short
  // hanging tail. Two families of strands cross on separate planes.
  const point = (u: number, v: number, dz = 0): Vec3 => [(u+v)*.31,6.91+(u-v)*.31,-1.093+dz];
  for (let i=-4; i<=4; i++) {
    const u = i/4;
    cord.strut(point(u,-1),point(u,1),.065);
    cord.strut(point(-1,u,.034),point(1,u,.034),.065);
  }
  for (const side of [-1,1]) {
    cord.chain([point(.66*side,side),point(1.2*side,1.1*side),
      point(1.18*side,1.3*side),point(.94*side,side)],.034);
    cord.chain([point(side,-.64*side),point(1.1*side,-1.15*side),
      point(1.33*side,-1.11*side),point(side,-.92*side)],.034);
    cord.strut([0,6.31,-1.084],[side*.082,5.71,-1.075],.044);
  }
}
