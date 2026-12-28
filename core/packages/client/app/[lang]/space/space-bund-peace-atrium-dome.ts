import * as THREE from 'three';
import { localFace, onFace, type Face, type Point } from './space-shanghai-block';
import { type AtriumKit, type Mat, both, bevel, ground, ringPoint, sector, turn } from './space-bund-peace-atrium-kit';

// The four principal doors alternate with the four Bund silver reliefs.
// Horizontal stone strips are cut into the marble, not stacked transparent
// decals. A complete sector also reaches the adjoining gallery at y=.045.
export function terrazzo(k: AtriumKit) {
  const { m, quad, tri } = k;
  for (let i = 0; i < 8; ++i) {
    const f = sector(i,0);
    const p = (u: number, r: number) => f(u,ground,-r);
    const full = (r: number, cap = 1) => ringPoint(i,r,ground,cap);
    tri(m.floor,[0,ground,0],full(1.55,-1),full(1.55),[0,0],[0,1],[1,1]);
    const ring = (a: number, b: number, mat: Mat, n: number, repeats = 1) => {
      for (let j=0; j<n; ++j) {
        const left = 2*j/n-1, right = 2*(j+1)/n-1;
        quad(mat,full(a,left),full(a,right),full(b,right),full(b,left),repeats/n,1,repeats*j/n);
      }
    };
    ring(1.55,1.601,m.border,1);
    ring(1.601,1.73,m.jasper,1);
    ring(1.73,1.789,m.border,1);
    const inner = 1.789, outer = 7.028;
    for (let row=0; row<6; ++row) {
      const a = inner+(outer-inner)*row/6, b = a+(outer-inner)/6;
      const at = (r: number, u: number) => p((r*bevel-.353)*u,r);
      for (let j=0;j<6;j++) {
        const l = j/3-1, r = (j+1)/3-1;
        quad(m.floor,at(a,l),at(a,r),at(b,r),at(b,l));
      }
      for (const s of both) {
        const edge = (r: number, off: number) => p(s*(r*bevel-off),r);
        const strip = (u: number, v: number, mat: Mat) => {
          let l=u, h=v;
          if (s===-1) {l=v; h=u;}
          quad(mat,edge(a,h),edge(a,l),edge(b,l),edge(b,h));
        };
        // Two adjacent sectors provide half a strip each. The knotwork
        // itself is a single full-width strip centred on each radial seam.
        strip(.142,.185,m.border);
        strip(.185,.216,m.floor);
        strip(.216,.303,m.jasper);
        strip(.303,.353,m.border);
      }
    }
    const edge = (r: number) => p(r*bevel-.142,r);
    const neighbor = (r: number) => sector(i+1,0)(-r*bevel+.142,ground,-r);
    quad(m.mosaic,neighbor(inner),neighbor(outer),full(outer),full(inner),11,.5);
    quad(m.mosaic,full(inner),full(outer),edge(outer),edge(inner),11,.5,0,.5);
    ring(7.028,7.092,m.border,8);
    ring(7.092,7.141,m.floor,8);
    ring(7.141,7.279,m.jasper,8);
    ring(7.279,7.33,m.floor,8);
    ring(7.33,7.384,m.border,8);
    ring(7.384,7.641,m.mosaic,1,13);
    ring(7.641,7.676,m.border,8);
    ring(7.676,8,m.floor,8);
  }
}

// Inward-facing bays measured from the octagon. The upper transom is absent
// only on the Nanjing Road axis, where the full-height coffered hall continues.
export function rotunda(k: AtriumKit) {
  const { m, plane, box, stripe, quad, light, drum } = k;
  for (let i=0;i<8;i++) {
    const f = sector(i);
    const southern = i===4;
    const low = i%2 ? ground : 4.068;
    const height = southern ? 7.65 : low;
    if (southern) {
      // Close the wall above the gateway without projecting into the gallery.
      box(f,m.stone,0,7.687,.088,6.427,.077,.176);
    } else {
      box(f,m.stone,0,(height+7.721)/2,-.124,6.59,7.701-height,.248);
      box(f,m.plaster,0,4.535,.079,5.855,.934,.158);
      box(f,m.bronze,0,4.531,.159,5.146,.644,.037);
      plane(f,m.stone,0,4.531,.183,5.076,.579);
      for (const s of both) stripe(f,m.moulding,2.721*s,4.534,.176,.113,.62,4,4,true);
      box(f,m.iron,0,6.073,.051,5.926,2.147,.115);
      stripe(f,m.goldGlass,0,6.076,.116,5.796,2.022);
      // Narrow amber side lites, broad yellow panes and paired metal mullions.
      for (const s of both) {
        for (const x of [.058,1.105,1.267,1.449,2.461,2.614,2.874]) {
          box(f,m.iron,x*s,6.068,.15,x===1.267 ? .073 : .038,2.058,.054);
        }
        for (const x of [.188,1.347,2.698]) {
          stripe(f,m.opal,x*s,6.074,.126,.111,2.006);
        }
        for (const y of [5.325,5.527,5.721]) box(f,m.iron,2.052*s,y,.166,1.217,.031,.043);
      }
      for (const y of [6.424,6.817,7.09]) box(f,m.iron,0,y,.155,5.801,.049,.074);
      box(f,m.plaster,0,7.247,.115,5.98,.238,.23);
      stripe(f,m.moulding,0,7.246,.237,5.947,.18,27,2);
      box(f,m.rose,0,7.512,.115,5.977,.231,.215);
      plane(f,m.grey,0,7.515,.228,4.537,.183);
      for (const s of both) stripe(f,m.moulding,2.627*s,7.514,.243,.586,.201,2,10);
      if (i%2) {
        box(f,m.nero,0,.267,.075,5.879,.447,.157);
        for (let j=0; j<13; j++) {
          const u = (j-6)*.424;
          drum(m.bronze,f(u,.048,.307),.063,.013,.06,12);
          drum(m.wick,f(u,.054,.307),.043,.009,.038,12);
          light(f(u,.137,.312),.108);
        }
      }
      if (!(i%2)) {
        // A real soffit and returns give a continuous opening in both directions.
        quad(m.stone,f(-2.913,low,-.25),f(2.913,low,-.25),f(2.913,low,.199),f(-2.913,low,.199));
      }
    }
    for (const s of both) {
      const centre = 3.077*s;
      box(f,m.stone,centre,3.844,.011,.455,7.606,.256);
      box(f,m.nero,centre,.26,.132,.483,.431,.19);
      box(f,m.plaster,centre,3.853,.139,.368,6.749,.112);
      stripe(f,m.moulding,centre,3.853,.199,.163,6.721,31,2,true);
      for (const d of both) {
        box(f,m.bronze,centre+d*.146,3.871,.201,.021,6.808,.038);
        box(f,m.plaster,centre+d*.109,3.87,.209,.04,6.788,.039);
      }
      box(f,m.plaster,centre,7.424,.115,.386,.578,.219);
      for(let j=-2;j<=2;j++) box(f,m.brass,centre+.058*j,7.446,.237,.026,.446,.039);
      box(f,m.rose,centre,7.679,.168,.455,.096,.228);
    }
  }
}

// Reconstruct the two running greyhounds between the heavy radial bars.
// These are shallow gilt figures over black glass, at the cornice, not signs.
function hounds(k: AtriumKit, f: Face) {
  const {g,m,stripe} = k;
  const outline: Point[] = [
    [-.38,.038],[-.319,.101],[-.307,.153],[-.37,.146],[-.43,.24],[-.296,.189],
    [-.21,.172],[-.149,.086],[.138,.115],[.308,.076],[.404,.156],[.359,.061],
    [.268,-.009],[.358,-.117],[.423,-.119],[.431,-.162],[.26,-.149],[.143,-.058],
    [.057,-.01],[-.095,-.056],[-.221,-.128],[-.263,-.167],[-.388,-.17],
    [-.389,-.14],[-.291,-.118],[-.195,-.001],[-.238,.061],[-.273,.033],
  ];
  for (const s of both) {
    const x=2.204*s;
    stripe(f,m.iron,x,8.631,.022,.963,.488);
    const shape = new THREE.Shape(outline.map(([u,v])=>new THREE.Vector2(x+u*s,v+8.631)));
    onFace(g,f,new THREE.ShapeGeometry(shape).translate(0,0,.029),m.brass);
    stripe(f,m.bronze,x,8.391,.032,.927,.025);
  }
}

export function skylight(k: AtriumKit) {
  const { m, g, quad, stripe, tri, box, drum, light } = k;
  for (let i = 0; i < 8; ++i) {
    const band = (a: number,y: number,b: number,h: number,mat: Mat,n=1,row=0) =>
      quad(mat,ringPoint(i,a,y,-1),ringPoint(i,a,y,1),ringPoint(i,b,h,1),ringPoint(i,b,h,-1),n,1,0,row);
    band(8.015,7.715,7.67,7.715,m.plaster);
    band(7.67,7.715,7.659,7.758,m.brass);
    band(7.659,7.758,7.595,7.753,m.rose);
    band(7.595,7.753,6.941,8.108,m.moulding,6);
    band(6.941,8.108,6.83,8.108,m.plaster);
    band(6.83,8.108,6.823,8.151,m.bronze);
    band(6.823,8.151,6.732,8.213,m.plaster);
    band(6.732,8.213,6.743,8.27,m.wick);
    band(6.743,8.27,6.825,8.358,m.rose);
    band(6.825,8.358,6.825,8.879,m.dome,8);
    const f = sector(i,6.825);
    hounds(k,f);
    box(f,m.iron,0,8.624,.038,1.355,.521,.078);
    stripe(f,m.moulding,0,8.624,.082,1.269,.429,10,4);
    for (const s of both) box(f,m.bronze,s*1.367,8.617,.031,.028,.501,.052);
    for (let j=0; j<8; j++) {
      const w = 6.825*bevel/4;
      const x = (j-3.5)*w;
      const left=f(x-w/2,8.875,.018), tip=f(x,9.119,.018), right=f(x+w/2,8.875,.018);
      tri(m.goldGlass,left,right,tip,[0,0],[1,0],[.5,1]);
      g.beam(left,tip,.025,m.bronze);
      g.beam(tip,right,.025,m.bronze);
    }
    band(6.825,8.879,6.825,9.122,m.dome,8);
    band(6.825,9.122,6.767,9.118,m.iron);
    band(6.767,9.118,6.745,9.162,m.bronze);
    for (const s of both) light(f(s*1.39,8.12,.335),.443);

    // The fan is eight shallow glazed facets with eight lights across
    // each face and four receding courses. Raised cames silhouette at
    // grazing angles while fine lead joints stay filtered in the distance.
    const rings = [[6.745,9.162],[5.523,9.602],[4.284,9.963],[3.021,10.259],[1.785,10.468]];
    for (let row=0;row<4;row++) {
      const [r,y]=rings[row], [u,h]=rings[row+1];
      const lower = (j: number) => ringPoint(i,r,y,j/4-1);
      const upper = (j: number) => ringPoint(i,u,h,j/4-1);
      quad(m.dome,lower(0),lower(8),upper(8),upper(0),8,1,0,row);
      for(let j=1; j<8; j++) g.beam(lower(j),upper(j),.026,m.bronze);
      g.beam(lower(0),lower(8),.038,m.bronze);
      // Tapered steel web and a painted soffit. Keep each arris tangent
      // to the corner, including across changes of pitch between courses.
      const section=(v: number,top: number) => {
        const a=(i-.5)*turn,c=Math.cos(a),s=Math.sin(a);
        const at=(d:number,t:number) => {
          const half=(.083+.0092*v)*t;
          const [x,y,z]=ringPoint(i,v,top-d,-1);
          return [x+half*c,y,z+half*s] as [number,number,number];
        };
        return [at(.012,-1),at(.012,1),at(.179,1),at(.242,.729),at(.242,-.729),at(.179,-1)];
      };
      const from=section(r,y), to=section(u,h);
      for (let n=1;n<6;n++) {
        const next=(n+1)%6;
        if(n===3) quad(m.moulding,from[n],to[n],to[next],from[next],5,1,0,12);
        else quad(n===2||n===4?m.bronze:m.iron,from[n],to[n],to[next],from[next]);
      }
    }
    band(1.807,10.263,1.658,10.263,m.iron);
    band(1.658,10.263,1.647,10.371,m.bronze);
    band(1.647,10.371,1.53,10.402,m.brass);
    band(1.53,10.402,1.53,10.751,m.dome,7);
    const f2 = sector(i,1.53);
    for(let j=-3;j<=3;j++) box(f2,m.iron,j*.182,10.576,.029,.015,.351,.028);
    band(1.53,10.751,1.487,10.766,m.bronze);
    band(1.487,10.766,.489,10.869,m.dome,3);
    g.beam(ringPoint(i,1.56,10.398,1),ringPoint(i,.419,10.541,1),.121,m.bronze);
    g.beam(ringPoint(i,1.45,10.699,0),ringPoint(i,.518,10.68,0),.05,m.iron);
    const a=(i+.5)*turn;
    const ray=(r: number,h: number) => ringPoint(i+.5,r,h);
    g.beam(ray(.23,10.411),ray(.969,10.388),.123,m.bronze);
    const pt = ray(.826,10.38);
    const flower = localFace(pt[0],pt[2],a);
    box(flower,m.brass,0,10.338,0,.082,.043,.24);
    // Bronze blossom in the lower centre of the lantern.
    for (const s of both) {
      const petal=ringPoint(i,.418,10.292,0);
      const edge=ringPoint(i,.399,10.332,s*.763);
      const root=ringPoint(i,.156,10.283);
      const point=ringPoint(i,.617,10.362);
      const a=s===1?root:point, b=s===1?point:root;
      tri(m.brass,a,petal,edge,[0,0],[.5,1],[1,1]);
      tri(m.bronze,edge,petal,b,[1,0],[1,1],[0,0]);
    }
  }
  drum(m.bronze,[0,10.739,0],.489,.277,.572,8,turn/2);
  drum(m.iron,[0,10.518,0],.714,.146,.747,8,turn/2);
  drum(m.bronze,[0,10.419,0],.556,.106,.668,16);
  drum(m.brass,[0,10.353,0],.299,.044,.416,16);
  drum(m.bronze,[0,10.311,0],.121,.067,.243,16);
}
