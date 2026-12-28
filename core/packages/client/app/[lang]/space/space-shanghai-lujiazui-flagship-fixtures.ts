import * as THREE from 'three';
import { front, localFace, onFace, planPoint, type Face } from './space-shanghai-block';
import type { Store } from './space-shanghai-lujiazui-flagship-kit';
import { goods, type Goods } from './space-shanghai-lujiazui-flagship-goods';
import { bay, perimeter, retailFloor, storeFace } from './space-shanghai-lujiazui-flagship-plan';

function cabinet(k:Store,stock:Goods,f:Face,w:number,section:number,index:number) {
  const {m,board}=k;
  const accent=stock.tone(section,0);
  const panel=section===1?m.graphite:m.bone;
  board(f,0,.19,.388,w-.064,.181,.603,m.graphite);
  board(f,0,.392,.43,w,.225,.676,m.timber);
  board(f,0,2.089,.127,w-.093,3.421,.092,accent);
  board(f,0,3.659,.426,w+.012,.179,.728,panel);
  board(f,0,3.518,.653,w-.162,.054,.124,m.opal);
  for(const side of [-1,1]) {
    board(f,side*(w/2-.041),2.034,.425,.087,3.263,.632,panel);
    board(f,side*(w/2-.042),2.073,.754,.035,3.164,.025,m.brass);
    board(f,side*(w/2-.108),2.035,.189,.033,3.176,.036,m.brass);
  }
  const hangs=((section===2&&index%3===0)||(section===0&&index===1));
  if(hangs)stock.apparel(f,w-.125,.686,.455,section);
  for(let row=0;row<5;row++) {
    if(hangs&&(row===1||row===2)) continue;
    const level=.535+row*.593;
    board(f,0,level-.034,.459,w-.073,.068,.607,panel);
    board(f,0,level-.029,.768,w-.194,.039,.025,m.brass);
    board(f,-w*.169,level-.033,.786,.166,.061,.014,m.bone);
    if(hangs&&row===0)continue;
    const set=(index*11+row*3)%7;
    if(set===2||set===4) {
      for(let a=0;a<6;a++){
        const x=(a-2.5)*(w-.29)/6;
        stock.tin(f,x,level,.494,.183+.013*(a%3),stock.tone(section,Math.floor(a/2)+index));
      }
    } else if(set===1&&row<3) {
      for(let a=0;a<4;a++)
        stock.bag(f,(a-1.5)*(w-.267)/4,level,.492,.363,stock.tone(section,index+a));
    } else {
      const n=4+(row+index)%3,pitch=(w-.302)/n;
      for(let a=0;a<n;a++) {
        const colour=stock.tone(section,index+row+Math.floor(a/2));
        stock.pack(f,(a-(n-1)/2)*pitch,level,.496,pitch*.858,.333+.055*((a+row)%3),.327,colour,a%3===0);
      }
    }
  }
}

function mirror(k:Store) {
  const {g,m,board}=k,f=bay(14.3,-6.977,Math.PI/2);
  board(f,0,1.965,.163,2.42,3.59,.266,m.indigo);
  board(f,0,.18,.31,2.4,.159,.47,m.timber);
  for(const [r,y,z,t] of [[1.013,1.814,.287,.044],[.926,1.814,.306,.022]] as const) {
    onFace(g,f,new THREE.TorusGeometry(r,t,6,36).scale(.834,1.38,1).translate(0,y,z),t>.03?m.brass:m.opal);
  }
  // The fitting mirror retains a soft coloured reflection without an
  // additional camera or a render target.
  onFace(g,f,new THREE.CircleGeometry(.924,36).scale(.834,1.38,1).translate(0,1.814,.318),m.glass);
  onFace(g,f,new THREE.CircleGeometry(.946,36).scale(.834,1.38,1).translate(0,1.814,.305),m.sky);
  for(const s of [-1,1]) {
    board(f,s*1.042,1.793,.424,.079,2.576,.109,m.opal);
    for(const y of [.461,3.112])board(f,s*1.042,y,.412,.163,.088,.18,m.brass);
  }
}

function checkout(k:Store,stock:Goods) {
  const {m,board,shelf}=k;
  const f=bay(-8.64,11.49,-Math.PI/2);
  shelf(f,7.368,.785,retailFloor,.116,m.graphite,.168);
  shelf(f,7.517,.854,.213,.752,m.timber,.179);
  shelf(f,7.608,.958,.948,.087,m.bone,.19);
  for(const y of [.271,.897])board(f,0,y,.437,7.156,.037,.022,m.brass);
  const rear=bay(-10.487,11.49,-Math.PI/2);
  board(rear,0,1.875,.135,7.914,3.412,.151,m.graphite);
  board(rear,0,3.381,.334,8.133,.161,.541,m.timber);
  board(rear,0,3.282,.532,7.974,.042,.098,m.lamp);
  for(let j=-1;j<=1;j++) {
    const x=j*2.396;
    // Framed back panel, till, customer display, receipt printer,
    // scanner and the trimmed kick panel on the paying side.
    board(rear,x,1.788,.226,2.241,2.715,.072,m.indigo);
    board(rear,x,2.067,.278,2.023,1.91,.043,m.teal);
    for(const s of [-1,1]) {
      board(rear,x+s*1.058,1.792,.317,.023,2.648,.062,m.brass);
      board(rear,x,2.073+s*.971,.318,2.126,.028,.058,m.brass);
    }
    for(let j=-5;j<=5;j++) {
      const h=.213+.739*Math.pow(Math.cos(j*.968+.146*x),2);
      board(rear,x+j*.177,1.217+h/2,.325,.171,h,.059,m.indigo);
      board(rear,x+j*.177,1.202+h,.36,.141,.021,.023,m.opal);
      if(h>.46)board(rear,x+j*.177,1.08+h,.357,.084,.03,.016,m.sky);
    }
    for(const s of [-1,1])board(f,x+s*1.137,.585,.435,.049,.567,.028,m.brass);
    board(f,x,.595,.439,2.032,.461,.022,m.crimson);
    board(f,x,.596,.456,1.987,.411,.018,m.timber);
    board(f,x,1.057,-.127,.421,.048,.337,m.graphite);
    board(f,x,1.212,-.147,.08,.282,.069,m.brass);
    board(f,x,1.417,-.146,.529,.307,.073,m.graphite);
    board(f,x,1.417,-.185,.472,.256,.011,m.sky);
    board(f,x,1.385,-.104,.36,.137,.018,m.indigo);
    board(f,x+.521,1.146,-.086,.223,.222,.205,m.graphite);
    board(f,x+.521,1.228,.016,.166,.028,.01,m.brass);
    board(f,x+.521,1.263,-.103,.129,.012,.083,m.bone);
    board(f,x-.511,1.057,.148,.158,.041,.265,m.graphite);
    board(f,x-.511,1.081,.138,.14,.011,.176,m.teal);
    stock.bag(f,x-.913,1.035,-.068,.308,stock.tone(0,j+3));
  }
  // Low shelves on the staff side of the cash wrap.
  board(rear,0,.146,.41,7.405,.092,.364,m.graphite);
  board(rear,0,.536,.433,7.508,.817,.414,m.timber);
  board(rear,0,.977,.441,7.628,.071,.489,m.bone);
  for(let j=-4;j<=4;j++) {
    board(rear,j*.827,.574,.644,.814,.71,.028,m.maple);
    board(rear,j*.827,.814,.675,.197,.039,.049,m.brass);
  }
  for(const s of [-1,1]) {
    const end=bay(-8.67,11.49+4.017*s);
    for(let i=0;i<2;i++) {
      const y=.69+.565*i;
      board(end,0,y,0,1.131,.069,.471,m.timber);
      for(const j of [-1,0,1])
        stock.pack(end,j*.347,y+.0345,0,.29,.324,.275,stock.tone(0,j+3+i),true);
    }
    for(const side of [-1,1])board(end,side*.524,.769,0,.073,1.338,.427,m.brass);
  }
}

// The large central exhibit and the rear group are deliberately represented
// by their stepped supports and retail tables only.
function centre(k:Store,stock:Goods) {
  const {m,ellipse,drum}=k;
  for(const big of [true,false]) {
    const f=big?bay(-.58,5.18):bay(.47,-3.32);
    const hue=big?m.timber:m.graphite;
    if(!big)ellipse(f,6.345,6.171,.096,.009,m.graphite,48);
    const radius=big?2.012:1.688;
    drum(f(0,.165),radius*2-.16,.13,m.graphite,40);
    drum(f(0,.249),radius*2,.057,m.brass,40);
    drum(f(0,.442),radius*2-.122,.361,hue,40);
    drum(f(0,.649),radius*2,.081,big?m.bone:m.indigo,40);
    drum(f(0,.916),radius*2-.878,.483,hue,40);
    drum(f(0,1.158),radius*2-.823,.064,big?m.bone:m.sky,40);
    drum(f(0,1.402),radius*2-1.707,.442,big?m.rose:m.indigo,36);
    drum(f(0,1.639),radius*2-1.621,.068,m.brass,36);
    for(const row of [0,1]) {
      const n=big?(row?17:24):(row?13:19);
      const r=radius-.238-.426*row;
      for(let j=0;j<n;j++) {
        const angle=(j+(row?.43:0))*Math.PI*2/n;
        const p=planPoint(f,r*Math.sin(angle),r*Math.cos(angle));
        const face=localFace(...p,-angle);
        const c=stock.tone(big?0:1,Math.floor(j/3)+row*2);
        const y=row?1.19:.6895;
        if(!row&&j%2===1)stock.satchel(face,0,y,0,c);
        else if(row&&j%3===1)stock.tin(face,0,y,0,.224,c);
        else stock.pack(face,0,y,0,.307,.268+.046*(j%3),.249,c,j%2===0);
      }
    }
    for(let j=0;j<8;j++) {
      const a=Math.PI*j/4, r=big?.788:.573;
      const at=localFace(...planPoint(f,r*Math.sin(a),r*Math.cos(a)),-a);
      if(j%2)stock.bag(at,0,1.673,0,.279,stock.tone(big?0:2,j));
      else stock.tin(at,0,1.673,0,.202,big?m.rose:m.teal);
    }
  }
  // Two interleaved display heights, kept clear of the through aisle.
  for(const [u,v,a] of [[2.078,6.643,-.821],[-3.371,3.941,2.146]]) {
    const f=bay(u,v,a);
    for(const [x,z,w,d,y] of [[-.135,0,2.175,.868,.863],[.191,.731,1.717,.777,.572]]) {
      const at:Face=(i,h,j=0)=>f(i+x,h,j+z);
      k.shelf(at,w,d,y,.082,m.maple,.103);
      for(const s of [-1,1]) {
        k.board(at,s*(w/2-.167),(y+.1)/2,0,.075,y-.091,d-.117,m.timber);
        k.board(at,s*(w/2-.167),.154,0,.131,.109,d-.097,m.brass);
      }
      for(let j=-2;j<=2;j++) {
        const colour=stock.tone(3,j+4);
        if(y>.8)stock.satchel(at,j*.394,y+.082,0,colour);
        else stock.pack(at,j*.302,y+.082,0,.246,.284,.24,colour,false);
      }
    }
  }
}

function islands(k:Store,stock:Goods) {
  const {m,ellipse,board,shelf}=k;
  for(const [u,v,section] of [[-3.905,10.611,0],[11.01,-6.243,2]]) {
    const f=bay(u,v,.207);
    ellipse(f,1.446,2.69,.1,.138,m.graphite,20,3.2);
    ellipse(f,1.54,2.742,.236,.512,m.timber,20,3.2);
    ellipse(f,1.635,2.827,.733,.091,m.maple,20,3.2);
    ellipse(f,.994,1.781,.811,.49,stock.tone(section,0),20,3.4);
    ellipse(f,1.139,1.957,1.287,.079,m.bone,20,3.4);
    for(let i=-2;i<=2;i++)stock.bag(f,0,1.366,i*.349,.357,stock.tone(section,i+2));
    for(const side of [-1,1])for(let i=-2;i<=2;i++)
      stock.tin(f,side*.625,.824,i*.349,.169,stock.tone(section,i+2));
  }
  // Folded apparel on low presentation tables by the far wall.
  for(const [u,v,section] of [[-4.65,-10.975,1],[2.508,-10.981,3],[9.727,-10.536,2]]) {
    const f=bay(u,v);
    shelf(f,2.819,.985,.1,.102,m.graphite);
    shelf(f,2.881,1.036,.199,.593,m.timber);
    shelf(f,2.981,1.123,.788,.066,m.maple);
    for(let i=-2;i<=2;i++)for(let j=0;j<4;j++)
      board(f,i*.503,.889+j*.069,.083,.418-.008*j,.068,.593-.022*j,stock.tone(section,i+2+Math.floor(j/2)));
    for(const s of [-1,1]) {
      board(f,s*1.379,1.396,-.37,.047,1.093,.047,m.brass);
      board(f,s*1.379,.888,-.37,.131,.069,.143,m.graphite);
    }
    board(f,0,1.922,-.37,2.799,.085,.071,m.brass);
    board(f,0,1.935,-.37,1.073,.294,.074,stock.tone(section,0));
  }
}

// The original gallery's stocked bays remain at each end. The raised timber
// edges and aluminium price rails are separate, narrow additions only.
function gallery(k:Store) {
  const {m,board}=k;
  for(const s of [-1,1])for(let j=4;j<=7;j++) {
    const r=s<0?24.88:j===7?26.09:27.004;
    const f=storeFace(s*j*.12,r);
    const half=1.545*r/27.004;
    for(const side of [-1,1])board(f,half*side,2.391,.321,.032,4.193,.555,m.brass);
    for(let i=0;i<5;i++) {
      board(f,0,.334+i*.821,.637,half*2-.082,.036,.037,m.brass);
      board(f,-.557,.334+i*.821,.659,.206,.059,.01,m.bone);
    }
  }
}

export function fixtures(k:Store) {
  const stock=goods(k);
  for(let i=0;i<7;i++)cabinet(k,stock,bay(-10.5,-9.78+i*2.583,-Math.PI/2),2.469,i<4?1:3,i);
  for(let i=0;i<8;i++)cabinet(k,stock,bay(-7.349+i*2.478,-13.35),2.378,i<3?1:i<6?3:2,i);
  for(let i=0;i<3;i++)cabinet(k,stock,bay(-7.303+i*2.912,19.153,Math.PI),2.746,0,i);
  cabinet(k,stock,bay(14.3,-9.64,Math.PI/2),2.22,2,1);
  // The two oblique faces bracket the fitting mirror. Keep the angled
  // hangers behind the front trim and away from the approach to the glass.
  cabinet(k,stock,front(perimeter[0],perimeter[1]),3.078,2,3);
  cabinet(k,stock,front(perimeter[2],perimeter[3]),2.458,2,6);
  mirror(k);
  checkout(k,stock);
  centre(k,stock);
  islands(k,stock);
  gallery(k);
}
