import * as THREE from 'three';
import { block, place, strip, surface } from '../cybercab/interior-forms';
import { specs, type RoadKit, type XYZ } from './kit';

// Reference: https://www.yangwangauto.com/u9x-detail-page (seat close-up).
// The shoulder belt guide runs through both layers of the bucket. The seat pan
// pitches down towards the hip. Bolsters rise independently of the centre.
type Section=[along:number,halfWidth:number,face:number,depth:number,bolster:number];
const pan:Section[]=[
  [-.186,.15,.402,.003,0],[-.174,.201,.436,.083,.009],[-.144,.221,.45,.106,.019],
  [-.041,.234,.443,.117,.057],[.073,.242,.423,.107,.091],[.211,.24,.407,.091,.099],
  [.301,.225,.404,.087,.053],[.371,.199,.4,.077,.026],[.383,.173,.384,.005,0],
];
const back:Section[]=[
  [.353,.169,.332,.005,0],[.398,.213,.303,.093,.031],[.493,.223,.312,.117,.099],
  [.617,.22,.34,.119,.125],[.748,.213,.37,.112,.097],[.833,.235,.393,.108,.069],
  [.884,.244,.404,.104,.058],[.954,.219,.423,.107,.049],[.994,.155,.433,.091,.031],
  [1.012,.133,.44,.093,.019],[1.12,.127,.447,.088,.012],[1.154,.112,.461,.067,.006],
  [1.172,.092,.479,.029,0],[1.177,.064,.491,.003,0],
];
const sides=[-1,1];
type Trim={hide:THREE.Material;suede:THREE.Material;gold:THREE.Material;red:THREE.Material};

function shell(k:RoadKit,seat:THREE.Group,m:Trim,stations:Section[]) {
  const upright=stations===back;
  const rows:Section[]=[];
  for(let i=0;i<stations.length;i++) {
    const p=stations[i],q=stations[i+1];
    rows.push(p);
    if(!q || k.ride || upright && p[0]===.884) continue;
    const prev=stations[Math.max(i-1,0)],after=stations[Math.min(stations.length-1,i+2)];
    for(const u of [1/3,2/3]) {
      // Clamp the Hermite interpolation at a change in bolster direction.
      rows.push(p.map((v,j)=>{
        const start=(q[j]-prev[j])*.5,end=(after[j]-v)*.5;
        const value=v+(q[j]-v)*u*u*(3-2*u)+u*(1-u)*(start*(1-u)-end*u);
        return THREE.MathUtils.clamp(value,Math.min(v,q[j]),Math.max(v,q[j]));
      }) as Section);
    }
  }
  function point(i:number,x:number,depth:number,lift:number):XYZ {
    const [along,width,face,thick,bolster]=rows[i];
    const top=face+(upright?1:-1)*(depth*thick-bolster*lift);
    if(!upright) return [x*width,top,along];
    // The head restraint dips into the opening; the sides flare upward.
    const y=along===.954 ? along-.041*(1-THREE.MathUtils.smoothstep(Math.abs(x),.27,.57)) :
      along===.884 ? along+.012*Math.min(1,(x/.6)**2) : along;
    return [x*width,y,top];
  }
  // Cross sections proceed across the pad and roll over the carbon return.
  const gap=upright?rows.findIndex(row=>row[0]===.884):-1;
  function skin(material:THREE.Material,profile:XYZ[],start=0,end=rows.length-1) {
    const mesh=surface(seat,material,end-start,profile.length,(u,v)=>{
      const idx=start+Math.round(u*(end-start)),p=profile[Math.round(v*(profile.length-1))];
      return point(idx,...p);
    });
    if(!k.ride && material===m.suede) {
      // Physical UVs keep the pattern at the same pitch on each side of the
      // belt slot, independent of how densely the pad sections were sampled.
      const {position,uv}=mesh.geometry.attributes;
      let along=0;
      for(let i=0;i<position.count;i++) {
        if(i>0 && i%profile.length===0) {
          const j=start+i/profile.length;
          along+=Math.hypot(rows[j][0]-rows[j-1][0],rows[j][2]-rows[j-1][2]);
        }
        uv.setXY(i,along/.624,position.getX(i)/.312);
      }
    }
  }
  const bolster:XYZ[]=k.ride?[[.6,0,.05],[.78,-.02,.85],[.91,.07,1],[1,.32,.58]] :
    [[.6,0,.05],[.615,.02,.09],[.65,-.019,.27],[.72,-.043,.57],[.78,-.055,.85],
      [.837,-.032,.98],[.88,.006,1],[.932,.058,.95],[.971,.14,.81],[1,.32,.58]];
  const mirror=(a:XYZ[]):XYZ[]=>a.slice().reverse().map(([x,d,l])=>[-x,d,l]);
  const roll:XYZ[]=k.ride?[[1,.32,.58],[.97,.8,.23],[.69,1,0]] :
    [[1,.32,.58],[.992,.55,.43],[.974,.74,.28],[.934,.878,.125],[.841,.952,.046],[.69,1,0]];
  const panel:XYZ[]=[[0,-.036,0],[.27,-.023,0],[.42,.002,0],[.54,.016,0],[.6,0,.05]];
  const face=[...mirror(panel.slice(1)),...panel];
  const rear=face.map(([x]):XYZ=>[x,1+.03*(1-(x/.6)**2),0]);
  const lip:XYZ[]=[...roll,[.6,1,0]];
  skin(m.hide,bolster); skin(m.hide,mirror(bolster));
  skin(k.carbon,lip); skin(k.carbon,mirror(lip));
  // Close each end against its actual upholstery profile, including the
  // narrow rolled seam and the return under the carbon shell.
  const outline=[...mirror(bolster.slice(1)),...face,...bolster.slice(1),
    ...roll.slice(1),...rear.slice().reverse(),...mirror(roll.slice(1))];
  for(const s of sides) {
    const idx=s>0?0:rows.length-1,along=rows[idx][0];
    const shape=new THREE.Shape(outline.map(p=>{
      const [x,y,z]=point(idx,...p);
      return new THREE.Vector2(x,upright?s*z:-s*y);
    }));
    const end=place(seat,k.carbon,new THREE.ShapeGeometry(shape),upright?[0,along,0]:[0,0,along]);
    end.rotation.x=upright?s*Math.PI/2:s>0?Math.PI:0;
  }
  const inset=(start:number,end:number)=>{
    skin(m.suede,face,start,end);
    skin(k.carbon,rear.slice().reverse(),start,end);
  };
  if(gap>=0) {
    inset(0,gap); inset(gap+1,rows.length-1);
    for(const s of sides) {
      surface(seat,k.carbon,face.length-1,2,(u,v)=>{
        const j=Math.round((s>0?u:1-u)*(face.length-1));
        return point(s>0?gap+1:gap,...(v?rear[j]:face[j]));
      });
    }
    strip(seat,m.gold,face.map(([x,d,l])=>point(gap+1,x,d,l)),.0026);
    strip(seat,k.black,face.map(([x,d,l])=>point(gap,x,d,l)),.0024);
    for(const s of sides) {
      surface(seat,k.carbon,1,2,(u,v)=>point(gap+(s<0?u:1-u),s*.6,v,(1-v)*.05));
    }
  } else inset(0,rows.length-1);
  for(const s of sides) {
    const seam=rows.map((_,i)=>point(i,s*.6,-.004,.05));
    strip(seat,m.gold,gap>=0?seam.slice(0,gap+1):seam,.00125);
    if(gap>=0) strip(seat,k.rubber,seam.slice(gap+1),.0015);
    if(!k.ride) {
      strip(seat,k.rubber,rows.map((_,i)=>point(i,s*.983,.223,.71)),.0026);
      for(const [i,row] of rows.entries()) {
        if(i===0 || i+1===rows.length || upright && row[0]>1) continue;
        const at=point(i,s*.55,.008,.008);
        const mark=block(seat,m.gold,at,upright?[.00082,.005,.00073]:[.00082,.00073,.005]);
        const t=point(i+1,s*.55,.008,.008);
        mark.rotation.x=upright?Math.atan2(t[2]-at[2],t[1]-at[1]):Math.atan2(at[1]-t[1],t[2]-at[2]);
      }
    }
  }
  if(!upright) {
    // Gold insert at the seat nose, following the roll on either side.
    const i=rows.findIndex(row=>row[0]===-.144);
    surface(seat,m.gold,1,face.length,(u,v)=>{
      const [x,d,l]=face[Math.round(v*(face.length-1))];
      const p=point(i,x,d-.011,l);
      p[2]+=(u-.5)*.011;return p;
    });
  }
}

export function buckets(k:RoadKit,m:Trim) {
  for(const side of sides) {
    const seat=new THREE.Group();
    seat.position.x=side*Math.abs(specs.u9x.eye[0]);
    k.part('seats').add(seat);
    shell(k,seat,m,pan);
    shell(k,seat,m,back);
    for(const s of sides) {
      block(seat,k.black,[s*.137,.303,.121],[.04,.029,.573]);
      if(k.ride) continue;
      block(seat,k.alloy,[s*.137,.318,.115],[.027,.012,.483],.002);
      for(const z of [-.133,.373]) {
        place(seat,k.alloy,new THREE.CylinderGeometry(.009,.009,.012,6),[s*.137,.322,z]);
      }
      place(seat,k.carbon,new THREE.CylinderGeometry(.041,.041,.019,22),
        [s*.224,.439,.316]).rotation.z=Math.PI/2;
      place(seat,k.alloy,new THREE.CylinderGeometry(.015,.015,.02,12),
        [s*.226,.439,.316]).rotation.z=Math.PI/2;
    }
    const buckle=new THREE.Group();
    buckle.position.set(-side*.235,.489,.208); buckle.rotation.x=-.34;
    seat.add(buckle);
    block(buckle,k.black,[0,-.014,0],[.026,.096,.049],k.ride?0:.004);
    block(buckle,m.red,[0,.035,.005],[.022,.011,.033],k.ride?0:.003);
    // Retracted belt, B-pillar guide and lower anchor. Leave the seat free
    // for the optional posed driver and for the detached inspection view.
    const web:XYZ[]=[[.255,.304,.237],[.267,.419,.317],[.273,.78,.44],
      [.271,.898,.467],[.27,.942,.495],[.269,.929,.524],[.266,.331,.58]];
    surface(seat,k.rubber,web.length-1,5,(u,v)=>{
      const [x,y,z]=web[Math.round(u*(web.length-1))];
      const [ox,oz]=[[-.003,-.022],[.003,-.022],[.003,.022],[-.003,.022],[-.003,-.022]][Math.round(v*4)];
      return [side*x+ox,y,z+oz];
    });
    block(seat,k.black,[side*.272,.928,.497],[.023,.046,.073],k.ride?0:.008);
    block(seat,k.alloy,[side*.271,.684,.403],[.013,.033,.053],k.ride?0:.003);
    // Keep the anchors with the removable bucket. The web returns into a
    // retractor behind the outer slide, rather than ending in mid-air.
    block(seat,k.black,[side*.197,.304,.237],[.132,.026,.058]);
    block(seat,k.black,[side*.205,.305,.383],[.141,.024,.042]);
    block(seat,k.black,[side*.266,.313,.487],[.032,.052,.246]);
  }
}
