import { between, front, length, localFace, type Plan } from './space-shanghai-block';
import { grille } from './space-shanghai-jin-sui-elevations';
import { arc, divisions, grade, lobby, pi, podium, signs, type Kit } from './space-shanghai-jin-sui-kit';

// Both polygons of relation/12894549 have the same id. The Lot map keeps
// only the south polygon. Preserve the second building outline here in
// metres, returning along the north bow of the tower. The bank steps in
// at both eaves. The two outer corners have continuous curved lights.
function wing(recess: number): Plan {
  const r = 3.93-recess*.45;
  const edges: Plan = [[-15.2,15.2],[-18.77,15.63-recess*.5],[-51.37,18.49-recess]];
  for (let i=1; i<=6; i++) {
    const a = i*pi/12;
    edges.push([-51.37-r*Math.sin(a),18.49-recess-r*(1-Math.cos(a))]);
  }
  edges.push([-56.82+recess,-12.92]);
  for (let i=1; i<=6; i++) {
    const a = i*pi/12;
    edges.push([-56.82+recess+r*(1-Math.cos(a)),-12.92-r*Math.sin(a)]);
  }
  edges.push([-49.36,-17.45+recess],[-19.43,-15.21+recess*.65],[-15.2,-15.2]);
  return edges;
}

function extend(edges: Plan): Plan {
  return edges.concat(divisions.slice(1,-1).map(u => [-arc(u),u] as [number,number]));
}

function tier(k: Kit, index: number, lo: number, hi: number, setback: number) {
  const {m,box,slab} = k;
  const edges = wing(setback);
  const lintel = hi-1.12;
  for (let j=1; j<edges.length; j++) {
    const p = edges[j-1], q = edges[j], w = length(p,q), f = front(p,q);
    const count = Math.max(1,Math.round(w/(index ? 4.26 : 2.17)));
    const panes = count*(index ? 3 : 2);
    const grilleHeight = lintel-1.022;
    const u = 30*j;
    const mat = index===0 ? m.trade : m.sky;
    mat.quad(f(w/2,lo),f(w/2,lintel),f(-w/2,lintel),f(-w/2,lo),u+panes,index*2,u,index*2+2);
    if (w>2) {
      const d = index ? .484 : .449;
      for (let i=0; i<=count; i++) {
        const x = (i/count-.5)*w;
        const entrance = j===2 && !index && Math.abs(x)<4.25;
        const h = entrance ? lintel-4.69 : lintel-lo+.25;
        box(m.stone,x,lintel-h/2,.113,i && i<count ? d : d*.79,h,.59,f);
        if (i===count || !index || w<12) continue;
        if (i>=1 && i<count-1) grille(k,f,x+w/(count*2),grilleHeight,.372,.923);
        else for (const dy of [-.45,0,.45]) box(m.pearl,x+w/(count*2),grilleHeight+dy,.341,w/count-.26,.109,.167,f);
      }
    }
    box(m.steel,0,grilleHeight+.848,.272,w+.021,.115,.17,f);
    if (!index) {
      box(m.stone,0,5.17,.128,w,.558,.63,f);
      for (let i=0; i<3; i++) box(m.steel,0,lintel-.377-i*.381,.363,w+.043,.13,.168,f);
    }
    box(m.stone,0,(lintel+hi)/2,.027,w,hi-lintel,.827,f);
    box(m.dark,0,lintel+.031,.46,w+.046,.098,.209,f);
    box(m.pale,0,hi-.15,.449,w+.064,.271,.384,f);
    if (index===2 && w>5) {
      for (let i=0; i<=count; i++) {
        box(m.stone,(i/count-.5)*w,hi+.523,.049,.431,1.08,.483,f);
      }
      for (const y of [.69,.993]) box(m.steel,0,hi+y,0,w,.096,.15,f);
    }
  }
  // An exposed horizontal ledge is left at the two changes of footprint.
  slab(m.stone,extend(edges),hi-.263,hi+.026);
  if (!index) slab(m.stone,extend(edges),.048,lobby);
}

function bank(k: Kit) {
  const {box,m,mark} = k;
  const outer = wing(0);
  const [p,q] = [outer[1],outer[2]];
  const f = front(p,q);
  const [x,,z] = f(0,0);
  const n = localFace(x,z,Math.atan2(p[1]-q[1],p[0]-q[0]));
  box(m.dark,0,2.87,.058,8.57,3.33,.096,n);
  for (const u of [-3,-1,1,3]) {
    box(m.trade,u,2.87,.127,1.924,3.256,.053,n);
    for (const dx of [-.17,.17]) box(m.steel,u+dx,2.498,.23,.042,.733,.076,n);
    box(m.teal,u,2.528,.173,1.928,.142,.031,n);
  }
  for (const u of [-4.062,-2,0,2,4.062]) box(m.steel,u,2.863,.19,.102,3.43,.15,n);
  for (let i=0; i<7; i++) {
    const w = 12.57+.21*i, y=lobby-.145*i;
    box(m.stone,0,(y+.085)/2,1.37+i*.375,w,y-.085,.374,n);
  }
  box(m.stone,0,(lobby+.09)/2,.484,12.585,lobby-.09,1.409,n);
  box(m.dark,0,4.626,1.735,15.28,.311,3.61,n);
  for (let i=-3;i<=3;i++) box(m.lamp,i*1.989,4.452,1.726,.072,.053,2.985,n);
  box(m.teal,0,4.971,3.553,15.36,.965,.172,n);
  mark(m.white,n,'中国农业银行',[0,4.973,3.626],5.27,.67,.047);
  for (const s of signs) {
    box(m.steel,s*6.46,2.435,2.83,.263,4.436,.293,n);
    box(m.steel,s*5.138,3.534,.023,.244,5.263,.218,n);
    box(m.steel,s*5.138,6.23,.038,.252,.199,.252,n);
    m.steel.strut(n(s*5.138,6.271,.182),n(s*5.138,5.037,3.06),.083,6);
    for (const h of [.651,1.068]) {
      m.steel.strut(n(s*5.787,lobby+h,1.19),n(s*5.787,grade+h,3.959),.072,6);
    }
    for (let i=0;i<4;i++) {
      const z = 1.235+.847*i, y = lobby-.314*i;
      m.steel.strut(n(s*5.787,y-.18,z),n(s*5.787,y+1.074,z),.068,6);
    }
  }
  // The blade hangs at the south end of the bank wing. Its shorter
  // shop name and floor number use only the letters in the city font.
  const sign = front(outer[0],outer[1]);
  box(m.bronze,0,16.49,.531,3.14,13.21,.421,sign);
  box(m.floor,0,16.49,.759,2.921,12.883,.086,sign);
  for (let j=0;j<3;j++) mark(m.red,sign,'老山东'[j],[0,20.15-2.262*j,.795],1.79,1.832,.079);
  box(m.red,0,13.78,.814,2.18,.132,.054,sign);
  mark(m.red,sign,'6F',[0,12.75,.804],1.798,1.038,.086);
}

export function bankWing(k: Kit) {
  const {box,m,cylinder} = k;
  tier(k,0,lobby,9.65,0);
  tier(k,1,9.65,18.09,.57);
  tier(k,2,18.09,podium,2.33);
  bank(k);
  for (const s of signs) {
    box(m.pale,-35.785,podium+.524,11.06*s,19.045,1.039,3.46);
    for (let j=0; j<5; j++) {
      const x = -42.97+3.565*j;
      box(m.louver,x,podium+1.819,11.06*s,3.13,1.65,3.06);
      box(m.pale,x,podium+2.679,11.06*s,3.16,.099,3.07);
      cylinder(m.dark,x,podium+2.763,11.06*s,1.28,.077,1.28,16);
      for (const r of [.614,.9,1.176]) k.ring(m.steel,x,podium+2.811,11.06*s,r,.043,16);
      cylinder(m.steel,x,podium+2.82,11.06*s,.267,.12,.267,8);
    }
    for (let i=0; i<2; i++) {
      const z = s*(7.22+i*.466);
      m.steel.chain([[-46,podium+1.71,10.71*s],[-46,podium+1.71,z],[-46,podium+.44,z],
        [-30,podium+.44,z],[-30,podium+1.96,z],[-30,podium+1.96,s*5.24]],.236,8);
    }
  }
  box(m.stone,-29.67,podium+1.269,0,8.4,2.489,10.6);
  box(m.pale,-29.67,podium+2.546,0,8.76,.221,10.95);
  for (const s of signs) box(m.louver,-29.67,podium+1.266,s*5.323,6.962,1.73,.14);
  const ridge = between([-48,0],[-37,0],.5);
  for (const s of signs) {
    // Mirror the winding as well as the slope so each sheet faces the sky.
    const low = s*3.43, a = ridge[0]+s*5.5, b = ridge[0]-s*5.5;
    m.sky.quad([a,podium+.12,low],[a,podium+1.39,0],[b,podium+1.39,0],[b,podium+.12,low],0,0,7,2);
    m.sky.triangle([a,podium+.12,-low],[a,podium+1.39,0],[a,podium+.12,low]);
    box(m.stone,a,podium+.099,0,.214,.212,6.923);
    for (let i=0;i<=7;i++) {
      const x = -48+11*i/7;
      m.steel.strut([x,podium+.11,low],[x,podium+1.404,0],.105);
    }
    box(m.stone,ridge[0],podium+.115,low,11.24,.269,.31);
  }
  box(m.steel,ridge[0],podium+1.435,0,11.22,.12,.203);
}
