import type { Vec3 } from './space-state';
import { east, glassStair, high, pi, pool, signs, terrace as y, type Hotel } from './space-shanghai-bund-renaissance-kit';
import { print } from './space-shanghai-bund-renaissance-signs';

function stair(k:Hotel) {
  const {m,span,box}=k;
  const [[left,a],,[right,b]]=glassStair;
  const low=pool, n=25, dt=(right-left)/n, rise=(y-low)/n;
  const at=(j:number,h:number,z:number):Vec3=>[left+dt*j,low+rise*j+h,z];
  for (let j=0;j<n;j++) {
    const [x,h]=at(j,0,0),[t,v]=at(j+1,0,0);
    // The open risers sit between steel strings. The transparent top
    // sheet is also the walk plane, with a narrow contrasting nosing.
    k.mat(m.clear,x,t,a,b,v);
    box(m.steel,x+.025,v-.017,(a+b)/2,.048,.042,b-a-.064);
    box(m.mint,x+.047,h+.157,(a+b)/2,.015,.029,b-a-.19);
  }
  for (const s of signs) {
    const z=(a+b)/2+s*((b-a)/2-.059);
    m.bronze.strut(at(0,.074,z),at(n,.074,z),.266,4,.169);
    m.steel.strut(at(0,1.121,z),at(n,1.121,z),.064,7);
    for(let j=0;j<=5;j++) {
      m.steel.strut(at(j*5,.087,z),at(j*5,1.121,z),.053);
      if(j<5) m.clear.quad(at(j*5,.122,z),at((j+1)*5,.122,z),
        at((j+1)*5,1.075,z),at(j*5,1.075,z));
    }
    const d=(a+b)/2+s*((b-a)/2+.089);
    span(m.wall,left-.138,right+.213,pool,y-.209,d-.085,d+.085);
    // Glazed enclosure above the deck including its side rails.
    box(m.bronze,9.846,y+.163,d,10.031,.326,.175);
    box(m.clear,9.846,y+1.484,d,10.017,2.369,.031);
    box(m.steel,9.846,y+1.072,d,10.094,.053,.093);
    for (let j=0;j<=6;j++) box(m.bronze,4.852+j*1.663,y+1.325,d,.091,2.652,.143);
  }
  span(m.vents,4.674,4.85,y,y+2.637,a-.172,b+.161);
  span(m.black,4.521,15.116,y+2.624,y+2.802,a-.342,b+.337);
  span(m.steel,4.673,14.968,y+2.791,y+2.851,a-.207,b+.215);
  for(const x of [5.863,9.561,13.256]) k.downlight(x,y+2.615,-2.30,.082);
}

function plant(k:Hotel) {
  const {m,span,box,pane,part}=k;
  // Raised pale equipment screen and three bronze verticals seen
  // over the south lantern; ventilation plant stays west of the rail.
  span(m.stone,-12.856,2.241,y-.06,high-.704,-6.818,8.627);
  span(m.bronze,-12.94,2.34,high-.722,high-.601,-6.911,8.714);
  for (const x of [-8.961,-4.081,.799]) {
    box(m.bronze,x,y+1.916,8.753,.354,3.862,.322);
    box(m.bronze,x,high-.524,.916,.356,.235,15.894);
  }
  for(const z of [-4.626,-.086,4.454]) {
    pane(m.vents,east,-z-1.72,-z+1.72,y+.396,y+2.972,2.248);
    for(let j=0;j<13;j++) part(m.bronze,east,[3.521,.066,.092],[-z,y+.437+j*.202,2.281]);
  }
  for (let i=0;i<3;i++) for (let j=0;j<2;j++) {
    const x=-19.741+j*3.31,z=-6.085+i*5.576;
    box(m.vents,x,y+.912,z,2.771,1.816,4.629);
    box(m.steel,x,y+1.838,z,2.852,.143,4.706);
    for(const s of signs) {
      const t=z+s*1.132;
      k.drum(m.bronze,[x,y+1.955,t],.924,.128,18,.877);
      k.disk(m.black,[x,y+2.027,t],.834,.834,18);
      for(let l=0;l<6;l++) {
        const a=l*pi/3;
        const p=(angle:number,r:number):Vec3=>[x+Math.sin(angle)*r,y+2.036,t+Math.cos(angle)*r];
        m.vents.quad(p(a,.177),p(a+.348,.751),p(a+.876,.824),p(a+.519,.17));
      }
      k.drum(m.steel,[x,y+2.043,t],.173,.058,9);
    }
  }
  for(const s of signs) {
    const z=s*10.494;
    box(m.vents,-7.216,y+.604,z,15.965,1.168,2.247);
    box(m.steel,-7.216,y+1.21,z,16.038,.09,2.316);
    for(let j=1;j<7;j++) box(m.bronze,-15.193+2.294*j,y+.608,z,.083,1.216,2.32);
    m.steel.chain([[-21.446,y+1.24,z*.667],[-21.446,y+1.124,z*.863],
      [-20.576,y+1.076,z*.88],[-14.923,y+.791,z*.903]],.264,8);
  }
}

export function roof(k:Hotel) {
  const {m,box,mat}=k;
  stair(k);
  plant(k);
  // Continuous roof-edge protection on the two stepped cornice lines.
  for(const [a,b,c,d,n] of [[3.284,-13.985,25.031,-13.985,12],[25.031,-13.985,25.031,14.327,16],
    [25.031,14.327,5.099,14.327,11],[5.099,14.327,5.099,12.701,1],
    [5.099,12.701,3.284,12.701,1],[3.284,12.701,3.284,-13.985,15]]) {
    const p=(j:number,h:number):Vec3=>[a+(c-a)*j/n,y+h,b+(d-b)*j/n];
    m.clear.quad(p(0,.044),p(n,.044),p(n,1.255),p(0,1.255));
    m.steel.strut(p(0,1.266),p(n,1.266),.087);
    m.bronze.strut(p(0,.062),p(n,.062),.163,4,.194);
    for(let i=0;i<n;i++) {
      m.steel.strut(p(i,.081),p(i,1.259),.058);
      if(i%3===1) m.mint.strut(p(i+.139,.146),p(i+.833,.146),.03);
    }
  }
  // A strip of exterior decking, clear of the skylight and landing.
  for(let j=0;j<34;j++) {
    const x=16.178+.231*j;
    mat(j%4===0?m.leather:m.wood,x,x+.218,-12.839,12.939,y+.011);
  }
  for (const z of [-9.791,8.382]) {
    for(const x of [17.41,19.068]) box(m.bronze,x,y+.198,z,.132,.4,.619);
    for(let i=0;i<5;i++) box(m.oak,18.239,y+.421,z+(i-2)*.126,2.227,.071,.115);
  }
  box(m.bronze,4.862,y+1.523,-2.31,.073,.61,1.247);
  print(k,east,m.opal,'21',[2.31,y+1.523,4.907],.416,.291);
}
