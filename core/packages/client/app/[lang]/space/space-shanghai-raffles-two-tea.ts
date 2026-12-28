import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { tau, type Du } from './space-shanghai-raffles-two-kit';

// The cellar faces the six-metre tea counter. Only the first layer of
// visible bottles is modelled, with a separate retail bay in the middle.
function cellar(k:Du) {
  const {m,mesh,box}=k;
  const start=15.127, end=start+6;
  const centre=start+3;
  const bottle=(x:number,y:number,colour:Material,flip:boolean)=>{
    const z=12.867,r=.047;
    const v=(a:number,d:number,h:number):Vec3=>[x+Math.cos(a)*h,y+Math.sin(a)*h,z+d];
    for(let i=0;i<6;i++) {
      const a=tau*i/6,b=tau*(i+1)/6;
      mesh(m.bottle).quad(v(a,.343,r),v(a,.067,r),v(b,.067,r),v(b,.343,r));
      mesh(colour).quad(v(a,.067,r),v(a,0,.027),v(b,0,.027),v(b,.067,r));
      mesh(flip?m.red:m.brass).triangle([x,y,z],v(b,0,.027),v(a,0,.027));
    }
  };
  box(m.iron,centre,1.574,13.426,6.164,3.133,.125);
  box(m.wood,centre,3.037,13.103,6.168,.432,.702);
  for(let i=0;i<=6;i++)box(m.bronze,start+i,1.482,13.133,.048,2.738,.602);
  box(m.onyx,centre,.08,13.058,6.15,.151,.763);
  for(let i=0;i<6;i++) {
    const a=start+i;
    const retail=i===2;
    const rows=retail?6:11;
    const h=2.588/rows;
    for(let j=0;j<rows;j++){
      const y=.197+j*h;
      box(m.wood,a+.5,y,13.103,.973,.036,.512);
      box(m.brass,a+.5,y+.018,12.846,.974,.015,.034);
      if(retail) {
        for(let t=0;t<4;t++){
          const x=a+.19+t*.205;
          box((j+t)%3===0?m.onyx:m.red,x,y+.187,13.084,.179,.337,.218);
          box(m.brass,x,y+.221,12.971,.131,.089,.014);
        }
      } else {
        for(let t=0;t<7;t++) {
          const kind=(i*7+j*5+t)%11;
          const colour=kind===0?m.wood:kind===1?m.onyx:m.china;
          bottle(a+.113+t*.129,y+.069,colour,kind<3);
        }
      }
    }
    mesh(m.clear).quad([a+.024,.136,12.776],[a+.024,2.808,12.776],[a+.976,2.808,12.776],[a+.976,.136,12.776]);
    box(m.warm,a+.041,1.488,12.8,.011,2.611,.022);
    box(m.iron,a+.497,2.766,12.761,.241,.058,.033);
    box(m.white,a+.497,2.77,12.737,.114,.023,.011);
  }
  // Recessed timber ribs continue across the ceiling of the passage.
  box(m.wood,centre,3.23,10.796,6.41,.092,5.397);
  for(let i=0;i<=6;i++){
    box(m.iron,start+i,3.174,10.766,.043,.026,5.316);
    if(i===0 || i===6)box(m.bronze,start+i,1.536,12.797,.08,2.98,.075);
  }
  for(let i=0;i<3;i++)k.ceilingLight(start+1+i*2,11.457,3.153);
  for(const x of [start-.153,end+.153]) {
    box(m.wood,x,1.594,13.103,.218,3.111,.708);
    box(m.bronze,x,1.598,12.746,.038,3.102,.034);
  }
}

function teapot(k:Du,x:number,y:number,z:number,r:number,paint:Material) {
  const {m,lathe,mesh}=k;
  lathe(paint,x,z,[[r*.57,y],[r,y+.46*r],[r*.894,y+.966*r],[r*.695,y+1.136*r],[r*.209,y+1.283*r],[0,y+1.422*r]],8);
  mesh(m.brass).strut([x+.719*r,y+.459*r,z],[x+1.432*r,y+1.061*r,z],.455*r,6);
  const pts=Array.from({length:6},(_,j):Vec3=>{
    const a=Math.PI*j/5;
    return [x-r*.74,y+r*(.951+.539*Math.cos(a)),z-r*.773*Math.sin(a)];
  });
  mesh(paint).chain(pts,.184*r);
}

function display(k:Du) {
  const {m,box,disk,lathe}=k;
  const start=15.127,centre=start+3;
  box(m.wood,centre,1.566,8.062,6.11,3.081,.122);
  box(m.wood,centre,.494,8.285,6.065,.961,.391);
  box(m.onyx,centre,.976,8.297,6.071,.039,.432);
  for(let i=0;i<=6;i++){
    box(m.bronze,start+i,1.942,8.275,.029,1.923,.318);
    box(m.iron,start+i,.495,8.489,.016,.895,.019);
  }
  for(let i=0;i<4;i++) {
    const y=1.004+i*.486;
    box(m.bronze,centre,y,8.284,6.072,.024,.371);
    box(m.warm,centre,y+.444,8.423,6.011,.013,.036);
    for(let j=0;j<6;j++) {
      const x=start+j+.492;
      if (i===3) {
        disk(m.onyx,x,y+.162,8.289,.128,.297,10);
        disk(m.brass,x,y+.311,8.289,.132,.027,10);
      } else if ((i+j)%3) {
        teapot(k,x,y+.012,8.294,.124,[m.china,m.iron,m.red,m.silver][(i+j)%4]);
      } else {
        lathe(m.jade,x,8.293,[[.048,y+.012],[.103,y+.098],[.057,y+.202],[.06,y+.233],[0,y+.235]],9);
      }
    }
  }
}

function seatedFigure(k:Du,x:number,y:number,z:number) {
  const {m,disk,lathe,line}=k;
  // Small carved figure on a two-step black plinth beside the tea tray.
  disk(m.shadow,x,y+.023,z,.183,.042,14,undefined,.191,1.24);
  disk(m.iron,x,y+.054,z,.172,.029,14,undefined,.178,1.225);
  lathe(m.wall,x,z,[[.149,y+.068],[.169,y+.117],[.107,y+.169],[.08,y+.221],[.104,y+.361],[.047,y+.402]],13,undefined,1.122);
  lathe(m.wall,x,z,[[.041,y+.394],[.067,y+.441],[.078,y+.515],[.058,y+.569],[0,y+.576]],12);
  lathe(m.onyx,x,z-.013,[[.082,y+.516],[.067,y+.565],[.03,y+.592],[.028,y+.621],[0,y+.626]],11);
  for(const d of [-1,1]) {
    const elbow:Vec3=[x+.11*d,y+.226,z+.053];
    line(m.wall,[x+.088*d,y+.36,z-.01],elbow,.072);
    line(m.wall,elbow,[x+.034*d,y+.278,z+.101],.056);
    line(m.wall,[x+.034*d,y+.278,z+.101],[x+.014*d,y+.344,z+.135],.037);
    disk(m.wall,x+.069*d,y+.461,z-.011,.015,.068,6);
    line(m.bronze,[x+.012*d,y+.487,z+.071],[x+.041*d,y+.49,z+.061],.006);
    disk(m.wall,x+.088*d,y+.124,z+.096,.074,.073,8,undefined,.083,1.45);
  }
  for(let j=0;j<2;j++)for(let i=0;i<12;i++) {
    const a=tau*(i+j*.5)/12,r=.071-j*.011;
    disk(m.onyx,x+r*Math.sin(a),y+.533+j*.026,z-.012+r*Math.cos(a),.014,.021,5);
  }
}

// Service tray with a ceramic tea pot, the draining slats and three cups.
function tray(k:Du,x:number,y:number,z:number) {
  const {m,box,lathe}=k;
  box(m.wood,x,y+.035,z,.654,.068,.395);
  for(let i=0;i<10;i++)box(m.bronze,x-.262+i*.058,y+.073,z,.01,.007,.331);
  teapot(k,x-.112,y+.078,z,.091,m.silver);
  for(let i=0;i<3;i++)lathe(m.china,x+.149,z-.111+i*.111,[[.028,y+.079],[.042,y+.142],[.035,y+.142],[.023,y+.092],[0,y+.092]],7);
}

function flowers(k:Du,x:number,y:number,z:number) {
  const {m,lathe,mesh}=k;
  lathe(m.red,x,z,[[.093,y],[.127,y+.152],[.122,y+.234],[.071,y+.249],[.07,y+.261]],12);
  for(let j=0;j<17;j++){
    const a=j*2.397,r=.185*Math.sqrt(j/17),h=.675-.073*Math.sin(j*1.833);
    const tip:Vec3=[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
    mesh(m.green).strut([x,y+.193,z],tip,.008);
    for(let t=0;t<5;t++){
      const u=tip[0]+.018*Math.sin(t*4),v=tip[2]+.018*Math.cos(t*4),p=tip[1]-.031*t;
      mesh(m.lamp).quad([u-.013,p-.012,v],[u+.018,p-.011,v+.004],[u+.009,p+.012,v+.007],[u-.011,p+.015,v+.003]);
    }
  }
}

export function teaLounge(k:Du) {
  const {m,box,disk,lathe}=k;
  cellar(k);display(k);
  const x=18.127,z=9.828;
  box(m.jade,x,.794,z,6,.097,.967);
  box(m.brass,x,.739,z,5.937,.021,.919);
  for(const d of [-1,1]){
    box(m.jade,x+2.767*d,.373,z,.182,.753,.878);
    const u=x+1.313*d;
    box(m.sand,u,.403,10.757,2.374,.135,.389);
    for(const t of [-1,1])box(m.wood,u+t*.889,.196,10.757,.074,.363,.315);
  }
  seatedFigure(k,x+1.621,.845,z);
  flowers(k,x-2.159,.845,z+.043);
  tray(k,x-.836,.845,z);
  disk(m.onyx,x+.974,.892,z+.193,.132,.091,11);
  for(const [u,v] of [[18.326,6.749],[26.515,6.771],[10.881,2.264]]) {
    const y=u<13?.009:.026;
    box(m.wood,u,y+.379,v,2.305,.72,.772);
    box(m.onyx,u,y+.728,v,2.382,.061,.847);
    const table=y+.761;
    tray(k,u,table,v);
    const base=u-.813;
    // Porcelain tea caddy and matching cup rest on the side of the tray.
    lathe(m.jade,base,v,[[.065,table],[.074,table+.04],[.064,table+.135],[.052,table+.151]],10);
    disk(m.brass,base,table+.153,v,.055,.018,9);
    disk(m.wood,base,table+.171,v,.019,.018,8);
    disk(m.onyx,base+.237,table+.025,v,.092,.046,11);
    lathe(m.china,base+.237,v,[[.044,table+.048],[.076,table+.109],[.067,table+.109],[.053,table+.067],[0,table+.069]],10);
    flowers(k,u+.803,table,v+.047);
    for(const d of [-1,1]){
      disk(m.iron,u+d*.516,y+.24,v+.668,.164,.44,9);
      disk(m.sand,u+d*.516,y+.467,v+.668,.205,.036,12);
    }
  }
}
