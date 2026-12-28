import * as THREE from 'three';
import { amenities } from './space-bund-regent-interiors-amenities';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Plan } from './space-shanghai-block';
import { bob, ceiling, lobby, stair, type Wellness } from './space-shanghai-regent-wellness-kit';

const north = -12.536, south = -4.052;
const doorZ = -6.525;
// Leave the three stacked lift shafts and their landing clear on every
// floor. regentLift fills X[-4.83,.65] north of Z -5.43, over this floor.
const gymZ = -6.326, changingZ = -7.634;
const gymDoor = -6.685, changingDoor = 2.429;
const landing = stair.x + 6*stair.tread;
const opening = 2.65;

function envelope(k: Wellness) {
  const {m,board,slab,wall,recessed} = k;
  const edge: Plan=[
    [stair.x,north],[4.85,north],[4.85,-9.16],[4.861,-9.16],
    [4.861,-7.788],[5.009,-7.788],[5.009,-5.262],[4.861,-5.262],[4.861,south],
    [stair.x,south],[stair.x,stair.far],[landing,stair.far],[landing,stair.near],[stair.x,stair.near],
  ];
  slab(m.shell,edge,.15,lobby-.15);
  board(m.plaster,-3.286,ceiling+.037,-8.294,16.414,.074,8.51);
  wall(m.washed,[stair.x,north],[4.878,north],lobby,ceiling,.092);
  wall(m.washed,[stair.x,south],[4.987,south],lobby,ceiling,.096);
  board(m.walnut,4.889,2.275,-10.802,.121,4.253,3.494);

  wall(m.walnut,[stair.x,-8.89],[-8.472,-8.89],lobby,ceiling,.104);
  wall(m.walnut,[-8.472,-8.89],[-8.472,gymZ],lobby,ceiling,.11);
  board(m.walnut,stair.x+.046,2.286,-5.417,.092,4.239,2.735);
  board(m.walnut,stair.x+.033,.69,-10.684,.079,1.02,3.67);
  board(m.bronze,stair.x+.047,1.199,-10.684,.117,.065,3.667);
  // Routes to the changing and exercise areas branch on either side
  // of the lift bank. There is a separate level link to the wet stair.
  for(const [left,right,p,corridor,w] of [
    [-8.472,-4.83,gymDoor,gymZ,1.408],[.65,4.852,changingDoor,changingZ,1.424]
  ]) {
    for(const [a,b] of [[left,p-w/2],[p+w/2,right]]) {
      board(m.washed,(a+b)/2,2.295,corridor,b-a,4.229,.132);
      board(m.smoke,(a+b)/2,.251,corridor+.063,b-a,.144,.074);
      board(m.gold,(a+b)/2,.334,corridor+.085,b-a,.019,.023);
    }
    board(m.walnut,p,(ceiling+opening)/2,corridor,w,ceiling-opening,.145);
    board(m.maple,p,opening+.166,corridor+.079,w-.091,.208,.04);
    board(m.glow,p,opening+.029,corridor+.046,w-.013,.042,.13);
    for(const side of both) {
      board(m.walnut,p+side*w/2,1.439,corridor,.103,2.515,.23);
      board(m.gold,p+side*(w/2+.033),1.451,corridor+.123,.023,2.53,.043);
      board(m.bronze,p+side*(w/2-.044),1.463,corridor+.107,.037,2.561,.028);
    }
    board(m.bronze,p,.184,corridor,w,.012,.192);
    board(m.gold,p,.189,corridor+.049,w-.041,.011,.017);
  }
  for(const [a,b] of [[-12.44,gymZ],[gymZ,-5.451]]) {
    board(m.walnut,-4.852,2.29,(a+b)/2,.041,4.218,b-a);
    board(m.smoke,-4.881,.239,(a+b)/2,.023,.112,b-a-.019);
  }
  board(m.walnut,.672,2.291,-8.935,.042,4.216,6.944);
  board(m.gold,.699,.287,-8.935,.013,.042,6.922);
  // The original arrival face runs north to south at x=5. Its two flanking
  // veneer boards and four existing downlights are retained by shell.patch.
  for(const side of both) {
    const z=doorZ+side*1.894;
    board(m.walnut,4.891,2.247,z,.081,4.158,1.322);
    board(m.smoke,5.026,.259,z,.139,.157,1.262);
    board(m.gold,5.057,.346,z,.103,.039,1.26);
    board(m.bronze,4.972,1.637,doorZ+side*1.207,.275,2.906,.112);
    board(m.gold,5.122,1.644,doorZ+side*1.207,.029,2.916,.032);
    board(m.walnut,4.874,1.645,doorZ+side*1.084,.157,2.919,.083);
    board(m.wick,4.78,1.759,doorZ+side*1.088,.022,2.177,.018);
  }
  board(m.walnut,4.962,3.741,doorZ,.167,1.427,2.557);
  board(m.bronze,4.983,3.052,doorZ,.259,.084,2.598);
  board(m.gold,5.12,3.048,doorZ,.022,.031,2.609);
  board(m.glow,4.884,3.017,doorZ,.061,.023,2.246);
  board(m.walnut,4.944,4.373,doorZ,.23,.103,5.063);
  board(m.smoke,4.954,.186,doorZ,.144,.014,2.209);
  board(m.gold,4.905,.193,doorZ,.027,.009,2.044);
  for(let j=0;j<11;j++) {
    const x=-10.72+1.347*j;
    board(m.bronze,x,2.176,-4.116,.023,3.945,.038);
    if(j%2===1)recessed(x,ceiling,j===5||j===7?-4.739:-5.93);
  }
  board(m.walnut,-3.279,.281,-4.137,16.251,.211,.107);
  board(m.gold,-3.279,.39,-4.156,16.251,.017,.084);
  board(m.bronze,-3.269,4.071,-4.194,16.286,.204,.207);
  board(m.glow,-3.268,4.189,-4.237,16.281,.029,.17);
  for(const [x,z,depth] of [[3.88,-5.967,3.167],[.123,-4.742,1.167],
    [-3.629,-4.742,1.167],[-7.387,-5.132,2.063]]) {
    board(m.bronze,x,ceiling-.042,z,.071,.09,depth);
    board(m.glow,x,ceiling-.094,z,.034,.017,depth-.132);
  }
  for(const x of [-9.526,-6.059,1.293,3.62]) {
    recessed(x,ceiling,-10.574);
    recessed(x+.188,ceiling,-10.574);
  }
}

// Layer the petals like the tesserae in the floral swimming-area doors.
// Each leaf is a tapered, folded quadrilateral rather than a printed image.
function flowers(k: Wellness,w: number,h: number,seed: number) {
  const {m,board,strip,place} = k;
  board(m.shale,0,0,0,w,h,.068);
  for(let j=0;j<11;j++) {
    const x=w*(bob(11*j+seed+93)-.5)*.762;
    const y=h*(bob(j*13+seed+11)-.5)*.819;
    const r=.072+.068*bob(51+j);
    const hue=j%4===1?m.maple:j%3===0?m.silk:m.garnet;
    place(x,y,.037+j*.0014,0,()=>{
      const petals=5+j%4;
      for(let n=0;n<petals;n++) {
        const a=2*pi*n/petals+.193*j;
        const cs=Math.cos(a),sn=Math.sin(a);
        strip(hue,5,(t,side)=>{
          const u=r*(.12+.91*t);
          const v=r*(.034+.256*Math.sin(t*pi))*(side?1:-1);
          return [cs*u-sn*v,sn*u+cs*v,.004*Math.sin(t*pi)];
        });
      }
      k.add(m.gold,new THREE.CylinderGeometry(.019,.024,.019,7).rotateX(pi/2));
    });
  }
  for(const side of both) {
    board(m.gold,w*.49*side,0,.042,.016,h-.01,.026);
    board(m.gold,0,h*.494*side,.042,w-.031,.016,.026);
  }
}

function shells(k: Wellness) {
  const {m,board,place,rod,disc} = k;
  for(const x of [changingDoor-1.188,changingDoor+1.188]) {
    place(x,1.438,changingZ+.13,0,()=>flowers(k,.791,2.344,Math.round(89*x)));
    for(const sign of both)board(m.bronze,x+.406*sign,1.445,changingZ+.152,.033,2.419,.088);
    const u=x+(x>changingDoor?-.31:.31);
    rod(m.gold,[u,.939,changingZ+.256],[u,1.814,changingZ+.256],.035);
    for(const h of [.966,1.787])board(m.gold,u,h,changingZ+.209,.032,.031,.093);
  }
  // Hinged timber leaf looking into the gym, gold card-reader and bow pull.
  const gx=gymDoor-.631;
  board(m.walnut,gx,1.407,gymZ-.671,.073,2.422,1.184);
  board(m.maple,gx+.044,1.419,gymZ-.67,.021,2.224,1.053);
  k.tube(m.gold,[[gx+.054,.943,gymZ-1.109],[gx+.14,1.129,gymZ-1.097],
    [gx+.166,1.344,gymZ-1.159],[gx+.117,1.517,gymZ-1.136],[gx+.054,1.603,gymZ-1.109]],.021,14);
  board(m.smoke,-5.706,1.353,gymZ+.118,.163,.257,.074);
  board(m.glow,-5.706,1.412,gymZ+.16,.116,.011,.011);
  // A discreet pool pictogram is modelled in brass next to the card reader.
  place(-6.688,0,1.612,0,()=>{
    board(m.walnut,-1.159,1.893,-7.854,1.164,1.402,.111);
    board(m.shell,-1.159,1.893,-7.784,1.017,1.208,.047);
    for(let i=0;i<3;i++) {
      k.tube(m.bronze,Array.from({length:13},(_,j)=>[-1.507+j*.058,
        1.743-.084*i+.029*Math.sin(j*pi/3),-7.746]),.014,18);
    }
    k.add(m.bronze,new THREE.CylinderGeometry(.071,.071,.028,13).rotateX(pi/2),-.979,1.97,-7.741);
    k.tube(m.bronze,[[-1.458,1.835,-7.74],[-1.137,1.967,-7.74],
      [-1.285,2.194,-7.74],[-1.5,2.12,-7.74]],.022,9);
  });
  for(const x of [.795,4.139]) {
    board(m.bronze,x,1.787,changingZ+.146,.082,.933,.119);
    disc(m.glow,x,1.884,changingZ+.282,.054,.609);
    for(const s of both) board(m.bronze,x,1.884+.304*s,changingZ+.232,.126,.041,.213);
  }
}

function pendant(k: Wellness,x: number,z: number,y: number) {
  const {m,board,disc} = k;
  board(m.bronze,x,(ceiling+y)/2,z,.013,ceiling-y,.013);
  disc(m.bronze,x,ceiling-.023,z,.086,.051);
  disc(m.glow,x,y,z,.144,.365,.144,.871,14);
  disc(m.bronze,x,y+.197,z,.141,.032,.141,.656,14);
  disc(m.gold,x,y-.178,z,.157,.021,.157,1,14);
  for(let i=0;i<8;i++) {
    const a=i*pi/4;
    board(m.bronze,x+.146*Math.cos(a),y,z+.146*Math.sin(a),.009,.361,.009);
  }
}

function desk(k: Wellness) {
  const {m,board,box,disc,ring,ball,rod} = k;
  const x=2.826,z=-5.249;
  // Bowed fluted counter and a recessed foot, wrist bands and chilled towels.
  box(m.smoke,x,.244,z,2.528,.126,.613,.039);
  box(m.walnut,x,.674,z,2.559,.776,.622,.091);
  for(let i=0;i<29;i++)board(m.maple,x+(i-14)*.081,.661,z-.303,.053,.689,.056);
  board(m.gold,x,1.048,z,2.565,.044,.64);
  box(m.shell,x,1.103,z,2.647,.085,.704,.038);
  board(m.glow,x,.318,z-.313,2.403,.017,.041);
  board(m.ruby,x,1.897,-4.177,2.592,2.779,.156);
  for(const s of both) {
    board(m.bronze,x+1.312*s,1.896,-4.263,.049,2.823,.104);
    board(m.glow,x+1.344*s,1.891,-4.258,.018,2.729,.046);
    for(let j=0;j<3;j++)pendant(k,x+s*(.777+j*.146),z+(j%2?-.106:.037),2.611+j*.302);
  }
  box(m.bronze,x-.595,1.159,z,.439,.031,.32,.014);
  for(let i=0;i<3;i++) {
    const u=x-.726+i*.132;
    ring(m.aqua,u,1.197,z,.048,.009,.054,false,11);
    board(m.smoke,u,1.201,z-.046,.031,.027,.029);
  }
  for(let j=0;j<3;j++) {
    const u=x+.267,dy=j===2?.101:0;
    k.place(u,1.205+dy,z+(j===2?0:(j-.5)*.122),pi/2,()=>amenities(k).towelRoll(0,0,0,.059,.271));
  }
  disc(m.wet,x+.951,1.256,z+.063,.114,.219,.114,.733,11);
  for(let j=0;j<13;j++) {
    const a=j*2.39996,r=.057+.093*bob(j+38);
    const u=x+.951+Math.cos(a)*r,v=z+.063+Math.sin(a)*r,y=1.458+.19*bob(j+47);
    rod(m.leaf,[x+.951,1.345,z+.063],[u,y,v],.008,.008,false);
    ball(m.garnet,u,y,v,.051,.049,.052,7);
  }
}
export function fitnessEntry(k: Wellness) {
  envelope(k);
  shells(k);
  desk(k);
  pendant(k,-6.603,-5.633,2.92);
  pendant(k,2.538,-8.863,2.995);
}
