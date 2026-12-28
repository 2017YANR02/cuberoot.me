import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, localFace, panel, ribbon, sides, wall, wordmark, type Face, type Plan } from './space-shanghai-block';
import { axis, disc, ground, octagon, pane, planter, type Hotel } from './space-shanghai-bellagio-kit';
import type { Vec3 } from './space-state';

// 5F030: retained masonry of the former Shanghai General Hospital. The
// shorter wing is on Tiantong Road, across the lawn from the arrival court.
// The pale belt above the raised basement and the square attic windows
// are counted from the court. The free eastern end has a recessed return.
export function mansion({g,m,ring}:Hotel) {
  const footprint:Plan=ring.slice(7,14);
  g.extrude({points:footprint},0,3.04,m.brick);
  wall(g,footprint,3.04,20.6,m.brick);
  g.extrude({points:footprint},20.6,.33,m.trim);
  sides(footprint,(a,b,i,w)=>{
    const face=front(a,b);
    const n=[0,16,2,0,2,12,0][i];
    if (!n) return;
    const pitch=w/n;
    panel(g,face,[w+.038,.546,.232],[0,.293,.087],m.pier);
    for (const y of [3.04,16.47,20.28]) {
      panel(g,face,[w+.053,.187,.384],[0,y,.069],m.trim);
      panel(g,face,[w+.041,.072,.195],[0,y-.197,.026],m.pier);
    }
    for (let j=0;j<n;j++) {
      const u=(j+.5)*pitch-w/2;
      for (let k=0;k<5;k++) {
        const y=[1.56,5.69,10.21,14.42,18.36][k];
        const h=k===0?1.81:k===4?1.713:2.716;
        const width=pitch*(k===0?.397:k===4?.443:.421);
        // Recessed bronze casements with cream lintels and alternating
        // pediments on the principal court-facing storey.
        pane(g,face,width+.148,h+.14,[u,y,.035],m.iron);
        pane(g,face,width,h,[u,y,.051],(j*13+k*3)%5===1?m.lit:m.night);
        pane(g,face,.056,h,[u,y,.078],m.iron);
        pane(g,face,width,.079,[u,y+h*.211,.079],m.iron);
        if (k===0 || k===4) continue;
        pane(g,face,width+.28,.118,[u,y-h/2-.14,.119],m.trim);
        if (k===2 && j%2===1) {
          panel(g,face,[width+.326,1.078,.243],[u,y-h/2-.683,.024],m.pier);
          pane(g,face,width*.862,.637,[u,y-h/2-.68,.162],m.trim);
          panel(g,face,[width+.434,.149,.447],[u,y+h/2+.114,.117],m.trim);
          for (const s of [-1,1]) {
            g.beam(face(u+s*(width*.53+.23),y+h/2+.175,.161),face(u,y+h/2+.58,.161),.124,m.trim,.243);
          }
        }
      }
    }
    for (let j=0;j<=n;j++) {
      const u=pitch*(j-n/2);
      panel(g,face,[.277,13.04,.239],[u,9.704,.016],m.brick);
      if(j%4===0 && j!==n && j!==0) {
        panel(g,face,[.086,16.962,.084],[u,11.616,.167],m.iron);
      }
      panel(g,face,[.376,.141,.256],[u,3.354,.158],m.amber);
      if (j===0 || j===n) {
        for (let k=0;k<9;k++) {
          panel(g,face,[.832,.185,.347],[u,4.017+k*1.837,.058],m.trim);
        }
      }
    }
  });
  g.box([40.41,.61,8.89],[63.58,21.143,-31.3],m.pavers);
  for (let j=0;j<=22;j++) g.box([.157,.154,9.134],[43.61+1.83*j,21.594,-31.304],m.iron);
  for (const z of [-35.32,-31.26,-27.24]) g.box([41.651,.113,.21],[63.67,21.466,z],m.iron);
}

function lion({g,m}:Hotel,x:number,z:number) {
  // Hand-built sections of the reclining, faceted fountain lion. The head
  // turns towards Zhapu Road and the forepaws point towards the creek.
  function facet(p: Vec3, scale:Vec3, tilt=0, fine=0, material=m.chrome) {
    const v=new THREE.IcosahedronGeometry(1,fine).scale(...scale).rotateX(tilt);
    v.computeVertexNormals();
    g.add(v,material,[x+p[0],p[1],z+p[2]]);
  }
  facet([0,1.264,-.298],[.817,.696,1.828],.12,1);
  facet([0,1.671,.888],[.864,.984,.785],-.224,1);
  for (const s of [-1,1]) {
    facet([s*.557,1.177,-1.314],[.49,.674,.761],.179);
    facet([s*.714,.842,-.782],[.281,.268,.731]);
    facet([s*.533,1.058,1.416],[.288,.342,.919],.394);
    facet([s*.548,.825,2.143],[.338,.259,.453],0,1);
  }
  facet([0,2.438,1.047],[.959,1.245,.89],.17,1);
  for (let i=0;i<11;i++) {
    const a=2*Math.PI*i/11;
    facet([.722*Math.cos(a),2.61+.918*Math.sin(a),1.37],[.421,.518,.369],.24*Math.sin(a));
  }
  for (let i=0;i<9;i++) {
    const a=(i-4)*.57;
    facet([.839*Math.sin(a),2.556+.918*Math.cos(a),.654],[.321,.54,.586],.211*Math.cos(a));
  }
  facet([.364,2.891,1.487],[.717,.831,.741],.26,1);
  facet([.743,2.672,1.914],[.449,.344,.467],.2,1);
  facet([.756,2.437,1.994],[.343,.21,.492],-.045);
  facet([.921,2.834,2.175],[.181,.116,.191],-.06,0,m.iron);
  for (const s of [-1,1]) {
    facet([.23+s*.471,3.381,1.382-s*.262],[.231,.316,.191],-.28);
    facet([.709+s*.291,3.024,1.932-s*.221],[.094,.079,.112],0,0,m.iron);
    facet([.727+s*.294,3.152,1.944-s*.221],[.219,.131,.145],-.13);
    facet([.858+s*.159,2.683,2.204-s*.128],[.253,.189,.191],.203);
    for (const toe of [-1,0,1]) facet([s*.539+.139*toe,.781,2.429],[.113,.122,.181],-.217);
  }
  const tail=[[-.31,.97,-1.701],[-.091,.91,-2.253],[.84,.86,-2.343],[1.46,.814,-1.911],[1.509,.801,-1.321]];
  for(let i=1;i<tail.length;i++) {
    const p=tail[i-1],q=tail[i];
    g.beam([x+p[0],p[1],z+p[2]],[x+q[0],q[1],z+q[2]],.111,m.chrome);
  }
  facet([1.514,.838,-1.26],[.151,.141,.297]);
}

function pool(h:Hotel) {
  const {g,m}=h, x=72, z=-1.92;
  // Kept inside the service loop of way/744266712. Paving bands converge
  // on the plinth and continue under the porte cochere.
  g.extrude({points:octagon([x,z],5.385)},.203,.296,m.iron);
  g.extrude({points:octagon([x,z],5.214)},.498,.081,m.black);
  g.extrude({points:octagon([x,z],4.971)},.579,.052,m.pool);
  sides(octagon([x,z],5.221),(a,b,_,w)=>{
    const f=front(a,b);
    panel(g,f,[w+.023,.092,.224],[0,.62,-.041],m.gold);
    panel(g,f,[w-.112,.059,.052],[0,.431,.195],m.amber);
    panel(g,f,[w-.109,.059,.093],[0,.658,.012],m.amber);
  });
  disc(g,[x,.647,z],2.87,.128,m.chrome,20);
  for (let i=0;i<16;i++) {
    const angle=(i+.5)*Math.PI/8;
    const ax=Math.cos(angle),az=Math.sin(angle);
    const jet=(r:number,y:number):Vec3=>[x+ax*r,y,z+az*r];
    disc(g,jet(3.526,.645),.138,.052,m.violet,8);
    const top=i%2===0?1.344:1.006;
    for (let j=0;j<4;j++) {
      const point=(k:number)=>jet(3.53-.264*k,.648+(top-.646)*k*(4-k)*.25);
      g.beam(point(j),point(j+1),.039,i%2===0?m.aqua:m.violet);
    }
  }
  lion(h,x,z);
}

function lettering(h:Hotel,font:Font,f:Face,w:number,y:number,d:number) {
  wordmark(h.g,f,font,'BELLAGIO',[0,y,d],w,w*.093,h.m.lamp,{depth:.067,spacing:.142,weight:0,curveSegments:2});
}

function canopy(h:Hotel, font:Font) {
  const {g,m}=h;
  const face=localFace(53.88,axis,-Math.PI/2);
  // A central 3.36 m wide opening runs right through both lines of glass.
  for (const direction of [-1,1]) {
    for (const u of [1.684,3.78,6.196,8.566,11.425,13.986]) {
      panel(g,face,[.164,4.369,.249],[u*direction,2.42,.019],m.iron);
      panel(g,face,[.041,4.184,.039],[u*direction,2.422,.169],m.gold);
    }
    pane(g,face,6.734,4.148,[direction*5.122,2.353,-.027],m.glass);
    panel(g,face,[5.787,5.287,1.32],[direction*11.483,2.693,-.736],m.stone);
    panel(g,face,[3.858,3.79,.506],[direction*11.43,2.116,.025],m.iron);
    pane(g,face,3.557,3.426,[direction*11.43,2.134,.29],m.night);
    panel(g,face,[.514,3.263,.391],[direction*8.244,2.173,.183],m.iron);
    for (let j=-1;j<2;j++) {
      panel(g,face,[.081,2.671,.083],[direction*8.244+j*.141,2.18,.406],m.lamp);
    }
    // Open door leaves sit back along the reveals.
    const leaf=localFace(53.098,axis-1.687*direction,direction===1?0:Math.PI);
    pane(g,leaf,1.53,3.062,[0,1.816,.03],m.glass);
    for (const y of [.31,3.33]) panel(g,leaf,[1.584,.091,.08],[0,y,0],m.gold);
    for(const u of [-.771,.771]) panel(g,leaf,[.065,3.073,.083],[u,1.818,0],m.iron);
    panel(g,leaf,[.059,1.519,.051],[-.556*direction,1.57,.14],m.gold);
    for (const y of [.92,2.22]) panel(g,leaf,[.061,.059,.155],[-.556*direction,y,.071],m.gold);
  }
  panel(g,face,[17.129,.151,.34],[0,3.414,.041],m.iron);
  panel(g,face,[16.892,.053,.389],[0,3.444,.078],m.gold);
  pane(g,face,3.194,1.035,[0,4.008,0],m.glass);
  panel(g,face,[28.603,.943,1.78],[0,4.921,-.799],m.pier);
  panel(g,face,[25.57,.258,8.429],[0,4.342,4.136],m.iron);
  for (let i=-2;i<=2;i++) {
    const u=i*5.13;
    panel(g,face,[4.837,.062,7.781],[u,4.19,4.102],m.walnut);
    for (const s of [-1,1]) {
      panel(g,face,[.106,.088,8.116],[u+s*1.966,4.135,4.121],m.gold);
      for (const v of [1.397,3.098,5.219,7.117]) {
        g.add(new THREE.CircleGeometry(.147,9).rotateX(Math.PI/2),m.lamp,face(u+1.277*s,4.151,v));
      }
    }
  }
  for (const sign of [-1,1]) {
    for (let j=0;j<3;j++) {
      const u=sign*(2.568+j*5.13);
      g.beam(face(u,4.496,7.934),face(u,7.461,.399),.103,m.iron);
      panel(g,face,[.277,.416,8.816],[u,4.391,4.367],m.iron);
      panel(g,face,[.126,.068,8.83],[u,4.199,4.374],m.gold);
    }
  }
  for (const y of [4.23,4.469,4.687]) {
    panel(g,face,[26.089,.093,.112],[0,y,8.385],m.amber);
  }
  panel(g,face,[8.433,.892,.259],[0,4.409,8.592],m.iron);
  lettering(h,font,face,7.266,4.404,8.746);
  const logo=localFace(53.975,16.837,-Math.PI/2);
  panel(g,logo,[6.223,2.483,.267],[0,12.353,.023],m.stone);
  wordmark(g,logo,font,'BELLAGIO',[0,12.907,.167],5.944,.844,m.mint,{depth:.092,weight:0,curveSegments:2,slant:.098});
  wordmark(g,logo,font,'SUNING 苏宁',[0,11.718,.154],4.271,.507,m.lamp,{depth:.105,weight:0,curveSegments:2});
}

export function court(h:Hotel, font:Font) {
  const {g,m}=h;
  g.box([39.852,.203,27.641],[73.73,.1015,-1.071],m.pavers);
  g.box([4.262,ground-.199,24.81],[55.87,(ground+.199)/2,axis],m.trim);
  for (const dir of [-1,1]) {
    // A fan of concentric stripes turns into the circular driveway. The
    // side curves end before the historic wing's lawn and south garden.
    for(let i=0;i<4;i++) {
      const border=(dx:number):Vec3[]=>Array.from({length:13},(_,j)=>{
        const t=j/12;
        const x=77.27+i*2.036+(9.878-i*1.484)*t+(4.24-i*.511)*t*t+dx;
        const z=-1.92+dir*(4.088+i*.567+(7.792-i*.448)*Math.sin(t*1.481));
        return [x,.211,z];
      });
      const a=border(0),b=border(.178);
      ribbon(g,dir>0?b:a,dir>0?a:b,m.trim);
    }
    for (let j=0;j<3;j++) {
      const v=dir*(.811+1.547*j);
      g.beam([58.11,.216,v+axis],[66.38,.216,v*.647-1.92],.026,m.trim,.147);
      g.beam([77.63,.217,v*.647-1.92],[93.17,.217,v+axis],.026,m.trim,.147);
    }
    for (const k of [0,1]) planter(h,56.29,.24,axis+dir*(6.94+4.41*k),.554);
  }
  pool(h);
  canopy(h,font);
}
