import * as THREE from 'three';
import { between, length, onFace, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { roof, type Service } from './space-bund-service-kit';

const landing = 22.775;
const curb = roof-.37;

// The ECADI terrace looks along the clear cantilever at the return of
// the L. Its paving and flower troughs replace the previous timber deck,
// white columns and louvred pergola. The river screen stays one floor low.
export function terraces(k: Service, west: Point, east: Point, turn: Point, court: Point,
  end: Point, rear: Point) {
  const {slab, m, plan, line, box, g, finish} = k;
  const [,northEast,northWest,back,elbow,notch]=plan;
  const lowRoof: Plan = [west,east,court,end,rear,back,elbow,notch];
  // Tuck the zinc skin behind the parapet and bed it into the structure.
  slab(scaled(lowRoof,.9988,[6,33]),22.723,landing,m.roof);
  const p: Plan = [[4.745,20.667],between(court,northEast,-.1226),between(court,northEast,.616),
    [28.649,58.031],[-12.612,51.351],[-9.822,20.804]];
  slab(p,landing-.023,curb,m.roof);
  const walls = p.map((a,i)=>line(a,p[(i+1)%p.length]));
  walls.forEach(({f,w},i)=>{
    // The row of glazed terrace doors turns into a long ribbon window,
    // stopping short of a single deep-set light on the far right.
    const height = roof-.809;
    if(i===1) {
      ribbonWindow(k,f,w,height,length(p[1],court),length(p[1],end));
    } else if (i===0 || i===5) {
      const n=Math.round(w/1.129);
      for (let j=0;j<n;j++) {
        const pitch=w/n;
        k.pane(f,(j+.5)*pitch,landing+.012,height+.005,.041,pitch-.012,j%7===0?m.lit:m.glass);
        box(f,j*pitch,landing,height,.126,.055,.167,m.black);
        if (i===0 && j%5===1) {
          const x=(j+1)*pitch-.124;
          k.rod(f,x,landing+.778,landing+1.393,.157,.016,m.metal,8);
          for(const dy of [.826,1.344]) box(f,x,landing+dy,landing+dy+.023,.165,.026,.131,m.black);
          box(f,(j+.5)*pitch,landing+.005,landing+.058,.161,pitch-.031,.171,m.black);
        }
      }
      box(f,w,landing+.012,height-.013,.134,.062,.188,m.black);
      box(f,w/2,height-.038,height+.066,.143,w,.189,m.black);
    } else {
      const n=Math.ceil(w/1.155);
      for(let j=0;j<n;j++)
        box(f,(j+.5)*w/n,landing+.002,height,.044,w/n-.012,.101,j%4===3?m.grey:m.stone);
      for(let j=0;j<Math.floor(w/6.38);j++) {
        const x=3+j*6.38;
        box(f,x,landing+.613,height-.506,.085,1.79,.147,m.black);
        for(let q=0;q<13;q++) {
          const y=landing+.68+q*.151;
          box(f,x,y,y+.041,.139,1.776,.114,m.metal);
        }
      }
    }
    const n=Math.max(1,Math.floor(w/.849));
    for(let j=0;j<n;j++)
      box(f,(j+.5)*w/n,height,roof-.052,.189,w/n-.009,.365,j%3===2?m.pale:m.stone);
    box(f,w/2,roof-.069,roof,.235,w+.328,.444,m.metal);
  });
  const {f,w}=walls[0];
  promenade(k,f,w);
  const frontRoof = line(west,east);
  box(frontRoof.f,frontRoof.w/2,landing-.081,landing+.254,.145,frontRoof.w+.065,.43,m.pale);
  // The deeper roof return over the north bay shades the last three
  // apertures. The others are open to daylight from behind the parapet.
  const shelter:Plan=[[3.761,1.025],[k.width/2-.031,1.025],[east[0]+.044,5.915],[3.761,5.915]];
  slab(shelter,22.852,23.206,m.roof);
  slab(shelter,23.181,23.259,m.stone);
  for(const a of [line(east,turn),line(end,rear),line(back,elbow),line(notch,west)]) {
    box(a.f,a.w/2,landing-.027,landing+.238,.064,a.w+.041,.273,m.stone);
    box(a.f,a.w/2,landing+.226,landing+.276,.104,a.w+.097,.333,m.metal);
  }
  const poleX=-.448;
  box(k.east,poleX,23.24,23.358,-.287,.504,.542,m.grey);
  box(k.east,poleX,23.337,23.397,-.324,.43,.467,m.metal);
  bundFlag(g,finish,k.east(poleX,23.383,-.556),3.373,2.187);

  // Flat standing-seam roof, maintenance hatch and lightning conductor
  // inside the parapet instead of a visible storey of rooftop machinery.
  for(const {f,w} of [walls[0],walls[3]]) {
    box(f,w/2,curb+.037,curb+.059,-.473,w-.481,.026,m.metal);
    for(let j=0;j<w/2-1;j++) box(f,1.17+2*j,curb-.01,curb+.054,-.469,.056,.034,m.black);
  }
  seams(k,p,curb,21.462,56.21);
  seams(k,lowRoof,landing,6.411,20.39);
  box(k.east,-7.343,curb-.023,roof-.17,-42.646,2.057,3.181,m.roof);
  box(k.east,-7.343,roof-.193,roof-.109,-42.52,2.235,3.438,m.metal);
  box(k.east,-7.343,roof-.117,roof-.09,-42.772,1.907,2.92,m.transom);
  for(let i=0;i<4;i++) box(k.east,-7.343,roof-.101,roof-.059,-43.021-i*.754,1.948,.061,m.metal);
  const plant=line(end,rear);
  plantRoom(k,plant.f,plant.w);
  // On the side street the restored stone frontage rises ahead of the
  // modern wing. This roof, too, is set back from the cornice.
  const cap:Plan=[northEast,northWest,rear,end];
  slab(cap,18.88,18.916,m.roof);
  seams(k,cap,18.916,northEast[1]+.43,northWest[1]-.6);
}

// The terrace view and the view across the bank roof show one tall
// isolated light next to a broad ribbon. The glazing and white jambs
// continue uninterrupted across the fifth and sixth storeys.
function ribbonWindow(k:Service,f:Face,w:number,top:number,corner:number,end:number) {
  const {box,pane,m}=k;
  const low=18.91;
  const ribbon=w-6.443, slit=w-3.421;
  for(let j=0;j<18;j++) {
    const full=j>=4;
    const pitch=full?(ribbon-corner)/14:corner/4;
    const x=(full?corner:0)+((full?j-4:j)+.5)*pitch;
    pane(f,x,landing+.012,top,.043,pitch-.016,j%7===4?m.lit:m.glass);
    if(full) pane(f,x,low+.077,landing-.158,.041,pitch-.015,j%6===1?m.lit:m.glass);
    box(f,x-pitch/2,full?low+.006:landing+.006,top-.007,.13,.06,.166,m.black);
  }
  box(f,ribbon,low+.014,top-.012,.133,.074,.179,m.black);
  box(f,ribbon/2,top-.052,top+.047,.163,ribbon,.165,m.black);
  const c=(corner+ribbon)/2;
  box(f,c,landing-.264,landing+.034,.117,ribbon-corner,.207,m.black);
  box(f,c,landing-.216,landing-.044,.127,ribbon-corner-.063,.046,m.transom);
  box(f,c,low-.068,low+.176,.187,ribbon-corner+.036,.217,m.stone);
  for (const [a,b] of [[ribbon+.033,slit-.69],[slit+.69,w]]) {
    for(let i=0;i<9;i++) for(let j=0;j<2;j++) {
      const start=low+i*(top-low)/9;
      box(f,a+(j+.5)*(b-a)/2,start+.004,start+(top-low)/9-.005,.178,(b-a)/2-.01,.232,
        (i*3+j)%5===2?m.stone:m.pale);
    }
  }
  pane(f,slit,low+.039,top,.038,1.369,m.glass);
  for(const s of [-1,1]) box(f,slit+s*.654,low+.016,top-.019,.113,.082,.237,m.black);
  for(const y of [low,landing-.092,top-.099]) box(f,slit,y,y+.123,.119,1.318,.185,m.black);
  k.curtain(f,w+.027,end-.041,low,22.473,.036,6,4);
  box(f,(w+end)/2,22.416,landing+.079,.146,end-w,.233,m.grey);
}

// Clip the seams to their actual roof planes. Even the short return over
// Jiujiang Road is oblique, and the upper roof changes width at the L.
function seams({box,east,m}:Service, points:Plan, y:number, start:number, end:number) {
  for(let d=start;d<end;d+=1.153) {
    const cuts:number[]=[];
    points.forEach(([u,v],i)=>{
      const [x,z]=points[(i+1)%points.length];
      if((d<v)!==(d<z)) cuts.push(u+(x-u)*(d-v)/(z-v));
    });
    cuts.sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j+=2) {
      const a=cuts[j-1], b=cuts[j];
      if(b-a>1.61) box(east,(a+b)/2,y-.022,y+.023,-d,b-a-.941,.031,m.metal);
    }
  }
}

function promenade(k: Service, f: Face, span: number) {
  const {g, box, pane, m}=k;
  const h=landing+.063, eave=roof-.265;
  const railing=4.521, strip=(railing-.071)/4;
  const tile=(span-.094)/17;
  for(let i=0;i<4;i++) {
    const z=.113+i*strip;
    for(let j=0;j<17;j++) {
      const x=(j+.5)*tile;
      box(f,x,landing-.024,h,z+.214,tile-.011,.207,m.pale);
      box(f,x,landing-.018,h,z+strip,tile-.011,strip-.223,m.floor);
    }
  }
  for(let i=0;i<8;i++) {
    const x=(i+.51)*span/8;
    k.rod(f,x,h-.019,h+.007,.234,.049,m.transom,8);
    k.rod(f,x,h+.003,h+.012,.234,.032,m.light,8);
  }
  // Clear fin-supported canopy, frit bands and a narrow perimeter drip.
  const count=17, w=span/count;
  for(let i=0;i<count;i++) {
    const x=(i+.5)*w;
    onFace(g,f,new THREE.PlaneGeometry(w-.012,3.574).rotateX(-Math.PI/2)
      .translate(x,eave,1.973),m.clear);
    // Short ceramic frit strokes visible from beneath the canopy.
    for(let j=0;j<18;j++) {
      const x0=x+((j*5+i)%7-3)*w/8;
      const dash=new THREE.PlaneGeometry(.008,.117).rotateX(Math.PI/2)
        .translate(x0,eave-.004,.299+j*.19);
      onFace(g,f,dash,m.floor);
    }
    for(const d of [.527,1.12,2.935,3.512]) box(f,x,eave-.017,eave+.016,d,w-.013,.017,m.metal);
    box(f,i*w,eave-.128,eave+.012,3.681,.052,3.595,m.black);
    box(f,i*w,eave-.163,eave-.042,.621,.086,.455,m.metal);
  }
  box(f,span/2,eave-.113,eave+.018,3.8,span+.036,.083,m.metal);
  box(f,span/2,landing-.057,h-.013,railing+.152,span+.031,.263,m.stone);
  box(f,span/2,h-.026,h+.067,railing+.038,span,.152,m.metal);
  box(f,span/2,h+1.081,h+1.13,railing+.041,span+.023,.085,m.black);
  for(let i=0;i<count;i++) {
    const x=(i+.5)*w;
    pane(f,x,h+.043,h+1.098,railing,w-.012,m.rail);
    if (i>0 && i%2===0) box(f,i*w,h+.016,h+1.108,railing-.002,.053,.061,m.black);
  }
  for(const end of [0,span-.094]) {
    box(f,end,h+.018,h+1.091,railing+.007,.073,.095,m.black);
    box(f,end,h+1.082,h+1.133,railing+.028,.058,railing-.142,m.black);
    const glass = new THREE.PlaneGeometry(railing-.274,1.052).rotateY(Math.PI/2)
      .translate(end,h+.553,railing/2+.094);
    onFace(g,f,glass,m.rail);
  }
  const trough:Face=(x,y,z=0)=>f(x,y,railing+z);
  planters(k,trough,h);
}

function planters({box,g,m}:Service,f:Face,h:number) {
  // Two groups of fluted stone troughs with red and white blossoms.
  for(const [index,x] of [3.412,4.991,6.57,8.149,14.76,16.339,17.918,19.497].entries()) {
    box(f,x,h,h+.607,-.23,1.524,.43,m.roof);
    box(f,x,h+.582,h+.629,-.261,1.452,.361,m.transom);
    box(f,x,h+.583,h+.624,-.202,1.551,.483,m.floor);
    for(let i=0;i<14;i++) box(f,x+(i-6.5)*.109,h+.026,h+.583,-.654,.019,.018,m.roof);
    for(let i=0;i<17;i++) {
      const u=x+(i-8)*.078+.038*Math.sin(i*2.703+index);
      const z=-.461+.116*Math.cos(i*7.646+index*.8);
      const y=h+.676+.061*Math.sin(i*1.718+index);
      const phase=i*2.533+index*3.218;
      const foliage=new THREE.IcosahedronGeometry(.153,0);
      const pos=foliage.getAttribute('position'), normal=foliage.getAttribute('normal');
      for(let n=0;n<pos.count;n++) normal.setXYZ(n,pos.getX(n)/.153,pos.getY(n)/.153,pos.getZ(n)/.153);
      foliage.rotateY(phase).scale(1.1,.731,1.263);
      g.add(foliage,m.greyGreen,f(u,y,z));
      for(let j=0;j<4;j++) {
        const a=phase+j*1.825;
        const leaf=new THREE.CircleGeometry(.08,4).scale(.54,1,1)
          .rotateZ(a).rotateX(-2.048).translate(u+.084*Math.sin(a),y+.086,z-.084+.103*Math.cos(a));
        onFace(g,f,leaf,m.leaf);
        const budX=u+.058*Math.cos(a), budY=y+.132+.021*Math.sin(a*3.81), budZ=z-.038+.084*Math.sin(a);
        const stem=new THREE.PlaneGeometry(.008,.102)
          .rotateY(a).translate(budX,budY-.05,budZ);
        onFace(g,f,stem,m.leaf);
        const bloom=new THREE.CircleGeometry(.035+.011*Math.sin(a),10,phase);
        const petal=bloom.getAttribute('position');
        for(let n=2;n<=10;n+=2)
          petal.setXYZ(n,petal.getX(n)*.786,petal.getY(n)*.786,.008);
        bloom.rotateX(-2.208+.75*Math.cos(a)).rotateY(Math.sin(a)).translate(budX,budY,budZ);
        onFace(g,f,bloom,index%4===2?m.trim:m.flowers);
      }
    }
  }
}

function plantRoom({g,box,m,rod}:Service,wall:Face,w:number) {
  const f:Face=(x,y,z=0)=>wall(w/2+x,y,z+2.448);
  const lo=landing+.196;
  box(f,0,landing-.035,lo,-3.239,11.972,6.578,m.grey);
  for(let i=0;i<3;i++) {
    const x=(i-1)*3.428;
    box(f,x,lo,lo+1.17,-4.923,2.853,2.465,m.roof);
    box(f,x,lo+1.118,lo+1.268,-4.862,2.978,2.574,m.metal);
    for(const s of [-1,1]) {
      const u=x+s*.689;
      box(f,u,lo+.085,lo+1.051,-4.891,1.262,.103,m.black);
      for(let j=0;j<8;j++) box(f,u,lo+.129+j*.115,lo+.168+j*.115,-4.851,1.214,.082,m.roof);
      rod(f,u,lo+1.251,lo+1.333,-6.102,.557,m.black,24);
      for(let j=-4;j<=4;j++) {
        const half=Math.sqrt(.551**2-(j*.119)**2);
        box(f,u,lo+1.329,lo+1.359,-6.102+j*.119,2*half,.022,m.roof);
      }
      rod(f,u,lo+1.328,lo+1.369,-6.102,.094,m.metal);
    }
    for(let j=0;j<2;j++) {
      const u=x+(j-.5)*.561, z=-3.811-j*.437;
      g.beam(f(u,lo+.64,-5.07),f(u,lo+.64,z),.116,m.metal,.116,true);
      rod(f,u,lo-.034,lo+.651,z,.058,m.metal,8);
    }
  }
  for (const z of [-8.085,-8.738]) {
    box(f,.184,lo+.122,lo+.631,z,10.783,.575,m.roof);
    for (let i=0;i<7;i++) box(f,-4.476+i*1.451,lo+.101,lo+.651,z+.032,.057,.63,m.metal);
    box(f,4.834,lo-.024,lo+.32,z+.016,.574,.588,m.metal);
  }
}
