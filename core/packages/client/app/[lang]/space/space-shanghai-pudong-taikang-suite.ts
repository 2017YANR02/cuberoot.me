import { halves, pi, suite, U, V, type Kit } from './space-shanghai-pudong-taikang-kit';
import { officeLevel, fittings, type Furniture } from './space-shanghai-pudong-taikang-fittings';

// A representative high-zone plan, one floor below the top occupied
// plate. The perimeter glazing, column grid and lift hall use the whole-
// floor drawing. The partition fit-out is an interpretation of listings.
function partitions(k:Kit,f:Furniture) {
  const {m}=k;
  const {piece,screen,tree}=f;
  piece(m.porcelain,3.017,1.55,-17.783,.136,3.1,12.314);
  piece(m.porcelain,20.416,1.55,-2.981,7.747,3.1,.111);
  piece(m.porcelain,16.615,1.55,-12.427,.137,3.1,1.77);
  for(const u of [7.991,10.197]) {
    piece(m.bronze,u,1.329,-11.553,.046,2.667,.226);
    piece(m.bronze,u,2.797,-11.712,.061,.584,.301);
  }
  piece(m.walnut,5.359,1.553,-11.766,4.489,3.089,.105);
  for(let i=0;i<18;i++)piece(m.oak,4.018+i*.193,1.467,-11.852,.096,2.878,.117);
  piece(m.light,5.807,2.996,-11.959,3.74,.056,.041);
  piece(m.marble,5.433,.516,-13.231,2.772,1.031,.876);
  piece(m.bronze,5.433,.145,-13.675,2.731,.077,.031);
  piece(m.walnut,5.433,.782,-13.798,2.509,.083,.396);
  f.deskGear(5.492,-13.612,-1,.825);
  f.taskChair(5.499,-14.358,0,m.frame);
  tree(4.348,-13.22,1.037,.794);
  tree(3.882,-16.017,0,1.517);
  // South partner room, two north rooms and the end conference suite.
  screen(3.059,-17.011,7.584,-17.011,4);
  screen(7.597,-18.551,7.597,-23.827,4);
  screen(16.697,-23.81,16.697,-18.472,4);
  screen(16.697,-17.112,16.697,-14.149,3,true);
  screen(16.697,-12.688,16.697,-11.672,1);
  piece(m.porcelain,20.45,1.544,-16.129,7.574,3.087,.111);
  piece(m.porcelain,20.457,1.539,-9.915,7.59,3.079,.123);
  // A swing leaf is parked along the side of each door reveal.
  for(const [x,z,direction] of [[7.594,-17.026,-1],[16.689,-17.122,1],[16.692,-14.144,1]]) {
    piece(m.frame,x,1.55,z,.061,3.086,.093);
    piece(m.bronze,x+.997*direction,1.253,z,.052,2.493,.054);
    k.wall(m.clear,[x,z],[x+direction*.993,z],suite+.05,suite+2.484);
    piece(m.steel,x+.848*direction,1.16,z+.066,.034,.564,.051);
  }
  // The north recording wall is shared by the meeting and quiet rooms.
  piece(m.blue,16.747,1.56,-7.434,.132,3.069,4.857);
  piece(m.walnut,16.774,1.55,-11.082,.141,3.093,2.514);
  piece(m.bronze,16.632,2.571,-4.091,.219,.061,1.511);
}

function benches(k:Kit,f:Furniture) {
  const {m}=k;
  const {piece,taskChair,deskGear}=f;
  const width=4.401;
  for (const [row,v] of [-14.041,-17.871,-21.543].entries()) {
    const u=12.129;
    piece(m.oak,u,.74,v,width,.057,1.359);
    piece(m.blue,u,.984,v,width-.067,.437,.049);
    piece(m.steel,u,1.205,v,width-.043,.033,.054);
    piece(m.frame,u,.61,v,width-.155,.194,.219);
    for (const s of halves) {
      const x=u+(width/2-.111)*s;
      piece(m.porcelain,x,.686,v,.059,.059,1.33);
      for(const hand of halves) piece(m.steel,x,.334,v+hand*.583,.052,.669,.053);
      for (let i=-1;i<=1;i++) {
        const desk=u+i*1.451;
        deskGear(desk,v+s*.212,s,.77);
        taskChair(desk,v+s*1.002,s===1?pi:0,m.frame);
        piece(m.porcelain,desk+.52,.308,v+s*.291,.277,.617,.463);
        for(let j=1;j<=3;j++) piece(m.frame,desk+.523,.159*j,v+s*.527,.133,.014,.013);
        const setting=(row*4+i+1+(s>0?0:3))%7;
        const x=desk-s*.48, z=v+s*.381;
        if(setting===0 || setting===4) {
          const yaw=setting===0?.16:-.095;
          piece(m.deep,x,.781,z,.213,.024,.316,yaw);
          piece(m.porcelain,x,.795,z,.207,.009,.303,yaw);
          piece(m.bronze,x+.073,.804,z,.012,.011,.16,yaw);
        } else if(setting===1 || setting===3) {
          const cup=setting===1?m.porcelain:m.blue;
          k.lathe(cup,[x,suite+.7685,z],[[.032,0],[.043,.085],[.037,.085],[.031,.018],[0,.018]],9);
          for (let j=0;j<6;j++) {
            const handle=(n:number):[number,number,number]=>[
              x+s*(.034+.029*Math.sin(n*pi/6)),suite+.818+.021*Math.cos(n*pi/6),z,
            ];
            k.bar(cup,handle(j),handle(j+1),.009);
          }
        } else if(setting===5) {
          f.tree(x,z,.769,.511);
        }
      }
    }
  }
  // A paired central strip per work bay and two shallow air slots. Keep
  // the lower diffuser disconnected from the furniture and partitions.
  for(const x of [9.193,12.138,15.123]) {
    for(const s of halves) {
      for(let i=0;i<5;i++) {
        piece(m.light,x+s*.119,3.059,-13.151-i*2.251,.131,.049,2.08);
      }
      piece(m.steel,x+s*.263,3.076,-17.646,.031,.044,11.287);
    }
  }
  for(const x of [5.287,19.38,22.411]) {
    for(let i=0;i<4;i++) {
      const v=-13.536-i*2.913;
      piece(m.steel,x,3.069,v,.324,.065,.221);
      piece(m.light,x,3.035,v,.227,.024,.177);
    }
  }
}

function rooms(k:Kit,f:Furniture) {
  const {m,box,lathe}=k;
  const {piece,lounge,tree,roundTable,globe}=f;
  // The smaller end office has its own meeting and shelving recess.
  piece(m.walnut,3.446,1.239,-20.306,.674,2.478,4.368);
  for(const v of [-21.707,-20.309,-18.911]) {
    piece(m.frame,3.798,1.591,v,.051,1.605,1.313);
    for (const y of [.855,1.572,2.302]) piece(m.oak,3.888,y,v,.21,.054,1.308);
    for(let i=0;i<6;i++) {
      const d=.325+.119*Math.sin(i*2.69-v);
      piece([m.blue,m.marble,m.walnut,m.porcelain][i%4],3.883,.887+d/2,v-.462+i*.121,.161,d,.085);
    }
    piece(m.amber,3.942,2.268,v,.046,.031,1.21);
  }
  roundTable(5.705,-20.413,.673,.607,m.marble);
  lounge(5.687,-19.305,pi,m.blue);
  lounge(5.663,-21.535,0,m.blue);
  globe(5.707,-20.419,2.11,.19);
  tree(6.843,-22.763,0,1.155);

  // Tucked behind the open benches, a glazed partner room with one desk.
  piece(m.walnut,20.693,.716,-13.09,2.777,.114,1.114);
  for (const s of halves)piece(m.frame,20.693+1.218*s,.342,-13.09,.116,.689,.993);
  f.deskGear(20.614,-13.02,1,.78);
  f.taskChair(20.637,-11.976,pi,m.deep);
  lounge(19.89,-14.403,0,m.carpet,.387);
  lounge(21.38,-14.403,0,m.carpet,.387);
  piece(m.oak,20.51,.521,-10.327,4.964,1.042,.585);
  for(let i=0;i<6;i++)piece(m.walnut,18.452+i*.812,.518,-10.641,.014,.903,.046);
  tree(18.446,-10.274,1.047,.838);
  piece(m.light,20.519,2.958,-10.901,5.711,.056,.061);

  // The corner room is kept shallow at the window, with a clear line of
  // sight west to the financial district from in front of the seating.
  piece(m.walnut,18.996,.474,-16.627,3.971,.947,.791);
  piece(m.marble,18.996,.975,-16.622,4.02,.075,.795);
  piece(m.blue,18.711,1.97,-16.217,2.732,1.393,.056);
  for(const x of [17.926,18.714,19.509]) {
    const y=1.512+.374*Math.sin(x*2.016);
    piece(m.bronze,x,y,-16.26,.097,.397,.063);
  }
  piece(m.light,18.72,3.064,-16.698,3.383,.043,.048);
  tree(20.099,-16.682,1.019,.723);
  piece(m.oak,21.281,.742,-18.831,2.799,.093,1.118);
  piece(m.frame,21.281,.417,-19.236,2.471,.573,.079);
  for(const s of halves) piece(m.bronze,21.281+1.209*s,.362,-18.831,.061,.723,.989);
  f.deskGear(21.133,-18.932,1,.793);
  f.taskChair(21.261,-17.825,pi,m.deep);
  lounge(18.442,-20.659,-pi*.369,m.blue);
  lounge(19.997,-20.028,pi*.992,m.blue);
  roundTable(19.613,-21.093,.481,.493,m.marble);
  lathe(m.porcelain,[19.633,suite+.481,-21.091],[[.034,0],[.047,.111],[.035,.111],[.024,.042]],7);
  box(m.oak,[19.371,suite+.495,-21.154],[.22,.027,.139],.743);
  tree(23.099,-22.702,0,1.29);
  // The meeting room is reached from the north corridor. This opening
  // does not interrupt the glazed window bay.
  f.meeting(20.657,-6.591,16.991,4.333,4);
  piece(m.porcelain,20.345,3.02,-6.577,5.093,.048,.346);
  piece(m.light,20.345,2.981,-6.577,4.963,.047,.268);
  for(const s of halves) {
    piece(m.light,20.465,3.065,-6.578+2.751*s,6.245,.047,.071);
  }
  tree(23.292,-3.884,0,1.447);
}

export function taikangSuite(k:Kit) {
  const f=fittings(k,suite);
  officeLevel(k,suite);
  partitions(k,f);
  benches(k,f);
  rooms(k,f);
  // High office bay at local v = -V. The west service convector is
  // interrupted for the perimeter columns rather than passing through.
  for(const [a,b] of [[3.264,8.587],[9.594,17.642],[18.775,U-.273]]) {
    f.piece(k.m.frame,(a+b)/2,.127,-V+.247,b-a,.254,.231);
    f.piece(k.m.vent,(a+b)/2,.258,-V+.235,b-a-.025,.016,.21);
  }
}
