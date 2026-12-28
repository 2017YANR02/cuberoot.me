import * as THREE from 'three';
import { ribbon } from './space-shanghai-block';
import { centre, count, east, north, sides, south, tau, wallFace, west, type Hall } from './space-shanghai-bund-news-hall-kit';

// The signed portal retains its own treads, sill and two decorated leaves
// in newsBuilding. Align the reveals and the *inside* face of each leaf
// with the 78 degree hinge rotation measured from the bronze transom.
export function entrance(k:Hall) {
  const { axis, m, box, deck, frame, bar, drum, light }=k;
  const front=wallFace(axis,east,0), reveal=frame(front);
  const half=1.056, h=1.9755;
  deck(m.bianco,axis-half,axis+half,1.536,east,0,false,.227);
  deck(m.bronze,axis-1.035,axis+1.035,1.488,1.584,.005);
  deck(m.gold,axis-.992,axis+.992,1.527,1.54,.007);
  deck(m.nero,axis-half,axis+half,1.413,east,h,true,.23);
  box(m.nero,axis,(4.30+h)/2,east-.058,2*half,4.30-h,.116);
  reveal.slab(m.bronze,0,h+.044,.022,2.187,.09,.049);
  reveal.slab(m.gold,0,h+.084,.047,2.221,.017,.035);
  reveal.slab(m.slate,0,h+.182,.064,2.332,.167,.132);
  reveal.slab(m.bianco,0,h+.278,.088,2.42,.048,.184);
  reveal.slab(m.gold,0,h+.311,.068,2.372,.017,.144);
  // Slim interior fan grille over the entrance, separate from the
  // sculpted bronze fanlights already in the street group.
  reveal.slab(m.iron,0,2.75,.013,2.042,.391,.039);
  for(const i of count(23)) {
    const u=(i-11)*.085;
    reveal.slab(i%3===2?m.bronze:m.slate,u,2.75,.039,.016,.374,.025);
  }
  for(const side of sides) {
    reveal.slab(m.bronze,0,2.75+side*.198,.044,2.075,.031,.04);
    reveal.slab(m.bronze,side*1.003,.992,-.638,.088,1.984,.104);
    reveal.slab(m.nero,side*1.075,.992,-.248,.064,1.984,.59);
    reveal.slab(m.slate,side*1.119,1.103,.049,.154,2.21,.113);
    reveal.slab(m.bronze,side*1.144,1.059,.111,.017,1.998,.021);
    reveal.slab(m.nero,side*1.118,.121,.071,.21,.242,.146);
    const pin=axis+side*.956;
    const hinge=wallFace(pin,1.331,-side*78*Math.PI/180);
    const leaf=frame(hinge);
    const u=-side*.472;
    // The metal leaf itself is 36 mm thick. Its reverse is at 19 mm.
    leaf.slab(m.bronze,u,.993,.024,.788,1.796,.019);
    leaf.slab(m.iron,u,.993,.035,.746,1.751,.017);
    for(const edge of sides) {
      leaf.slab(m.gold,u+edge*.329,.993,.048,.016,1.56,.015);
      leaf.slab(m.gold,u,.993+edge*.78,.049,.681,.014,.014);
      leaf.slab(m.bronze,u,.994+edge*.636,.055,.59,.074,.026);
      leaf.slab(m.iron,u,.995+edge*.636,.073,.479,.032,.013);
      for(const y of [.225,1.767]) {
        const [x,,z]=hinge(u+edge*.335,y,.061);
        drum(m.gold,x,y,z,.019,.042,.019,6);
      }
    }
    for(const y of [.134,.92,1.78]) drum(m.bronze,pin,y,1.363,.027,.124,.027,10);
    const pull=-side*.729;
    leaf.slab(m.bronze,pull,.964,.058,.082,.508,.036);
    for(const y of [.787,1.141]) bar(m.gold,hinge(pull,y,.071),hinge(pull,y,.162),.026,true);
    bar(m.gold,hinge(pull,.769,.162),hinge(pull,1.159,.162),.031,true);
  }
  light(axis,1.72,1.61,.16);
}

// Keep the narrow sidelights and upper sashes closed. Open the existing
// three-light centre window behind its original iron rail and copper bead.
export function riverWindow(k:Hall) {
  const {g,m,box,deck,frame,bar,light}=k;
  const half=2.369/2, sill=1.42-.572, top=4.642-.572;
  const room=frame(wallFace(0,east,0));
  room.face(m.glass,0,(top+sill)/2,1.191-east,half*2,top-sill);
  box(m.nero,0,sill/2,1.642,half*2,sill,.831);
  box(m.lime,0,(top+4.30)/2,1.645,half*2,4.30-top,.84);
  box(m.bianco,0,sill+.019,1.706,2.535,.084,1.001,.015);
  box(m.slate,0,sill-.063,2.092,2.494,.083,.211);
  box(m.bronze,0,sill+.007,2.206,2.486,.014,.013);
  box(m.iron,0,2.638,1.206,2.367,.428,.028);
  for(const side of sides) {
    box(m.bronze,0,2.638+side*.177,1.223,2.352,.018,.011);
    box(m.iron,side*(half-.038),2.46,1.212,.078,3.216,.041);
    box(m.iron,side*2.369*.2905,2.468,1.206,.053,3.205,.028);
    box(m.bronze,side*2.369*.2905,2.47,1.224,.018,3.138,.011);
    box(m.bianco,side*(half-.014),2.463,1.627,.045,3.22,.825);
    room.slab(m.nero,side*1.247,2.45,.031,.17,3.349,.082);
    room.slab(m.gold,side*1.274,2.452,.078,.019,3.357,.021);
    room.slab(m.bianco,side*1.377,2.425,.052,.084,3.292,.111);
    // Curved folds narrow toward the tie and release at the marble ledge.
    const fold=(t:number,y:number)=>{
      const tied=Math.exp(-Math.pow((y-1.818)/.49,2));
      const free=(.326-.132*tied+.048*Math.sin((y-1)*1.41))*t;
      const phase=10*tau*.5*t+.137*Math.sin(y*1.283+t);
      return [side*(1.169-free),y,1.933+.043*Math.cos(phase)+.039*tied-.063*t] as [number,number,number];
    };
    const row=(y:number)=>count(31).map(i=>fold(side===1?i/30:1-i/30,y));
    const y=[.928,.962,1.22,1.54,1.8,1.99,2.41,2.92,3.48,3.94,4.005];
    for(let i=1;i<y.length;i++) ribbon(g,row(y[i-1]),row(y[i]),m.linen);
    const [x,,z]=fold(.56,1.818);
    box(m.bronze,x,1.819,z+.053,.226,.036,.081,.012);
    bar(m.gold,[x,1.8,z+.089],[x+side*.016,1.576,z+.12],.009,true);
    k.turn(m.gold,x+side*.016,z+.12,[[.022,1.494],[.013,1.57],[.018,1.579],[.008,1.59]],10);
    light(side*.654,2.24,1.73,.157);
  }
  deck(m.shadow,-half,half,1.17,east,top,true);
  box(m.bronze,0,4.014,1.938,2.34,.054,.092);
  box(m.lime,0,4.145,2.068,2.919,.132,.203);
}

export function marblePaving(k:Hall) {
  const {m,deck,ring}=k;
  deck(m.bianco,north,south,east,west,0,false,.354);
  const line=(x0:number,x1:number,z0:number,z1:number,t:number,y:number,mat:THREE.Material)=>{
    deck(mat,x0,x1,z0,z0+t,y);
    deck(mat,x0,x1,z1-t,z1,y);
    deck(mat,x0,x0+t,z0+t,z1-t,y);
    deck(mat,x1-t,x1,z0+t,z1-t,y);
  };
  // Fine grey joints stop at the perimeter inlay. No sill or raised
  // plinth crosses the route from the bronze doors to the centre bay.
  const left=north+.317,right=south-.317,front=east+.321,back=west-.321;
  for(let i=1;i<16;i++){
    const x=left+i*(right-left)/16;
    deck(m.slate,x-.0019,x+.0019,front,back,.001);
  }
  for(let i=1;i<13;i++){
    const z=front+i*(back-front)/13;
    deck(m.slate,left,right,z-.0019,z+.0019,.0016);
  }
  for(const [inset,t,mat] of [[.126,.092,m.nero],[.223,.025,m.gold],[.279,.036,m.nero]] as const)
    line(north+inset,south-inset,east+inset,west-inset,t,.002,mat);
  const z=centre;
  ring(m.nero,0,.003,z,2.842,2.977,false,96);
  ring(m.gold,0,.004,z,2.906,2.925,false,96);
  ring(m.nero,0,.003,z,2.712,2.753,false,96);
  ring(m.bronze,0,.0025,z,.406,.442,false,64);
  for(const i of count(16)) {
    const angle=i*tau/16;
    const diamond = (r:number,y:number,a:number,b:number,mat:THREE.Material) => {
      const geo=new THREE.PlaneGeometry(1,1).rotateZ(Math.PI/4).scale(a,b,1)
        .rotateX(-Math.PI/2).rotateY(angle);
      k.g.add(geo,mat,[r*Math.sin(angle),y,z+r*Math.cos(angle)]);
    };
    diamond(2.916,.005,.114,.179,m.nero);
    diamond(2.916,.006,.083,.139,m.gold);
    if(!(i%2)) diamond(.42,.004,.058,.128,m.nero);
  }
}
