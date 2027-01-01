import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { Face, Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Canopy, Crew } from './space-shanghai-huabin-yuannan-lane';
import {
  former600, former602, gateLine, officeLots, officeRect, opening, passageBase, passageRibs,
  passageRise, passageWidth, railV, vergeTrees, westRails, westWalls, westWallV, worksFence,
} from './space-shanghai-huabin-yuannan-lane-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function plate({m,site}:Crew,f:Face,font:Font,text:string) {
  box(f,m.white,0,1.826,.023,.367,.261,.034);
  box(f,m.shade,0,1.826,.051,.34,.233,.032);
  printSign(site.g,f,font,text,[0,1.849,.082],.283,.135,m.white.material);
}

function railings({m,frame,panel}:Crew) {
  const [a,b]=westRails;
  const f=frame([a,railV]),width=b-a;
  for(const y of [.428,.732,1.049])
    m.steel.strut(f(0,y),f(width,y),.042,6);
  const count=Math.round(width/2.04);
  for(let i=0;i<=count;i++) {
    const p=shift(f,i*width/count,0);
    box(p,m.iron,0,.623,0,.072,.976,.082);
    box(p,m.iron,0,1.114,0,.13,.055,.123);
    for(const y of [.428,.732,1.049])box(p,m.grey,0,y,0,.092,.078,.116);
  }
  for(const w of [...westWalls,...worksFence]) {
    const wall=panel(w),span=w.width,n=Math.ceil(span/5.79);
    box(wall,m.stucco,0,1.079,0,span,2.167,.209);
    box(wall,m.grey,0,.255,0,span,.264,.263);
    box(wall,m.edge,0,2.173,0,span,.062,.254);
    for(let i=0;i<n;i++) {
      const x=(i/n-.5)*span;
      box(wall,m.stucco,x,1.203,0,.363,2.241,.324);
      box(wall,m.tile,x,2.333,0,.414,.09,.38);
    }
  }
  // A row of red inset pavers stops either side of the driveways.
  for(const [start,stop] of [[-284.418,-221.771],[-211.474,-178.788]]) {
    const count=Math.ceil((stop-start)/1.866),step=(stop-start)/count;
    for(let i=0;i<count;i++)
      box(frame([start+(i+.5)*step,-7.168]),m.edge,0,.164,0,step-.029,.014,.294);
  }
  for(const pos of [-275.357,-250.583]) {
    const board=frame([pos,westWallV]);
    box(board,m.white,0,1.322,.139,1.832,.979,.084);
    sheet(m.yellow,board,.891,1.756,-.852,.852,.206);
    sheet(m.grass,board,.891,1.014,-.852,.852,.221);
    m.grass.triangle(board(-.851,1.01,.231),board(.241,1.01,.231),board(-.491,1.46,.231));
    m.shade.triangle(board(-.321,1.01,.237),board(.821,1.01,.237),board(.226,1.352,.237));
  }
}

// A single rust-red hall faces the road at no. 600. Its lower tier
// has no row of windows: only the corner window beside the iron gate.
function offices({site,m,local,frame}:Crew) {
  const rust=site.finish('Rust red facade',0x985240,.049,.742,.039);
  const buff=site.finish('Pale service rooms',0xcac5b5,.057,.763,.04);
  for(const office of officeLots) {
    const {centre,angle,w,d,height:h,record}=office;
    const front=record===459315,blue=record===459323,pale=record===459321;
    const outline=officeRect(office).map(local);
    const basis=frame(centre,angle);
    site.g.extrude({points:outline},-.27,h+.197,blue||pale?buff:rust);
    box(basis,blue?m.blue:m.iron,0,h-.072,0,w+.437,.167,d+.513);
    if(!blue)box(basis,m.grey,0,h+.046,0,w-.174,.078,d-.174);
    const floors=blue?3:pale?1:2,step=(h-.514)/floors;
    const wall=(f:Face,span:number,direct:boolean)=>{
      const bays=Math.max(1,Math.round(span/(blue?4.27:5.45)));
      const pitch=span/bays;
      box(f,m.iron,0,.222,.024,span,.353,.103);
      for(let i=0;i<bays;i++) {
        const x=pitch*(i+.5)-span*.5,r=Math.min(pitch*.277,blue?1.477:1.108);
        for(let n=0;n<floors;n++) {
          if(front&&direct&&n===0&&i<bays-1)continue;
          const y=.513+n*step,door=!direct&&n===0&&bays>1&&i===0;
          const lo=door?.097:y+.768,hi=y+step-.627;
          sheet(m.iron,f,lo-.074,hi+.071,x-r-.076,x+r+.076,.053);
          sheet(m.window,f,lo,hi,x-r,x+r,.088,i*2,n,i*2+2,n+1);
          sheet(m.iron,f,lo,hi,x-.034,x+.034,.107);
          if(door) {
            box(f,m.grey,x,hi+.144,.283,r*2+.184,.127,.626);
            for(const sign of [-1,1]){
              box(f,m.iron,x+sign*(r+.064),hi*.5,.106,.091,hi,.097);
              box(f,m.steel,x+sign*.135,1.126,.153,.042,.518,.066);
            }
            box(f,m.grey,x,.096,.231,r*2+.289,.073,.466);
            sheet(m.iron,f,hi-.418,hi-.363,x-r,x+r,.135);
          } else {
            sheet(m.grey,f,lo-.095,lo-.029,x-r-.108,x+r+.108,.143);
            if(!front)sheet(m.iron,f,hi-.414,hi-.356,x-r,x+r,.124);
          }
        }
        if(i%2===1)m.iron.strut(f(x-pitch*.5,.067,.122),f(x-pitch*.5,h-.14,.122),.104);
      }
    };
    for(const sign of [-1,1]){
      wall(shift(basis,0,sign*d*.5,sign>0?0:Math.PI),w,front&&sign>0);
      wall(shift(basis,sign*w*.5,0,-sign*Math.PI/2),d,false);
    }
    if(blue)for(let i=0;i<8;i++)box(basis,m.steel,-w*.423+i*2.11,h+.031,0,.047,.064,d+.36);
    if(pale)for(const u of [-2.277,2.277]) {
      box(basis,m.steel,u,h+.298,-.214,1.825,.533,1.411);
      box(basis,m.white,u,h+.569,-.214,1.942,.064,1.503);
      for(let j=0;j<4;j++)
        sheet(m.iron,basis,h+.121+j*.095,h+.172+j*.095,u-.798,u+.798,.526);
    }
  }
}

function ironGate(scene:Crew,font:Font) {
  const {frame,m}=scene,f=frame([former600,westWallV]);
  for(const s of [-1,1]) {
    const pier=shift(f,s*3.692,0);
    box(pier,m.plum,0,1.306,0,.583,2.623,.619);
    box(pier,m.iron,0,2.628,0,.651,.092,.698);
    box(pier,m.lamp,0,2.219,.392,.151,.304,.214);
    box(pier,m.iron,0,2.386,.392,.216,.066,.262);
    if(s===1)plate(scene,shift(pier,0,.309),font,'600');
    box(f,m.iron,s*1.723,.966,0,3.359,.639,.138);
    for(let j=0;j<15;j++) {
      const x=s*(j+.5)*.224,h=2.138+.135*Math.cos(Math.PI*j/14);
      m.iron.strut(f(x,.157),f(x,h),.052);
    }
    box(f,m.iron,s*1.712,.179,0,3.396,.092,.127);
    m.iron.chain(Array.from({length:11},(_,i)=>f(i*.337*s,2.144+.135*Math.cos(Math.PI*i/10))),.083);
  }
  box(f,m.iron,0,1.179,0,.126,2.189,.181);
}

function passage(scene:Crew,font:Font) {
  const {site,m,frame}=scene;
  const f=frame([former602,0]),half=passageWidth*.5;
  const brown=new Members(site.g,site.finish('Corrugated roof',0xa37457,.162,.735,.056));
  const point=(k:number,v:number,y=0)=> {
    const t=k/8-1;
    return f(half*t,passageBase+passageRise*(1-t*t)+y,v);
  };
  function roofSegment(a:number,b:number) {
    for(let k=0;k<16;k++){
      brown.quad(point(k,a,.084),point(k+1,a,.084),point(k+1,b,.084),point(k,b,.084));
      m.grey.quad(point(k,b),point(k+1,b),point(k+1,a),point(k,a));
    }
  }
  for(const [i,v] of passageRibs.entries()) {
    for(const s of [-1,1]) {
      const x=s*half;
      m.iron.strut(f(x,.062,v),f(x,passageBase,v),i?.173:.221);
      m.steel.strut(f(x,passageBase-.727,v),f(x-s*1.198,passageBase+.472,v),.079);
      m.iron.strut(f(x,passageBase,v),f(x-s*1.198,passageBase+.472,v),.09);
      box(f,m.grey,x,.222,v,.286,.364,.29);
      box(f,m.iron,x,passageBase,v,.297,.249,.317);
    }
    m.iron.chain(Array.from({length:17},(_,j)=>point(j,v)),.102);
    m.iron.strut(f(-half,passageBase-.062,v),f(half,passageBase-.062,v),.064);
    for(let k=2;k<=14;k+=2) {
      const x=half*(k/8-1);
      m.steel.strut(f(x,passageBase-.062,v),point(k,v,-.034),.041);
    }
    if(i===0)continue;
    const front=passageRibs[i-1],cap=v+(front-v)*.118;
    roofSegment(front,cap);
    for(let k=0;k<=16;k+=4)m.steel.strut(point(k,front,-.1),point(k,v,-.1),.091);
    for(const s of [-1,1])
      m.iron.strut(f(s*half,passageBase+.026,front),f(s*half,passageBase+.026,v),.162);
  }
  for(const s of [-1,1]) {
    const post=shift(f,s*4.704,gateLine);
    box(post,m.white,0,1.263,0,.682,2.717,.659);
    for(let i=0;i<14;i++)sheet(m.grey,post,.312+i*.163,.319+i*.163,-.339,.339,.334);
    for(const u of [-.166,0,.166])sheet(m.grey,post,.301,2.616,u-.005,u+.005,.336);
    if(s<0)plate(scene,shift(post,0,.334),font,'602');
    const span=4.478-opening*.5;
    const gate=shift(f,s*(opening*.5+span*.5),gateLine);
    box(gate,m.iron,0,.719,0,span,1.147,.158);
    for(const t of [-1,1])
      box(gate,m.iron,t*(span/2-.043),1.165,0,.092,2.097,.153);
    for(const y of [1.35,1.842,2.058])box(gate,m.iron,0,y,0,span,.067,.109);
    for(let j=0;j<18;j++) {
      const u=span*((j+.5)/18-.5);
      box(gate,m.iron,u,1.749,0,.04,.918,.04);
      box(gate,m.grey,u,.711,.087,.021,.977,.018);
    }
  }
  brown.flush();
}

export function westernLots(scene:Crew,trees:Canopy,font:Font) {
  railings(scene);
  offices(scene);
  ironGate(scene,font);
  passage(scene,font);
  vergeTrees.forEach((p:Point,i)=>{
    const [x,z]=scene.local(p);
    trees.tree([x,.019,z],7.397+(i%5)*.571,2.943+(i%7)*.159,5);
    if(i%2)trees.plants.bush(x,.063,z,1.332,.848,i%4===1);
  });
}
