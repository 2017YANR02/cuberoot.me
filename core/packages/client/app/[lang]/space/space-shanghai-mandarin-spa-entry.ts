import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, wordmark } from './space-shanghai-block';
import { both, pi } from './space-bund-regent-interiors-kit';
import { floor, seat, type Spa } from './space-shanghai-mandarin-spa-kit';

// The LG photograph looks along the water table toward a suspended marble
// name panel. The entrance to the left turns through two bronze screens.
function namePanel(k: Spa, site: ReturnType<typeof block>, font: Font) {
  const { m, box } = k;
  const x = 3.79, z = 7.51;
  box(m.dark,x,1.85,z+.105,3.77,3.69,.165);
  for (let i=0; i<4; ++i) for (let j=0; j<4; ++j) {
    k.tone(.82+.063*((j+3*i)%4), () =>
      box(m.vein,x+(i-1.5)*.925,1.364+.638*j,z-.061,.922,.635,.161));
  }
  box(m.dark,x,.489,z-.18,3.72,.309,.47);
  box(m.stoneware,x,.652,z-.179,3.74,.029,.491);
  box(m.gilt,x,.96,z-.026,3.7,.021,.086);
  box(m.glow,x,3.619,z-.095,3.73,.034,.058);
  k.place(x,0,z-.166,pi,() => {
    // A continuous outline and an open folding fan. The wall and metal
    // letters receive the reflected glow, the letters themselves are unlit.
    k.tube(m.glow,[
      [-.18,2.145,0],[-.183,2.222,0],[-.215,2.33,0],[-.143,2.408,0],
      [-.04,2.391,0],[-.009,2.294,0],[-.015,2.206,0],[.103,2.142,0],
      [.185,2.086,0],[.174,1.969,0],[.18,1.846,0],[.277,1.737,0],
      [.285,1.65,0],[.205,1.594,0],[.017,1.628,0],[-.177,1.596,0],
      [-.308,1.635,0],[-.323,1.699,0],[-.245,1.757,0],[-.199,1.81,0],
    ],.012,46);
    const t0=-1.12, sweep=2.24;
    for (let i=0; i<=12; ++i) {
      const a=t0+sweep*i/12;
      k.rod(m.glow,[-.205+.044*Math.sin(a),1.801+.044*Math.cos(a),.004],
        [-.205+.281*Math.sin(a),1.801+.281*Math.cos(a),.004],.007,.008,false);
    }
    k.tube(m.gilt,Array.from({length:15},(_,i) => {
      const a=t0+sweep*i/14;
      return [-.205+.279*Math.sin(a),1.801+.279*Math.cos(a),.005];
    }),.009,16);
    k.ring(m.gilt,-.205,1.801,.004,.036,.011,.036,true,12);
    box(m.gilt,0,1.408,0,.958,.009,.038);
  });
  const face=localFace(x,z-.139,pi);
  wordmark(site.g,face,font,'THE SPA',[0,1.492+floor,.002],.874,.108,m.gilt,
    {depth:.021,spacing:.153,weight:0,curveSegments:3});
  wordmark(site.g,face,font,'AT MANDARIN ORIENTAL',[0,1.33+floor,.002],.992,.045,m.gilt,
    {depth:.012,spacing:.1,weight:0,curveSegments:2});
}

function waterTable(k: Spa) {
  const { m, box }=k;
  box(m.dark,0,.074,0,1.61,.148,4.88);
  for (const s of both) {
    box(m.bronze,.791*s,.152,0,.035,.134,4.891);
    box(m.bronze,0,.157,s*2.43,1.55,.121,.027);
    for (let i=0; i<4; ++i) {
      const z=(i-1.5)*1.22;
      k.disc(m.nickel,s*.654,.164,z,.071,.038);
      k.disc(m.glow,s*.654,.188,z,.046,.014);
    }
  }
  box(m.stoneware,0,.145,0,1.537,.029,4.799);
  box(m.dark,0,.439,0,1.032,.561,4.125);
  box(m.dark,0,.742,0,1.086,.061,4.202,.017);
  // Horizontal flutes give the four wet faces a continuous stepped edge.
  for (let i=0; i<16; ++i) for (const s of both) {
    const h=.189+.033*i;
    k.tone(.76+.22*Math.sin(i),() => {
      box(m.stoneware,.523*s,h,0,.026,.013,4.124);
      box(m.stoneware,0,h,2.075*s,1.074,.013,.028);
    });
  }
  for (const s of both) for (const end of both) {
    const x=.416*s,z=1.606*end;
    k.disc(m.nickel,x,.788,z,.053,.045);
    k.disc(m.linen,x,.838,z,.042,.071);
  }
  // The entrance sculpture is modelled as two offset volumes with a folded
  // sheet returning over the rounded mass. The back is an interpretation.
  k.place(0,.772,0,-.23,() => {
    k.disc(m.bronze,0,.02,0,.292,.04,.325,1.045,22);
    k.patch(m.gilt,28,18,(u,v) => {
      const a=u*2*pi, r=.228+.256*Math.sin(v*pi*.893)-.245*v**6;
      return [r*Math.cos(a)-.074*Math.sin(pi*v),.04+1.164*v,
        r*1.23*Math.sin(a)+.098*v+.061*Math.sin(2*a)*v];
    },true);
    k.ball(m.gilt,.004,1.187,.112,.091,.044,.098,10);
    k.patch(m.gilt,14,17,(u,v) => {
      const a=-1.8+u*4.22,b=v*3.84-.55, r=.178+.176*Math.sin(v*pi);
      return [.151+r*Math.cos(a)+.19*Math.sin(b),.415+.957*v+.066*Math.cos(a),
        -.221+r*Math.sin(a)-.067*Math.sin(2*b)];
    },true);
    k.ball(m.gilt,.211,1.224,-.25,.286,.22,.23,16,-.25,.37);
    k.tube(m.gilt,[[.323,1.347,-.319],[.444,1.185,-.353],[.456,.898,-.346],
      [.403,.655,-.401],[.287,.497,-.392],[.191,.486,-.315]],.045,18);
    k.ball(m.bronze,.309,1.25,-.459,.048,.041,.02,9);
  });
}

// Interlocking, staggered open rectangles. The gap between the two panels
// stays clear at floor level and all the way up to the soffit.
export function fretwork(k: Spa, width: number, h: number, cols: number, rows: number) {
  const { m, box }=k;
  const a=width/cols,b=h/rows;
  for (let i=0; i<=cols; ++i) {
    const x=i*a-width/2;
    box(m.bronze,x,h/2,0,.023,h,.045);
    if (i===cols) continue;
    for (let j=0; j<rows; ++j) {
      const y=j*b, f=(i+j)%2===0?.315:.685;
      box(m.gilt,x+a/2,y+b*f,0,a-.024,.014,.027);
      box(m.bronze,x+a*.41,y+b*(.492+(.5-f)*.42),-.012,.014,b*.596,.022);
    }
  }
  for (let i=0; i<=rows; ++i) box(m.bronze,0,.011+i*(h-.022)/rows,.016,width,.022,.025);
}

function relief(k: Spa) {
  const { m }=k;
  // Rippled ivory slab with a few projecting twigs, above each bolster.
  k.patch(m.linen,9,29,(u,v)=>[
    (u-.5)*.597+.014*Math.sin(v*64),1.07+1.66*v,
    .023+.014*Math.cos(28*u+v*13)*Math.sin(87*v+.51*Math.cos(18*u)),
  ]);
  for (const s of both) {
    const t=s===1?0:.278;
    k.tube(m.gilt,[[s*.49,2.68-t,.019],[s*.333,2.64-t,.055],[s*.22,2.591-t,.084],[s*.157,2.47-t,.097]],.009,8);
    k.rod(m.gilt,[s*.311,2.623-t,.053],[s*.197,2.68-t,.094],.013);
    k.ball(m.gilt,s*.174,2.683-t,.1,.049,.017,.014,7,0,.365*s);
  }
}

export function entrance(k: Spa, site: ReturnType<typeof block>, font: Font) {
  const { m, box, place }=k;
  const high=3.68;
  k.plane(m.grey,0,0,6.005,7.91,0);
  k.plane(m.plaster,0,0,6.005,7.91,high,false);
  box(m.grey,-.064,high/2,3.955,.128,high,7.91);
  box(m.grey,3.015,high/2,7.963,6.05,high,.11);
  box(m.grey,1.04,high/2,7.534,2.09,high,.15);
  box(m.walnut,4.07,high/2,-.064,3.86,high,.128);
  box(m.grey,.086,high/2,-.056,.172,high,.112);
  place(1.16,0,0,0,() => k.frame(1.81,2.6,high));
  box(m.glow,.14,3.57,3.79,.021,.063,7.41);
  box(m.plaster,.161,3.6,3.79,.14,.176,7.425);
  for(const z of [.86,2.76,4.68,6.61]) for (const x of [1.1,4.37]) k.spot(x,high,z);
  place(2.33,0,4.166,0,() => waterTable(k));
  namePanel(k,site,font);
  place(3.949,0,4.49,-pi/2,() => {
    seat(k,2.258,true);
    box(m.walnut,0,.389,-.324,2.194,.368,.062,.02);
    for (const s of both) box(m.walnut,s*1.414,.229,-.124,.48,.458,.432,.016);
  });
  box(m.walnut,6.04,high/2,1.006,.118,high,2.011);
  box(m.walnut,6.04,high/2,7.038,.118,high,1.783);
  box(m.walnut,6.002,3.395,4.083,.115,.574,4.158);
  k.plane(m.grey,6.005,2.001,8.66,6.15,0);
  k.plane(m.plaster,6.005,2.001,8.66,6.15,3.11,false);
  for (const s of both) {
    const z=4.075+s*2.074;
    box(m.walnut,7.366,1.565,z+s*.06,2.595,3.13,.119);
    for (let i=0; i<3; ++i) {
      box(m.smoke,6.76+.65*i,1.555,z,.006,3.11,.009);
      box(m.smoke,7.365,.78+.784*i,z,2.58,.007,.01);
    }
    place(7.286,0,z-s*.015,s<0?0:pi,() => {
      relief(k);
      place(0,0,.391,0,() => seat(k,1.995));
    });
    place(8.512,0,4.075+s*1.414,pi/2,() => fretwork(k,1.31,3.115,5,10));
    k.spot(7.3,3.11,z-s*.482);
  }
}
