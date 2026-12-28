import * as THREE from 'three';
import { block, place, strip } from './interior-forms';
import { eye, type CabKit, type XYZ } from './kit';

// Two dark lounge seats and three-point restraints, based on Tesla's Cybercab
// rider guide and MotorTrend's Austin cabin photos. Sections, rail mechanism
// and upholstery detailing are reconstructed in the car's metre frame.
type Station = [along:number, halfWidth:number, face:number, reverse:number, bolster:number];
// The bottom runs front to back (+Z), the backrest runs up (+Y). Positive
// face depth therefore points up on the bottom and forward on the backrest.
const bottom:Station[] = [
  [-.290,.167,.459,.448,.002],[-.285,.206,.489,.429,.003],
  [-.265,.236,.518,.412,.006],[-.225,.249,.537,.402,.013],
  [-.153,.252,.540,.397,.021],[-.080,.251,.534,.396,.027],
  [ .020,.250,.519,.395,.033],[ .108,.248,.512,.395,.035],
  [ .182,.245,.509,.396,.031],[ .233,.237,.514,.397,.023],
  [ .277,.218,.512,.402,.013],[ .303,.192,.487,.425,.005],
  [ .310,.157,.464,.445,.001],
];
const back:Station[] = [
  [.467,.152,-.298,-.363,.002],[.490,.211,-.259,-.390,.007],
  [.529,.235,-.246,-.404,.031],[.591,.241,-.240,-.420,.045],
  [.669,.234,-.253,-.434,.054],[.747,.225,-.277,-.447,.056],
  [.835,.229,-.303,-.466,.051],[.919,.238,-.322,-.485,.038],
  [.978,.234,-.342,-.495,.025],[1.009,.222,-.350,-.502,.015],
  [1.033,.197,-.363,-.508,.010],[1.053,.160,-.376,-.510,.005],
  [1.074,.143,-.370,-.513,.004],[1.125,.138,-.359,-.520,.004],
  [1.196,.133,-.361,-.527,.003],[1.235,.130,-.369,-.528,.002],
  [1.258,.119,-.387,-.519,.001],[1.274,.103,-.412,-.502,0],
  [1.282,.072,-.445,-.470,0],
];

// One 80 mm repeating strip. The holes and rows of short lockstitches stay
// on the curved insert, with mip filtering instead of thousands of dot meshes.
function hide() {
  const w=512,h=128, data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const offset=Math.min(x,w-1-x);
    const stitch=(offset===6 || offset===12) && y%8<6;
    const u=(x+(y&8 ? 4 : 0))%8-3.5, v=y%8-3.5;
    const r2=u*u+v*v;
    const grain=((x*17+y*31+x*y*7)%13)-6;
    const shade=stitch ? 170 : offset<2 ? 22 : offset>20 && r2<2 ? 17 :
      63+grain+(offset>20 && r2<5 && v>0 ? 10 : 0);
    data.set([shade,shade+2,shade+5,255],4*(y*w+x));
  }
  const texture=new THREE.DataTexture(data,w,h);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.001,roughness:.69});
}

// Section from centre line across the inset seam, rolled bolster and return.
// Each entry gives lateral ratio, fraction of thickness, side roll weight.
const contour:XYZ[] = [
  [0,.012,0],[.25,.009,0],[.48,.004,0],[.595,0,.025],
  [.62,.011,.038],[.637,.033,.051],[.651,.011,.12],[.685,.002,.32],
  [.759,0,.76],[.827,.002,.98],[.875,.028,1],[.930,.084,.84],
  [.972,.187,.60],[.994,.336,.35],[1,.494,.13],[.998,.635,.04],
  [.975,.814,0],[.922,.934,0],[.810,.983,0],[.520,1,0],[0,1,0],
];
const ring=[...contour,...contour.slice(1,-1).reverse().map(([u,v,w]):XYZ=>[-u,v,w])];

function pad(parent:THREE.Group,x:number,rows:Station[],insert:THREE.Material,leather:THREE.Material,
  trim:THREE.Material,ride:boolean) {
  const backrest=rows===back;
  const pos:number[]=[],uv:number[]=[],inside:number[]=[],outside:number[]=[];
  const count=ring.length;
  const profile:Station[]=[];
  rows.forEach((row,i)=>{
    if(i && !ride) {
      // Half steps soften the head-rest shoulders and cushion leading edge.
      const a=rows[Math.max(0,i-2)], b=rows[i-1], d=rows[Math.min(i+1,rows.length-1)];
      profile.push(row.map((v,j)=>THREE.MathUtils.clamp((9*(v+b[j])-a[j]-d[j])/16,
        Math.min(v,b[j]),Math.max(v,b[j]))) as Station);
    }
    profile.push(row);
  });
  const point=(s:Station,c:XYZ):XYZ=>{
    const [along,half,face,reverse,roll]=s, [lateral,depth,weight]=c;
    const height=THREE.MathUtils.lerp(face,reverse,depth)+weight*roll;
    const px=x+lateral*half;
    return backrest ? [px,along,-height] : [px,height,along];
  };
  for(const [i,row] of profile.entries()) {
    const base=count*i;
    for(const [j,c] of ring.entries()) {
      pos.push(...point(row,c));
      uv.push(.5+c[0]/1.24,row[0]/.08);
      if(!i) continue;
      const a=base-count+j, b=base-count+(j+1)%count;
      const centre=(j<4 || j>=count-4) && (backrest ? row[0]<=1.053 : row[0]<=.277);
      (centre ? inside : outside).push(a,a+count,b,b,a+count,b+count);
    }
  }
  for(const end of [0,profile.length-1]) {
    const row=profile[end], center=pos.length/3;
    pos.push(...point(row,[0,.5,0]));
    uv.push(.5,0);
    for(let j=0;j<count;j++) {
      const a=end*count+j, b=end*count+(j+1)%count;
      if(end===0) outside.push(center,a,b);
      else outside.push(center,b,a);
    }
  }
  // Compute all normals before splitting, so the stitched panels meet without
  // a lighting discontinuity even on the radius at the front of the cushion.
  const skin=new THREE.BufferGeometry();
  skin.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  skin.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  skin.setIndex(inside.concat(outside));
  skin.computeVertexNormals();
  const panel=skin.clone();
  panel.setIndex(inside);
  skin.setIndex(outside);
  parent.add(new THREE.Mesh(panel,insert),new THREE.Mesh(skin,leather));
  for(const side of [-1,1]) {
    const edge=side<0 ? ring[count-12] : ring[12];
    strip(parent,trim,profile.map(s=>point(s,edge)),.0018);
  }
  if(backrest) {
    const neck=rows.find(s=>s[0]===1.053)!;
    strip(parent,trim,[...ring.slice(-7),...ring.slice(0,8)].map(c=>point(neck,c)),.0018);
  }
}

export function buildSeats(k:CabKit) {
  const insert=hide();
  const leather=new THREE.MeshStandardMaterial({color:0x35383d,roughness:.49});
  const cord=new THREE.MeshStandardMaterial({color:0x737578,roughness:.61});
  const fabric=new THREE.MeshStandardMaterial({color:0x202124,roughness:.92,side:THREE.DoubleSide});
  const release=new THREE.MeshStandardMaterial({color:0xd22c26,roughness:.42});
  for (const side of [-1,1]) {
    const seat=k.part(side<0 ? 'leftSeat' : 'rightSeat');
    const x=eye[0]*side;
    pad(seat,x,bottom,insert,leather,cord,k.ride);
    pad(seat,x,back,insert,leather,cord,k.ride);
    const box=(m:THREE.Material,p:XYZ,size:XYZ,r=0)=>block(seat,m,p,size,r);
    function bolt(p:XYZ,r:number,length:number,axis:'x'|'y') {
      const head=place(seat,k.alloy,new THREE.CylinderGeometry(r,r,length,6),p);
      if(axis==='x') head.rotation.z=Math.PI/2;
    }

    box(k.black,[x,.390,0],[.468,.081,.500],.028);
    if(k.ride) {
      box(k.black,[x,.334,.002],[.369,.061,.457]);
    } else {
      // Telescoping runners with feet, side lips and transverse risers.
      for(const dx of [-.161,.161]) {
        const px=x+dx;
        box(k.black,[px,.324,.004],[.049,.019,.562],.004);
        box(k.alloy,[px,.341,.012],[.030,.017,.486],.003);
        for(const edge of [-1,1]) {
          box(k.black,[px+edge*.018,.337,.004],[.007,.013,.507]);
          const z=edge*.262+.004;
          box(k.black,[px,.311,z],[.063,.014,.054],.005);
          bolt([px,.335,z],.010,.007,'y');
        }
      }
      for(const z of [-.176,.169]) box(k.black,[x,.359,z],[.374,.027,.054],.006);
      for(const edge of [-1,1]) {
        box(k.black,[x+edge*.218,.473,.261],[.037,.138,.127],.017).rotation.x=.33;
        bolt([x+edge*.237,.489,.266],.027,.012,'x');
      }
    }

    // The belt hangs beside the empty seat. Its adjustable guide, silver
    // tongue and lower anchor all stay with the seat when exploded.
    const guideX=side*.579, edgeX=side*.607;
    box(k.black,[side*.542,1.011,.422],[.119,.074,.089],.016);
    box(k.black,[guideX,1.037,.388],[.079,.057,.038],.014);
    box(k.rubber,[guideX,1.037,.367],[.056,.012,.009],.003);
    box(k.black,[side*.588,.400,.164],[.038,.095,.080],.009);
    bolt([side*.609,.392,.164],.017,.009,'x');
    const belt=new THREE.CatmullRomCurve3([
      [guideX,1.037,.364],[side*.603,.949,.328],[edgeX,.747,.263],
      [edgeX,.575,.200],[edgeX,.427,.164],
    ].map(v=>new THREE.Vector3(...v)));
    const points:number[]=[], tex:number[]=[], index:number[]=[];
    for(let i=0;i<=20;i++) {
      const t=i/20, centre=belt.getPoint(t), forward=belt.getTangent(t);
      const across=new THREE.Vector3(Math.cos(t*Math.PI/2),0,side*Math.sin(t*Math.PI/2));
      across.addScaledVector(forward,-forward.dot(across)).normalize();
      for(const edge of [-1,1]) {
        points.push(...centre.clone().addScaledVector(across,edge*.023).toArray());
        tex.push((edge+1)/2,t);
      }
      if(i) {
        const a=i*2;
        index.push(a-2,a-1,a,a-1,a+1,a);
      }
    }
    const web=new THREE.BufferGeometry();
    web.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    web.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
    web.setIndex(index);web.computeVertexNormals();
    seat.add(new THREE.Mesh(web,fabric));
    const tongue=new THREE.Group();
    tongue.position.copy(belt.getPoint(.53));
    tongue.rotation.y=-side*.81;
    seat.add(tongue);
    block(tongue,k.black,[0,0,0],[.061,.036,.019],.007);
    // Through-slot for the buckle pawl. The stamping sits in front of the
    // webbing and reaches into the overmould at its upper end.
    block(tongue,k.alloy,[0,-.021,-.008],[.028,.018,.003]);
    for(const edge of [-1,1]) block(tongue,k.alloy,[edge*.011,-.036,-.008],[.006,.012,.003]);
    block(tongue,k.alloy,[0,-.046,-.008],[.028,.008,.003],.0014);
    // Recessed red release on the inboard side of each cushion.
    box(fabric,[side*.110,.497,.166],[.020,.113,.044]).rotation.x=-.22;
    box(k.black,[side*.120,.551,.152],[.035,.082,.058],.010).rotation.x=-.22;
    box(k.rubber,[side*.120,.591,.143],[.019,.005,.044],.002).rotation.x=-.22;
    box(release,[side*.120,.590,.128],[.026,.012,.019],.004).rotation.x=-.22;
  }
}
