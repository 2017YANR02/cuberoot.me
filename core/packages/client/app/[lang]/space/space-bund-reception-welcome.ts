import { axis, halls, level, pair, plane, seq, tau, type Studio } from './space-bund-reception-kit';

// The west building's Yingbin Hall has a 27.9 x 18.5 m published plan
// and 11.7 m clear height. Preserve the axial walk out to the terrace.
export function welcomeHall(s:Studio) {
  const {cube,strip,relief,box,column,beam,m}=s;
  const {u}=halls[0];
  const z=-4.75, floor=level+.018, ceiling=floor+11.7;
  cube(u,floor-.048,z,27.93,.096,18.622,m.lacquer);
  const screen=plane(u,-13.815);
  box(screen,0,10.183,-.204,27.982,11.849,.359,m.coffee);
  // An original stepped panorama in the colour range of celadon glass.
  // The art is procedural. Bronze rails, panes and mullions are real mesh.
  strip(screen,0,10.178,.027,25.947,10.813,m.ink);
  for(const j of seq(15)) {
    const x=(j-7)*25.973/14;
    relief(screen,x,10.178,.108,.062,10.881,.104,m.bronze);
    strip(screen,x,10.178,.114,.015,10.809,m.rim);
  }
  for(const h of [4.721,15.631]) {
    relief(screen,0,h,.171,26.243,.212,.198,m.rim);
    strip(screen,0,h,.181,26.161,.027,m.porcelain);
  }
  for (const sign of pair) {
    const sill=plane(u+sign*13.953,z,sign*Math.PI/2);
    box(sill,0,10.23,-.176,18.72,11.861,.35,m.gallery);
    box(sill,0,4.699,.024,18.59,.57,.19,m.coffee);
    box(sill,0,5.023,.083,18.65,.057,.148,m.rim);
    for(const k of seq(4)) {
      const pos=-6.892+k*4.62;
      relief(sill,pos,10.37,.022,4.613,10.653,.031,m.gallery);
      strip(sill,pos,6.235,.029,4.609,.026,m.rim);
    }
    const x=sign*6.112;
    relief(sill,x,6.696,.064,3.395,4.573,.079,m.coffee);
    for(const j of pair) {
      relief(sill,x+j*.761,6.568,.115,1.491,4.282,.071,m.shadow);
      box(sill,x+j*.204,5.729,.201,.041,.827,.071,m.rim);
      box(sill,x+j*1.599,6.626,.128,.082,4.396,.153,m.rim);
    }
    for (const dx of [12.989,13.343]) {
      const w=dx<13?.162:.523;
      relief(screen,sign*dx,10.221,.249,w,11.627,.29,m.rim);
      strip(screen,sign*dx,10.197,.261,w*.603,11.461,m.bronze);
    }
    // Travertine jambs return into the dark upper reveal rather than
    // closing the central opening with a glass or collision plane.
    const front=plane(u,4.104,Math.PI);
    box(front,sign*10.354,10.062,.081,7.241,11.844,.212,m.gallery);
    for(const n of seq(8))strip(front,sign*(6.764+n*1.019),9.341,.201,.027,9.788,m.rim);
    box(front,sign*10.31,4.637,.136,6.999,.476,.212,m.coffee);
    box(front,sign*6.856,7.617,.189,.357,6.416,.231,m.bronze);
  }
  const upper=plane(u,4.058,Math.PI);
  box(upper,0,13.063,-.098,13.817,6.035,.174,m.gallery);
  for(const i of seq(11)) {
    const x=(i-5)*1.232;
    strip(upper,x,11.054,.016,1.213,1.478,m.porcelain);
    relief(upper,x-.615,11.053,.117,.044,1.557,.146,m.bronze);
  }
  for(const h of [10.265,11.823])box(upper,0,h,.077,13.641,.087,.162,m.rim);
  cube(u,ceiling+.066,z,27.972,.181,18.84,m.coffee);
  const mid=z-.178;
  cube(u,ceiling-.091,mid,21.146,.117,5.898,m.porcelain);
  for(const t of pair) {
    for(const [x,h,w,mat] of [[3.013,15.816,.144,m.rim],[3.231,15.91,.298,m.coffee],
      [3.478,15.964,.08,m.porcelain],[3.656,15.88,.218,m.rim]] as const)
      cube(u,h,mid+t*x,21.891,.274,w,mat);
    cube(u+t*10.691,15.861,mid,.175,.356,6.139,m.rim);
    cube(u+t*10.933,15.879,mid,.263,.418,7.448,m.coffee);
    for(const q of seq(10)) {
      const a=axis(u-11.309+q*2.513,15.916,mid+t*7.05);
      column(a,.162,.221,m.shadow);
      column([a[0],a[1]-.105,a[2]],.08,.038,m.porcelain);
    }
    cube(u,15.938,mid+t*6.627,27.241,.228,5.421,m.gallery);
    cube(u,15.783,mid+t*4.017,27.389,.151,.18,m.bronze);
    cube(u,15.818,mid+t*8.741,26.671,.061,.119,m.porcelain);
    cube(u+t*12.559,15.906,mid,2.812,.215,8.018,m.gallery);
  }
  // An interlocking bronze octagon and square ceiling lattice. Each
  // repeating unit shares its boundary with the adjacent coffer.
  for(const i of seq(18))for(const k of seq(5)) {
    const x=u+(i-8.5)*1.16,v=mid+(k-2)*1.16;
    const p=(j:number,r:number,y:number)=>axis(x+r*Math.cos(tau*(j+.5)/8),y,v+r*Math.sin(tau*(j+.5)/8));
    for(const j of seq(8)) {
      if(j!==1&&j!==3||j===1&&k===4||j===3&&i===0)
        beam(p(j,.626,15.861),p(j+1,.626,15.861),.052,m.bronze,.093);
      beam(p(j,.492,15.843),p(j+1,.492,15.843),.022,m.rim,.044);
      if(j%2===0)beam(p(j,.508,15.845),p(j,.615,15.861),.023,m.bronze,.023);
    }
  }
}
