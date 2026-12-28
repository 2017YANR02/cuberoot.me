import * as THREE from 'three';
import { onFace, wordmark, type Face, type Plan } from './space-shanghai-block';
import inscriptions from './space-shanghai-inscriptions.json';
import { signs, type Ywca } from './space-bund-ywca-kit';

// A twin row of carved lotus petals on the street plinth. The steps turn
// over a curved profile, with a small point between neighbouring petals.
export function lotusBase(k: Ywca,f: Face,left: number,right: number,tablet=false) {
  const {box,quad,strip,m,paint}=k;
  const center=(left+right)/2, w=right-left;
  box(f,center,.498,.014,w,1.074,.405,m.base);
  box(f,center,.917,.161,w-.002,.236,.389,m.stone);
  box(f,center,.106,.143,w-.006,.245,.27,m.base);
  box(f,center,.512,.042,w-.008,.34,.125,m.stone);
  const joints=Math.ceil(w/1.196);
  for (let j=1;j<joints;j++) {
    const x=left+w*j/joints;
    if (tablet && Math.abs(x-center)<.49) continue;
    strip(f,x,.112,.147,.007,.221,0,m.shade);
    strip(f,x,.511,.046,.006,.258,0,m.shade);
    strip(f,x,.927,.165,.007,.214,0,m.base);
  }
  for (const s of signs) {
    const y=.511+s*.215;
    const l=tablet ? center+.478 : left, r=tablet ? center-.478 : right;
    for (const [a,b] of tablet ? [[left,r],[l,right]] : [[left,right]]) {
      const count=Math.round((b-a)/.182), dx=(b-a)/count;
      // The moulding rolls back to the throat between the rows. The
      // nested outlines follow the same curve as the continuous backing.
      const roll=(x:number,v:number,d=0)=>
        f(x,y-.17*s*v,.041+.112*Math.cos((v+.5)*Math.PI/2)+d);
      for (let j=0;j<5;j++) {
        const v=s*(.5-j/5), u=v-s*.2;
        quad(m.base,roll(a,v),roll(b,v),roll(b,u),roll(a,u));
      }
      const petal:Plan=[[-.442,-.47],[.442,-.47],[.499,.226],[.372,.401],[.132,.409],
        [0,.502],[-.354,.411],[-.499,.226]];
      for (let i=0;i<count;i++) {
        const x=a+dx*(i+.5);
        const ring=(scale:number,d:number)=>petal.map(([u,v])=>roll(x+dx*u*scale,v*scale,d));
        const a0=ring(1,-.004), a1=ring(.81,.018), a2=ring(.597,.011), a3=ring(.468,.023);
        for (let j=0;j<petal.length;j++) {
          const u=s>0 ? (j+1)%petal.length : j, v=s>0 ? j : (j+1)%petal.length;
          quad(m.stone,a0[u],a0[v],a1[v],a1[u]);
          quad(m.base,a1[u],a1[v],a2[v],a2[u]);
          quad(m.stone,a2[u],a2[v],a3[v],a3[u]);
        }
        if (s>0) a3.reverse();
        quad(m.relief,a3[0],a3[1],a3[2],a3[3]);
        quad(m.relief,a3[0],a3[3],a3[4],a3[5]);
        quad(m.relief,a3[0],a3[5],a3[6],a3[7]);
      }
    }
    strip(f,center,.511+s*.295,.161,w,.039,.121,m.stone);
  }
  if (tablet) {
    box(f,center,.514,.139,.935,.583,.154,m.shade);
    for (const s of signs) {
      box(f,center+.447*s,.513,.166,.063,.572,.149,m.stone);
      box(f,center,.513+.249*s,.162,.847,.047,.146,m.stone);
      box(f,center+.388*s,.514,.19,.049,.446,.095,m.relief);
    }
    // Read each column downwards, starting at the right of the stone.
    [...inscriptions.bundYwcaCornerstone].forEach((ch,i)=>
      paint(f,ch,center+(i<4 ? .094 : -.094),.645-(i%4)*.088,.143,.079,.074,m.stone));
  }
}

export function sconce(k: Ywca,f: Face,x: number,y: number,z: number) {
  const {g,box,m}=k;
  box(f,x,y,z+.124,.096,.253,.136,m.pipe);
  g.add(new THREE.CylinderGeometry(.078,.078,.53,10,1,true),m.pipe,f(x,y,z+.153));
  for (const s of signs) {
    g.add(new THREE.CylinderGeometry(.081,.081,.022,10,1,true),m.frame,f(x,y+s*.258,z+.153));
    g.add(new THREE.RingGeometry(.059,.081,10).rotateX(-s*Math.PI/2),m.frame,f(x,y+s*.269,z+.153));
    g.add(new THREE.CircleGeometry(.061,10).rotateX(-s*Math.PI/2),m.lamp,f(x,y+s*.266,z+.153));
  }
}

function gatePiers(k: Ywca,f: Face) {
  const {box,m,quad,fillet}=k;
  for (const s of signs) {
    const x=1.454*s;
    box(f,x,2.217,.215,.558,4.47,.615,m.stone);
    // UVs measure metres from each hood for the shared night material.
    quad(m.stone,f(x-.278,0,.219),f(x+.278,0,.219),f(x+.278,4.447,.219),f(x-.278,4.447,.219),
      [255.722,252.97,256.278,257.417]);
    box(f,x,.136,.264,.584,.301,.579,m.base);
    box(f,s*1.114,1.896,.148,.145,3.796,.652,m.stone);
    box(f,s*1.042,1.821,.086,.047,3.652,.671,m.relief);
    for (const dir of signs) {
      const pattern:Plan=[[.081,1.876],[.155,1.876],[.155,1.783],[.043,1.783],[.043,1.641],
        [.207,1.641],[.207,1.709],[.132,1.709]];
      const key:Plan=[[.025,1.523],[.204,1.523],[.204,1.264],[.063,1.264],[.063,1.434],[.143,1.434],[.143,1.357]];
      const pendant:Plan=[[.101,.123],[.13,.123],[.13,.399],[.074,.399],[.074,.516],[.16,.516],
        [.16,.73],[.088,.73],[.088,.895],[.173,.895],[.173,1.136],[.05,1.136],[.05,1.003]];
      for (const v of signs) {
        for (const line of [pattern,key,pendant]) {
          fillet(f,line.map(([u,h])=>[x+dir*u,2.278+v*h]),.217,.04,.029,m.relief);
        }
      }
    }
    const triangle:Plan=[[-.106,.067],[.106,.067],[0,-.098]];
    fillet(f,triangle.map(([u,h])=>[x+u,4.229+h]),.219,.031,.031,m.relief,true);
    for (const y of [.953,2.278,3.517]) k.strip(f,x,y,.224,.564,.009,0,m.base);
    for (const v of signs) {
      const scroll:Plan=[[.027,.292],[.027,.436],[.166,.436],[.166,.342],[.094,.342],[.094,.388]];
      fillet(f,scroll.map(([u,h])=>[x+v*u,h]),.219,.037,.029,m.relief);
      box(f,x,2.278+v*1.576,.261,.15,.049,.042,m.relief);
    }
    sconce(k,f,x,3.03,.253);
  }
}

function stoneHood(k: Ywca,f: Face) {
  const {g,box,quad,fillet,m}=k;
  box(f,0,4.041,.173,2.362,.83,.616,m.stone);
  box(f,0,3.686,.223,2.374,.133,.54,m.relief);
  box(f,0,4.34,.212,2.4,.156,.549,m.stone);
  // The inscription still reads right to left on the restored entrance.
  wordmark(g,f,k.font,[...inscriptions.bundYwcaPlaque].reverse().join(''),[0,4.046,.174],2.036,.136,m.bronze,
    {depth:.016,weight:0,spacing:.121});
  for (const s of signs) {
    box(f,0,4.05+s*.138,.195,2.189,.033,.06,m.shade);
    const cheek:Plan=[[1.037,4.338],[1.741,4.338],[1.741,4.59],[1.563,4.59],[1.563,4.788],
      [1.369,4.788],[1.369,4.989],[1.051,4.989]];
    const shape=new THREE.Shape(cheek.map(([x,y])=>new THREE.Vector2(s*x,y)));
    onFace(g,f,new THREE.ExtrudeGeometry(shape,{bevelEnabled:false,depth:.568}).translate(0,0,-.303),m.stone);
    for (let j=0;j<3;j++) {
      const x=1.134+j*.194, y=4.941-j*.201;
      const hook:Plan=[[0,-.213],[0,0],[.173,0],[.173,-.149],[.073,-.149],[.073,-.068],[.12,-.068]];
      fillet(f,hook.map(([u,v])=>[s*(x+u),y+v]),.262,.039,.047,m.relief);
    }
    box(f,s*1.071,4.689,.575,.099,.495,.645,m.relief);
  }
  box(f,0,4.533,.526,2.148,.221,.654,m.shade);
  box(f,0,4.864,.267,2.115,.219,.423,m.stone);
  box(f,0,4.95,.316,2.22,.069,.526,m.relief);
  quad(m.stone,f(-1.038,4.59,.624),f(1.038,4.59,.624),f(1.038,4.834,.181),f(-1.038,4.834,.181));
  for (let j=-5;j<=5;j++) {
    const x=.186*j;
    g.beam(f(x,4.595,.622),f(x,4.833,.194),.143,m.stone,.143,true);
    for (const [r,z,mat] of [[.077,.626,m.stone],[.062,.645,m.base],[.034,.652,m.relief]] as const) {
      const disk=new THREE.CylinderGeometry(r,r,.028,14).rotateX(Math.PI/2).translate(x,4.59,z);
      onFace(g,f,disk,mat);
    }
    for (let p=0;p<5;p++) {
      const a=p*2*Math.PI/5;
      k.strip(f,x+.043*Math.cos(a),4.59+.043*Math.sin(a),.667,.016,.016,0,m.relief);
    }
    if (j===5) continue;
    const lip:Plan=[[.009,4.537],[.093,4.573],[.177,4.537],[.159,4.498],[.093,4.448],[.027,4.498]];
    const tip=new THREE.Shape(lip.map(([u,v])=>new THREE.Vector2(x+u,v)));
    onFace(g,f,new THREE.ExtrudeGeometry(tip,{depth:.122,bevelEnabled:false}).translate(0,0,.5),m.relief);
  }
}

// In the three-way, six-bowl grille each equilateral triangle has a round
// aperture and three small arrowheads. Alternate triangles point in
// opposite directions, so their corners describe six-petalled flowers.
function lattice(k: Ywca,f: Face,x: number,b: number,t: number,w: number,z: number,n: number) {
  const {box,quad,m}=k, pitch=w/n, h=t-b, y=(b+t)/2;
  const rows=Math.round(h*Math.sqrt(3)/pitch), rise=h/rows;
  box(f,x,y,z-.043,w,h,.032,n===2?m.display:m.glass[1]);
  for (const s of signs) {
    box(f,x+s*w/2,y,z+.018,.049,h+.03,.108,m.wood);
    box(f,x,y+s*h/2,z+.016,w,.05,.112,m.wood);
  }
  const face=new THREE.Shape();
  face.moveTo(0,0).lineTo(w,0).lineTo(w,h).lineTo(0,h).closePath();
  const aperture=(p:Plan)=>new THREE.Path(p.map(([u,v])=>new THREE.Vector2(u,v)));
  for (let i=0;i<n;i++) for (let j=0;j<rows;j++) {
    const flip=(i+j)%2;
    const u=(i+(1+flip)/3)*pitch, v=(j+.5)*rise;
    const ring:Plan=Array.from({length:12},(_,p)=>{
      const a=p*Math.PI/6;
      return [u+Math.cos(a)*pitch*.277,v+Math.sin(a)*rise*.469];
    });
    face.holes.push(aperture(ring));
    for (let p=0;p<ring.length;p++) {
      const [u0,v0]=ring[p], [u1,v1]=ring[(p+1)%ring.length];
      quad(m.bronze,f(x-w/2+u0,b+v0,z),f(x-w/2+u1,b+v1,z),
        f(x-w/2+u1,b+v1,z-.045),f(x-w/2+u0,b+v0,z-.045));
    }
    for (let p=0;p<3;p++) {
      const a=Math.PI*(flip+p*2/3), c=Math.cos(a), s=Math.sin(a);
      const tip:Plan=[[.359,-.087],[.528,0],[.359,.087]];
      const triangle:Plan=tip.map(([dx,dy])=>[u+pitch*(dx*c-dy*s),v+pitch*(dx*s+dy*c)]);
      if (triangle.every(([,v])=>v>.01 && v<h-.01)) face.holes.push(aperture(triangle));
    }
  }
  onFace(k.g,f,new THREE.ShapeGeometry(face).translate(x-w/2,b,z),m.wood);
}

// The restored foyer has a diagonal, three-colour tile floor and red
// coffers with dark medallions. Model only what is seen between the leaves.
function foyer(k: Ywca,f: Face) {
  const {box,m,strip,g}=k;
  box(f,0,.008,.483,2.106,.065,.66,m.base);
  box(f,0,.011,-.122,3.818,.132,4.112,m.ashlar);
  const floor:Face=(u,v,h=0)=>f((u-v)*.079,.081+h,-2.126-(u+v)*.079);
  const inlay=(i:number,j:number,w:number,h:number,z:number,mat:THREE.Material)=>{
    if (Math.abs(i-j)+(w+h)/2>23.77 || Math.abs(i+j)+(w+h)/2>24.82) return;
    strip(floor,i,j,z,w,h,0,mat);
  };
  for (let i=-20;i<=20;i+=4) for (let j=-20;j<=20;j+=4) {
    inlay(i,j,1.004,1.004,0,m.tile);
    inlay(i+1,j+2,3,1.04,.001,m.red);
    inlay(i+2,j-.028,1.04,2.945,.001,m.red);
    if (i%8===0) inlay(i+2,j,.239,4,.004,m.frame);
    if (j%8===0) inlay(i,j+2,4,.239,.005,m.frame);
  }
  box(f,0,3.708,-.009,3.823,.239,4.38,m.red);
  for (let j=-2;j<=2;j++) {
    const z=-2.166+j*.784;
    box(f,0,3.539,z+.418,3.752,.163,.068,m.wood);
    for (let i=-2;i<=2;i++) {
      const x=i*.742;
      g.add(new THREE.CylinderGeometry(.197,.197,.034,12),m.pipe,f(x,3.576,z));
      strip((u,v,h=0)=>f(u,3.541-h,v),x,z,.003,.212,.021,0,m.bronze);
      for (const s of signs) strip((u,v,h=0)=>f(u,3.541-h,v),x+s*.064,z,.005,.019,.218,0,m.bronze);
      if (i===2) continue;
      box(f,x+.371,3.521,z+.471,.135,.186,.136,m.bronze);
      box(f,x+.371,3.428,z+.431,.062,.015,.062,m.lamp);
    }
  }
  box(f,0,1.852,-4.123,3.845,3.71,.23,m.ashlar);
  box(f,0,1.852,-3.952,.513,3.71,.246,m.ashlar);
  k.quad(m.ashlar,f(-.256,.235,-3.947),f(.256,.235,-3.947),f(.256,3.167,-3.947),
    f(-.256,3.167,-3.947),[255.744,254.187,256.256,257.119]);
  box(f,0,2.048,-3.9,.403,.098,.122,m.lamp);
  box(f,0,2.048,-3.891,.411,.084,.121,m.bronze);
  box(f,0,.195,-3.928,.543,.239,.293,m.frame);
  box(f,0,3.29,-3.913,3.816,.334,.25,m.red);
  for (const s of signs) {
    box(f,s*.371,3.526,-.112,.076,.156,4.061,m.wood);
    box(f,s*1.113,3.526,-.112,.076,.156,4.061,m.wood);
    box(f,s*.895,1.352,-4.077,.969,2.651,.214,m.wood);
    lattice(k,f,s*.895,1.37,2.475,.762,-4.016,3);
    box(f,s*.895,.702,-4.023,.671,.745,.104,m.bronze);
    box(f,s*.895,.702,-4.011,.597,.672,.077,m.wood);
    box(f,s*.545,1.219,-3.968,.042,.265,.111,m.brass);
    box(f,1.11*s,1.838,-.236,.179,3.715,1.468,m.ashlar);
    box(f,.991*s,.189,-.238,.073,.231,1.453,m.frame);
    box(f,1.469*s,1.851,-1.636,.928,3.716,.197,m.ashlar);
    box(f,1.908*s,1.838,-1.648,.15,3.712,2.6,m.ashlar);
    box(f,1.827*s,.186,-1.724,.104,.228,2.544,m.frame);
    box(f,.968*s,3.232,-.342,.128,.148,1.323,m.relief);
    box(f,.942*s,2.174,-1.189,.139,.127,.398,m.lamp);
    box(f,.987*s,2.174,-1.141,.105,.172,.493,m.brass);
  }
}

function vestibule(k: Ywca,f: Face) {
  const {box,m,fillet}=k;
  foyer(k,f);
  for (const s of signs) {
    // Both leaves are folded into the entrance in the street photographs.
    const angle=1.21*s, c=Math.cos(angle), sn=Math.sin(angle);
    const leaf:Face=(u,y,v=0)=>f(s*.985+u*c-v*sn,y,-.273+u*sn+v*c);
    const x=-s*.491;
    box(leaf,x,.582,.047,.971,1.019,.119,m.wood);
    box(leaf,x,.537,.066,.721,.684,.11,m.bronze);
    box(leaf,x,.522,.089,.642,.595,.078,m.wood);
    for (const dir of signs) {
      box(leaf,x+dir*.441,1.804,.072,.102,1.565,.138,m.wood);
      const roll:Plan=[[.028,-.139],[.246,-.139],[.246,.117],[.061,.117],[.061,-.025],[.156,-.025]];
      fillet(leaf,roll.map(([u,v])=>[x+u*dir,v+.541]),.085,.05,.027,m.wood);
    }
    lattice(k,leaf,x,1.103,2.424,.748,.038,3);
    box(leaf,x,2.514,.072,.977,.155,.132,m.wood);
    box(leaf,-s*.881,1.105,.107,.082,.241,.059,m.brass);
    box(leaf,-s*.881,1.105,.144,.035,.174,.067,m.bronze);
  }
  for (let i=-1;i<=1;i++) lattice(k,f,i*.631,2.847,3.483,.534,-.106,2);
  box(f,0,2.693,-.064,2.077,.214,.217,m.wood);
  box(f,0,3.547,-.065,2.097,.131,.264,m.wood);
  for (const s of signs) {
    box(f,s*.987,1.854,-.061,.103,3.58,.224,m.wood);
    box(f,s*.316,3.158,-.064,.08,.76,.193,m.wood);
    box(f,0,2.67+s*.059,-.043,1.97,.021,.032,m.relief);
  }
  for (let j=-8;j<=8;j++) {
    const wave:Plan=[[-.056,0],[-.056,.031],[.035,.031],[.035,-.032],[-.019,-.032],[-.019,0]];
    fillet(f,wave.map(([u,v])=>[j*.113+u,2.67+v]),-.059,.014,.014,m.relief);
  }
  box(f,0,2.764,-.033,.28,.123,.042,m.wood);
  k.paint(f,'133',0,2.761,-.028,.219,.089,m.brass);
}

export function portal(k: Ywca,f: Face) {
  gatePiers(k,f);
  stoneHood(k,f);
  vestibule(k,f);
}
