import { book, chair, lamp, plant, trolley } from './space-shanghai-rui-yuan-fittings';
import { grade as y, pi, sides, type Kit } from './space-shanghai-rui-yuan-kit';
import type { Vec3 } from './space-state';

// Ginkgo leaves worked into the red carpet in the entrance photograph.
// Thin inlays have no vertical edge or raised collision surface.
function carpet(k: Kit) {
  const { box,m,batch }=k;
  box(m.red,0,y+.013,3.789,4.283,.027,4.121);
  for(const s of sides) box(m.brass,2.093*s,y+.028,3.789,.031,.003,4.015);
  const fan=batch(m.linen);
  for(let j=0;j<15;j++) {
    const t=.518+j*2*pi/15;
    const x=1.682*Math.cos(t), z=3.78+1.592*Math.sin(t);
    const a=t+pi/2;
    const q=(u:number,v:number):Vec3=>[x+Math.cos(a+u)*v,y+.029,z+Math.sin(a+u)*v];
    for(let n=0;n<9;n++) {
      const u=-1.057+n*.235;
      fan.triangle(q(0,0),q(u+.219,n===4?.226:.287),q(u,n===5?.225:.284));
    }
    fan.triangle(q(.033,-.169),q(-1.042,.019),q(1.042,.019));
  }
}

function orchid(k: Kit, x: number, h: number, z: number) {
  const { m,disc,beam,oval }=k;
  disc(m.brass,x,h+.096,z,.133,.191,.115);
  for (const s of sides) {
    const stem: Vec3[]=[[x,h+.176,z],[x+s*.034,h+.44,z],[x+s*.204,h+.618,z+.031],[x+s*.324,h+.55,z+.067]];
    for (let i=1;i<stem.length;i++) beam(m.hedge,stem[i-1],stem[i],.008);
    for(let i=0;i<3;i++) {
      const a=x+s*(.107+i*.109), b=h+.601-Math.abs(i-1)*.053;
      oval(m.red,a,b,z+.052,.058,.041,.037,6);
      oval(m.linen,a+s*.026,b+.027,z+.069,.039,.039,.029,6);
    }
    oval(m.hedge,x+s*.084,h+.209,z,.139,.032,.048,7,s*.68);
  }
}

function welcome(k: Kit) {
  const { m,box,disc,beam,oval }=k;
  carpet(k);
  const z=3.816;
  for (const s of sides) {
    for(const t of sides) {
      const x=s*1.593;
      chair(k,x,y+.028,z+t*.64,s*pi/2+.162*t*s,m.cloth,true);
      const a=s*.62,b=z+t*.43;
      disc(m.wood,a,y+.193,b,.073,.347,.052,10);
      oval(m.wood,a,y+.286,b,.093,.098,.093,8);
      box(m.brass,a,y+.064,b,.133,.043,.134);
    }
    trolley(k,s*1.243,y,6.763,.11*s);
    plant(k,s*6.221,y,6.802,2.37,m.dark);
    plant(k,s*2.497,y,-.178,1.711,m.marble);
  }
  box(m.wood,0,y+.181,z,1.314,.033,.951);
  box(m.wood,0,y+.454,z,1.611,.113,1.212,.045);
  box(m.dark,0,y+.515,z,1.573,.032,1.174,.014);
  orchid(k,.011,y+.531,z+.057);
  book(k,-.467,y+.532,z-.184,m.red,.21);
  // A curved mahogany desk and black counter face the luggage trolleys.
  const edge=(t:number,h:number,dx:number):Vec3=>[5.729+.675*t*t+dx,y+h,2.738+t*2.311];
  for(let i=0;i<16;i++) {
    const a=(i-8)/8, b=a+.125;
    for (const [mat,lo,hi,out] of [[m.dark,0,.129,.077],[m.wood,.129,.96,0],[m.brass,.959,.988,-.002],[m.dark,.988,1.059,-.072]] as const) {
      k.batch(mat).quad(edge(a,lo,out),edge(b,lo,out),edge(b,hi,out),edge(a,hi,out));
    }
    k.batch(m.dark).quad(edge(a,1.059,-.072),edge(b,1.059,-.072),edge(b,1.059,.649),edge(a,1.059,.649));
    k.batch(m.wood).quad(edge(a,0,.646),edge(a,1.04,.646),edge(b,1.04,.646),edge(b,0,.646));
  }
  for(const s of sides) {
    box(m.wood,6.715,y+.529,2.738+s*2.306,.719,1.057,.049);
    box(m.dark,6.336,y+1.334,2.738+s*.685,.06,.348,.623,.021);
    box(m.bronze,6.339,y+1.166,2.738+s*.685,.105,.205,.076);
    lamp(k,6.47,y+1.059,2.738+s*1.937,1.027);
    for (let j=0;j<2;j++) {
      const at=s*(.39+j*.443);
      beam(m.brass,edge(at,.546,-.008),edge(at,.659,-.008),.04,.047);
    }
  }
  box(m.oak,7.621,2.289,2.687,.115,4.195,6.506);
  for(let i=0;i<11;i++) box(m.wood,7.552,2.271,-.383+i*.613,.017,3.934,.018);
  box(m.brass,7.545,3.138,2.683,.083,.063,6.457);
  box(m.dark,7.543,.506,2.687,.152,.588,6.457);
}

// Layer narrow ink contours rather than mapping a photograph onto the
// screen. The pale wash preserves a winding strip of untouched paper.
function landscape(k: Kit, side: number) {
  const { m,batch,box }=k;
  const p=(u:number,h:number,d:number):Vec3=>[u*side,2.923+h,-.38+side*d];
  for(let j=0;j<4;j++) {
    const contour=(i:number,tip:boolean)=>{
      const x=i/32, u=1.243*(x-.5);
      const ridge=.318*Math.sin(3.69*x+1.47*j)+.127*Math.cos(12.51*x+j)
        +.049*Math.sin(x*44.67-j*2.336)+.027*Math.sin(x*87.83+j);
      return p(u,.305-j*.261+ridge*.76+(tip?.208:.063*Math.sin(5.32*x)-.083),.422+j*.002);
    };
    const ink=batch([m.cloth,m.blue,m.dark,m.blue][j]);
    for(let i=0;i<32;i++) ink.quad(contour(i+1,false),contour(i+1,true),contour(i,true),contour(i,false));
  }
  // Tapered calligraphic marks over the washes, with a single red seal.
  const stroke=(u:number,v:number,x:number,h:number,r:number,d:number)=>{
    const w=Math.hypot(u-x,v-h),du=(v-h)*r/w,dv=(x-u)*r/w;
    batch(m.dark).triangle(p(u+du,v+dv,d),p(u-du,v-dv,d),p(x,h,d));
  };
  for(const [u,v,h] of [[-.446,-.866,.934],[-.258,-.779,.534],[.42,-.944,.663]]) {
    stroke(u,v,u-.052,v+h,.019,.434);
    for(let i=0;i<6;i++) {
      const a=u-.052*(i+2)/8,b=v+h*(.42+i*.104);
      for(const s of sides) {
        const x=a+s*(.144-i*.016), y=b+.024+.05*Math.cos(i*5.26);
        stroke(a,b,x,y,.012,.435+i*.0004);
        for(let n=0;n<7;n++) stroke(x,y,x+.052*Math.cos(n*.62),y+.042*Math.sin(n*.62),.009,.439+n*.0003);
      }
    }
  }
  for(const [x,h] of [[-.355,.699],[-.143,.847],[.001,.698]]) {
    stroke(x,h,x+.076,h+.056,.008,.433);
    stroke(x,h,x-.092,h+.024,.009,.433);
  }
  box(m.red,...p(.499,-.821,.434),.083,.109,.014);
}

// The freestanding oak screen divides the reception area from the
// elevator lobby. A small ink landscape sits over the paired table lamps.
function divider(k: Kit) {
  const { box,m,batch,disc }=k;
  box(m.oak,0,2.378,-.384,3.382,4.343,.571);
  box(m.dark,0,.886,-.688,3.362,1.348,.062);
  box(m.dark,0,.748,-.07,3.369,1.084,.074);
  for(const s of sides) {
    box(m.wood,s*1.644,2.392,-.387,.089,4.396,.73);
    for(let j=1;j<5;j++) box(m.wood,s*j*.344,2.986,-.679,.01,2.742,.022);
    box(m.brass,0,2.928,-.38+s*.343,1.423,2.277,.074);
    box(m.linen,0,2.928,-.38+s*.393,1.352,2.184,.048);
    landscape(k,s);
    for (const t of sides) box(m.brass,s*1.22,.597,-.83+t*.108,.036,.779,.046,0,0,.086*t);
    lamp(k,s*.846,1.058,-.979,1.427);
    book(k,s*.443,1.056,-.959,s<0?m.blue:m.dark,s*.078);
  }
  box(m.marble,0,1.017,-.958,2.799,.077,.529,.023);
  box(m.plaster,0,.753,-.916,2.611,.468,.351,.058);
  const scallop=(i:number,top:boolean):Vec3=>{
    const x=(i/44-.5)*2.61, t=i*pi/4;
    return [x,top?.973:.517+.022*Math.cos(t),-1.145+.047*Math.cos(t)];
  };
  for(let i=0;i<44;i++) {
    batch(i%4===0?m.aluminium:m.linen).quad(scallop(i,false),scallop(i,true),scallop(i+1,true),scallop(i+1,false));
  }
  // Paired lift doors on the inner north wall.
  for(const s of sides) {
    const at=3.596*s;
    box(m.dark,at,1.511,-5.102,2.19,2.644,.177);
    for(const t of sides) box(m.brass,at+.45*t,1.427,-4.994,.886,2.402,.079);
    box(m.bronze,at,2.962,-5.128,.512,.144,.117);
    box(m.lamp,at,2.959,-5.048,.122,.044,.057);
    box(m.brass,at+1.322*s,1.379,-5.149,.149,.435,.111);
    disc(m.brass,at+1.322*s,1.39,-5.067,.034,.032);
  }
  box(m.wood,0,2.397,-5.079,3.726,4.218,.274);
  for(let j=-7;j<=7;j++) box(m.oak,j*.223,2.391,-4.919,.147,3.983,.095);
}

function ceiling(k: Kit) {
  const { m,box,disc,oval,beam }=k;
  for(const x of [-4.82,0,4.82]) for(const z of [-2.422,3.794]) {
    const span=z<0?4.53:5.099;
    box(m.oak,x,4.531,z,4.334,.082,span);
    box(m.cream,x,4.48,z,4.141,.045,span-.231);
    for(const s of sides) {
      box(m.plaster,x+s*2.221,4.422,z,.283,.391,span+.282);
      box(m.plaster,x,4.439,z+s*span/2,4.174,.347,.295);
      box(m.lamp,x+s*2.058,4.442,z,.033,.031,span-.331);
      for(const t of sides) disc(m.lamp,x+s*1.647,4.437,z+t*(span/2-.598),.094,.058,.094,10);
    }
    if(x===0&&z<0) continue;
    // Shallow luminous alabaster bowls suspended by three brass rods.
    const r=x===0?.807:.602;
    oval(m.lamp,x,3.87,z,r,.162,r,14);
    disc(m.brass,x,3.959,z,r*.894,.028,r*.894,24);
    for(let i=0;i<3;i++) {
      const a=2*pi*i/3, u=x+r*.534*Math.cos(a),v=z+r*.534*Math.sin(a);
      beam(m.brass,[u,3.95,v],[u,4.49,v],.017);
    }
  }
}

function readingLounge(k: Kit) {
  const { m,box,disc }=k;
  // Bonded blocks on the end wall and the long polished magazine ledge
  // under the arc of the conservatory.
  for(let j=0;j<9;j++) for(let i=0;i<6;i++) {
    box((i+j)%3?m.granite:m.marble,-23.41,.474+j*.464,3.414+i*1.067,
      .102+.018*Math.sin(i+j),.452,1.058);
  }
  for(const [z,h,w,d] of [[4.72,2.179,.49,.99],[5.831,2.714,1.36,.608],
    [5.802,1.709,1.415,.594],[6.98,2.156,.553,.947]]) {
    box(m.wood,-23.314,h,z,.065,d,w);
    box(m.linen,-23.273,h,z,.031,d-.094,w-.084);
    for(let i=-1;i<=1;i++) box(m.dark,-23.253,h,z+i*w*.183,.009,d*(.38+i*.054),.019);
  }
  for(let i=0;i<9;i++) {
    const x=-22.817+i*1.744;
    book(k,x+.155,y+.846,9.355,i%2?m.red:m.blue,.129*Math.sin(i));
    for(let j=0;j<4;j++) box(m.bronze,x,y+.847,9.047+j*.019,1.31,.006,.008);
  }
  for (let j=0;j<3;j++) {
    const x=-21.407+j*4.809, z=6.729;
    disc(m.bronze,x,y+.047,z,.387,.091,.414,14);
    disc(m.brass,x,y+.362,z,.064,.617,.123,10);
    disc(m.wood,x,y+.724,z,.719,.117,.675,24);
    disc(m.dark,x,y+.792,z,.691,.027,.691,24);
    for(const s of sides) {
      chair(k,x+s*1.074,y,z,s*pi/2+.135,m.cloth);
      disc(m.linen,x+.334*s,y+.826,z,.111,.026,.098);
      disc(m.marble,x+.334*s,y+.887,z,.061,.112,.054,10);
      disc(m.wood,x+.334*s,y+.946,z,.052,.007,.052,10);
    }
    chair(k,x,y,z+.956,pi,m.blue);
    disc(m.aluminium,x,3.949,z,.012,.994,.012,6);
    disc(m.lamp,x,3.491,z,.461,.083,.431,24);
    disc(m.cream,x,3.556,z,.474,.054,.482,24);
    book(k,x+.059,y+.809,z+.156,j===0?m.wood:m.blue,.436);
  }
  for (const x of [-22.675,-10.722]) plant(k,x,y,3.52,1.894,m.stone);
  for(let j=0;j<9;j++) {
    const x=-21.696+j*1.396;
    box(m.oak,x,1.851,2.951,1.343,3.128,.147);
    box(m.marble,x,2.297,3.038,.957,1.418,.058);
    box(m.brass,x,3.162,3.077,1.014,.027,.103);
  }
}

export function ruiYuanLounge(k: Kit) {
  welcome(k);
  divider(k);
  ceiling(k);
  readingLounge(k);
}
