import * as THREE from 'three';
import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { bob, ceiling, deck, lobby, riser, soak, stair, type Wellness } from './space-shanghai-regent-wellness-kit';

function stairFlight(k: Wellness) {
  const { m, board, tube, rod } = k;
  const {x,near,far,tread} = stair;
  const width=far-near,z=(near+far)/2;
  const run=tread*6;
  for (let j=0;j<6;j++) {
    const u=x+run-(j+.5)*tread;
    const y=lobby+riser*(j+1);
    board(m.shell,u,(y+.155)/2,z,tread-.0004,y-.155,width);
    board(m.bronze,u+tread/2+.002,y-.024,z,.025,.043,width-.021);
    board(m.glow,u+tread/2+.004,y-.053,z,.018,.017,width-.071);
    for(const d of [.043,.069])board(m.smoke,u+tread/2-d,y+.001,z,.008,.005,width-.194);
  }
  for(const s of both) {
    const v=z+s*(width/2-.078);
    tube(m.gold,[[x+run+.212,1.009,v],[x+run+.19,1.13,v],[x+run-.062,1.171,v],
      [x+.058,deck+.938,v],[x-.243,deck+.946,v],[x-.292,deck+.829,v]],.026,23);
    for(const i of [0,2,5]) {
      const p=x+run-(i+.5)*tread;
      rod(m.bronze,[p,lobby+(i+1)*riser,v],[p,lobby+(i+1)*riser+.867,v],.028);
    }
  }
}

// A frosted privacy screen separates the hot pool from the stretch area.
// Framing stays on the pool side. The gym sees the reverse of the glass.
function screen(k: Wellness) {
  const { m,board,tube,rod } = k;
  k.place(stair.x-.024,deck,-10.654,pi/2,()=>{
    board(m.frost,0,1.563,0,3.664,3.21,.089);
    for(const h of [.078,.415,2.731,3.111])board(m.bronze,0,h,.065,3.699,.059,.037);
    for(let i=-2;i<=2;i++)board(m.walnut,.909*i,1.569,.05,.059,3.154,.106);
    for(let j=0;j<4;j++) {
      const x=(j-1.5)*.909;
      for(const sign of both) {
        const arc=samples<Vec3>(8,t=>[x+sign*.379*Math.sin(pi*t),.472+2.173*t,.079]);
        tube(m.gold,arc,.011,14);
        rod(m.bronze,[x,.887,.076],[x+sign*.326,1.621,.076],.02,.02,false);
        rod(m.bronze,[x,2.287,.076],[x+sign*.326,1.621,.076],.02,.02,false);
      }
      board(m.walnut,x,1.604,.085,.06,.06,.021,0,pi/4);
    }
  });
}

function hotPool(k: Wellness) {
  const {m,board,tube,disc,add} = k;
  const [left,near,right,far] = soak;
  for(let j=0;j<3;j++) {
    const y=deck-.213*(3-j);
    board(m.wet,right-.5,(y+.168)/2,far-.786+j*.298,.917,y-.168,.297);
    board(m.silver,right-.5,y-.022,far-.922+j*.298,.894,.028,.03);
  }
  const handleX=right-1.047;
  tube(m.silver,[[handleX,.537,far-.996],[handleX,1.129,far-.995],[handleX,1.478,far-.699],
    [handleX,1.829,far-.314],[handleX,1.864,far+.104],[handleX,1.683,far+.224],
    [handleX,deck,far+.224]],.026,21);
  disc(m.silver,handleX,deck+.017,far+.224,.079,.039);
  board(m.jadeWall,left+.236,.459,(near+far)/2,.411,.574,far-near-.068);
  board(m.jadeWall,(left+right)/2+.204,.46,near+.221,right-left-.487,.572,.377);
  for(let j=0;j<4;j++) {
    const x=left+.622+j*.614;
    add(m.silver,new THREE.CylinderGeometry(.055,.055,.023,12).rotateX(pi/2),x,.932,near+.029);
    add(m.smoke,new THREE.CylinderGeometry(.035,.035,.021,9).rotateX(pi/2),x,.932,near+.04);
    for(let i=0;i<11;i++) {
      const density=bob(i*17+j+289);
      k.ball(m.crystal,x+.11*Math.sin(2.91*i),1.011+.165*density,
        near+.092+.326*density,.007+.006*bob(j*48+i),.012,.014,6);
    }
  }
  k.recessed(left+.454,ceiling,near+.673);
  k.recessed(right-.567,ceiling,far-.582);
}

// A glazed front and a fully open leaf allow the two-tier cedar benches
// and the stone heater to be seen from the short path beside the plunge pool.
function sauna(k: Wellness) {
  const {m,board,box,rod,disc,place,add,pane} = k;
  const a=-13.816,b=-11.546,c=-6.594,d=-4.146;
  const x=(a+b)/2,z=(c+d)/2,w=b-a,h=d-c;
  board(m.walnut,x,deck+1.591,d,w+.018,3.204,.094);
  board(m.walnut,x,deck+1.592,c,w+.023,3.197,.091);
  board(m.walnut,b,deck+1.592,z,.076,3.199,h);
  board(m.walnut,a,deck+2.766,z,.081,.873,h+.154);
  board(m.bronze,a-.047,deck+2.361,z,.063,.035,h+.164);
  board(m.maple,x,deck+2.324,z,w,.084,h);
  for(let j=0;j<16;j++) {
    const p=deck+.088+j*.142;
    board(m.maple,x,p,d-.074,w-.045,.136,.053);
    board(m.maple,x,p,c+.073,w-.053,.136,.051);
    board(m.maple,b-.072,p,z,.067,.136,h-.216);
  }
  for(let j=0;j<15;j++)board(m.maple,a+.084+j*.142,deck+.021,z,.135,.042,h-.186);
  for(let i=0;i<13;i++)board(m.walnut,a+.083+i*.168,deck+2.265,z,.039,.043,h-.157);
  for(const y of [deck+.432,deck+.838]) {
    const low=y<deck+.5;
    const v=d-(low?.893:.383);
    const width=low?w-.584:w-.212;
    for(let i=0;i<6;i++)board(m.maple,x,y,v+(i-2.5)*.086,width,.049,.081);
    for(const sign of both) {
      board(m.walnut,x+sign*(width/2-.142),y-.049,v,.077,.084,.481);
      for(const side of both)board(m.walnut,x+sign*(width/2-.142),(y+deck)/2,
        v+side*.171,.058,y-deck-.073,.059);
    }
    board(m.walnut,x,y-.077,v-.215,width-.052,.117,.048);
    board(m.glow,x,y-.121,v-.18,width-.116,.019,.018);
  }
  for(let i=0;i<4;i++)board(m.maple,x,deck+1.074+i*.107,d-.156,w-.311,.099,.066,-.176);
  board(m.glow,x,deck+1.493,d-.133,w-.313,.024,.044);
  for(const u of [a+.423,b-.436]) {
    const q=new THREE.CylinderGeometry(.097,.097,.438,16).rotateZ(pi/2);
    add(m.silk,q,u,deck+.959,d-.451);
  }
  for(const p of [c+.082,d-.069,-5.393])board(m.walnut,a,deck+1.174,p,.113,2.363,.077);
  place(a,deck+1.185,-4.823,pi/2,()=>pane(0,0,0,1.087,2.271));
  pane(a+.552,deck+1.193,c+.179,1.036,2.244);
  rod(m.maple,[a+.968,deck+.804,c+.254],[a+.968,deck+1.314,c+.254],.038);
  for(const p of [.844,1.272])board(m.bronze,a+.968,deck+p,c+.218,.031,.028,.098);
  // Open stone basket and the timber rail above the heater.
  const u=b-.411,v=c+.539;
  disc(m.smoke,u,deck+.369,v,.257,.641,.257,.993,18);
  for(let i=0;i<16;i++) {
    const p=2*pi*i/16;
    board(m.bronze,u+Math.cos(p)*.266,deck+.411,v+Math.sin(p)*.266,.017,.59,.017);
  }
  for(let j=0;j<19;j++) {
    const radius=.194*Math.sqrt(j/19),angle=2.4*j;
    k.ball(j%3===0?m.smoke:m.shale,u+radius*Math.cos(angle),deck+.691+.068*bob(j),v+radius*Math.sin(angle),.069,.043,.067,7);
  }
  for(const sign of both)board(m.maple,u+.296*sign,deck+.397,v+.341,.046,.784,.046);
  box(m.maple,u,deck+.811,v+.341,.659,.057,.061,.013);
  board(m.glow,b-.163,deck+2.162,z,.046,.044,h-.572);
  // Keep the wet deck closed where it backs onto the marble lobby wall.
  board(m.jadeWall,-14.726,deck+1.599,-4.077,1.84,3.194,.041);
  board(m.glow,-14.749,ceiling-.117,-4.112,1.594,.025,.045);
}
export function spa(k: Wellness) {
  stairFlight(k);
  screen(k);
  hotPool(k);
  sauna(k);
}
