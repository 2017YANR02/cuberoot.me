import { board, box, ellipse, loft, pad, panel, pi, plain, post, profile, rounded, signs, turn, width, type Studio }
  from './space-shanghai-raffles-one-kit';
import { lounge, mug, tree } from './space-shanghai-raffles-one-fittings';

function pantryWall(k: Studio) {
  const {m}=k;
  const f=profile(width-.079,-9.591,pi/2);
  // Beverage wall and a pair of lit shelves on the way in.
  box(m.stone,0,1.582,.028,6.748,3.179,.051,f);
  box(m.wenge,.603,2.508,.163,5.395,1.368,.305,f);
  for(let i=0; i<44; i++) box(m.walnut,1.699+i*.036,2.51,.346,.023,1.353,.067,f);
  box(m.warm,.597,1.834,.279,5.234,.034,.022,f);
  box(m.ink,.623,.073,.327,5.409,.146,.553,f);
  box(m.taupe,.631,.494,.35,5.394,.702,.614,f);
  for (let i=0; i<9; i++) {
    const x=-1.739+i*.591;
    box(m.walnut,x,.489,.669,.58,.681,.024,f);
    box(m.bronze,x,.757,.688,.268,.019,.026,f);
  }
  box(m.stone,.631,.871,.36,5.433,.068,.69,f);
  const end = turn(f,-2.731,0,0);
  box(m.taupe,0,1.566,.263,1.291,3.142,.476,end);
  for(const s of signs) box(m.walnut,s*.621,1.592,.514,.041,3.169,.245,end);
  for (let row=0; row<3; row++) {
    const y=.624+row*.518;
    box(m.walnut,0,y,.576,1.214,.043,.277,end);
    box(m.warm,0,y+.481,.603,1.171,.023,.019,end);
    for(let i=0;i<5;i++) {
      const x=(i-2)*.219;
      const mat=[m.rust,m.coral,m.amber,m.ivory,m.cyan][(row+i*3)%5];
      loft(mat,end,x,.564,rounded(.138,.097,.023,1),
        [[y+.023,.822],[y+.143,1],[y+.246,.909]]);
      panel(m.porcelain,x,y+.141,.614,.076,.052,end);
      box(m.bronze,x,y+.246,.563,.137,.013,.059,end);
    }
  }
  box(m.walnut,0,2.175,.568,1.243,.067,.238,end);

  const brew=turn(f,-1.241,.394,0);
  box(m.ink,0,1.169,0,.544,.534,.407,brew);
  box(m.nickel,0,1.367,.204,.511,.157,.109,brew);
  box(m.screen,0,1.378,.264,.281,.079,.017,brew);
  box(m.cyan,0,1.374,.277,.093,.012,.011,brew);
  box(m.nickel,0,.935,.191,.445,.061,.275,brew);
  for(const s of signs) {
    post(m.nickel,.111*s,1.253,.249,.022,.113,8,.022,brew);
    mug(k,brew,.111*s,.964,.227,m.porcelain);
  }
  box(m.ink,1.514,.909,.399,.874,.012,.372,f);
  box(m.nickel,1.518,.915,.399,.778,.007,.316,f);
  box(m.charcoal,1.527,.918,.4,.698,.005,.243,f);
  m.nickel.chain([f(1.539,.902,.16),f(1.539,1.242,.16),f(1.539,1.271,.201),
    f(1.539,1.271,.388),f(1.539,1.236,.408)],.033,7);
  for (let i=0; i<3; i++) {
    const x=.251+i*.226;
    post(m.ivory,x,1.021,.352,.08,.231,10,.082,f);
    post(m.walnut,x,1.149,.352,.084,.022,11,.083,f);
  }
}

function island(k: Studio) {
  const {m}=k;
  const x=30.011, z=-9.74;
  const counter = profile(x,z,pi/2);
  const sides=rounded(4.027,.71,.329,9);
  loft(m.wenge,counter,0,0,sides,[[0,.954],[.065,.981],[1.012,1]]);
  for (const s of signs) {
    const foot=turn(counter,s*1.652,0,s*pi/2);
    for (let i=0; i<20; i++) {
      const a=i*pi/19;
      box(m.walnut,.356*Math.cos(a),.557,-.354*Math.sin(a),.021,.935,.022,foot);
    }
  }
  loft(m.stone,counter,0,.104,rounded(4.312,1.096,.507,8),[[1.011,.984],[1.034,1],[1.078,1]]);
  for (let i=0; i<4; i++) {
    const chair=profile(x-.912,z+(i-1.5)*.859,-pi/2);
    // Powder-coated bent rod stools with white scooped shells.
    for (const s of signs) m.ink.chain([chair(.188*s,.721,-.149),chair(.218*s,.033,-.222),
      chair(.216*s,.024,.219),chair(.179*s,.718,.154)],.019,6);
    m.ink.strut(chair(-.211,.297,.194),chair(.211,.297,.194),.023,6);
    pad(m.porcelain,chair,0,.721,0,.46,.066,.421);
    const shell: [number,number][]=[];
    for (let j=0; j<=8; j++) {
      const a=(j-4)*.271;
      shell.push([.251*Math.sin(a),-.223*Math.cos(a)]);
    }
    for (let j=0; j<8; j++) {
      const [a,c]=shell[j], [b,d]=shell[j+1];
      const h1=.804+.172*Math.sin(pi*j/8), h2=.804+.172*Math.sin(pi*(j+1)/8);
      m.porcelain.quad(chair(a,.712,c),chair(b,.712,d),chair(b,h2,d-.06),chair(a,h1,c-.06));
      m.porcelain.quad(chair(b,.71,d-.023),chair(a,.71,c-.023),chair(a,h1,c-.083),chair(b,h2,d-.083));
      m.porcelain.quad(chair(a,h1,c-.06),chair(b,h2,d-.06),chair(b,h2,d-.083),chair(a,h1,c-.083));
    }
  }
  tree(k,30.046,1.078,-11.178,.873,m.taupe,6);
  mug(k,counter,.512,1.078,.29,m.ivory);
  mug(k,counter,1.396,1.078,.216,m.ink);
  tree(k,32.357,0,-12.171,1.62,m.charcoal,8);
}

function banquette(k: Studio) {
  const {m}=k;
  const x=board+.095;
  const seat = profile(x,-8.323,-pi/2);
  box(m.walnut,0,.209,.382,3.934,.263,.621,seat);
  box(m.ink,0,.066,.316,3.813,.132,.516,seat);
  box(m.bronze,0,1.763,.036,4.039,2.807,.081,seat);
  box(m.taupe,0,1.964,.082,3.949,2.119,.026,seat);
  box(m.warm,0,2.988,.201,3.932,.021,.066,seat);
  for (const s of signs) {
    pad(m.amber,seat,s*.973,.411,.391,1.929,.14,.612);
    box(m.rust,s*.975,.675,.173,1.93,.518,.151,seat);
    for(let j=0; j<14; j++) box(m.walnut,s*(.089+j*.137),.682,.254,.011,.509,.011,seat);
    box(m.bronze,s*2.014,1.576,.441,.077,3.177,.93,seat);
    for (let j=0; j<9; j++) {
      box(m.bronze,s*1.98,1.977,.189+j*.079,.025,2.12,.027,seat);
    }
    const i=turn(seat,s*.903,1.183,0);
    post(m.charcoal,0,.0225,0,.293,.045,16,.285,i);
    post(m.ink,0,.362,0,.031,.658,8,.031,i);
    post(m.walnut,0,.685,0,.361,.051,20,.363,i);
    post(m.darkStone,0,.71,0,.374,.021,20,.371,i);
    if (s<0) mug(k,i,.073,.722,.107,m.ivory);
  }
  box(m.bronze,0,3.068,.467,4.069,.193,.976,seat);
  lounge(k,profile(x+1.948,-9.263,pi*.42),m.amber);
  const f=profile(x+1.963,-7.393,.152);
  loft(m.wenge,f,0,0,rounded(.64,.571,.179),[[0,.853],[.069,.986],[.329,1]]);
  pad(m.amber,f,0,.328,0,.671,.159,.609);
  loft(m.bronze,plain,25.941,-11.945,ellipse(.464,.464,12),[[0,.746],[.438,1]]);
  pad(m.rust,plain,25.941,.458,-11.945,.51,.124,.51);
}

export function pantry(k: Studio) {
  pantryWall(k); island(k); banquette(k);
}
