import * as THREE from 'three';
import { inlay } from './space-shanghai-bund12-inlay';
import { cityPanel } from './space-shanghai-bund12-cities';
import { apothem, centre, oct, octagon, series, sides, type Kit } from './space-shanghai-bund12-kit';

const virtues=['IVSTITIA','TEMPERANTIA','AEQVITAS','PHILOSOPHIA','SVBTILITAS','LABOR','FIDES','VERITAS',
  'HISTORIA','SAPIENTIA','EXPERIENTIA','FORTITVDO','PROBITAS','PRVDENTIA','SCIENTIA','ORDINATIO'];

function personification(k:Kit,index:number,sign:number) {
  const {m}=k, b=k.radial(index*oct);
  const j=2*index+(sign===1?1:0), robe=[m.blue,m.leaf,m.red,m.aqua][j%4];
  const p=inlay(k,(u,v,d)=>b.pos(u*.0105*sign,3.904+.0105*v,.024+d*.0011),sign<0);
  const {fill,spot,stroke,rect}=p;
  fill(m.ink,1,[239,34],[278,34],[278,249],[109,249],[109,211],[175,168],[207,123]);
  fill(m.ochre,2,[242,37],[274,37],[274,245],[113,245],[113,213],[177,172],[211,128]);
  fill(m.deep,3,[253,46],[266,79],[259,122],[253,175],[226,218],[143,236],[184,193],[219,145]);
  fill(robe,4,[249,55],[255,82],[239,125],[244,152],[227,192],[190,208],[203,183],[218,157],[220,126]);
  fill(m.cream,5,[219,184],[228,165],[235,122],[253,96],[226,142]);
  fill(m.red,5,[215,190],[180,219],[148,227],[166,211],[190,195]);
  spot(m.ink,5,199,209,19,21,13);
  spot(m.skin,6,197,205,14,16,12);
  fill(m.ochre,7,[180,205],[182,217],[198,226],[215,211],[212,201],[195,213]);
  stroke(m.ink,8,2,[185,206],[192,207]);
  stroke(m.skin,7,8,[215,187],[201,175],[192,181]);
  stroke(m.skin,7,7,[232,191],[246,175],[265,194]);
  spot(m.cream,8,260,196,7,10,7);
  for(let i=0;i<4;i++) stroke(m.aureate,8,1.7,[180,223-i*4],[148+i*6,234-i*5]);
  rect(m.deep,9,231,12,55,15);
  p.flush();
  // Keep the baselines legible from the centre, including on the mirrored
  // spandrel. Only the gesture and folds are mirrored, never the lettering.
  const title=inlay(k,(u,v,d)=>b.pos((u+258.5*sign)*.0105,3.904+.0105*v,.037+d*.001));
  title.label(m.cream,1,virtues[j],0,19.5,Math.min(52,virtues[j].length*5.17),6.62);
  title.flush();
}

// Short tapered transition from eight bronze capitals to the wider dome.
// Successive octagonal rings share endpoints. Each band is an actual reveal.
function coves(k:Kit) {
  const {m,g}=k;
  const levels=[
    [5.672,8.177,m.deep],[5.661,8.256,m.ochre],[5.738,8.309,m.ivory],
    [5.832,8.382,m.ash],[5.832,8.512,m.ochre],[5.889,8.589,m.cream],
    [5.99,8.635,m.ivory],[6.116,8.748,m.ash],[6.218,8.872,m.ivory],
    [6.274,8.974,m.ochre],[6.265,9.039,m.deep],[6.323,9.126,m.ivory],
    [6.697,9.481,m.ash],[6.853,9.557,m.ochre],[6.862,9.639,m.cream],
    [6.734,9.667,m.ivory],[6.728,9.78,m.deep],[6.876,9.861,m.ivory],
    [6.9,9.991,m.cream],[6.953,10.067,m.cream],
  ] as const;
  for(let j=1;j<levels.length;j++) {
    const [r,y,mat]=levels[j-1],[w,h]=levels[j];
    const a=octagon(r),b=octagon(w),vertices:number[]=[],uv:number[]=[];
    for(let i=0;i<8;i++) {
      const t=(i+1)%8;
      for(const [q,level,u,v] of [[a[i],y,0,0],[a[t],y,1,0],[b[i],h,0,1],[b[i],h,0,1],[a[t],y,1,0],[b[t],h,1,1]] as const) {
        vertices.push(q[0],level,q[1]);uv.push(u,v);
      }
    }
    // Positive angles step northwards around the porch. This skin faces the centre.
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    const normal=geo.getAttribute('normal');
    if (normal.getX(0)>0) {
      // Reverse both triangles of each sector while preserving the seam.
      const ix:number[]=[];
      for(let i=0;i<vertices.length/3;i+=3)ix.push(i,i+2,i+1);
      geo.setIndex(ix);
      geo.computeVertexNormals();
    }
    g.add(geo,mat);
  }
  for (const i of series(8)) {
    const b=k.radial(i*oct,6.758);
    for (let j=-7;j<=7;j++) {
      const u=j*.361;
      b.box(m.ivory,u,9.584,.008,.191,.126,.313);
      b.box(m.ochre,u,9.561,.142,.101,.084,.064);
    }
    for(const sign of sides)b.box(m.edge,2.719*sign,9.761,.067,.056,.359,.139);
  }
}

export function drum(k:Kit) {
  const {m,g}=k;
  coves(k);
  for(const i of series(8)) {
    const b=k.radial(i*oct,6.946);
    for (const sign of sides) {
      personification(k,i,sign);
      b.box(m.ivory,2.82*sign,11.486,.089,.135,2.91,.202);
      b.box(m.ochre,2.782*sign,11.491,.215,.072,2.884,.062);
    }
    b.box(m.deep,0,11.432,-.072,5.807,3.04,.139);
    b.frame(m.aureate,0,11.432,.043,5.569,2.874,.042,.071);
    cityPanel(k,i);
  }
  for(const [y,h,r,mat] of [[12.867,.122,6.831,m.ochre],[12.987,.147,6.759,m.ivory],
    [13.13,.089,6.868,m.deep],[13.212,.139,6.823,m.cream],[13.345,.119,6.754,m.ochre]] as const)
    g.extrude({points:octagon(apothem+.243),holes:[octagon(r)]},y,h,mat);
  // A round opening in a square-cut octagonal masonry bed. The circular
  // soffit and spandrels bridge the curved glasswork and the flat panels.
  const hole=series(96).map(i=>[Math.sin(i*Math.PI/48)*6.668,centre+Math.cos(i*Math.PI/48)*6.668] as [number,number]);
  g.extrude({points:octagon(apothem+.207),holes:[hole]},13.452,.142,m.ivory);
}
