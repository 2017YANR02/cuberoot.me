import { box, ellipse, library, loft, pad, panel, pi, plain, post, profile, rounded, salon, signs, turn,
  upright, type Studio } from './space-shanghai-raffles-one-kit';
import { screen, vase } from './space-shanghai-raffles-one-fittings';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

function desk(k: Studio) {
  const {m} = k;
  const front=profile(salon-.091,-8.045,pi/2);
  const center=(salon+library)/2;
  // Curved waterfall ends around a recessed working surface. The low
  // radiused toe and the visitor's ledge differ from the desk behind it.
  const stem=rounded(3.453,.734,.249,5);
  loft(m.bronze,front,0,1.356,stem,[[0,.953],[.126,.958]]);
  loft(m.stone,front,0,1.356,stem,[[.107,.97],[.163,1],[.769,1],[.806,.989]]);
  const edge:Point[]=[];
  for (let i=0; i<=7; i++) {
    const a = (i/14-1)*pi;
    edge.push([-1.451+.229*Math.cos(a),1.376-.243*Math.sin(a)]);
  }
  // A half-return on each end keeps the keyboard side open to the wall.
  const rail = edge.concat(edge.slice().reverse().map(([x,z]):Point=>[-x,z]));
  upright(m.stone,front,rail,.732,1.084,.151);
  upright(m.bronze,front,rail,1.066,1.073,.156);
  loft(m.stone,front,0,1.621,rounded(3.197,.205,.087),[[1.079,1],[1.106,1],[1.118,.992]]);
  box(m.charcoal,.43,.861,1.144,.146,.123,.087,front);
  box(m.charcoal,.43,.987,1.201,.526,.294,.037,front);
  box(m.nickel,.43,.987,1.222,.492,.258,.014,front);
  box(m.charcoal,.43,.984,1.233,.034,.031,.008,front);
  vase(k,salon-1.435,.808,-6.739,.561);
  for (let i=-2; i<=2; i++) {
    const u=1.063*i;
    box(m.plaster,u,1.602,-.001,1.057,3.202,.061,front);
    box(m.nickel,u-.521,.094,.038,.011,.188,.016,front);
  }
  box(m.warm,0,3.097,.068,5.217,.036,.043,front);
  // Red and blue interlocking wall emblem as seen from the core. The
  // small tenant lettering is not legible in the available images.
  for (const side of signs) {
    const color = side<0 ? m.coral : m.cyan;
    const n = 32;
    function point(i:number, r:number):Vec3 {
      const t = (i/n)*2*pi;
      return front(side*.064+r*.232*Math.cos(t),1.963+r*.239*Math.sin(t),.066+.023*side);
    }
    for (let i=0; i<n; i++) color.quad(point(i,.647),point(i,1.031),point(i+1,1.031),point(i+1,.647));
  }
  m.cyan.quad(front(.146,1.861,.091),front(.271,1.729,.091),front(.35,1.729,.091),front(.211,1.913,.091));
  m.cyan.quad(front(.178,2.104,.091),front(.24,2.038,.091),front(.34,2.201,.091),front(.241,2.201,.091));
  box(m.bronze,0,1.609,.057,.526,.014,.023,front);

  const wall=profile(library+.091,-5.409,-pi/2);
  box(m.taupe,2.559,1.593,.042,5.092,3.191,.106,wall);
  box(m.bronze,2.58,.047,.113,5.106,.096,.051,wall);
  for (let i=0; i<4; i++) {
    panel(m.mist,1.304+i*.832,1.655,.106,.823,1.679,wall);
  }
  for (const s of signs) box(m.bronze,2.55,1.65+s*.849,.126,3.356,.021,.05,wall);

  // The screen's vertical flutes curl continuously into the ceiling.
  for (const offset of [.102,4.258]) for (let i=0; i<8; i++) {
    const u=offset+i*.101;
    const rib=[wall(u,.067,.213),wall(u,2.691,.213)];
    for (let j=1; j<=6; j++) {
      const t=j*pi/12;
      rib.push(wall(u,2.691+.383*Math.sin(t),.213+.383*(1-Math.cos(t))));
    }
    rib.push(wall(u,3.074,1.627));
    m.walnut.chain(rib,.042,4,false,.058);
  }
  box(m.porcelain,center,3.151,-8.082,6.281,.103,5.436);
  box(m.nickel,center,3.086,-8.165,2.402,.038,3.709);
  box(m.opal,center,3.062,-8.165,2.289,.024,3.593);
  for (const s of signs) {
    const x=center+1.729*s;
    box(m.ink,x,3.073,-7.941,.096,.061,4.495);
    for(let i=0; i<5; i++) post(m.warm,x,3.04,-6.17-.886*i,.033,.012,8);
  }
}

function display(k: Studio) {
  const {m}=k;
  const f=profile(library+.067,0,-pi/2);
  box(m.walnut,2.721,1.607,.094,5.348,3.218,.177,f);
  const c=1.484;
  box(m.wenge,c,1.749,.199,2.612,2.811,.066,f);
  for (const side of signs) box(m.walnut,c+side*1.302,1.58,.324,.066,3.164,.316,f);
  box(m.wenge,c,.062,.323,2.543,.124,.266,f);
  box(m.ivory,c,.284,.366,2.521,.39,.203,f);
  for (let row=0; row<=5; row++) {
    const y=.512+row*.511;
    box(m.walnut,c,y,.353,2.554,.041,.36,f);
    if (row) box(m.warm,c,y-.026,.498,2.472,.014,.027,f);
    if (row===5) break;
    for(let i=0; i<4; i++) {
      const x=c+(i-1.5)*.605;
      if (row%2===0) {
        box(m.bronze,x,y+.204,.358,.262,.367,.034,f);
        panel(m.ivory,x,y+.204,.378,.242,.348,f);
        panel(m.bronze,x,y+.309,.382,.096,.009,f);
        for(let j=0; j<3; j++) panel(m.taupe,x,y+.262-j*.028,.383,.137-j*.014,.005,f);
        post(m.bronze,x,y+.036,.361,.067,.033,7,.072,f);
      } else {
        post(m.charcoal,x,y+.049,.366,.079,.056,8,.071,f);
        post(m.bronze,x,y+.119,.366,.023,.113,7,.018,f);
        if ((row+i)%3===0) {
          post(m.bronze,x,y+.223,.365,.031,.134,9,.087,f);
          for(const s of signs) m.bronze.chain([f(x+s*.036,y+.173,.359),f(x+s*.11,y+.246,.359),f(x+s*.074,y+.273,.359)],.013);
        } else {
          for (const s of signs) m.bronze.strut(f(x,y+.135,.366),f(x+s*.064,y+.351,.366),.062,4,.026);
        }
      }
    }
  }
  const c2=4.095;
  box(m.walnut,c2,1.591,.317,2.541,3.198,.408,f);
  screen(k,turn(f,c2,.542,0),1.743,.955,1.658,true);
  for (let i=0; i<7; i++) box(m.wenge,5.366,1.605,.18+i*.055,.04,3.187,.021,f);
}

function pendant(k:Studio,x:number,y:number,z:number,r:number,n:number) {
  const {m}=k;
  const vertex=(i:number,offset:number,h:number): Vec3 => {
    const a=2*pi*i/n;
    return [x+(r+offset)*Math.cos(a),y+h,z+(r+offset)*Math.sin(a)];
  };
  for (let i=0; i<n; i++) {
    const j=i+1;
    m.bronze.quad(vertex(i,.034,0),vertex(i,.034,.074),vertex(j,.034,.074),vertex(j,.034,0));
    m.nickel.quad(vertex(j,-.034,0),vertex(j,-.034,.074),vertex(i,-.034,.074),vertex(i,-.034,0));
    m.opal.quad(vertex(i,-.033,0),vertex(i,.033,0),vertex(j,.033,0),vertex(j,-.033,0));
    m.bronze.quad(vertex(i,-.034,.074),vertex(j,-.034,.074),vertex(j,.034,.074),vertex(i,.034,.074));
  }
  for(let i=0; i<3; i++) {
    const [x0,,z0]=vertex(i*n/3,0,.074);
    m.nickel.strut([x0,y+.073,z0],[x0,3.186,z0],.007);
    post(m.bronze,x0,3.185,z0,.021,.033,7);
  }
}

function salonChairs(k: Studio) {
  const {m}=k;
  const f=profile(11.723,-2.633,pi/2);
  loft(m.taupe,f,0,0,rounded(2.994,.749,.311),[[0,.958],[.158,1]]);
  pad(m.ivory,f,0,.196,.006,3.42,.251,.982,32,.35);
  for (const s of signs) {
    const g=turn(f,s*.834,.056,-s*.066);
    pad(m.ivory,g,0,.352,.045,1.733,.223,.959,28,.412);
    pad(m.ivory,g,0,.528,-.291,1.64,.444,.513,28,.57);
    pad(s>0 ? m.rust : m.taupe,turn(g,s*.344,-.019,-s*.324),0,.616,0,.471,.362,.367);
  }
  const chair = profile(8.045,-3.846,-1.065);
  // A continuous, folded S-section on the outer lounge chair.
  const section: Point[] = [[-.48,.096],[-.384,.091],[-.252,.083],[-.123,.095],[.014,.105],
    [.153,.083],[.318,.112],[.412,.164],[.436,.229],[.403,.299],[.319,.347],[.217,.364],
    [.099,.358],[-.039,.328],[-.149,.33],[-.219,.359],[-.262,.425],[-.28,.514],[-.315,.631],
    [-.371,.721],[-.421,.741]];
  upright(m.walnut,(u,y,z=0)=>chair(y,z,u),section,-.357,.357,.159);

  // The other chair is a thick arch with an underslung central saddle.
  const saddle=profile(8.045,-1.286,-2.293);
  const arch: Point[] = [[-.483,-.019],[-.47,-.173],[-.431,-.334],[-.374,-.432],[-.274,-.461],[-.154,-.418],
    [0,-.391],[.154,-.418],[.274,-.461],[.374,-.432],[.431,-.334],[.47,-.173],[.483,-.019]];
  upright(m.rust,(u,y,z=0)=>saddle(u,-z,y),arch,-.346,.334,.127);
  pad(m.rust,saddle,0,.596,-.292,.853,.402,.277,28,.749);
}

function teaTables(k: Studio) {
  const {m}=k;
  for (const [x,y,z,r,a] of [[9.765,.338,-2.416,.735,.49],[9.367,.409,-3.025,.539,-.43]]) {
    const f = profile(x,z,a);
    const path = ellipse(2*r,1.337*r,21).map(([u,v],i):Point => {
      const s = 1+.162*Math.cos(6*pi*i/21);
      return [u*s,v*s];
    });
    loft(m.ink,f,0,0,ellipse(r*.966,r*.893,14),[[0,.908],[y-.031,1]]);
    loft(m.stone,f,0,0,path,[[y-.041,.934],[y-.021,1],[y,.996]]);
  }
  vase(k,9.78,.339,-2.279,.517);
  const book=profile(9.341,-3.012,.193);
  box(m.wenge,0,.42,0,.267,.022,.175,book);
  box(m.porcelain,.002,.438,.004,.257,.015,.17,book);
  box(m.taupe,.005,.45,0,.269,.011,.179,book);
  post(m.bronze,10.113,.369,-2.481,.073,.061,12,.117,plain);
  post(m.ivory,10.113,.398,-2.481,.102,.009,12);
}

export function arrival(k: Studio) {
  desk(k); display(k);
  salonChairs(k); teaTables(k);
  pendant(k,9.937,2.492,-2.279,.783,42);
  pendant(k,9.455,2.638,-2.725,.742,42);
  pendant(k,8.727,2.383,-2.414,.378,30);
}
