import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { campusGrade, type CampusBuilding } from './space-shanghai-huabin-campus-plan';
import { huabinProjection } from './space-shanghai-huabin-homes-windows';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Palette = Record<'ivory'|'silver'|'blue'|'pane'|'coral'|'shade'|'grey'|'roof'|'buff'|'brick', Members>;

// The classroom blocks cover most of this wall. The band visible from
// the yard is a dark row of windows behind pale projecting rails.
export function yuannanCourt(m: Palette, f: Face, b: CampusBuilding, seed: number, [l,r]: [number,number]) {
  const pitch = (b.height-.61)/b.floors, mid = (l+r)/2, bay = (r-l)/4;
  sheet(m.brick,f,-.076,b.height,-b.d/2,b.d/2,.027,0,0,b.d,b.height);
  for (let i=0;i<=4;i++) {
    const x = l+bay*i;
    if (i===0 || i===4) box(f,m.buff,x,b.height/2,.138,.377,b.height,.318);
    else {
      const foot = i===2 ? 2.79 : -.068;
      box(f,m.ivory,x,(b.height+foot)/2,.093,.134,b.height-foot,.213);
      for (let k=1;k<b.floors;k++) {
        const y = k*pitch;
        box(f,m.silver,x,y+.584,.343,.071,1.023,.071);
        box(f,m.silver,x,y+1.057,.267,.069,.063,.238);
      }
    }
    if (i===4) break;
    for (let k=0;k<b.floors;k++) {
      if (k===0 && (i===1 || i===2)) continue;
      const y = k*pitch, id = seed+i*3;
      sheet(m.pane,f,y+.528,y+pitch-.537,x+.097,x+bay-.097,.091,id,k,id+3,k+1);
    }
  }
  for (let k=1;k<=b.floors;k++) {
    const y = k*pitch;
    box(f,m.ivory,mid,y,.166,r-l,.324,.397);
    if (k===b.floors) break;
    for (const a of [.517,.773,1.057]) box(f,m.silver,mid,y+a,.343,r-l,.044,.058);
  }
  // Only the exterior of the lower vestibule is represented.
  const half = bay-.094;
  sheet(m.pane,f,-.062,2.791,mid-half,mid+half,.115,seed+14,0,seed+20,1);
  for (const i of [-2,-1,0,1,2]) box(f,m.shade,mid+i*half/2,1.37,.163,.089,2.868,.139);
  for (const s of [-1,1]) {
    const x = s*.147+mid;
    for (const y of [.847,1.284]) box(f,m.silver,x,y,.169,.044,.038,.131);
    box(f,m.silver,x,1.065,.225,.038,.479,.044);
  }
  box(f,m.grey,mid,campusGrade.yard-.02,.217,2*half,.057,.476);
  box(f,m.shade,mid,2.258,.156,2*half,.113,.147);
  box(f,m.buff,mid,2.866,.497,2*bay+.54,.218,1.036);
}

// Both teaching wings in the Baise Road yard show a solid red return
// to the field and a narrow set of openings near the rear corner.
export function yuannanClass(m: Palette, f: Face, span: number, b: CampusBuilding, edge: number, seed: number) {
  const { height, floors } = b, step = (height-.61)/floors, half = span/2;
  const top = (floors-1)*step;
  const band = (mat: Members, l: number, r: number, lo: number, hi: number, out: number) =>
    huabinProjection(f,mat,mat,m.grey,l,r,lo,hi,out);
  if (edge===1) {
    const a = half-.368*span, cut = floors===5 ? -half : a;
    band(m.buff,cut,half,top+.36,height,.074);
    band(m.buff,a,a+.53,-.06,top+.39,.142);
    band(m.buff,half-.284,half,-.06,height,.185);
    for (let k=0;k<floors;k++) {
      const y = k*step;
      const w = k===floors-1 ? 1.34 : 2.24;
      sheet(m.pane,f,y+.696,y+(k===floors-1 ? 1.987 : 2.864),half-.477-w,half-.477,.132,
        seed,k,seed+2,k+1);
      band(m.ivory,-half-.14,half+.112,y+.496,y+.682,.244);
    }
    if (cut>-half) band(m.brick,-half,cut,height-.546,height,.173);
    return;
  }
  const bays = 8, x0 = -half+.169, w = -2*x0/bays;
  // The taller wing has a buff top floor. On the lower block, the
  // right-hand three bays keep their red parapet over the openings.
  const cut = floors===5 ? half : x0+5*w;
  band(m.buff,-half,cut,height-.679,height,.186);
  if (cut<half) band(m.brick,cut,half,height-.679,height,.19);
  for (let j=0;j<=bays;j++) {
    const x = x0+j*w, mixed = j%3===2 || j===bays;
    if (!mixed) band(m.buff,x-.284,x+.284,-.059,height,.389);
    else if (floors===5) band(m.buff,x-.328,x+.328,top+.46,height,.392);
    if (j===bays) break;
    const left = x+.364, right = x+w-.364;
    for (let k=0;k<floors;k++) {
      const y = k*step, id = seed+j*4;
      sheet(m.pane,f,y+.734,y+step-.328,left,right,.108,id,k,id+3,k+1);
      band(m.ivory,left-.121,right+.121,y+.551,y+.734,.367);
      sheet(m.silver,f,y+1.108,y+1.155,left,right,.127);
    }
  }
}

// The two main elevations in the school's 2023 view from the south-east.
// Keep the broad masonry fields under the glazing in the distance tier.
export function campusClasses(m: Palette, f: Face, span: number, b: CampusBuilding, edge: number, seed: number) {
  const { height, floors } = b;
  const pitch = (height-.61)/floors;
  const left = -span/2, right = span/2;
  const pane = (l: number, r: number, k: number, count: number, id: number, sill=.896, drop=.531, out=.168) =>
    sheet(m.pane,f,k*pitch+sill,(k+1)*pitch-drop,l,r,out,seed+id*8,k,seed+id*8+count,k+1);
  const band = (mat: Members, l: number, r: number, low: number, high: number, d: number) =>
    huabinProjection(f,mat,mat,m.grey,l,r,low,high,d);
  const porch = (l: number, r: number) => {
    const y = pitch-.116;
    for (let i=0;i<=6;i++) {
      const p = l+(r-l)*i/6;
      m.silver.strut(f(p,y,.091),f(p,y-.19,2.43),.069);
    }
    for (const mat of [m.roof,m.shade]) {
      const a = mat===m.roof ? l : r, b = l+r-a, h = mat===m.roof ? y : y-.056;
      mat.quad(f(a,h-.185,2.401),f(b,h-.185,2.401),f(b,h,.05),f(a,h,.05));
    }
    sheet(m.silver,f,y-.26,y-.141,l,r,2.431);
  };
  if (b.form==='stair') {
    if (edge===1) return;
    const n = edge===3 ? 2 : 1;
    for (let j=0;j<n;j++) {
      const x = edge===3 ? 6.7-j*9.668 : 0;
      for (let k=0;k<floors;k++) {
        pane(x-1.739,x+1.739,k,3,j,.167,.187);
        const y = pitch*(k+1);
        band(m.ivory,x-1.784,x+1.784,y-.203,y+.189,.256);
      }
      band(m.ivory,x-1.871,x-1.704,0,height,.215);
      band(m.ivory,x+1.704,x+1.871,0,height,.215);
    }
    return;
  }
  if (b.form==='tower' && edge===1) {
    // The glass corner stops one storey below the red end wall.
    const a = left+1.16, z = left+9.63, start = left+14.57, stop = right-8.31;
    sheet(m.blue,f,.081,height,z,start,.054);
    for (let k=0;k<floors;k++) {
      const y = pitch*k;
      if (k<floors-1) {
        pane(a,z,k,7,0,k===0?.546:.258,.247,.352);
        band(m.ivory,a-.054,z+.039,y+.074,y+.267,.54);
      }
      pane(z+.31,start-.61,k,3,1);
      sheet(m.coral,f,y+.156,y+.917,z+.277,start-.62,.177);
    }
    // Three wider teaching bays have pale blue piers, with pairs of
    // shorter windows through the middle stair strip.
    const width = (stop-start)/3, belt = pitch*(floors-2);
    sheet(m.ivory,f,.048,height,start,right,.083);
    for (let j=0;j<=3;j++) {
      const u = start+width*j;
      sheet(m.blue,f,.087,belt,u-1.081,u+1.081,.119);
      band(m.ivory,u-.531,u+.531,-.066,belt+.32,.372);
      if (j===3) break;
      const l = u+1.076, r = u+width-1.076;
      for (let k=0;k<floors-2;k++) {
        const y = k*pitch;
        if (j===1 && k>0) {
          pane(l,l+1.92,k,2,3,.968,.776);
          pane(r-1.92,r,k,2,4,.968,.776);
        } else pane(l,r,k,6,2+j*2,.946,.699);
        sheet(m.coral,f,y+.113,y+.967,l,r,.183);
        sheet(m.silver,f,y+.967,y+1.054,l,r,.201);
      }
    }
    for (let k=0;k<floors-2;k++) for (let j=0;j<3;j++) {
      const l = stop+1.092+j*2.29;
      pane(l,l+1.67,k,2,7+j,1.192,.842);
      sheet(m.coral,f,k*pitch+.211,k*pitch+1.159,l,l+1.67,.173);
    }
    // Continuous frame over the two upper floors.
    band(m.ivory,start-.589,right+.013,belt-.637,belt+.255,.635);
    band(m.ivory,start-.589,right+.013,height-.873,height+.616,.635);
    const upper = (right-start-.43)/12;
    for (let j=0;j<=12;j++) {
      const x = start+j*upper;
      band(m.ivory,x-.167,x+.167,belt+.254,height-.869,.598);
      if (j===12) break;
      pane(x+.165,x+upper-.165,floors-2,2,10+j,.274,.982);
      pane(x+.165,x+upper-.165,floors-1,2,10+j,1.23,.319);
      sheet(m.coral,f,belt+pitch-.984,belt+pitch+1.233,x+.16,x+upper-.16,.206);
    }
    porch(start+2*width+.12,right-1.328);
    return;
  }
  if (b.form==='north' && edge===2) {
    // The centrally recessed red facade is divided into five bays.
    // Exposed horizontal rails continue over the pale jambs.
    const l = left+4.254, r = right-14.094, w = (r-l)/5;
    const cap = (floors-1)*pitch;
    sheet(m.coral,f,.036,cap,l,r,.052);
    for (let i=0;i<=5;i++) {
      const x = l+i*w;
      band(m.ivory,x-.291,x+.291,-.061,height+.344,.486);
      if (i===5) break;
      for (let k=0;k<floors;k++) pane(x+.629,x+w-.629,k,4,i,.697,.602);
    }
    for (let k=0;k<floors;k++) {
      const y = k*pitch;
      pane(left+1.088,l-.794,k,2,6);
      for (let j=0;j<3;j++) pane(r+1.11+j*4.149,r+4.251+j*4.149,k,3,j+7);
      if (k===0) continue;
      band(m.silver,l-.359,r+.36,y-.164,y+.096,.714);
      for (let j=1;j<=3;j++) sheet(m.silver,f,y+j*.214,y+j*.214+.073,l-.34,r+.34,.689);
      band(m.coral,right-6.074,right-3.115,y-.533,y+.18,.968);
    }
    porch(l+w*2,r+.531);
    return;
  }
  // The wing beside the entrance has a solid vermilion end.
  if (b.form==='wing' && edge===2 && b.d>21) {
    for (const side of [-1,1]) {
      const x = side*(right-.531);
      band(m.ivory,x-.159,x+.159,-.066,height+.154,.204);
    }
  }
}
