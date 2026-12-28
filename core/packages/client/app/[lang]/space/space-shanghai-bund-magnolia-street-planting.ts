import * as THREE from 'three';
import { tree } from './space-shanghai-planting';
import { length, type Face, type Point } from './space-shanghai-block';
import { both, pavement, point, tau, type Axis, type Road, type Street } from './space-shanghai-bund-magnolia-street-kit';
import { patch } from './space-shanghai-bund-magnolia-street-ground';
import type { Vec3 } from './space-state';

// Leave the foot of each trunk open. The grating slots end at the inside
// frame and the collar around the tree is wide enough for a mature plane.
function grate(k:Street,f:Face,compact:boolean) {
  const {m}=k;
  const r=compact?.628:.736,c=compact?.226:.301,y=pavement+.013;
  patch(k,f,0,0,2*r+.067,2*r+.067,y-.006,m.pavingBand);
  patch(k,f,0,0,2*r,2*r,y-.003,m.soil);
  for(const sign of both) {
    patch(k,f,sign*(r-.028),0,.056,2*r,y,m.iron);
    patch(k,f,0,sign*(r-.028),2*r-.112,.056,y,m.iron);
  }
  const n=compact?6:10;
  for(let j=0;j<n;j++) {
    const pitch=2*(r-.056)/n,x=(j-(n-1)/2)*pitch;
    const edge=r-.056;
    if (Math.abs(x)-pitch/2>c-.061) {
      patch(k,f,x,0,pitch*.744,2*edge,y,m.iron);
    } else {
      for (const sign of both) patch(k,f,x,sign*(edge+c)/2,pitch*.744,edge-c,y,m.iron);
    }
  }
}

// Five forked limbs for the younger rows on narrow streets. They share
// the photographic cutout atlas and UV footprint of the large Pudong tree.
// Only the leaves have smooth normals, curved outwards around each spray.
function young(k:Street,at:Vec3,h:number,r:number,leaves:THREE.Material) {
  const {pick,m}=k;
  const p: number[]=[], normals:number[]=[],uv:number[]=[],ends:Vec3[]=[];
  const stem=k.batch(m.bark), [x,y,z]=at;
  const foot:Vec3=[x,y-.028,z],root:Vec3=[x+(pick()-.5)*.17,y+h*.393,z+(pick()-.5)*.17];
  stem.strut(foot,root,.032*h,7);
  const turn=pick()*tau;
  const vector=new THREE.Vector3(),axis=new THREE.Vector3(),cross=new THREE.Vector3();
  const normal=new THREE.Vector3(),a=new THREE.Vector3();
  const centre=new THREE.Vector3(x,y+.54*h,z);
  for(let limb=0;limb<5;limb++) {
    const theta=turn+limb*2.4+pick()*.39,reach=r*(.73-limb*.132),u=Math.cos(theta),v=Math.sin(theta);
    const elbow:Vec3=[x+u*reach*.52,y+h*(.49+limb*.039),z+v*reach*.52];
    const tip:Vec3=[x+u*reach,y+h*(.535+limb*.068),z+v*reach];
    ends.push(tip);
    stem.strut(root,elbow,h*.016,4);
    stem.strut(elbow,tip,h*.0087,4);
    for(let j=0;j<12;j++) {
      const phi=j*2.4+theta,c=Math.cos(phi),s=Math.sin(phi);
      axis.set(c,1.94*(j+pick())/12-.62,s).normalize();
      vector.set(...tip).addScaledVector(axis,r*(.29+pick()*.22));
      axis.y+=.217;axis.normalize();
      cross.set(-s,(pick()-.5)*.627,c).normalize();
      const half=r*(.484+pick()*.137);
      normal.copy(vector).sub(centre).normalize();
      for(const q of [0,1,2,2,1,3]) {
        a.copy(vector).addScaledVector(axis,(q<2?-1:1)*half)
          .addScaledVector(cross,(q%2?1:-1)*.452*half);
        p.push(a.x,a.y,a.z);
        normals.push(normal.x,normal.y,normal.z);
        uv.push(q%2?.445:.002,q<2?.995:.005);
      }
    }
  }
  const crown=new THREE.BufferGeometry();
  crown.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  crown.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  crown.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  k.g.add(crown,leaves);
  return ends;
}

function lantern(k:Street,axis:Axis,s:number,d:number,high:boolean) {
  const f=axis.face(s,d,d<0?Math.PI:0);
  if(!k.fits(f,.28,.28))return;
  const {m}=k,alloy=k.batch(m.alloy),height=high?9.19:7.08;
  alloy.strut(f(0,.141),f(0,height),.129,7);
  alloy.strut(f(0,.221),f(0,.754),.211,8);
  k.batch(m.graphite).strut(f(0,.754),f(0,.854),.16,7);
  function arm(h:number,reach:number,w:number) {
    const elbow=f(0,h+.453,reach*.31);
    alloy.strut(f(0,h-.092),elbow,.082,5);
    alloy.strut(elbow,f(0,h+.653,reach),.068,5);
    m.box(f,[.294,.126,w],[0,h+.686,reach],m.graphite);
    m.box(f,[.26,.042,w*.84],[0,h+.607,reach],m.lamp);
  }
  arm(height-.228,-(high?2.56:1.86),.784);
  if(high) arm(4.193,1.326,.564);
  k.light.lamp(f(0,pavement,high?1.16:.12),high?6.94:5.34,high?1.42:.83);
}

// Gap limits include the Lüshun hotel drop-off, access to Ma Chang Road,
// the shopping galleries, bay stops, the park gates and all crossing splays.
// Distances run west to east on both halves of the dual carriageway.
type Range=[first:number,last:number];
type Row=[way:Road,offset:number,pitch:number,ranges:Range[]];
const fronts:Row[]=[
  ['daming',-7.824,8.87,[[19,33],[93,121],[151,204],[218,279],[292,347]]],
  ['daming',-10.084,9.27,[[41,50],[76.5,85.5]]],
  ['daming',7.734,8.73,[[18,83],[99,103],[117,123],[147,195],[201,247],[256,337]]],
  ['lushun',-6.296,8.46,[[21,49],[72,131],[152,181]]],
  ['lushun',5.89,9.66,[[22,52],[69,110],[131,150],[163,182]]],
  ['changzhi',6.93,9.58,[[77,193],[238,303],[317,394],[437,487],[497,562],[573,604]]],
  ['xinjianSouth',6.93,10.44,[[32,86]]],
  ['xinjianSouth',-6.93,10.73,[[31,61]]],
  ['machang',-4.256,11.7,[[12,53]]],
  ['machang',4.184,11.7,[[37,61]]],
];
const inland:Row[]=[
  ['westbound',-6.806,9.61,[[98,127],[151,196],[244,246],[284,400],[443,466],[492,604]]],
];
function pair(key:Road,ranges:Range[],pitch:number,offset=5.685) {
  for(const side of both)inland.push([key,side*offset,pitch,ranges]);
}
pair('shangqiu',[[39,113],[149,198],[241,279]],12.14);
pair('lushunNorth',[[12,78],[98,147],[188,204]],12.57);
pair('xian',[[31,182]],13.64);
pair('xianWest',[[16,48],[69,88]],12.68);
pair('hanyang',[[91,131],[173,275]],13.28);
pair('tangshan',[[27,154]],12.41);
pair('link',[[15,49]],12.63);
pair('xinjian',[[25,71],[88,178]],12.31,6.86);
pair('xinjianEast',[[169,294]],12.17,6.88);

function streetTrees(k:Street) {
  const placed:Point[]=[];
  const {m,road,pick}=k;
  for(const [key,offset,pitch,ranges] of k.north?inland:fronts) {
    const axis=road(key);
    const avenue=key==='daming'||key==='lushun'||key==='westbound'||key==='changzhi';
    const broad=key!=='lushun'&&avenue;
    const mature=key==='daming'||key==='lushun'||key==='westbound';
    for(const [start,end] of ranges) {
      const count=Math.round((end-start)/pitch);
      for(let i=0;i<=count;i++) {
        const s=count?start+i*(end-start)/count+(i>0&&i<count?(pick()-.5)*1.12:0):(start+end)/2;
        const d=offset+(pick()-.5)*.107;
        const center=axis.at(s,d),f=axis.face(s,d);
        if(!k.fits(f,.818,.795)||placed.some(p=>length(p,center)<5.5))continue;
        // The outermost tips can reach 1.9 times the nominal radius.
        // Keep even those over public ground, including at the park lip.
        const room=k.clearance(center);
        if(room<2.185)continue;
        const radius=Math.min((room-.163)/1.923,(broad?2.87:2.25)*(.93+pick()*.195));
        const h=(broad?10.34:8.86)+pick()*2.42+radius*.152;
        const at=point(center,pavement+.009);
        const leaf=pick()<.38?m.lightLeaf:m.leaf;
        if(mature)tree(k.g,at,h,radius,m.bark,leaf);
        else young(k,at,h,radius,leaf);
        grate(k,f,!avenue);
        placed.push(center);
        k.light.shade(at,radius*1.94,radius*1.76,axis.angle(s),.51);
        k.light.shade(at,1.04,1.01,axis.angle(s),.67);
        if(i%4===1&&i<count) {
          const after=s+(end-start)/count*.52;
          lantern(k,axis,after,offset,avenue);
        }
      }
    }
  }
}

// Irregular clipped hedges with a ridged top. Each strand follows the way,
// rather than the chord between its ends. Colour occurs on short, raised
// shoots, leaving leaf and soil visible between the small groups of flowers.
function hedge(k:Street,axis:Axis,a:number,b:number,d:number,w:number,base:number,h:number,flowers=false) {
  const {pick,batch,m}=k;
  const n=Math.ceil((b-a)/(w>.94?1.1:.79));
  let last:Vec3[]=[];
  for(let j=0;j<=n;j++) {
    const s=a+(b-a)*j/n;
    const r=w*(.431+.073*pick()), rise=h*(.81+.23*pick())*(j===0||j===n?.62:1);
    const side=(out:number,up:number)=>point(axis.at(s,d+out),base+up);
    const row=[
      side(-r*.84,0),side(-r,rise*.71),side((pick()-.5)*r*.58,rise),side(r,rise*.74),side(r*.82,0),
    ];
    if(last.length)for(let i=1;i<row.length;i++) batch(m.hedge).quad(last[i-1],last[i],row[i],row[i-1]);
    if(j===0||j===n) {
      const cap=j?row.slice().reverse():row;
      for(let i=2;i<cap.length;i++) batch(m.hedge).triangle(cap[0],cap[i],cap[i-1]);
    }
    last=row;
    if(j===n||j===0)continue;
    const f=axis.face(s,d);
    // Loose tips soften the long clipped top, without adding another
    // foliage material. V runs from the bottom to the tip of the atlas.
    const tips=k.north?(j%2):w>.8?8:4;
    for(let t=0;t<tips;t++) {
      const a=(t*.396+j*.122)%1-.5,v=(pick()-.5)*r*1.62;
      const turn=t*2.4+j,c=Math.cos(turn),s=Math.sin(turn);
      const top=base+rise*(1-.23*Math.abs(v/r))+.079+.061*pick();
      const p=(side:number,rise:number)=>f(a-side*s*.065+c*rise*.186,
        top-(1-rise)*.23,v+side*c*.065+s*rise*.186);
      batch(t%3?m.leaf:m.lightLeaf).quad(p(-1,0),p(-1,1),p(1,1),p(1,0),.002,.995,.445,.005);
    }
    if(!flowers||pick()<.32)continue;
    const mat=pick()<.35?m.bloom:m.rose;
    const crown=base+rise;
    for(let t=0;t<2;t++) {
      const u=(t-.5)*.173,v=(pick()-.5)*r*.83;
      const x=.085+.053*pick();
      const center=f(u,crown+.013+pick()*.042,v);
      let prev=f(u-x,crown-.031,v);
      for(let j=1;j<=6;j++) {
        const side=j*tau/6;
        const next=f(u-x*Math.cos(side),crown-.031+(j%2)*.066,v+x*Math.sin(side));
        batch(mat).triangle(prev,next,center);
        prev=next;
      }
    }
  }
}

function divider(k:Street) {
  const axis=k.road('daming');
  const {batch,m}=k;
  for(const [a,b] of [[18.21,128.65],[143.26,343.48]]) {
    const count=Math.ceil((b-a)/5.57),pitch=(b-a)/count;
    for(let i=0;i<=count;i++) {
      const at=a+i*pitch,x=axis.at(at),f=axis.face(at);
      batch(m.graphite).strut(point(x,.022),point(x,.921),.112);
      m.box(f,[.171,.072,.174],[0,.892,0],m.alloy);
      if(i===count)continue;
      const end=at+pitch,center=(at+end)*.5;
      for(const y of [.263,.819])batch(m.iron).strut(point(x,y),point(axis.at(end),y),.071);
      for(const u of [.084,.16,.246,.746,.84,.924]) {
        const p=axis.at(at+u*pitch);
        batch(m.alloy).strut(point(p,.269),point(p,.816),.029);
      }
      const planter=axis.face(center),size=pitch*.432;
      m.box(planter,[size,.315,.493],[0,.656,0],m.graphite);
      m.box(planter,[size+.084,.064,.544],[0,.805,0],m.alloy);
      hedge(k,axis,center-size/2,center+size/2,0,.59,.826,.326,true);
    }
  }
}

function streetBeds(k:Street) {
  const {m}=k;
  const d=k.road('daming'),l=k.road('lushun');
  for(const [axis,offset,width,spans] of [
    [d,-11.123,.989,[[18.4,31],[93,123],[153,185],[192,206],[225,247],[256,273]]],
    [d,-13.332,.916,[[46,55],[71.5,85.44]]],
    [l,-5.184,.486,[[22,48],[73,102],[110,130],[154,179]]],
  ] as [Axis,number,number,Range[]][]) {
    for(const [a,b] of spans) {
      const stations=axis.stations(a,b);
      for(let j=1;j<stations.length;j++) {
        const lo=stations[j-1],hi=stations[j];
        const f=axis.face((lo+hi)*.5,offset);
        m.box(f,[hi-lo-.03,.172,width+.04],[0,.281,0],m.pavingBand);
      }
      hedge(k,axis,a,b,offset,width,.345,axis===d?.876:.31);
      for(let s=a+2.4;s<b;s+=4.8)k.light.shade(point(axis.at(s,offset),pavement),4.2,width*1.46,axis.angle(s),.46);
    }
  }
}

function crapeMyrtles(k:Street) {
  const {m,pick}=k,axis=k.road('westbound');
  // Three separate islands, varying from 3.4 to 5 m across. Keep the low
  // flowering border continuous but taper the taller planting before turns.
  for(const [a,b,d] of [[81,202,7.38],[237,401,7.27],[439,608,7.89]]) {
    hedge(k,axis,a,b,d-.902,.859,.339,.389,true);
    hedge(k,axis,a,b,d+.886,.878,.339,.424,true);
    for(let s=a+7;s<b-6;s+=10.26+pick()) {
      const h=2.71+pick()*.593,r=.879+.212*pick();
      const f=axis.face(s,d);
      const tips=young(k,f(0,.349),h,r,m.lightLeaf);
      if(pick()<.14)continue;
      // Small folded petals rise from the actual branch tips. Keep the
      // uneven silhouette of crape myrtle panicles instead of a solid cone.
      for(const [j,[x,y,z]] of tips.entries()) {
        for(let t=0;t<(j===4?4:2);t++) {
          const theta=pick()*tau,du=.36*Math.cos(theta),dv=.36*Math.sin(theta);
          const height=.62+pick()*.348;
          const start:Vec3=[x+du*.74,y+height*.67,z+dv*.74];
          const neck:Vec3=[x+du,y+height,z+dv];
          k.batch(m.hedge).triangle(start,neck,[start[0]+.029,start[1],start[2]+.019]);
          const petals=k.batch(pick()<.26?m.rose:m.bloom);
          for(let l=0;l<5;l++) {
            const a=theta+l*2.4,u=Math.cos(a),v=Math.sin(a);
            const size=.094+.039*pick();
            const h=height+.118-.057*l;
            const base:Vec3=[x+du,y+h-.143,z+dv];
            const side:Vec3=[x+du+size*(u*.57-v*.81),y+h-.063,z+dv+size*(v*.57+u*.81)];
            const outer:Vec3=[x+du+size*u,y+h+.061*pick(),z+dv+size*v];
            const inner:Vec3=[x+du-size*v*.39,y+h-.027,z+dv+size*u*.39];
            petals.triangle(base,side,outer);
            petals.triangle(base,outer,inner);
            petals.triangle(inner,outer,side);
          }
        }
      }
    }
  }
}

export function streetPlanting(k:Street) {
  streetTrees(k);
  if(k.north) {
    crapeMyrtles(k);
    const n=k.road('westbound');
    hedge(k,n,248,271,-14,.841,.205,.679,true);
  }
  else {
    streetBeds(k);
    divider(k);
    // Frame the hotel entrance and the signed crossing, where the
    // regular lantern rhythm breaks for turning vehicles and sight lines.
    const l=k.road('lushun'),d=k.road('daming');
    lantern(k,l,54.31,-6.294,true);
    lantern(k,l,63.18,5.89,true);
    lantern(k,d,126.18,-7.735,true);
    lantern(k,d,142.92,7.794,true);
  }
}
