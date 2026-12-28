import * as THREE from 'three';
import {
  bayX, door, ground, lobby, pair, pi, signs, type NewAsia,
} from './space-shanghai-bund-new-asia-kit';
import { chair, curtain, fitting, lamp, posy, sofa } from './space-shanghai-bund-new-asia-furniture';

const f=lobby, floor=ground, ceiling=4.672;
const left=-24.1, right=10.9, centre=(left+right)/2;

function hall(k: NewAsia) {
  const {m,box,pane,lamps,cylinder}=k;
  const width=right-left, h=ceiling-floor;
  box(f,[width,.146,11.832],[centre,floor-.073,-5.988],m.marble);
  box(f,[width+.083,.157,11.795],[centre,ceiling+.075,-6.027],m.cream);
  box(f,[width,.124,3.597],[centre,ceiling+.003,-4.182],m.linen);
  box(f,[width,h+.049,.291],[centre,(ceiling+floor)/2,-11.709],m.cream);
  for (const x of [left,right]) box(f,[.149,h+.013,11.52],[x,(ceiling+floor)/2,-5.966],m.cream);
  // The street surrounds have open backs. Inner linings stop at each
  // mullion, keeping the high transoms, side leaves and eight bays clear.
  for (const i of [-3,-2,-1,1]) {
    for (const d of signs) {
      const x=bayX(i)-door+d*pair/4;
      for (const a of signs) {
        box(f,[.524,h,.148],[x+a*1.403,(floor+ceiling)/2,-.385],m.cream);
        curtain(k,f,.531,4.121,[x+a*.993,2.409,-.728],m.flax);
      }
      box(f,[2.61,.113,.361],[x,4.475,-.627],m.cream);
      box(f,[2.58,.028,.036],[x,4.441,-.816],m.brass);
      box(f,[2.303,.39,.127],[x,.428,-.367],m.cream);
      box(f,[2.304,.734,.132],[x,4.369,-.389],m.cream);
      box(f,[2.358,.074,.497],[x,.646,-.462],m.marble);
      for (const y of [.692,3.959]) box(f,[2.221,.056,.103],[x,y,-.224],m.iron);
      for (const u of [-1.05,1.05]) box(f,[.065,3.304,.133],[x+u,2.357,-.239],m.iron);
    }
  }
  for (const i of [-3,-2,-1,1]) {
    const x=bayX(i)-door;
    box(f,[.191,1.349,.211],[x,2.483,-.517],m.iron);
    box(f,[.143,1.229,.134],[x,2.485,-.648],m.shade);
    lamps.push(f(x,2.46,-.896));
  }
  box(f,[8.717,.682,.224],[0,4.405,-.469],m.cream);
  for (const d of signs) {
    box(f,[1.362,h,.231],[d*3.667,(floor+ceiling)/2,-.461],m.cream);
    box(f,[.181,1.37,.126],[d*3.817,2.499,-.603],m.onyx);
    box(f,[.146,1.284,.086],[d*3.817,2.496,-.672],m.shade);
    lamps.push(f(d*3.817,2.166,-.957));
    lamp(k,f(d*2.801,floor,-1.186),1.607);
  }
  for (const z of [-1.352,-2.571,-5.847,-6.258,-8.59,-10.697]) {
    box(f,[width-.13,.167,.131],[centre,ceiling-.067,z],m.cream);
    box(f,[width-.15,.057,.039],[centre,ceiling-.148,z+.047],m.brass);
  }
  for (let i=0;i<15;i++) {
    for (const z of [-1.931,-6.977,-9.745]) {
      const x=left+1.11+i*2.31;
      cylinder(f(x,ceiling-.039,z),.073,.074,m.lamp,8);
      if (i%3===1) lamps.push(f(x,ceiling-.27,z));
    }
  }
  // Shallow upholstered piers rhythmically separate the lounge and bar.
  for (const x of [-21.966,-15.247,-8.66,-3.922,3.922,7.871]) {
    box(f,[.72,h+.021,.86],[x,(floor+ceiling)/2,-7.34],m.cream);
    box(f,[.763,.19,.905],[x,floor+.09,-7.34],m.onyx);
    for (let j=-3;j<=3;j++) {
      box(f,[.029,h-.206,.022],[x+j*.089,(floor+ceiling)/2+.079,-6.901],m.marble);
    }
    lamp(k,f(x-.461,floor,-6.896),1.625);
  }
  for (const x of [-20.8,-14.24,-7.59]) {
    box(f,[.188,1.29,.14],[x,2.518,-.577],m.onyx);
    box(f,[.13,1.191,.061],[x,2.523,-.663],m.shade);
  }
  // Border bands and inlaid stars in the stone runner.
  box(f,[18.746,.015,3.386],[.974,floor+.004,-4.182],m.flax);
  for (const d of signs) for (let j=0;j<2;j++) {
    box(f,[18.635,.013,.081-j*.024],[.962,floor+.013,-4.182+d*(1.327+j*.233)],m.marble);
  }
  for (let i=-7;i<=8;i++) for (const z of [-4.975,-3.389]) {
    const tile=new THREE.PlaneGeometry(.152,.152).rotateZ(pi/4).rotateX(-pi/2);
    k.g.add(tile,m.marble,f(i*1.013,floor+.015,z));
  }
  for (const x of [-5.607,0,5.607]) {
    for (let i=0;i<8;i++) {
      const a=i*pi/4;
      const tile=new THREE.PlaneGeometry(.071,.311).rotateX(-pi/2).rotateY(a);
      k.g.add(tile,m.cream,f(x+.214*Math.sin(a),floor+.019,-4.182+.214*Math.cos(a)));
    }
  }
  // Deep, graduated skirts and alternating facets in the wall behind
  // the lifts. Keep the landings open on both sides of the marble plinth.
  for (const x of [-1.24,1.24]) {
    box(f,[2.254,3.912,.196],[x,2.235,-11.439],m.wood);
    box(f,[1.644,2.647,.162],[x,1.568,-11.279],m.brass);
    for (const d of signs) box(f,[.699,2.409,.079],[x+d*.357,1.442,-11.163],m.roof);
    box(f,[.384,.097,.057],[x,2.708,-11.139],m.onyx);
    pane(f,.036,.059,[x,2.711,-11.102],m.shade);
  }
  for (const d of signs) for (let i=0;i<3;i++) {
    const x=d*(3.364+i*1.939);
    box(f,[1.926,4.054,.114],[x,2.317,-11.527],m.wood);
    box(f,[1.648,3.718,.066],[x,2.316,-11.459],m.flax);
    box(f,[1.536,3.596,.061],[x,2.317,-11.421],m.cream);
    box(f,[.191,1.548,.14],[x,2.391,-11.381],m.brass);
    box(f,[.142,1.376,.131],[x,2.398,-11.285],m.shade);
    lamps.push(f(x,2.399,-11.159));
  }
  box(f,[.148,.338,.077],[0,1.409,-11.306],m.brass);
  for (let i=0;i<6;i++) for (let j=0;j<3;j++) {
    box(f,[.722,.352,.106],[(i-2.5)*.739,3.167+j*.36,-11.272],m.flax);
    box(f,[.04,.056,.013],[(i-2.5)*.739,3.209+j*.36,-11.216],m.brass);
  }
}

function chandelier(k: NewAsia, x: number, y: number, r: number) {
  const {m,g,lamps}=k;
  const z=-4.182, height=.226;
  const at=f(x,y,z);
  for (const a of [0,pi/2,pi,pi*1.5]) {
    const u=x+Math.cos(a)*r*.931, v=z+Math.sin(a)*r*.931;
    g.beam(f(u,y+.062,v),f(u,ceiling,v),.021,m.iron);
    lamps.push(f(u,y-.169,v));
  }
  for (const radius of [r,r-.176]) {
    const shade=new THREE.CylinderGeometry(radius,radius,height,40,1,true);
    if (radius!==r) {
      const ix=shade.index!;
      for (let i=0;i<ix.count;i+=3) {
        const b=ix.getX(i+1);
        ix.setX(i+1,ix.getX(i+2)); ix.setX(i+2,b);
      }
      shade.computeVertexNormals();
    }
    g.add(shade,m.shade,at);
    for (const d of signs) g.add(new THREE.TorusGeometry(radius,.016,4,36).rotateX(pi/2),m.brass,f(x,y+d*height*.5,z));
  }
  g.add(new THREE.RingGeometry(r-.176,r,40).rotateX(pi/2),m.lamp,f(x,y-height/2,z));
}

function sculpture(k: NewAsia) {
  const {m,g,box}=k;
  box(f,[3.089,.091,.643],[0,floor+.064,-8.045],m.brass);
  box(f,[3.276,.93,.696],[0,floor+.578,-8.045],m.marble);
  box(f,[.381,.067,.349],[0,floor+1.061,-8.045],m.onyx);
  for (let i=0;i<9;i++) {
    const a=i*2.393;
    const geo=new THREE.IcosahedronGeometry(1,1).scale(.093,.223,.06);
    geo.rotateZ(.489+(i%3)*.34).rotateY(a);
    g.add(geo,m.linen,f(-.131*Math.cos(a),floor+1.238+.027*i,-8.045+.131*Math.sin(a)));
  }
}

function reception(k: NewAsia) {
  const {m,box,pane,lamps,soft,g}=k;
  const desk=fitting(f,9.065,-4.162,pi/2);
  box(desk,[7.228,4.404,.203],[0,2.467,-1.627],m.wood);
  for (const d of signs) for (const x of [1.725,2.249,2.797,3.292]) {
    box(desk,[.047,4.314,.164],[d*x,2.476,-1.467],m.brass);
  }
  box(desk,[3.196,4.288,.146],[0,2.442,-1.465],m.brass);
  box(desk,[3.088,4.186,.088],[0,2.448,-1.37],m.flax);
  // Raised Art Deco fan above the check-in desk. The four stepped
  // outlines use brass fillets on the same datum as the side battens.
  for (const d of signs) for (let i=0;i<7;i++) {
    const x=d*(.096+.213*i), top=3.892-i*.176;
    box(desk,[.045,top-.675,.053],[x,(top+.675)/2,-1.312],m.cream);
    g.beam(desk(x,top,-1.292),desk(x-d*.443,top+.522,-1.292),.053,m.brass,.045);
    g.beam(desk(x,top-.913,-1.284),desk(x-d*.47,top-.374,-1.284),.038,m.cream);
    box(desk,[.174,.054,.048],[x,top-1.019,-1.274],m.brass);
  }
  for (const x of [-1.167,0,1.167]) lamps.push(desk(x,3.712,-.952));
  box(desk,[5.61,1.042,.73],[0,floor+.538,0],m.wood);
  box(desk,[5.762,.109,.895],[0,floor+1.064,0],m.onyx);
  box(desk,[5.702,.028,.878],[0,floor+.994,0],m.brass);
  box(desk,[5.563,.054,.077],[0,floor+.093,.379],m.lamp);
  for (let i=0;i<8;i++) {
    const x=(i-3.5)*.666;
    soft(desk,[.649,.739,.123],[x,floor+.512,.376],m.shade,.061);
    box(desk,[.035,.768,.056],[x-.319,floor+.524,.424],m.brass);
    lamps.push(desk(x,floor+.194,.542));
  }
  for (const d of signs) {
    lamp(k,desk(d*2.241,floor+1.119,.053),.398);
    box(desk,[.45,.285,.067],[d*.946,floor+1.302,-.064],m.onyx);
    box(desk,[.054,.097,.085],[d*.946,floor+1.154,-.065],m.brass);
    pane(desk,.29,.016,[d*.946,floor+1.304,-.025],m.brass);
  }
  posy(k,desk(0,floor+1.118,.059),1.03);
  sofa(k,fitting(f,5.729,-1.299,pi),floor,2.113,m.flax);
  const table=fitting(f,5.689,-2.251);
  box(table,[1.121,.276,.407],[0,floor+.154,0],m.wood);
  box(table,[1.206,.047,.473],[0,floor+.312,0],m.marble);
  posy(k,table(0,floor+.336,0),.649);
}

function quatrefoil(k: NewAsia, x: number, size: number) {
  const path: THREE.Vector3[]=[];
  for (let j=0;j<40;j++) {
    const a=j*pi/20, r=size*(.714+.238*Math.cos(4*a));
    path.push(new THREE.Vector3(...f(x+Math.cos(a)*r,ceiling-.102,-4.182+Math.sin(a)*r*1.196)));
  }
  const line=new THREE.CatmullRomCurve3(path,true);
  k.g.add(new THREE.TubeGeometry(line,48,.032,4,true),k.m.brass);
}

function salon(k: NewAsia) {
  const {m,g,box,lamps}=k;
  box(f,[15.598,.019,11.044],[-16.219,floor+.006,-5.993],m.wood);
  const y=floor+.018;
  for (let i=0;i<6;i++) quatrefoil(k,-9.819-i*2.478,1.207);
  // The small bar is visible through the bronze screens from the sofas.
  for (let i=0;i<6;i++) {
    const x=-21.915+2.028*i;
    box(f,[1.996,3.895,.627],[x,2.269,-11.201],m.wood);
    box(f,[1.787,3.427,.066],[x,2.327,-10.861],m.shade);
    for (let j=0;j<5;j++) {
      box(f,[1.913,.055,.46],[x,.806+.612*j,-10.713],m.brass);
      for (let v=0;v<4;v++) {
        const style=(i*3+j+v*2)%5;
        const h=.241+style*.039, w=style<2?.064:.053;
        const u=x+(v-1.5)*.397+Math.sin(2*i+5*j+v*7)*.071, b=.832+.612*j;
        const body=new THREE.LatheGeometry([
          new THREE.Vector2(w,0),new THREE.Vector2(w,h*.601),
          new THREE.Vector2(.024,h*.773),new THREE.Vector2(.024,h),
        ],5);
        g.add(body,style<2?m.leaves:m.wood,f(u,b,-10.674));
        k.pane(f,w*1.12,h*.278,[u,b+h*.332,-10.596],style%2?m.linen:m.brass);
      }
    }
    lamps.push(f(x,2.821,-10.388));
  }
  box(f,[11.734,.998,.915],[-16.788,y+.514,-9.162],m.wood);
  box(f,[11.881,.104,1.042],[-16.788,y+1.044,-9.162],m.marble);
  for (const x of [-20.222,-16.652,-13.503]) posy(k,f(x,y+1.102,-9.108),1.62);
  for (const x of [-20.738,-14.512,-10.144]) {
    for (let j=-2;j<=2;j++) box(f,[.045,4.271,.092],[x+j*.342,2.438,-7.641],m.brass);
    for (let j=0;j<=5;j++) box(f,[1.431,.041,.101],[x,.366+j*.828,-7.641],m.brass);
    for (let j=0;j<4;j++) {
      box(f,[.297,.782,.071],[x+(.5-j%2)*.69,.804+j*.832,-7.652],m.wood);
    }
  }
  for (let i=0;i<2;i++) {
    const x=-12.216-i*7.14;
    const rug=fitting(f,x,-4.116);
    box(rug,[5.566,.019,4.378],[0,y+.003,0],m.flax);
    for (let a=-4;a<=4;a++) for (let b=-3;b<=3;b++) {
      const tile=new THREE.PlaneGeometry(.406,.406).rotateZ(pi/4).rotateX(-pi/2);
      g.add(tile,(a+b)%2 ? m.linen:m.onyx,rug(a*.576,y+.015,b*.578));
    }
    const seatY=y+.016;
    sofa(k,fitting(rug,-1.674,0,-pi/2),seatY,2.136,m.flax);
    for (const d of signs) chair(k,fitting(rug,.884,.864*d,pi/2+.439*d),seatY,d===1?m.ochre:m.blue);
    box(rug,[.841,.354,1.56],[-.404,seatY+.191,0],m.wood);
    box(rug,[.912,.056,1.671],[-.404,seatY+.391,0],m.brass);
    box(rug,[.862,.039,1.619],[-.404,seatY+.423,0],m.onyx);
    posy(k,rug(-.389,seatY+.444,.057),.797);
    chair(k,fitting(f,x+.66,-1.318,pi),y,m.blue,.726);
    const at=f(x-.275,y,-1.331);
    k.cylinder([at[0],at[1]+.332,at[2]],.041,.667,m.brass,8);
    k.cylinder([at[0],at[1]+.689,at[2]],.329,.049,m.wood,14);
    posy(k,f(x-.293,y+.717,-1.301),.624);
  }
}

export function lounge(k: NewAsia) {
  hall(k);
  sculpture(k);
  chandelier(k,0,3.988,1.161);
  chandelier(k,5.947,4.034,.973);
  reception(k);
  salon(k);
}
