import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { type Hall, core, floor, foliage, galleryDepth, galleryLeft, galleryRight,
  lite, panel, soffit, spot, tower } from './space-shanghai-swfc-base-kit';

const offset=(galleryRight+galleryLeft)/2, span=galleryRight-galleryLeft;

// The irregular split faces are modelled in relief, catching a different
// amount of light from the flush ashlar joints on the public passage.
function rockFace(k:Hall) {
  const {m}=k;
  const base=9.79, rows=10, high=soffit-base;
  const pos:number[][]=[[],[]];
  const noise=(i:number)=>.5+.5*Math.sin(39.212*i+Math.sin(i)*4.617);
  for(let i=0;i<rows;i++) {
    const pitch=span/(17+(i%3));
    const y=base+i*high/rows, t=y+high/rows-.019;
    let u=galleryLeft;
    for(let j=0;u<galleryRight-.004;j++) {
      const n=i*113+j;
      let w=pitch*(.81+.39*noise(n))*(j===0&&i%2?.51:1);
      if(u+w>galleryRight-.27)w=galleryRight-u;
      const l=u+.009,r=u+w-.01;
      const x=l+(r-l)*(.3+.442*noise(n+4)), b=y+(.37+.256*noise(n+2))*(t-y);
      const face=pos[noise(n+17)>.66?1:0];
      const z=galleryDepth-.122;
      const vertices:Vec3[]=[
        [l,y,z],[l,t,z],[r,t,z],[r,y,z],
        [l+.022,y+.039,z-.045-.093*noise(n-3)],
        [l+.028,t-.046,z-.06-.06*noise(n+11)],
        [r-.045,t-.03,z-.056-.099*noise(n+7)],
        [r-.031,y+.019,z-.054-.078*noise(n+16)],
        [x,b,z-.159-.106*noise(n+13)],
      ];
      for(let a=0;a<4;a++) {
        const b=(a+1)%4;
        for(const j of [a,b,b+4,a,b+4,a+4, a+4,b+4,8])face.push(...vertices[j]);
      }
      u+=w;
    }
  }
  for(let i=0;i<2;i++) {
    const shape=new THREE.BufferGeometry();
    shape.setAttribute('position',new THREE.Float32BufferAttribute(pos[i],3));
    shape.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(2*pos[i].length/3),2));
    shape.computeVertexNormals();
    k.add(i?m.ash:m.mineral,shape);
  }
  panel(k,m.ash,offset,(base+soffit)/2,galleryDepth+.094,span,high,.432);
}

function gallery(k: Hall) {
  const {m}=k;
  // The existing 2F slab ends above this strip. The lighter, slightly
  // raked apron masks its rough edge and returns over the ground-floor doors.
  panel(k,m.graphite,offset,5.838,-4.284,span,1.866,.354);
  panel(k,m.steel,offset,6.724,-4.311,span,.172,.564);
  panel(k,m.chalk,offset,4.938,-2.22,span,.204,4.18);
  panel(k,m.fog,offset,9.727,-2.238,span,.12,4.224);
  panel(k,m.steel,offset,9.72,-4.228,span,.135,.382);
  for(let i=0;i<13;i++) {
    const w=span/13, x=galleryLeft+(i+.5)*w;
    const y=5.11+.464*Math.max(0,(i-6)/6);
    const y2=5.11+.464*Math.max(0,(i-5)/6);
    const z=-4.537;
    k.strip(m.steel,1,(u,top)=>[x+(.5-u)*(w-.018),top?6.634:y2+(y-y2)*u,z]);
    k.rod(m.steel,[x-w/2,y,z],[x+w/2,y2,z],.064,.086,false);
    lite(k,x,-4.224,w-.009,6.804,9.641,.037,.106,m.nickel);
    panel(k,m.bronze,x-w*.5,8.213,-4.344,.067,2.84,.169);
    panel(k,m.chalk,x,8.177,-.31,w-.016,2.89,.15);
    if(i%2===0) {
      spot(k,x,9.67,-3.629,.073);
      spot(k,x,4.835,-3.622,.077);
      spot(k,x,4.835,-1.241,.077);
    }
    for(const side of [-1,1]) {
      const t=x+side*.211;
      panel(k,m.opal,t,9.568,-4.413,.146,.056,.083);
    }
  }
  panel(k,m.steel,offset,7.879,-3.46,span,.068,.09);
  panel(k,m.nickel,offset,6.83,-3.46,span,.095,.154);
  k.pane(offset,7.358,-3.46,span,1.026);
  for(let i=1;i<9;i++)panel(k,m.steel,galleryLeft+span*i/9,7.34,-3.46,.052,1.051,.07);

  for(const x of [galleryLeft,galleryRight]) {
    panel(k,m.stone,x,7.427,-2.115,.286,14.78,4.042);
    panel(k,m.steel,x,4.867,-4.247,.203,9.627,.276);
  }
  for(const [l,r] of [[galleryLeft+.112,-7.76],[-3.122,.347],[5.352,9.929]]) {
    const count=Math.max(1,Math.round((r-l)/1.2)),w=(r-l)/count;
    for(let j=0;j<count;j++) {
      const x=l+(j+.5)*w;
      lite(k,x,-4.265,w-.011,floor,3.266,.051,.087,m.nickel);
      panel(k,m.steel,x,.147,-4.281,w-.036,.161,.089);
      panel(k,m.steel,x,1.173,-4.266,w-.053,.036,.094);
    }
  }
  // The large opening gives direct access to reception. The second one
  // stops at the office readers. No elevator or public through route here.
  for(const [l,r] of [[-7.76,-3.122],[.347,5.352]]) {
    for(const side of [-1,1]) {
      const x=(l+r)/2+side*((r-l)/2-.061);
      panel(k,m.steel,x,1.697,-4.271,.126,3.283,.252);
      panel(k,m.bronze,x-side*.064,1.691,-4.271,.035,3.27,.285);
      const u=x-side*.47;
      lite(k,u,-4.279,.762,floor+.012,3.228,.043,.103);
      panel(k,m.nickel,u,.162,-4.291,.743,.149,.114);
      panel(k,m.steel,u,1.167,-4.294,.742,.034,.117);
    }
    panel(k,m.bronze,(l+r)/2,3.265,-4.294,r-l,.178,.263);
    panel(k,m.ivory,(l+r)/2,3.217,-4.433,(r-l)*.72,.047,.031);
  }
  for(let i=0;i<11;i++)lite(k,galleryLeft+(i+.5)*span/11,-4.258,span/11-.012,3.357,4.835,.046,.114,m.steel);
  panel(k,m.steel,offset,3.348,-4.225,span,.108,.231);
  panel(k,m.bronze,offset,4.83,-4.266,span,.096,.262);
}

function officeReaders(k: Hall) {
  const {m}=k;
  for(let i=0;i<4;i++) {
    const x=-7.397+i*1.303;
    panel(k,m.nickel,x,.195,-2.578,.256,.277,1.509);
    panel(k,m.steel,x,.69,-2.578,.202,.752,1.574,.047);
    panel(k,m.graphite,x,1.089,-2.578,.222,.109,1.604,.039);
    panel(k,m.enamel,x,1.145,-3.232,.121,.011,.084);
    panel(k,m.blue,x,1.146,-3.02,.142,.011,.178);
    panel(k,m.bronze,x,.837,-3.372,.139,.141,.022);
    panel(k,m.enamel,x,.839,-3.39,.057,.029,.013);
    if(i<3) {
      lite(k,x+.65,-2.804,1.101,.366,1.056,.023,.042,m.steel);
      panel(k,m.nickel,x+.65,.987,-2.827,1.022,.032,.015);
    }
    panel(k,m.steel,x,2.189,-.25,.114,4.279,.156);
    if(i<3) {
      const u=x+.651;
      panel(k,m.nickel,u,1.556,-.205,1.154,2.98,.155);
      panel(k,m.bronze,u,1.556,-.299,.03,2.96,.068);
      panel(k,m.steel,u,3.169,-.272,1.179,.231,.069);
    }
  }
}

// Climbing foliage grows toward the observer, then droops away from
// each stem. Distinct folds break up the flat back of the planted panel.
function livingWall(k: Hall,centre:number) {
  const rows:number[][]=[[],[],[]];
  let seed=3197;
  const rand=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  for(let i=0;i<536;i++) {
    const x=centre+(rand()-.5)*3.806, y=1.564+rand()*.982;
    const tilt=(rand()-.5)*2.049, w=.052+rand()*.066, h=.139+rand()*.151;
    const c=Math.cos(tilt),s=Math.sin(tilt),reach=.056+rand()*.091;
    const point=(u:number,v:number,z:number):Vec3=>[x+c*u*w+s*v*h,y+s*u*w-c*v*h,-.594-z*reach];
    const p=[point(0,0,0),point(-.76,.108,.642),point(-1,.404,.843),point(0,1,.619),
      point(.985,.471,.854),point(.69,.126,.56),point(.011,.397,1.163)];
    const tint=rand()+.17*Math.sin(x*5+y*2.64);
    const batch=rows[tint<.394?0:tint<.88?1:2];
    for(let j=0;j<6;j++)batch.push(...p[j],...p[(j+1)%6],...p[6]);
  }
  for(const [i,p] of rows.entries()) {
    const leaf=new THREE.BufferGeometry();
    leaf.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    leaf.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(2*p.length/3),2));
    leaf.computeVertexNormals();
    k.add([k.m.laurel,k.m.leaf,k.m.bud][i],leaf);
  }
}

function reception(k: Hall) {
  const {m}=k;
  const centre=2.64;
  // Bent white fascia, with a narrow indirect line under the toe and
  // a service shelf on the staff side of the counter.
  function arc(half:number, front:number, depth:number):Plan {
    const line=(x:number)=>front+.46*(x/half)**2;
    const a:Plan=[],b:Plan=[];
    for(let i=0;i<=32;i++) {
      const x=(i/16-1)*half;
      a.push([x+centre,line(x)]);
      b.push([x+centre,line(x)+depth]);
    }
    return [...a,...b.reverse()];
  }
  k.slab(m.nickel,arc(3.17,-2.196,.817),floor,.123);
  k.slab(m.ivory,arc(3.197,-2.201,.817),floor+.123,.036);
  k.slab(m.chalk,arc(3.25,-2.253,.789),floor+.159,.872);
  k.slab(m.chalk,arc(3.285,-2.297,.891),floor+1.031,.059);
  panel(k,m.stone,centre,1.591,-.299,7.044,3.095,.287);
  panel(k,m.bronze,centre-1.019,1.978,-.489,4.139,1.371,.107);
  panel(k,m.laurel,centre-1.019,1.981,-.559,4.053,1.265,.082);
  livingWall(k,centre-1.019);
  for(let i=0;i<6;i++)spot(k,centre-2.741+i*.693,2.702,-.731,.054);
  panel(k,m.steel,centre-1.016,2.739,-.61,4.238,.075,.419);
  panel(k,m.bronze,centre+2.25,1.978,-.482,1.85,1.218,.102);
  panel(k,m.blue,centre+2.25,1.98,-.553,1.688,1.062,.054);
  for(let i=0;i<5;i++) {
    panel(k,m.fog,centre+2.376+.055*Math.sin(2.4*i),2.108-.117*i,-.594,
      .931+.211*Math.cos(.66*i),.034,.025);
  }
  for (const x of [centre-2.893,centre+2.868]) {
    const z=-1.638;
    panel(k,m.steel,x,1.173,z,.363,.039,.208);
    panel(k,m.nickel,x,1.269,z,.348,.193,.033,0,-.218);
    panel(k,m.fog,x,1.278,z-.027,.308,.153,.015,0,-.218);
  }
  for(const x of [centre-1.338,centre+.821]) {
    panel(k,m.mesh,x,1.158,-1.78,.612,.025,.301);
    panel(k,m.bronze,x,1.176,-1.805,.349,.019,.102);
    panel(k,m.steel,x+.226,1.177,-1.829,.017,.022,.175);
    k.disc(m.nickel,x-.394,1.229,-1.733,.047,.163,.047,1,10);
    for(const s of [-1,1])k.rod(m.graphite,[x-.395,1.23,-1.74],[x-.395+s*.059,1.405,-1.733],.013);
  }
  k.turn(m.chalk,centre-2.42,1.145,-1.681,[[.085,0],[.117,.041],[.131,.21],[.093,.292],[.092,.321],[.077,.321],[.074,.268]],1,16);
  for(let i=0;i<5;i++) {
    const x=centre-2.42, z=-1.681, a=i*2.4, c=Math.cos(a), s=Math.sin(a);
    const y=1.727+.129*Math.sin(1.55*i);
    k.rod(m.leaf,[x,1.424,z],[x+.153*c,y,z+.153*s],.014);
    for(let j=0;j<4;j++) {
      const q=Math.PI*j/2;
      k.ball(m.orchid,x+.153*c+.037*Math.cos(q),y+.037*Math.sin(q),z+.153*s,.041,.031,.024,7,.111,q);
    }
    k.ball(m.bud,x+.153*c,y,z+.153*s-.021,.021,.024,.019,7);
  }
}

function windowSeats(k: Hall) {
  const {m}=k;
  // Gray two-tone sections and low white planters at the louvred window.
  k.place(galleryLeft+1.21,0,-9.828,-Math.PI/2,()=>{
    for(const s of [-1,1]) {
      const t=2.732*s;
      panel(k,m.graphite,t,.151,.015,3.983,.186,.756);
      for(let i=0;i<5;i++) {
        const u=t+(i-2)*.806;
        const fabric=(i+(s>0?1:0))%3?m.seats:m.linen;
        panel(k,fabric,u,.371,.052,.792,.321,.923,.049);
        panel(k,m.seats,u,.686,-.271,.797,.425,.239,.037,-.077);
      }
      const x=t+s*.511;
      k.turn(m.chalk,x,floor,1.437,[[.203,0],[.333,.105],[.601,.349],[.646,.404],[.642,.426],[.608,.43],[.579,.391],[.478,.27]],1,21);
      k.disc(m.leaf,x,.442,1.437,.576,.043,.576,1,21);
      for(let j=0;j<10;j++) {
        const angle=2.39996*j, d=.117*Math.sqrt(j);
        foliage(k,[x+d*Math.cos(angle),.458,1.437+d*Math.sin(angle)],.19,.171,9,j);
      }
    }
    panel(k,m.chalk,0,.42,-.542,.896,.727,.67,.042);
    panel(k,m.leaf,0,.794,-.542,.798,.054,.574);
    for(let j=-1;j<=1;j++)foliage(k,[j*.225,.795,-.528],.383,.798,23,j+8);
  });
}

export function rear(k: Hall) {
  k.place(0,0,core(0,0)[2],tower,()=>{
    gallery(k);
    rockFace(k);
    windowSeats(k);
    officeReaders(k);
    reception(k);
  });
  k.sign('SWFC',core(4.89,2.321,-.592),tower+Math.PI,.719,.158);
}
