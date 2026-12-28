import { front, type Face, type Plan } from './space-shanghai-block';
import { arc, light, pair, rect, series, type House, type Mat } from './space-bund-fenghua-kit';

export function grating(h: House, f: Face, x: number, sill: number, z: number, length: number, ornate = true) {
  const {box,pane,strip,m} = h;
  box(f,x,sill+.864,z,length,.069,.088,m.iron);
  box(f,x,sill+.083,z,length,.046,.066,m.iron);
  const n=Math.ceil(length/.238), pitch=length/n;
  for (const i of series(n+1)) {
    const u=x-length/2+i*pitch;
    pane(f,u,sill+.474,z+.001,.034,.756,m.iron);
    if (!ornate || i===n) continue;
    // The loops under the cap return to the lower rail through a narrow
    // collar on every other upright.
    const a=u+pitch/2;
    strip(f,arc(a,sill+.524,pitch/2,.125,4),z+.011,.027,m.iron);
    if (i%2===0) {
      strip(f,[[u,sill+.313],[a,sill+.186],[u+pitch,sill+.313]],z+.014,.026,m.iron);
      pane(f,u,sill+.53,z+.019,.061,.049,m.iron);
    }
  }
}

export function scroll(h: House, f: Face, x: number, y: number, z: number, r: number, mat: Mat, side=1) {
  const n=r>.15 ? 15 : 10;
  const path: Plan=series(n+1).map(i => {
    const a=i*10/n, scale=r*(1-i*.87/n);
    return [x+side*scale*Math.sin(a),y+scale*Math.cos(a)];
  });
  h.strip(f,path,z,.22*r,mat,.17*r);
}

export function capital(h: House, f: Face, x: number, y: number, z: number, w: number, ornate = false) {
  const {box,m}=h;
  box(f,x,y-.128,z-.015,w+.097,.254,.196,m.trim);
  box(f,x,y+.008,z+.019,w+.183,.083,.254,m.trim);
  if (!ornate) return;
  for (const s of pair) scroll(h,f,x+s*w*.307,y-.124,z+.091,.103,m.stone,s);
  for (const k of [-1,0,1]) h.pane(f,x+k*w*.108,y-.181,z+.086,.032,.124,m.stone);
}

// One contour cuts the wall and defines its reveal, the arch rolls and
// glazing. Keep the opening area unobstructed when the door is open.
export function sash(h: House, f: Face, holes: Plan[], x: number, r: number, lo: number,
  spring: number, rise: number, mat: Mat, grade = 0) {
  const {m,skin,jamb,pane,strip}=h;
  const n = grade>1 ? 16 : grade ? 10 : 6;
  const outline = light(x,r,lo,spring,rise,n);
  holes.push(outline);
  const clear = mat===m.glass;
  const back=grade>1 ? -.285 : grade ? -.217 : -.133;
  jamb(f,outline,0,back,m.shade);
  if (clear) skin(f,outline,back,mat);
  else pane(f,x,(lo+spring+rise)/2,back-.006,2*r+.01,spring+rise-lo+.013,mat);
  const z=back+.009;
  // Sash widths and transoms change between the display cases, French
  // windows on the verandahs, paired centre lights and warehouse windows.
  pane(f,x,spring-(rise ? 0 : .48),z+.012,2*r,.065,m.iron);
  const fan = (grade===2 || grade===3) && rise>.3;
  const count=grade===3 ? 1 : grade===4 ? 4 : r>.86 && grade>1 ? 3 : 2;
  for (let i=1;i<count;i++) {
    const u=2*i/count-1;
    const top=spring+(fan?0:rise*Math.sqrt(1-u*u));
    pane(f,x+u*r,(lo+top)/2,z,.057,top-lo,m.iron);
  }
  if (grade<2 || grade===4) pane(f,x,lo+(spring-lo)*.62,z+.007,2*r,.041,m.iron);
  if (grade>0) {
    for (const s of pair) pane(f,x+s*(r-.038),(lo+spring)/2,z+.018,.076,spring-lo,m.iron);
    if (rise) strip(f,arc(x,spring,r-.027,rise-.027,n),z+.016,.068,m.iron);
  }
  if (fan) {
    const inset=grade===3 ? .433 : .678;
    strip(f,arc(x,spring,r*inset,rise*inset,10),z+.021,.052,m.iron);
    for (const a of [-.84,0,.84]) {
      if (a===0 && grade===2) continue;
      const dx=r*Math.sin(a),dy=rise*Math.cos(a);
      strip(f,[[x+dx*inset,spring+dy*inset],[x+dx,spring+dy]],z+.027,.045,m.iron);
    }
  }
  if (!grade || !rise) return;
  strip(f,arc(x,spring,r+.044,rise+.044,n),.002,.087,m.fired,.036);
  const top=spring+rise;
  skin(f,[[x-.104,top],[x+.104,top],[x+.163,top+.496],[x-.163,top+.496]],.047,m.trim);
}

export function fan(h: House, f: Face, x: number, y: number, z: number, r: number, relief: Mat, shade: Mat) {
  const {skin,strip,band}=h;
  skin(f,arc(x,y,r,r,18),z,relief);
  for (const p of [.97,.69,.48]) {
    const a=r*p;
    strip(f,arc(x,y,a,a,18),z+.009,r*.053,shade,r*.038);
  }
  for (const i of series(11)) {
    const t=Math.PI*(i+.5)/11, c=Math.cos(t), s=Math.sin(t);
    skin(f,[[x+r*c*.087,y+r*s*.087],[x+r*(c*.414-s*.033),y+r*(s*.414+c*.033)],
      [x+r*(c*.414+s*.033),y+r*(s*.414-c*.033)]],z+.014,shade);
  }
  for (const i of series(5)) {
    const a=(i+.5)*Math.PI/5;
    const u=x+.814*r*Math.cos(a),v=y+.814*r*Math.sin(a);
    band(f,arc(u,v,.049*r,.049*r,8,0,2*Math.PI),arc(u,v,.089*r,.089*r,8,0,2*Math.PI),z+.026,shade);
  }
}

export function doorPair(h: House, f: Face, x: number, lo: number, z: number,
  w: number, height: number, open: boolean) {
  const {box,pane,post,m}=h;
  for (const s of pair) {
    const leaf=w/2-.031;
    const reach=open ? .165*leaf : leaf;
    const pivot=x+s*(w/2-.026), tip=pivot-s*reach;
    const a=f(pivot,0,z), b=f(tip,0,z-(open ? Math.sqrt(leaf*leaf-reach*reach):0));
    const [p,q] = s===1 ? [a,b] : [b,a];
    const frame=front([p[0],p[2]],[q[0],q[2]]);
    const y=lo+height/2;
    for (const t of pair) {
      box(frame,t*(leaf/2-.034),y,0,.071,height,.103,m.bronze);
      box(frame,0,y+t*(height/2-.059),0,leaf-.129,.109,.087,m.bronze);
      box(frame,0,lo+.202,t*.027,leaf-.117,.198,.029,m.brass);
      const u=-s*(leaf/2-.146);
      for (const a of [.81,1.51]) box(frame,u,lo+a,t*.081,.043,.042,.142,m.brass);
      post(frame,u,lo+.722,t*.149,.022,.869,m.brass);
    }
    pane(frame,0,y,0,leaf-.094,height-.157,m.glass);
    box(frame,0,lo+height-.353,-.007,leaf-.068,.032,.045,m.bronze);
  }
}

export function engravedFrame(h: House, f: Face, x: number, lo: number, hi: number, z: number, w: number, mat: Mat) {
  const contour=rect(x,w,lo,hi);
  h.strip(f,[...contour,contour[0]],z,.052,mat,.038);
}
