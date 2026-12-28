import { localFace } from './space-shanghai-block';
import { arenaKit, DEG, ellipse, level, lift, mix, radial, span, type Arena, type Curve, type Skin } from './space-shanghai-expo-arena-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

export const drum = (a:number)=>ellipse(a,57.7,44.5,2.63);
export const spring = 10.19;

// Both the skin and the removable fittings derive their positions from
// the same alternating triangle grid. Never project a lamp onto a seam.
function shellGrid({radius}:Arena,roof:boolean) {
  const n=roof?120:180, rows=roof?18:17;
  const section=(a:number,t:number):Vec3=>{
    if(roof) {
      const d=1-t*.96;
      return radial(a,(radius(a)-.34)*d,level.roof-(level.roof-level.eave)*d*d);
    }
    const r=drum(a);
    return radial(a,r+(radius(a)-r)*t,spring+(22.92-spring)*(.348*t+.652*t*t));
  };
  const pitch=360/n;
  function panels(visit:(o:Vec3,edge:Vec3[],hole:Vec3[],id:number)=>void,openingsOnly=false) {
    const solid:Vec3[]=[];
    const perforated=(id:number)=>id%29===0;
    function tile(a:Vec3,b:Vec3,c:Vec3,id:number) {
      if(openingsOnly && !perforated(id)) return;
      const o=mix(mix(a,b,.5),c,1/3), shortest=Math.min(span(a,b),span(b,c),span(c,a));
      const gap=Math.min(.044,(roof?.052:.044)/shortest);
      const edge=[mix(a,o,gap),mix(b,o,gap),mix(c,o,gap)];
      if (!perforated(id) || shortest<1.38) {
        if(!openingsOnly) visit(o,edge,solid,id);
        return;
      }
      const hole:Vec3[]=[],bore=Math.min(.48,shortest*(id%7===0?.173:.109));
      const cut=(p:Vec3)=>mix(o,p,bore/span(p,o));
      for(let i=0;i<3;i++) hole.push(cut(edge[i]),cut(mix(edge[i],edge[(i+1)%3],.5)));
      visit(o,edge,hole,id);
    }
    for(let j=0;j<rows;j++) {
      const low=(i:number)=>section((i+.5*(j%2))*pitch,j/rows);
      const high=(i:number)=>section((i+.5*((j+1)%2))*pitch,(j+1)/rows);
      for(let i=0;i<n;i++) {
        const seed=(i*97+j*73+i*j*17+11)%9973;
        if(openingsOnly && !perforated(seed) && !perforated(seed+13)) continue;
        const a=low(i),b=high(i),c=high(i+1),d=low(i+1);
        if(j%2) { tile(a,b,c,seed); tile(a,c,d,seed+13); }
        else { tile(a,b,d,seed); tile(d,b,c,seed+13); }
      }
    }
  }
  return {n,pitch,section,panels};
}

// The roof and the underside are independently skinned. At the waist they
// open out around the outdoor gallery: neither a glazed solid nor a torus.
function shell(k:Arena,roof:boolean) {
  const {m,tri,band}=k;
  const {n,pitch,section,panels}=shellGrid(k,roof);
  const mat=roof?m.pearl:m.silver;
  // The dark recessed skin is visible only in the fine joints. Constellation
  // lights and vent grilles replace individual panels with perforated ones.
  const recess=(p:Vec3,h:number):Vec3=>[p[0],p[1]+(roof?-h:h),p[2]];
  function tile(o:Vec3,edge:Vec3[],hole:Vec3[],id:number) {
    if (!hole.length) {
      tri(mat,edge[0],edge[1],edge[2]); return;
    }
    const lamp=id%5===0?(roof?m.ice:m.white):m.graphite;
    for(let i=0;i<3;i++) {
      const u=edge[i],v=edge[(i+1)%3],l=hole[2*i],r=hole[(2*i+2)%6],mid=hole[2*i+1];
      tri(mat,u,v,mid); tri(mat,u,mid,l); tri(mat,v,r,mid);
      const h=recess(o,.049);
      tri(lamp,l,mid,h); tri(lamp,mid,r,h);
    }
  }
  // Coarser, inset liners catch the reveals between panels. The offset
  // clears both the inner and outer chords without duplicating the skin.
  const backing=roof?m.trim:m.shade;
  const count=roof?9:10;
  for(let i=0;i<count;i++) {
    const at=(a:number,t:number)=>recess(section(a,t/count),roof?.185:.213);
    band(backing,a=>at(a,i),a=>at(a,i+1),roof?6:4);
  }
  panels(tile);
  if (roof) {
    for(let i=0;i<n;i++) tri(m.pearl,section(i*pitch,1),[0,level.roof,0],section((i+1)*pitch,1));
  }
}

// The pale, splayed service cores emerge through dark oval reveals in
// the underside. Outside their footprint the plaza remains open.
function serviceCores({radius}:Arena,visit:(base:Curve,top:(t:number,extra?:number)=>Vec3)=>void) {
  for(const a of [24,43,117,151,171,229,268,310,343]) {
    const inner=drum(a)+.91;
    const [x,,z]=radial(a,inner,0);
    const frame=localFace(x,z,(a-90)*DEG);
    const base=(t:number)=>frame(3.61*Math.cos(t*DEG),level.concourse,2.59*Math.sin(t*DEG)+.5);
    const top=(t:number,extra=0)=>{
      const v=frame((4.57+extra)*Math.cos(t*DEG),0,(4.1+extra)*Math.sin(t*DEG)+5.04);
      const theta=Math.atan2(v[2],v[0])/DEG,r=drum(theta);
      const w=(Math.hypot(v[0],v[2])-r)/(radius(theta)-r);
      v[1]=spring+(22.92-spring)*(.348*w+.652*w*w)+(extra?-.074:.21);
      return v;
    };
    visit(base,top);
  }
}

function pods(k:Arena) {
  const {band,m,quad}=k;
  serviceCores(k,(base,top)=>{
    band(m.graphite,t=>top(t,.42),t=>top(t,.03),15);
    for(let i=0;i<24;i++) {
      const t=i*15;
      const face=i>=3&&i<9?m.teal:m.chalk;
      quad(face,base(t),top(t),top(t+15),base(t+15));
    }
    for(const t of [45,90,135]) k.beam(m.trim,base(t),top(t),.112);
  });
}

export function arenaShell(k:Arena) {
  const {m,band,rim}=k;
  shell(k,true);
  shell(k,false);
  // Stainless drip edge, illuminated fascia and the dark recessed ceiling
  // that makes the two knife edges read separately even from river level.
  const edge=(mat:Skin,y:number,d:number,y2:number,d2:number,step=2)=>
    band(mat,t=>rim(t,y,d),t=>rim(t,y2,d2),step);
  edge(m.trim,22.92,0,23.12,.074);
  edge(m.white,23.12,.074,level.terrace,.18);
  edge(m.ice,27.07,.71,27.196,.563,3);
  edge(m.trim,27.196,.563,27.38,.35,3);
  edge(m.pearl,27.38,.35,level.eave,.34,3);
  edge(m.graphite,27.07,.71,27.06,6.29,3);
  edge(m.shade,27.06,6.29,27.93,6.69,3);
  edge(m.cream,27.93,6.69,28.48,18,3);
  pods(k);
}

// Tongji's Expo lighting interview describes differently sized daylight
// openings in both shells. The blue roof lights are the architect's scheme.
// https://women.tongji.edu.cn/info/1123/2120.htm
// https://news.sina.com.cn/expo2010/site/construction/2009-08-25/152019603954.shtml
function recessedLights(k:Arena,roof:boolean,light:Skin) {
  const {m,tri,quad}=k;
  shellGrid(k,roof).panels((o,_edge,hole,id)=>{
    // Leave the existing luminous cones, the vents around the splayed
    // cores and most dark reveals clear. The lighting pattern is estimated.
    if(id%5===0 || id%3!==0 || o[1]<12.8) return;
    const out=roof?1:-1;
    const lip=hole.map(p=>{
      const q=mix(o,p,.81);
      return lift(q,q[1]+out*.059);
    });
    const lens=lift(o,o[1]+out*.031);
    for(let i=0;i<hole.length;i++) {
      const j=(i+1)%hole.length;
      // The chamfer starts on the actual cut edge. Keep the lens in front
      // of the original recess, even on the steepest aluminium panels.
      quad(m.trim,hole[i],hole[j],lip[j],lip[i]);
      tri(light,lip[i],lip[j],lens);
    }
  },true);
}

// Thin folded profiles read against the shadow line above the gallery.
// See the night and daylight views at Wikimedia Commons, files
// Shanghai_Expo_Cultural_Center.jpg and Mercedes-Benz_Arena,_Aug_10_2023.jpg.
// Section dimensions and the divisions of the inclined glazing are inferred.
export const expoArenaShellDetails: ShanghaiSite = {
  key: 'expoArenaShellDetails',
  ways: [],
  requires: [137230485],
  build(lots,material,font) {
    const k=arenaKit(lots,material,font);
    const {g,m,band,rim,quad}=k;
    g.group.name='Mercedes-Benz Arena shell fittings';
    m.trim.name='Arena aperture collars and folded metalwork';
    // Match the existing blue edge at night. Use the outdoor light curve
    // so the daytime openings don't inherit the always-lit gallery shader.
    const roofLight=material(0x66baff,.09,.32,1.52);
    roofLight.side=m.white.side;
    roofLight.name='Arena blue roof lenses';
    m.white.name='Arena soffit downlights';
    m.cream.name='Arena gallery edge reflectors';
    recessedLights(k,true,roofLight);
    recessedLights(k,false,m.white);

    // Fold down from the existing 3-degree upper edge. Stay outside the
    // radial ceiling joints and above the two channel-letter carriers.
    const fold=(skin:Skin,y:number,d:number,h:number,inset:number)=>
      band(skin,t=>rim(t,y,d),t=>rim(t,h,inset),3);
    fold(m.trim,27.07,.71,26.982,.42);
    fold(m.cream,26.982,.42,27.052,.36);
    fold(m.trim,27.052,.36,27.07,.71);

    serviceCores(k,(base,top)=>{
      // Split each rail at the actual diagonal of the glazed quad. A
      // single straight run would cut through the twisted transition.
      for(let a=45;a<135;a+=15) {
        const b=a+15,lo=base(a),hi=top(a),end=base(b),cap=top(b);
        for(const h of [.23,.62]) {
          // Allow 6 mm for the glazing seal at the folded edges.
          const run=(t:number,drop=.006)=>{
            const p=mix(lo,hi,t),q=mix(end,cap,t),seam=mix(end,hi,t);
            // The three existing uprights straddle the edges at 45, 90
            // and 135 degrees. Stop the wedge short of their 112 mm caps.
            const start=a%45===0?mix(p,seam,.095/span(p,seam)):p;
            const stop=b%45===0?mix(q,seam,.095/span(q,seam)):q;
            return [start,seam,stop].map(v=>lift(v,v[1]-drop));
          };
          const upper=run(h+.013),nose=run(h,.109),lower=run(h-.013);
          for(let i=0;i<2;i++) {
            quad(m.trim,upper[i],upper[i+1],nose[i+1],nose[i]);
            quad(m.trim,nose[i],nose[i+1],lower[i+1],lower[i]);
          }
        }
      }
    });
    return k.complete();
  },
};
