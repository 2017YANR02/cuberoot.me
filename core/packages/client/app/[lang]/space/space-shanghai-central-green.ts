import * as THREE from 'three';
import { Members } from './space-shanghai-tower-members';
import beds from './space-shanghai-park-ground-plan.json';
import type { Vec3 } from './space-state';
import type { CivicWorks } from './space-shanghai-civic';
import { localFace, type Face } from './space-shanghai-block';

type Station = [...Vec3, radius: number];

// The park groups are silhouettes seen from the paths and towers. A station
// is the centre and radius of a cast section, in the monument's own frame.
function casting({g}: CivicWorks, material: THREE.Material, frame: Face) {
  function mass(c: Vec3, r: Vec3, pitch=0, roll=0, mat=material) {
    const geo=new THREE.SphereGeometry(1,14,10).scale(...r).rotateX(pitch).rotateZ(roll);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++) p.setXYZ(i,...frame(c[0]+p.getX(i),c[1]+p.getY(i),c[2]+p.getZ(i)));
    geo.computeVertexNormals();
    g.add(geo,mat);
  }
  function taper(stations: Station[], axes=[1,1,1], folds=0) {
    const path=new THREE.CatmullRomCurve3(stations.map(([x,y,z])=>new THREE.Vector3(...frame(x,y,z))));
    const sides=folds?36:10, n=(stations.length-1)*4;
    const geo=new THREE.TubeGeometry(path,n,1,sides,false);
    const pos=geo.attributes.position;
    const normal=geo.attributes.normal;
    for(let i=0;i<=n;i++) {
      const t=path.getUtoTmapping(i/n,0)*(stations.length-1), lo=Math.min(stations.length-2,Math.floor(t));
      const r=THREE.MathUtils.lerp(stations[lo][3],stations[lo+1][3],t-lo);
      const c=path.getPointAt(i/n);
      for(let j=0;j<=sides;j++) {
        const k=i*(sides+1)+j;
        const w=r*(1+folds*Math.sin(2*Math.PI*j/sides*8+i*.14));
        pos.setXYZ(k,c.x+w*axes[0]*normal.getX(k),c.y+w*axes[1]*normal.getY(k),c.z+w*axes[2]*normal.getZ(k));
      }
    }
    geo.computeVertexNormals();
    g.add(geo,material);
  }
  return { mass, taper };
}

function bulls(site: CivicWorks) {
  const bronze=site.finish('patinated bronze',0x574237,.68,.381,.071);
  const dark=site.finish('bronze recesses',0x2b1f1a,.56,.429,.02);
  const plinth=localFace(56.3,-25.4,Math.PI-.089);
  // Full weight is on the leading hoof. The two following animals lean
  // forward, with forelegs on opposite sides in extension.
  for(const [u,v,turn,scale,step] of [[0,1.75,0,1,1],[-1.82,-2.11,-.174,.941,-1],[1.79,-2.18,.172,.932,1]]) {
    const leading=u===0;
    const frame:Face=(x,y,z=0)=>{
      const along=v+scale*(z*Math.cos(turn)+x*Math.sin(turn));
      return plinth(u+scale*(x*Math.cos(turn)-z*Math.sin(turn)),.249+along*.035+y*scale,along);
    };
    const {mass,taper}=casting(site,bronze,frame);
    taper([[0,1.27,-1.66,.032],[0,1.26,-1.48,.421],[0,1.28,-1.08,.612],[0,1.26,-.58,.581],
      [0,1.25,.17,.661],[0,1.36,.721,.714],[0,1.48,1.13,.529],[0,1.54,1.31,.17]],[1,1.084,1]);
    const raise=leading?.438:-.061;
    taper([[0,1.481,.56,.54],[0,1.57,.95,.573],[0,1.69+raise*.62,1.303,.436],[0,1.835+raise,1.536,.28]]);
    mass([0,1.82+raise*.31,.84],[.427,.32,.63],-.32);
    mass([0,1.367+raise*.28,1.19],[.277,.412,.313],-.415);
    const brow=1.856+raise;
    const pitch=leading?.15:.42;
    mass([0,brow,1.594],[.334,.341,.383],pitch);
    mass([0,brow-.095,1.885],[.239,.203,.386],pitch);
    mass([0,brow-pitch*.51,2.188],[.244,.134,.166],pitch);
    mass([0,brow-.191-pitch*.493,2.031],[.182,.078,.204],pitch,0,dark);
    for(const s of [-1,1]) {
      mass([s*.139,brow-pitch*.51+.016,2.318],[.06,.046,.024],pitch,0,dark);
      mass([s*.277,brow+.051,1.763],[.066,.059,.081],0,0,dark);
      mass([s*.247,brow+.117,1.733],[.106,.058,.163],-.31,-s*.45);
      mass([s*.382,brow-.049,1.441],[.231,.088,.128],.2,s*.382);
      taper([[s*.21,brow+.131,1.51,.117],[s*.456,brow+.19,1.513,.089],
        [s*.718,brow+.315,1.543,.067],[s*.801,brow+.543,1.62,.041],[s*.776,brow+.732,1.786,.005]]);
      const stride=step*s, front=.927+stride*.544, rear=-1.175-stride*.483;
      mass([s*.412,1.357,.748],[.298,.484,.598],.634);
      mass([s*.374,1.249,-1.11],[.31,.552,.472],.54);
      taper([[s*.427,1.391,.793,.266],[s*.48,1.023,.813,.208],[s*.493,.84,.913+.23*stride,.163],
        [s*.495,.602,front-.075,.126],[s*.513,.258,front-.055,.091],[s*.516,.115,front+.024,.109]]);
      taper([[s*.399,1.382,-1.212,.278],[s*.436,1.048,-1.015,.238],[s*.441,.823,-1.227,.182],
        [s*.479,.633,rear-.198,.122],[s*.47,.241,rear-.065,.099],[s*.452,.119,rear+.022,.117]]);
      for(const [x,z] of [[s*.453,rear],[s*.516,front]]) {
        mass([x,.106,z+.077],[.135,.128,.193],-.008);
        mass([x,.038,z+.097],[.137,.066,.191],0,0,dark);
      }
      for(let i=0;i<4;i++)mass([s*(.539+i*.019),1.22,-.496+i*.237],[.063,.241,.145],-.531);
    }
    const sign=leading?1:step;
    taper([[0,1.651,-1.284,.093],[.08*sign,1.708,-1.62,.061],[.16*sign,1.691,-1.964,.041],
      [.262*sign,1.902,-2.032,.029],[.374*sign,1.926,-1.721,.027],[.44*sign,1.795,-1.42,.023],
      [.584*sign,1.843,-1.261,.078],[.614*sign,1.952,-1.157,.006]]);
  }
}

// From the northeast the higher figure is on the left, balancing on
// a diagonal train. Both shafts widen into fluted skirts at water level.
function oasis(site: CivicWorks) {
  const finish=site.finish('ivory bronze',0xf3eee1,.291,.42,.327);
  const plinth=site.surface('graphite-stone');
  const axis=localFace(4.4,64.5,Math.PI+.721);
  for(const side of [-1,1]) {
    const high=side<0;
    const frame:Face=(x,y,z=0)=>axis(x+side*2.893,y+.824,z+side*.85);
    site.g.add(new THREE.CylinderGeometry(1.558,1.715,.492,36),plinth,frame(0,-.244));
    const {mass,taper}=casting(site,finish,frame);
    if(high) {
      taper([[0,-.035,0,1.418],[.32,.559,0,.891],[.74,2.233,0,.61],[1.415,4.754,.051,.455],
        [2.428,7.238,.16,.35],[2.671,7.823,.242,.393],[2.576,8.125,.134,.405]],[1,1,1],.112);
      taper([[2.65,7.884,.166,.347],[2.435,8.136,.106,.367],[1.869,8.503,.043,.382],[1.326,8.732,0,.516],
        [1.241,9.053,0,.473],[1.316,9.369,0,.333],[1.558,9.816,-.012,.512],[1.791,10.098,0,.39],
        [2.093,10.323,0,.158],[2.275,10.671,0,.144]]);
      mass([2.391,10.823,0],[.308,.442,.329],-.213,-.624);
      mass([2.489,10.69,-.205],[.246,.294,.229],0,-.64);
    } else {
      taper([[0,-.032,0,1.379],[-.143,.69,.12,.862],[-.23,2.242,.177,.477],[-.146,4.617,0,.337],
        [.021,5.705,0,.503],[.038,6.271,0,.542],[0,6.643,0,.378],[0,7.034,0,.452],[0,7.509,0,.61],
        [0,7.788,.022,.434],[0,7.882,.095,.17],[0,8.316,.15,.145]],[1,1,1],.085);
      mass([-.04,8.319,.192],[.302,.457,.333],-.143);
    }
    for(const wing of [-1,1]) {
      const path:Station[]=high
        ? [[1.72,9.948,wing*.293,.309],[.849,10.188,wing*.791,.511],[-.223,10.957,wing*1.246,.709],
          [-1.824,11.855,wing*1.815,.493],[-2.916,12.69,wing*2.319,.254],[-3.68,13.42,wing*2.743,.015]]
        : [[wing*.312,7.609,.018,.36],[wing*.935,7.791,.14,.309],[wing*1.688,8.082+wing*.27,.315,.221],
          [wing*2.306,8.413+wing*.414,.331,.317],[wing*3.13,8.541+wing*.605,.282,.205],
          [wing*3.893,8.846+wing*.71,.133,.015]];
      taper(path,high?[1,1.174,1]:[1,.96,1.23],.127);
      for(let k=0;k<6;k++) {
        const dy=(k/5-.5)*1.38;
        taper(path.map(([x,y,z,r])=>[x,y+dy*r,z+(high?wing:1)*r*.78,.005+r*.173]));
      }
    }
  }
}

// Place the highlights just above both tiers of the eight magnolia beds.
// The larger coloured masses remain legible from a high observation deck.
function springPlanting(site:CivicWorks) {
  const heads=new Map<string,Members>();
  let seed=1509257;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for (const [m,h,,p] of beds.slabs as [string,number,number,number[]][]) {
    if(!['pink-begonia','carmine-begonia','bougainvillea-purple','rose-impatiens'].includes(m))continue;
    const ring=Array.from({length:p.length/2},(_,i)=>new THREE.Vector2(p[i*2],p[i*2+1]));
    const shade=m==='pink-begonia'?'blush':m==='carmine-begonia'?'vermilion':'rose';
    const tint=shade==='blush'?0xffb0bd:shade==='vermilion'?0xf74756:0xf6598a;
    const tips=heads.get(shade)??new Members(site.g,site.finish(shade,tint,.01,.681,.207));
    heads.set(shade,tips);
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(ring,[])) {
      const A=ring[a],B=ring[b].clone().sub(A),C=ring[c].clone().sub(A);
      const count=Math.round(Math.abs(B.cross(C))*8);
      for(let i=0;i<count;i++) {
        let u=random(),v=random();
        if(u+v>1){u=1-u;v=1-v;}
        const pt=A.clone().addScaledVector(B,u).addScaledVector(C,v);
        const r=.067+.096*random(), y=h+.036+random()*.081;
        const tip:Vec3=[pt.x,y+.053,pt.y];
        const turn=random()*Math.PI;
        const petal=(j:number):Vec3=>[pt.x+r*Math.cos(turn+j*Math.PI/3),j%2===0?h-.018:y,pt.y+r*Math.sin(turn+j*Math.PI/3)];
        for(let j=0;j<6;j++)tips.triangle(petal(j+1),petal(j),tip);
      }
    }
  }
  for(const group of heads.values())group.flush();
}

export function centralGreen(site: CivicWorks) {
  springPlanting(site);
  bulls(site);
  oasis(site);
}
