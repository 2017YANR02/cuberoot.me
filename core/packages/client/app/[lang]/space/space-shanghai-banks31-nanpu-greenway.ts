import { nanpuLanes, nanpuNorth } from './space-shanghai-banks31-nanmatou-grade';
import { raisedNorth } from './space-shanghai-banks31-nanmatou-north';
import { type Face, type Point } from './space-shanghai-block';
import { bridgeSlice, bridgeSliceCount, shanghaiRoadElevations } from './space-shanghai-bridges';
import { shanghaiRoadWidth } from './space-shanghai-streets';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { yard } from './space-shanghai-banks31-jiangnan-kit';

// The running path and cycle path have independent curves and grades.
// Retain the city road triangles and use their exact subdivisions for the
// wearing courses, fascias and pier shoes. Both OSM ways face their own
// outer bank on the left. Neither way is an opening in the ground below.
const anchor:Point = [318,5365];
const unit = (a:Point,b:Point):Point => {
  const dx=b[0]-a[0], dz=b[1]-a[1], w=Math.hypot(dx,dz);
  if(w<.01) throw new Error('Nanpu greenway has a repeated station');
  return [dx/w,dz/w];
};

function greenway(lane:typeof nanpuLanes[number],north:boolean): ShanghaiSite {
  const {way:id,ride}=lane,key=north?lane.old:lane.trunk;
  return { key,ways:[],
    build(lots,material,_font,roads) {
      const at=roads.findIndex(r=>r.id===id), r=roads[at];
      if(!r?.bridge || r.kind!==(ride?'cycleway':'footway') || shanghaiRoadWidth(r)!==2)
        throw new Error('Nanpu greenway alignment changed '+id);
      const grade=shanghaiRoadElevations(roads)[at];
      const k=yard(key,anchor,lots,material);
      const {box,paint}=k;
      const track=paint('aggregate',ride?0x303a41:0x9d4336,.025,.91,.084);
      const granite=paint('sill',0xc6bfb3,.05,.79,0);
      const enamel=paint('edge',0xe2dccc,.09,.54,.147);
      const iron=paint('support',0x42494c,.34,.55,0);
      const cap=paint('rail',0x814934,.11,.61,.119);
      const light=paint('downlight',0xffdfac,.03,.4,1.37);
      const pts=r.points;
      const tangents=pts.slice(1).map((b,i)=>unit(pts[i],b));
      let pierDistance=0, along=0;
      for(let i=0;i<tangents.length;i++) {
        const [dx,dz]=tangents[i], a=pts[i], b=pts[i+1];
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        // Each seam bisects the turn, including the tight bend at the lawn.
        const seam=([x,z]:Point)=> (x*dz-z*dx)/(1+dx*x+dz*z);
        const head=seam(tangents[i-1]??tangents[i]);
        const tail=seam(tangents[i+1]??tangents[i]);
        const steps=bridgeSliceCount(length);
        for(let j=0;j<steps;j++) {
          const {ax,az,ay,by,depth,named}=bridgeSlice(r,a,b,grade[i],grade[i+1],j,steps);
          if(named) throw new Error('Unexpected road deck on '+id);
          const len=length/steps, x=ax-anchor[0], z=az-anchor[1];
          if(nanpuNorth(lane,i)!==north) {
            if(depth) pierDistance=(pierDistance+len)%32;
            along+=len;
            continue;
          }
          const face:Face=(u,y,v=0)=>{
            const t=u/len, offset=(j===0?head*(1-t):0)+(j+1===steps?tail*t:0);
            const d=u+v*offset;
            return [x+dx*d-dz*v,ay+.65+(by-ay)*t+y,z+dz*d+dx*v];
          };
          const strip=(m:typeof track,l:number,h:number,y:number)=>
            m.quad(face(0,y,l),face(0,y,h),face(len,y,h),face(len,y,l));
          // Adjacent mitred sections share an exact end profile. Only cap
          // the two ends of a continuous rail, never the internal seams.
          const rail=(m:typeof track,y:number,v:number,h:number,d:number)=>{
            const n=v-d/2,s=v+d/2,l=y-h/2,t=y+h/2;
            const a=face(0,l,n),b=face(0,t,n),c=face(len,t,n),e=face(len,l,n);
            const f=face(0,l,s),g=face(0,t,s),p=face(len,t,s),q=face(len,l,s);
            m.quad(a,b,c,e);
            m.quad(q,p,g,f);
            m.quad(b,g,p,c);
            m.quad(f,a,e,q);
            if(!i && !j)m.quad(f,g,b,a);
            if(i+1===tangents.length && j+1===steps)m.quad(e,c,p,q);
          };
          strip(track,-.966,.966,.024);
          for(const side of [-1,1]) {
            strip(enamel,side*.813-.033,side*.813+.033,.036);
            rail(granite,.056,side*.969,.162,.178);
            rail(iron,-.183,side*.998,.124,.118);
            rail(iron,.413,side*.951,.048,.061);
            rail(cap,1.126,side*.968,.072,.112);
            if(depth) {
              box(granite,len/2,-.432,side*1.013,len,.319,.091,face);
              box(iron,len/2,.102-depth,side*1.012,len,.143,.064,face);
            }
            // The city already owns a stub at the beginning of each slice.
            const bays=Math.ceil(len/1.72);
            // Existing handrails stop below 2 m deck elevation. Carry the
            // intermediate bar and each post to the coping on those ramps.
            if(!depth)box(iron,len/2,.801,side*.971,len,.081,.073,face);
            for(let n=0;n<bays;n++) {
              const u=n*len/bays;
              const full=n!==0 || !depth;
              box(iron,u,full?.62:.98,side*.967,.068,full?1.005:.279,.074,face);
              if(!n) {
                box(light,.19,-.265,side*1.031,.291,.048,.053,face);
                box(light,.214,.372,side*.931,.288,.041,.082,face);
              }
            }
          }
          if(!depth) {
            // On the first metres of the ramp the stock road has no web.
            const d=Math.max(.3,Math.min(1.59,ay+1.09,by+1.09));
            box(granite,len/2,-d/2-.012,0,len,d,1.958,face);
            // A horizontal cap at the centre-line elevation would cut
            // through the sloping surface on the downhill corner. Seat it
            // inside the web, below the lowest edge of its square footprint.
            const seat=ay+.65-d+.108;
            if(seat>-.327 && Math.floor(along/12)!==Math.floor((along+len)/12))
              k.foundation(granite,x,seat,z,1.22,1.22);
          } else {
            pierDistance+=len;
            if(pierDistance>=32) {
              pierDistance%=32;
              // Align with the world-axis 2.3 m column already in the GLB.
              // Its bottom was at zero, 1 m above the base plane.
              k.foundation(granite,x,.681,z,2.311,2.311);
              box(iron,x,.694,z,2.352,.091,2.352);
              box(granite,x,ay+.59-depth,z,2.543,.275,2.541);
              if(ay>depth+1.4)box(iron,x,ay+.28-depth,z,2.342,.097,2.344);
            }
          }
          along+=len;
        }
      }
      return k.axes([0,0],[1,0]).build();
    },
  };
}

// Keep the old approaches as an independent fallback for unmatched packs.
export const nanpuGreenways=[
  ...nanpuLanes.map(lane=>greenway(lane,false)),
  ...nanpuLanes.map(lane=>greenway(lane,true)),
  ...nanpuLanes.map(raisedNorth),
];
