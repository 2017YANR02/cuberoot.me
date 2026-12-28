import * as THREE from 'three';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { pair, range, type BankKit, type Mat } from './space-bund-bank-china-kit';
import { stroke } from './space-bund-bank-china-ornament';

// The restored guardians are seated bixie. Loft the hunched breast,
// the open jaws, shoulders and tucked hind paws as separate carvings.
type Section = [y: number, xRadius: number, zRadius: number, z: number];
const body: Section[] = [
  [.023,.193,.281,-.257],[.131,.26,.373,-.192],[.278,.308,.408,-.146],
  [.442,.353,.516,-.019],[.614,.389,.589,.019],[.826,.419,.591,.064],
  [.978,.389,.535,.076],[1.122,.334,.437,.074],[1.212,.301,.339,.051],
  [1.279,.287,.269,-.017],[1.448,.256,.242,-.03],[1.568,.238,.221,-.006],
  [1.639,.186,.153,.031],[1.667,.113,.095,.063],
];
const divisions=20;

// Project the curls onto the actual polygonal cross section, including
// the small change in curvature at the front of the chest.
function contour(u: number, h: number) {
  const i=body.findIndex(([y])=>y>h);
  const [y,w,d,q]=body[i-1], [t,v,b,c]=body[i];
  const p=(h-y)/(t-y), radius=w+(v-w)*p;
  const a=Math.acos(u/radius), arc=Math.PI*2/divisions;
  const lo=Math.floor(a/arc)*arc;
  const k=(u/radius-Math.cos(lo))/(Math.cos(lo+arc)-Math.cos(lo));
  return q+(c-q)*p+(d+(b-d)*p)*(Math.sin(lo)*(1-k)+Math.sin(lo+arc)*k);
}

export function bixie(k: BankKit, x: number, y: number, z: number) {
  const {g,m}=k;
  // Fit the long flank in front of the moulding, with the toes
  // supported by the top stone and the tucked heels clear of the wall.
  const along=.842;
  const depth=(q:number)=>z+q*along;
  const part=(u: number, rings: Section[], n=12, lip=false)=>{
    const xyz: number[]=[],uv: number[]=[],indices: number[]=[];
    const height = (h:number,w:number,q:number)=>{
      if (!lip) return h;
      const peak=Math.max(0,(q-.214)/.274);
      const cusp=Math.max(0,1-Math.abs(w)/.17);
      return h+Math.max(0,1-(h-1.343)*4.4)*peak*(.089+.033*cusp*cusp);
    };
    rings.forEach(([h,w,d,q],j)=>{
      for (const i of range(n)) {
        const a=i*Math.PI*2/n;
        const sx=w*Math.sin(a), sz=q+d*Math.cos(a);
        xyz.push(sx,height(h,sx,sz),sz*along);
        uv.push(i/n,h);
        if (j) {
          const b=(j-1)*n+i,c=(j-1)*n+(i+1)%n;
          indices.push(b,c,b+n,c,c+n,b+n);
        }
      }
    });
    for (const s of pair) {
      const j=s>0 ? rings.length-1 : 0, ind=xyz.length/3;
      const [h,,,q]=rings[j];
      xyz.push(0,height(h,0,q),q*along);
      uv.push(.5,h);
      for (const i of range(n)) {
        const a=j*n+i, b=j*n+(i+1)%n;
        if (s>0) indices.push(ind,a,b);
        else indices.push(ind,b,a);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    g.add(geo,m.marble,[x+u,y,z]);
  };
  const bead=(u:number,h:number,q:number,w:number,t:number,d:number,mat:Mat=m.marble,n=8) =>
    g.add(new THREE.SphereGeometry(1,n,4).scale(w,t,d*along),mat,[x+u,y+h,depth(q)]);

  part(0,body,divisions);
  part(0,[[1.186,.167,.153,.181],[1.229,.201,.221,.216],[1.278,.193,.222,.234],
    [1.298,.191,.227,.241],[1.323,.196,.216,.235],[1.331,.169,.204,.234]],16);
  part(0,[[1.342,.185,.161,.274],[1.373,.219,.181,.291],[1.394,.214,.18,.283],
    [1.414,.221,.183,.297],[1.431,.217,.172,.287],[1.472,.224,.204,.245],
    [1.526,.22,.188,.208],[1.575,.182,.149,.19],[1.621,.104,.131,.142]],16,true);
  bead(0,1.355,.218,.152,.053,.069,m.shade);
  bead(0,1.533,.341,.077,.084,.11);
  const chest: Face=(u,h,d=0)=>[x+u,h,depth(contour(u,h-y))+d];
  for (const sign of pair) {
    part(sign*.251,[[.009,.132,.218,.287],[.115,.131,.215,.271],[.195,.119,.131,.167],
      [.394,.14,.153,.104],[.628,.155,.187,.076],[.81,.146,.197,.101],[.973,.086,.131,.105]],12);
    part(sign*.221,[[.01,.142,.226,-.346],[.117,.166,.245,-.324],[.186,.158,.212,-.328],
      [.325,.185,.247,-.342],[.487,.157,.223,-.328],[.594,.102,.13,-.302]],10);
    for (const j of [-1,0,1]) {
      bead(sign*.251+j*.071,.078,.456,.055,.085,.093);
      bead(sign*.251+j*.067,.072,-.135,.053,.077,.098);
    }
    // Swept eyebrows, almond lids and a central nose ridge. The two
    // narrow teeth hang just clear of the lower lip in profile.
    bead(sign*.163,1.551,.237,.113,.102,.118);
    bead(sign*.171,1.569,.303,.081,.036,.041,m.base);
    bead(sign*.169,1.576,.322,.043,.032,.034,m.relief);
    bead(sign*.061,1.529,.412,.074,.044,.049);
    bead(sign*.064,1.533,.455,.02,.009,.006,m.base,6);
    bead(sign*.102,1.401,.414,.033,.044,.023,m.relief);
    const eye=localFace(x+sign*.185,depth(.299),-sign*.566);
    stroke(k,eye,[[-.109*sign,y+1.539],[-.07*sign,y+1.596],[-.022*sign,y+1.622],
      [.036*sign,y+1.623],[.083*sign,y+1.601],[.108*sign,y+1.579]],.032,.044,.064,m.marble);

    const head=localFace(x+sign*.227,depth(.025),-sign*Math.PI/2);
    const point = (p: Plan): Plan => p.map(([a,b])=>[-a*sign*along,b+y]);
    const brow=point([[.249,1.553],[.19,1.627],[.122,1.65],[.043,1.635],[-.011,1.594],
      [-.083,1.542],[-.149,1.531],[-.191,1.563],[-.18,1.597],[-.137,1.6],[-.13,1.568]]);
    stroke(k,head,brow,.034,.043,.085,m.marble);
    stroke(k,head,point([[-.228,1.51],[-.218,1.474],[-.151,1.462],[-.065,1.477],
      [.021,1.535],[.082,1.545],[.105,1.519],[.086,1.486],[.058,1.505]]),.024,.033,.069,m.relief);
    // Wing blades sweep back over the hindquarters. A narrow concentric
    // border separates each plume from the curled shoulder ornament.
    const side=localFace(x+sign*.412,depth(-.008),-sign*Math.PI/2);
    const wing:Plan=[[-.409,.902],[-.34,.86],[-.238,.84],[-.157,.869],[.027,1.023],[.153,1.041],
      [.248,.981],[.274,.87],[.199,.763],[.09,.694],[.01,.598],[-.102,.535],[-.243,.546],[-.355,.622],[-.398,.755]];
    k.cutout(side,point(wing),-.224,.249,m.marble);
    for (const j of range(4)) {
      const dy=j*.064;
      stroke(k,side,point([[-.371,.814-dy],[-.303,.782-dy],[-.213,.778-dy],
        [-.138,.806-dy],[-.081,.847-dy]]),.016,.041,.018,m.relief);
    }
    stroke(k,side,point([[-.136,.88],[.02,.995],[.131,1.01],[.211,.962],[.235,.887],
      [.198,.822],[.141,.809],[.11,.846],[.147,.884],[.177,.856]]),.021,.045,.027,m.relief);
    stroke(k,side,point([[-.168,.611],[-.083,.642],[-.036,.704],[-.039,.761],
      [-.071,.792],[-.081,.754]]),.02,.046,.03,m.relief);

    // Curls radiate down from the neck to the widest part of the chest.
    for (const i of range(3)) {
      const q=(i+.5)*.107, h=.626+.061*i, u=.019+.036*i;
      const curl: Plan=[[u,1.19],[q*.82,1.096],[q,1.004],[q+.032,h+.177],
        [q+.035,h+.087],[q+.014,h+.046],[q-.021,h+.047],[q-.03,h+.079],[q-.014,h+.094]];
      const path:Plan=[];
      for (let j=0; j<curl.length; j++) {
        const [a,b]=curl[j], [c,d]=curl[Math.max(0,j-1)];
        const count=Math.max(1,Math.ceil(Math.abs(b-d)/.086));
        for (let k=1;k<=count;k++) path.push([sign*(c+(a-c)*k/count),y+d+(b-d)*k/count]);
      }
      stroke(k,chest,path,.019,.014,.031,m.relief);
    }
  }
}
