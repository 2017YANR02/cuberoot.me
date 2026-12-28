import { ShapeUtils, Vector2 } from 'three';
import { frame, type YuKit, type P, type V } from './space-shanghai-yu-kit';
import { tree, rock, shrub, flora } from './space-shanghai-yu-flora';

const ponds = ['relation/7100424','way/62072388','way/428179904','way/428179908',
  'way/428179915','way/428179919','way/428179927'];
const plaza:P[] = [[-1151,2631.7],[-1044.6,2629.5],[-1031.4,2691.1],[-1025.2,2725.6],
  [-1016.8,2772.1],[-1008.9,2813.1],[-1031,2817.2],[-1044.9,2819.7],[-1051.1,2794.5],
  [-1076.9,2800],[-1105,2806],[-1155,2814],[-1177,2762],[-1179.9,2716.3],
  [-1154.4,2690],[-1149.3,2658.6]];
const loop=(p:P[],visit:(a:P,b:P,i:number)=>void)=>p.forEach((a,i)=>visit(a,p[(i+1)%p.length],i));
const gap=(a:P,b:P)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const turn=(a:P,b:P)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
function toSegment(x:number,z:number,[a,b]:P,[c,d]:P) {
  const u=c-a,v=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v || 1)));
  return Math.hypot(x-a-t*u,z-b-t*v);
}
function walkClearance(k:YuKit) {
  const lines=k.roads.filter(r=>r.points.some(([x,z])=>x>-1179 && x<-1007 && z>2628 && z<2827));
  return (x:number,z:number,r:number)=>lines.every(road=>road.points.every((a,i,path)=>
    !i || toSegment(x,z,path[i-1],a)>road.width/2+r));
}

function soil(k:YuKit) {
  const clear=walkClearance(k);
  // Cut through the forecourt, including the island in the eastern water
  // gallery. Leave all seven original ponds to the shared reflection pass.
  const outlines=ponds.map(id=>{
    const found=k.polygons.find(p=>p.id===id);
    if (!found) throw new Error('Missing Yu Garden shore '+id);
    return found;
  });
  const plane=(p:P[])=>p.map(([x,z])=>new Vector2(x,z));
  const rim=plane(plaza), holes=outlines.map(p=>plane(p.points.slice(0,-1)));
  const triangles=ShapeUtils.triangulateShape(rim,holes);
  const points=[...rim,...holes.flat()].map(({x,y:z}):V=>[x,0,z]);
  for(const [a,b,c] of triangles) k.tri('paving',points[a],points[c],points[b]);
  loop(plaza,([x,z],[u,v])=>k.quad('granite',[x,0,z],[u,0,v],[u,-.68,v],[x,-.68,z]));
  for (const [index,{points:path,holes:islands}] of outlines.entries()) {
    for(const island of islands??[]) k.slab('moss',island,-.52,.57);
    loop(path.slice(0,-1),(a,b,i)=>{
      const l=gap(a,b),f=frame(a[0],a[1],turn(a,b));
      k.panel('granite',f,[l/2,-.26,0],[l+.05,.52,.18]);
      if(index===1 || index===6) {
        k.panel('stone',f,[l/2,.018,0],[l+.02,.087,.36]);
        if(index===1 && ((i>=15&&i<=29)||i===34)) {
          k.beam('amber',f(.015,-.046,.11),f(l-.015,-.046,.11),.027);
        }
        if (index===1 && l>.37 && i!==33 && i!==13 && i!==14) {
          const n=Math.ceil(l/1.36);
          for (let j=0;j<n;j++) {
            const x=(j+.5)*l/n;
            k.panel(j%3?'rockDark':'granite',f,[x,.162,-.12],[l/n-.013,.198,.32]);
            k.panel('moss',f,[x,.366,-.13],[l/n+.024,.243,.367]);
            const p=f(x,.423,-.15);
            if(i<10 || i>29 || j%2===0) shrub(k,p,.374,.93,31*i+j+673);
          }
          k.beam('pine',f(0,.508,-.113),f(l,.508,-.113),.285,4,.146);
        }
      } else {
        const n=Math.ceil(l/.87);
        for(let j=0;j<n;j++){
          const seed=139*index+593*i+17*j;
          const v=.5+.5*Math.sin(seed*7.515);
          const r=.24+v*.37;
          const p=f((j+.5)*l/n,-.06,.03+.085*v);
          if(!clear(p[0],p[2],.59) || toSegment(p[0],p[2],[-1134.2,2688],[-1120,2684.2])<1.19) continue;
          rock(k,p,[.38+v*.27,r,.38+v*.25],seed+73,0);
          if(v>.64 && j%3===0) shrub(k,[p[0],r*.41,p[2]],.4,.89,seed+14);
        }
      }
    });
  }
}

// The unrailed slab crossings inside the wall are quite different from
// the stone balustrades at Huxinting. Piers are set below the joints.
function stoneBridge(k:YuKit,path:P[],width:number,lit:boolean) {
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i],l=gap(a,b),f=frame(...a,turn(a,b));
    const n=Math.max(1,Math.ceil(l/2.35));
    k.panel('granite',f,[l/2,.017,0],[l+.055,.21,width]);
    for(let j=0;j<n;j++) for(let t=0;t<3;t++) {
      k.panel((t+j)%3?'stone':'marble',f,[(j+.5)*l/n,.153,(t-1)*width/3],[l/n-.009,.065,width/3-.008]);
    }
    for(const s of [-1,1]) {
      for(let j=0;j<=n;j++) k.panel('granite',f,[j*l/n,-.2,s*width*.333],[.33,.49,.31]);
      if(lit) k.panel('amber',f,[l/2,.042,s*width*.503],[l-.05,.033,.019]);
    }
  }
}

function border(k:YuKit) {
  const rim=k.outline(40036584);
  loop(rim,(a,b,i)=>{
    // The ticket gate, the waterside library and the old street return
    // have their own jambs and doors. Keep the two rear exits unobstructed.
    if(i===9 || (i>=12 && i<=17) || i===19 || i===20) return;
    if(i===10) a=[-1106.3,2719.7];
    const l=gap(a,b),h=i===10?2.68:3.04;
    k.wall(a,b,-.3,h+.3,.32);
    const f=frame(...a,turn(a,b));
    for(let j=0;j<=Math.floor(l/4);j++) {
      const x=j*l/Math.max(1,Math.floor(l/4));
      k.panel('lime',f,[x,h*.5,0],[.31,h,.419]);
      k.panel('tile',f,[x,h+.075,0],[.42,.17,.565]);
    }
    for(const s of [-1,1]) k.panel('amber',f,[l*.5,h-.145,s*.178],[l,.019,.028]);
    const count=Math.floor(l/.185);
    for(let t=0;t<count;t++) k.beam('tileEdge',f((t+.5)*l/count,h+.084,-.275),f((t+.5)*l/count,h+.084,.275),.048);
  });
  k.wall([-1054.4,2780.3],[-1053.2,2785.4],0,2.72);
  k.wall([-1053.2,2785.4],[-1049.5,2800.1],0,2.72);
}

function paving(k:YuKit) {
  for (const [index,road] of k.roads.entries()) {
    const id=road.id;
    if(!id || !((id>=428179933&&id<=428179945)||(id>=428186440&&id<=428186466)||
        [227316843,364030663,364030665,428196083,428196102,428196115,428196116,
         760475729,761403178,761403179,761403180].includes(id))) continue;
    const path=road.points.map(([x,z]):P=>[x,z]);
    if (road.bridge) {
      if ([428186447,428186454,428186456,428186463,761403179].includes(id)) {
        stoneBridge(k,path,1.61,id===428186454 || id===428186456);
      }
      continue;
    }
    const w=id===760475729?3.88:id===428179933?3.16:Math.max(1.28,Math.min(1.85,road.width));
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i],l=gap(a,b);
      if(l<.09) continue;
      const f=frame(...a,turn(a,b)),h=.016+((index*7+i)%16)*.0007;
      k.panel('stone',f,[l/2,h-.036,0],[l+.38,.072,w]);
      for(const s of [-1,1]) {
        k.panel('granite',f,[l/2,h,s*(w/2-.068)],[l,.027,.116]);
        k.panel('marble',f,[l/2,h+.004,s*(w/2-.163)],[l,.022,.048]);
      }
      const n=Math.ceil(l/.81);
      for(let j=1;j<n;j++) k.panel('paving',f,[l*j/n,h+.001,0],[.016,.009,w-.37]);
    }
  }
  // Octagonal medallions in the entry walk use the same pale and ink stone
  // as the edging. Keep them flush so the walking probe ignores the inlay.
  for (const [x,z] of [[-1125.4,2729.82],[-1115.2,2725.9],[-1107.6,2722.85],[-1109.6,2709.4],
    [-1087.6,2711.4],[-1067.7,2682.8],[-1052,2757.4],[-1030.6,2777.9],[-1105.7,2675.1]]) {
    const f=frame(x,z,-.28);
    for(const [r,mat] of [[.7,'granite'],[.605,'marble'],[.55,'granite'],[.482,'stone']] as const) {
      k.line(mat,Array.from({length:8},(_,j)=>f(r*Math.cos(j*Math.PI/4),.034,r*Math.sin(j*Math.PI/4))),.052,4,true);
    }
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4;
      const at=(r:number,t:number)=>f(Math.cos(a+t)*r,.036,Math.sin(a+t)*r);
      k.quad(j%2?'granite':'marble',at(.07,0),at(.28,.3),at(.446,0),at(.28,-.3));
    }
  }
}

export function courts(k:YuKit) {
  soil(k);
  paving(k);
  border(k);
}

function flowingCup(k:YuKit) {
  // Liushang Pavilion. Six shallow concave facets terminate in one finial.
  const f=frame(-1088.9,2714.7,-.3);
  k.post('granite',f(0,-.3,0),2.56,.45,6);
  k.post('stone',f(0,.15,0),2.44,.056,6);
  const p=(j:number,y:number,r:number)=>f(r*Math.cos(j*Math.PI/3),y,r*Math.sin(j*Math.PI/3));
  for(let i=0;i<6;i++) {
    k.post('granite',p(i,.16,2.09),.205,.27,8);
    k.post('ebony',p(i,.4,2.09),.113,2.65,10);
    for(const [h,t] of [[2.52,.092],[2.73,.18],[2.94,.126]]) k.beam('wood',p(i,h,2.09),p(i+1,h,2.09),t);
    for(let j=1;j<10;j++) {
      const v=i+Math.atan((j/10-.5)*1.1547)*3/Math.PI+.5;
      k.beam('wood',p(v,2.5,1.81/Math.cos((v-i-.5)*Math.PI/3)),p(v,2.75,1.81/Math.cos((v-i-.5)*Math.PI/3)),.045);
    }
    if(i!==1 && i!==4) {
      const a=p(i,0,2.09),b=p(i+1,0,2.09);
      k.rail(frame(0,0),[a[0],a[2]],[b[0],b[2]],.208,.98,'wood','beauty');
    }
    const pt=(t:number,s:number,dy=0):V=>{
      const a=p(i,0,3.24),b=p(i+1,0,3.24),o=f(0,0,0);
      return [o[0]+(a[0]+t*(b[0]-a[0])-o[0])*s,2.84+2.42*(1-s)**1.77+.71*(2*t-1)**4*s*s+dy,
        o[2]+(a[2]+t*(b[2]-a[2])-o[2])*s];
    };
    for(let t=0;t<=15;t++) {
      const u=t/15;
      const row=Array.from({length:8},(_,j)=>pt(u,j/7,.028));
      k.line(t===0?'tileLight':'tileEdge',row,t===0?.114:.047);
      if(t===15) break;
      for(let j=0;j<7;j++) k.quad('tile',pt(u,j/7),pt(u,(j+1)/7),pt(u+1/15,(j+1)/7),pt(u+1/15,j/7));
      k.beam('wood',pt(u,1,-.066),pt(u+1/15,1,-.066),.148);
      k.beam('gold',pt(u,1,-.134),pt(u+1/15,1,-.134),.031);
    }
  }
  k.post('tileEdge',f(0,5.19,0),.21,.3,8,.082);
  k.ball('tileLight',f(0,5.56,0),[.144,.195,.144],8,5);
  k.lantern(f(0,2.53,0),.31,.68,'silk');
}

export function grove(k:YuKit) {
  flora(k);
  flowingCup(k);
  // Huanyun rockery, stepping down from the library to the three-bend bridge.
  for(let i=0;i<22;i++) {
    const h=.78+2.18*Math.sin(i*Math.PI/22)**2+.57*Math.sin(i*4.7);
    const x=-1088+i*.71, z=2728.06+.99*Math.sin(i*2.1)-.19*i;
    rock(k,[x,-.24,z],[1.42,.74,1.57],877+i,0);
    rock(k,[x,h*.42,z],[.95,h*.61,1.19],726+i,i%4===0?2:1);
    if(i%4===2) shrub(k,[x,h*.82,z],.77,1.82,i+372);
  }
  const planting:[number,number,number,number,Parameters<typeof tree>[4]][]=[
    [-1126.2,2733.35,11.9,12.1,'camphor'],[-1114.37,2732.3,13.1,11.9,'camphor'],
    [-1109.7,2728.8,7,6.1,'maple'],[-1101,2721.74,9.7,7.6,'camphor'],
    [-1132.3,2714,8.4,7.2,'pine'],[-1137.55,2691.3,10.4,6.6,'bamboo'],
    [-1104.5,2691.2,8.5,6,'willow'],[-1106.4,2683.2,8.2,6.3,'maple'],
    [-1106.55,2672.45,9.4,7.7,'pine'],[-1098.7,2709.95,12,9,'camphor'],
    [-1093.75,2713.3,9.2,6.2,'willow'],[-1086.51,2717.5,7.7,6.35,'willow'],
    [-1087,2731.6,8,6.2,'pine'],[-1075.6,2728.4,6.9,5.3,'maple'],
    [-1085.42,2668.9,7.4,5,'maple'],[-1077.2,2665.5,9.6,7.7,'camphor'],
    [-1089,2658,5.5,4.6,'willow'],[-1068,2684.6,6.3,4.35,'bamboo'],
    [-1060.66,2680.22,7.4,5.8,'pine'],[-1041.46,2690.7,9,5.9,'camphor'],
    [-1042.8,2721.4,9.4,6.6,'maple'],[-1046.28,2733.07,8,6,'willow'],
    [-1024.8,2753.6,9.4,7.4,'camphor'],[-1028.1,2767.4,6,5.3,'maple'],
    [-1047.96,2772.73,9.4,6.8,'pine'],[-1052.3,2767.6,5.8,4,'bamboo'],
    [-1072,2761,6.7,5,'pine'],[-1065,2761.4,7.2,4.9,'willow'],
    [-1135.4,2728.9,6.4,4.2,'bamboo'],[-1120.8,2733,9.4,7.9,'camphor'],
    [-1105.55,2724.3,6.3,5.7,'pine'],[-1141.9,2672,11.9,10.6,'camphor'],
    [-1139.82,2680.8,7.5,6,'pine'],[-1100,2700.9,7.3,6.1,'pine'],
    [-1103.4,2698.2,4.9,3.6,'bamboo'],[-1102.7,2713.8,8.4,7.8,'maple'],
    [-1109.1,2714.2,8,5,'bamboo'],[-1088.3,2667.3,8.91,7.5,'pine'],
    [-1098.5,2668.6,10.41,9.1,'camphor'],[-1082,2675.6,5.9,4.7,'willow'],
    [-1093.1,2666.4,7,5.9,'maple'],[-1082.58,2665.4,5.7,4.5,'bamboo'],
    [-1070.6,2666.7,7.3,6.8,'pine'],[-1068.89,2673.8,4.9,3.8,'bamboo'],
    [-1058,2686.8,7.3,4.9,'maple'],[-1038.9,2684.6,9.4,7,'pine'],
    [-1036.23,2695.5,9,8.2,'maple'],[-1033.9,2693.7,8.8,5.9,'bamboo'],
    [-1045.47,2715.78,7.6,6,'willow'],[-1049,2718.2,9.1,7.1,'pine'],
    [-1027.8,2731.4,8.6,6.1,'camphor'],[-1021.2,2764.6,11.2,8.8,'pine'],
    [-1028.85,2769.5,7.3,5.2,'bamboo'],[-1045.56,2764.3,7.35,6.6,'maple'],
    [-1061.4,2766.7,6.2,3.8,'bamboo'],[-1058.6,2769.8,9,6.3,'camphor'],
  ];
  const clear=walkClearance(k);
  const rings=k.polygons.filter(p=>p.kind!=='green'&&p.points.some(([x,z])=>x>-1160&&x<-1010&&z>2620&&z<2810));
  const dry=(x:number,z:number)=>!rings.some(({points,holes})=>{
    const inside=(path:P[])=>path.reduce((odd,[u,v],i)=>{
      if (!i) return odd;
      const [a,b]=path[i-1];
      return (b>z)!==(v>z) && x<a+(u-a)*(z-b)/(v-b) ? !odd : odd;
    },false);
    return inside(points) && !holes?.some(inside);
  });
  for(const [i,[x,z,h,w,species]] of planting.entries()) {
    if(!dry(x,z) || !clear(x,z,.27)) continue;
    k.post('rockDark',[x,-.095,z],1.08,.138,9,1.12);
    k.post('moss',[x,.032,z],1.01,.061,9,.94);
    tree(k,[x,-.06,z],h,w,species,i+157);
    for(let j=0;j<6;j++) {
      const a=1.61*j+i*3.23;
      const u=x+Math.cos(a)*(1+j*.13),v=z+Math.sin(a)*(1+j*.13);
      if (dry(u,v) && clear(u,v,.54)) {
        shrub(k,[u,-.02,v],.39+.22*(j%4),1.29+.12*j,104*i+j+82);
        if(j%2===0) rock(k,[u,.09,v],[.5,.4,.44],1018+i+j,0);
      }
    }
  }
}
