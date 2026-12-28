import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { ground, type France } from './space-shanghai-expo-france-kit';

// Sculpted in sections from the public courtyard cast, not the small
// clay study on temporary loan. The profile fixes the deep hip flexion,
// the right elbow crossing onto the left knee and the chin on the hand.
// https://j.eastday.com/p/1727427002046194
// https://english.shanghai.gov.cn/en-Events/20240929/d24627360ea942c79b8a34bfcb6b135e.html
type Section = [forward:number, down:number, across:number, width:number, depth:number];

export function courtyardCast(k: France) {
  const f=localFace(-10.47,-.756,-1.008);
  const { m,g,panel,print }=k;
  panel(m.plinth,f,0,ground+.082,0,2.057,.164,2.067);
  const bottom=ground+.164, top=bottom+2.21;
  for (let i=0;i<4;i++) {
    const side=(x:number,y:number,d:number)=> {
      const a=i*Math.PI/2;
      return f(x*Math.cos(a)-d*Math.sin(a),y,x*Math.sin(a)+d*Math.cos(a));
    };
    m.plinth.quad(side(.807,bottom,.807),side(.657,top,.657),side(-.657,top,.657),side(-.807,bottom,.807));
  }
  panel(m.plinth,f,0,top-.011,0,1.317,.032,1.317);
  panel(m.bronze,f,0,top-.667,.708,.302,.153,.024);
  print(m.brass,f,'RODIN',0,top-.662,.731,.186,.038);
  const scale=.00471;
  const pos=(z:number,y:number,x:number)=>new THREE.Vector3(...f(x*scale,top+(500-y)*scale,(z-270)*scale));

  function form(rings: Section[], n=12, rough=.029, smooth=true) {
    // Fit the changing ellipse to the local axis of each limb. The shared
    // ring vertices give smooth highlights across the bronze, whereas the
    // chipped seat uses separate facets and an irregular outline.
    const points=rings.map(([z,y,x])=>pos(z,y,x));
    const xyz:number[]=[], uv:number[]=[], ix:number[]=[];
    for (let j=0;j<rings.length;j++) {
      const [,,,w,h]=rings[j];
      const t=points[Math.min(j+1,points.length-1)].clone().sub(points[Math.max(0,j-1)]).normalize();
      const e=pos(270,500,1).sub(pos(270,500,0)).normalize();
      const v=t.clone().cross(e).normalize(),u=v.clone().cross(t);
      for (let i=0;i<n;i++) {
        const a=2*Math.PI*i/n;
        const patina=1+rough*(Math.cos(a*3+j*2.36)+.47*Math.sin(a*7-j*.366));
        const p=points[j].clone().addScaledVector(u,Math.cos(a)*w*scale*patina)
          .addScaledVector(v,Math.sin(a)*h*scale*patina);
        xyz.push(p.x,p.y,p.z);
        uv.push(i/n,j/(rings.length-1));
        const a0=j*n+i,a1=j*n+(i+1)%n;
        if (j>0) ix.push(a0-n,a1-n,a1,a0-n,a1,a0);
      }
    }
    const end=(rings.length-1)*n;
    for (let i=1;i<n-1;i++) ix.push(0,i+1,i,end,end+i,end+i+1);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);
    if (smooth) {
      geo.computeVertexNormals();
      g.add(geo,m.bronze.material);
    } else {
      const facets=geo.toNonIndexed();
      geo.dispose();
      facets.computeVertexNormals();
      g.add(facets,m.bronze.material);
    }
  }
  // The rough block has a shoulder behind the calves and a much lower
  // shelf under the toes. Its bottom is horizontal against the stone.
  form([[250,500,0,98,103],[249,491,0,101,98],[226,470,1,95,77],[223,447,2,88,67],
    [225,425,1,84,63],[228,408,1,83,64],[229,383,-4,79,67],[235,361,1,88,81],
    [239,332,-3,82,93],[238,316,1,83,91],[237,300,3,76,74]],16,.062,false);

  // Pelvis, arched back, shoulder girdle and neck.
  form([[243,316,0,42,23],[243,305,0,71,33],[244,282,0,77,48],[244,256,0,74,47],
    [248,236,1,65,43],[254,222,0,61,44],[262,202,-2,63,53],[274,182,-2,71,61],
    [291,162,0,84,66],[309,145,3,88,65],[329,130,4,89,57],[347,119,6,77,45],
    [369,113,8,52,33],[385,111,8,33,27],[403,110,12,31,25],[427,108,16,27,24]],20);
  for (const sign of [-1,1]) {
    form([[261,177,sign*37,19,13],[273,140,sign*44,26,17],[305,116,sign*48,27,16],
      [332,99,sign*47,22,17],[367,99,sign*25,12,9]],12);
  }
  form([[322,213,-22,26,12],[337,198,-27,34,18],[355,172,-24,29,15],[362,151,-19,15,10]],12);

  // The bent thighs differ in height and extent. One heel tucks against
  // the rock, the other sits a little further forward.
  for (const sign of [-1,1]) {
    const raise=sign>0?29:0,reach=sign>0?19:0;
    form([[211,285,sign*36,25,27],[233,288,sign*39,37,37],[261,292,sign*41,38,38],
      [289,294-raise*.34,sign*44,36,35],[323,295-raise*.55,sign*48,35,34],
      [358+reach*.59,299-raise*.74,sign*53,32,27],[383+reach,305-raise,sign*54,28,24],
      [396+reach,311-raise,sign*54,24,21],[397+reach,323-raise,sign*54,19,17]],15);
    form([[402+reach,299-raise,sign*54,12,10],[394+reach,316-raise,sign*54,23,21],
      [377+reach,336-raise,sign*54,23,19],[360+reach,351-raise,sign*59,26,24],
      [345+reach,366-raise,sign*56,24,25],[327+reach,388-raise,sign*51,21,21],
      [312+reach,407-raise,sign*45,16,15],[298+reach,427-raise,sign*38,13,14],
      [293+reach,440-raise,sign*38,16,13],[289+reach,449-raise,sign*38,13,10]],13);
    form([[280+reach,441-raise,sign*39,9,7],[292+reach,440-raise,sign*39,15,17],
      [304+reach,449-raise,sign*38,14,15],[314+reach,461-raise,sign*35,18,12],
      [327+reach,470-raise,sign*35,21,11],[335+reach,475-raise,sign*35,18,6]],11);
    for (let i=0;i<5;i++) {
      const x=sign*(20+i*7.42),z=337+reach-i*1.6;
      form([[z-9,469-raise,x,4.9,6],[z,475-raise,x,4.1,5.1],[z+4,481-raise,x,3.7,4.1],[z+3,485-raise,x,3.1,2.8]],7);
    }
  }

  // Right shoulder, upper arm crossing the chest, forearm and hand.
  form([[321,112,-58,11,13],[329,121,-66,25,25],[337,139,-73,32,31],[347,159,-72,31,31],
    [357,181,-65,26,29],[365,200,-52,24,27],[377,218,-35,21,23],
    [388,238,-17,21,21],[397,249,0,16,18],[401,253,7,15,14]],15);
  form([[381,245,-7,12,12],[396,244,2,18,18],[410,232,6,21,21],[423,219,9,19,20],
    [435,205,11,15,16],[447,191,13,12,13],[453,180,14,14,13],[454,170,13,14,10]],13);
  form([[451,189,13,9,9],[453,174,15,15,12],[446,163,15,15,10],[434,157,16,15,10],[423,157,16,12,6]],12);
  for (let j=0;j<4;j++) {
    const x=3.3+j*7.58;
    form([[437,160,x,4.4,4.4],[423,158+j*.5,x,4.4,4.4],[410,160+j,x+1,4.1,4.7],
      [404+j*1.4,164+j,x+1.4,3.6,3.6],[408+j*1.6,168+j,x+2.5,3.1,3.4]],8);
  }
  form([[448,173,3,7,6],[437,168,-1,5,5],[426,166,-6,4,5],[417,170,-7,3,3]],8);

  // Left forearm draped over the forward knee, fingers curling below it.
  form([[324,103,57,14,12],[339,117,66,27,28],[353,135,70,32,31],[367,156,72,29,28],
    [380,180,77,23,28],[388,202,78,21,23],[399,217,78,18,20],[407,222,77,18,16]],14);
  form([[390,210,77,14,15],[403,219,76,21,20],[421,229,74,22,19],[438,243,63,17,17],
    [450,254,47,14,13],[456,263,35,13,11],[455,273,29,13,11]],13);
  form([[453,258,41,10,11],[457,267,33,16,13],[459,282,25,17,13],[460,295,19,15,12],[458,301,19,13,8]],11);
  for (let j=0;j<4;j++) {
    const x=5.1+8.24*j;
    form([[461,293,x,4.53,6],[462,306-j*.7,x,4.19,5.2],[458,316-j,x,4.37,4.91],
      [445+j,322-j*.8,x,4,4.36],[433+j*2.6,324-j,x-.38,3.12,2.97]],8);
  }
  form([[454,275,18,7,8],[445,279,10,6,7],[440,292,4,6,6],[436,302,4,3,4]],9);

  // A forward-tilted head with a heavy brow, recessed eye line and a
  // flattened bridge. Break the continuous highlight with short curls.
  form([[442,155,16,12,10],[442,146,16,20,18],[441,136,15,26,23],[439,125,15,30,30],
    [438,115,15,34,33],[439,108,14,35,38],[439,101,14,36,42],[440,86,13,35,41],
    [441,74,13,31,33],[440,62,13,21,25],[440,59,13,9,11]],17);
  for (const s of [-1,1]) {
    form([[421,120,15+s*31,3,3],[424,111,15+s*34,5,7],[427,101,15+s*34,5,8],[429,96,15+s*32,2,4]],9);
    form([[452,129,15+s*22,5,8],[456,122,15+s*23,7,9],[460,118,15+s*20,4,6]],10);
    form([[470,107,15+s*3,5,6],[469,105,15+s*12,8,8],[463,104,15+s*23,7,6],[457,100,15+s*28,3,3]],9);
  }
  form([[459,130,15,4,4],[465,127,15,9,11],[467,119,15,7,8],[471,108,15,6,6],[473,103,15,4,4]],9);
  form([[451,135,15,10,6],[456,133,15,12,5],[459,132,15,9,4]],10);
  form([[412,112,14,23,14],[422,97,14,36,27],[438,86,14,39,44],[438,73,14,33,37],
    [441,61,14,23,25],[442,57,14,9,11]],18,.081);
  for (let j=0;j<10;j++) {
    const t=2*Math.PI*j/10,z=440+34*Math.cos(t),x=14+29*Math.sin(t),y=82+7*Math.cos(t);
    form([[z,y+7,x,6,8],[z,y-1,x,8,9],[z+3,y-9,x+1,8,8],[z+7,y-14,x+3,5,6]],7,.093);
  }
}
