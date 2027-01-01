import type { block, Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import {
  huabinPaneStart, huabinProjection, huabinReturns, huabinWindowFrame, panesPerStack,
} from './space-shanghai-huabin-homes-windows';
import { yingtaiWindow, type YingtaiTower as Tower } from './space-shanghai-huabin-homes-yt-plan';
import { yingtaiPorchFront } from './space-shanghai-huabin-homes-yt-porch';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site = ReturnType<typeof block>;
export const yingtaiPavingTop = -.08;
export const yingtaiWallBase = -.473;

export function yingtaiFinishes({g,finish}: Site) {
  const paint = (name: string, color: number, metal=.044, rough=.73, light=.052) =>
    new Members(g,finish(name,color,metal,rough,light));
  return {
    clay: new Members(g,exteriorFinish(finish('Ochre brick',0xbe8971,.028,.837,.048),'brick')),
    // The ashlar finish carries the riverside monument's white uplights.
    // The residential plinth only catches the much softer entrance wash.
    stone: new Members(g,exteriorFinish(finish('Grey base',0x81736c,.032,.753,.043),'cladding')),
    paving: new Members(g,exteriorFinish(finish('Apron tiles',0x948b81,.027,.831,.044),'promenade')),
    ivory: paint('Limestone trim',0xeadac6),
    buff: paint('Stair towers',0xdbbfac),
    plum: paint('Spandrels',0x694d49,.079,.604),
    grey: paint('Roof deck',0x948c82),
    steel: paint('Bronze guards',0x58493f,.36,.362),
    silver: paint('Outdoor equipment',0xbcb8ae,.273,.447),
    louvre: new Members(g,exteriorFinish(finish('Louvres',0x665d56,.282,.472,.041),'louvre')),
    reveal: paint('Recesses',0x483d3c),
    pane: new Members(g,curtain(finish('Residential glass',0x476579,.285,.263,.001),'apartment')),
    entry: new Members(g,architecturalGlass(finish('Lobby glass',0x59666a,.231,.257,.001))),
    light: paint('Porch lamps',0xffe0b1,.06,.43,1.34),
  };
}
type Palette = ReturnType<typeof yingtaiFinishes>;
export type YingtaiOpening = {
  l:number; r:number; depth:number; spandrel?:Members;
  lights:[number,number][];
};

export function yingtaiElevation(m: Palette, b: Tower, f: Face, width: number, seed: number,
  openings?:Map<number,YingtaiOpening>) {
  const {height:h,floors:n,pitch} = b, half = width/2;
  const inner=b.form==='stepped' || b.form==='elbow';
  const level = (k: number) => k===0 ? -.351 : h-(n-k)*pitch;
  const band = (mat: Members, x: number, w: number, lo: number, hi: number,
    reach: number, back=0) => {
    // A sill over an existing pier ends in its face, without leaving a
    // full-width hidden top and bottom buried behind that pier.
    const onPier: Face=(u,y,d=0)=>f(u,y,d+back);
    huabinProjection(back ? onPier : f,mat,mat,m.stone,x-w/2,x+w/2,lo,hi,reach-back);
  };
  function punch(bay:number,l:number,r:number,depth:number,lo:number,hi:number,spandrel?:Members) {
    if (!openings || !(l<r && lo<hi) || !Number.isFinite(l+r+depth+lo+hi))
      throw new Error('Invalid opening on '+b.way);
    // Each vertical stack has a single pair of continuous jambs.
    // Its sills are cut from the same coordinates used by the glass.
    const cut=openings.get(bay);
    if (!cut) openings.set(bay,{l,r,depth,spandrel,lights:[[lo,hi]]});
    else {
      if (l!==cut.l || r!==cut.r || depth!==cut.depth || spandrel!==cut.spandrel ||
          cut.lights[cut.lights.length-1][1]>lo)
        throw new Error('Overlapping or misaligned window stack at '+b.way);
      cut.lights.push([lo,hi]);
    }
  }
  const glass = (bay: number, k: number, x: number, w: number, lo: number, hi: number,
    panes: number, d: number, supported=false, spandrel?:Members, opening=lo) => {
    const u = huabinPaneStart((seed+bay)*panesPerStack,panes), l = x-w/2, r = x+w/2;
    const flush = openings && !spandrel;
    sheet(m.pane,f,lo,hi,l,r,flush && k>=2 ? 0 : d,u,k,u+panes,k+1);
    if (openings) {
      // A solid projecting sill can occupy the rest of the opening
      // below the glass. Leave its cladding out of the backing panel.
      if (opening>lo) throw new Error('Sill clips the glazing on '+b.way);
      punch(bay,l,r,flush ? 0 : d,opening,hi,spandrel);
      if (!flush) return;
    }
    // Close all four edges at eye level. A window with a full stone
    // sill already has its underside covered all the way to the wall.
    if (k<2 && d>.2) {
      huabinReturns(m.steel,f,l,r,lo,hi,d);
      m.steel.quad(f(l,hi,d),f(r,hi,d),f(r,hi),f(l,hi));
      if (!supported) m.plum.quad(f(l,lo),f(r,lo),f(r,lo,d),f(l,lo,d));
    }
  };
  const service = (bay: number, x: number, w: number, from=0, d=yingtaiWindow.service) => {
    const frame={sand:m.stone,shade:m.reveal,zinc:m.steel};
    const recessed=openings && b.form!=='river';
    const l=x-w/2,r=x+w/2,panes=w>1.12 ? 2 : 1;
    const rear=inner ? -.342 : -.462;
    // A continuous pane behind the small openings survives the distant
    // mesh, where an individual narrow light can disappear altogether.
    if (recessed) {
      const start=Math.max(from,2),u=huabinPaneStart((seed+bay)*panesPerStack,panes);
      sheet(m.pane,f,level(start),h,l,r,rear,u,start,u+panes,n);
      huabinReturns(m.reveal,f,l,r,level(start),h,rear);
    }
    for (let k=from;k<n;k++) {
      const y=level(k+1),low=y-1.985,high=y-.617;
      if (recessed && k>=2) {
        punch(bay,l,r,0,low,high);
        m.stone.quad(f(l,low),f(r,low),f(r,low,rear),f(l,low,rear));
        m.reveal.quad(f(l,high,rear),f(r,high,rear),f(r,high),f(l,high));
      } else glass(bay,k,x,w,low,high,panes,d,true);
      if (k<4) band(m.stone,x,w+.168,low-.092,low,d+.092);
      if (k<2) huabinWindowFrame(frame,f,x-w/2,x+w/2,low,high,d,false);
    }
  };
  // In the two inner wings a recessed window ribbon runs behind the
  // raised aprons. Keep the full projecting casements at street level.
  // The aprons conceal the joints between adjacent floors in the UVs.
  const upperBays=(bay:number,cut:YingtaiOpening,panes:number)=>{
    const {l,r,depth:d,lights}=cut;
    const rear=.162, start=level(2), u=huabinPaneStart((seed+bay)*panesPerStack,panes);
    const lower=lights[lights.length-1],sill=lower[1];
    punch(bay,l,r,d,sill,h,cut.spandrel);
    sheet(m.pane,f,start,h,l,r,rear,u,2,u+panes,n);
    for (let k=2;k<=n;k++) {
      const y=level(k),a=k===2 ? sill : y-.277,b=k===n ? h : y+.611;
      sheet(k===n ? m.clay : m.plum,f,a,b,l,r,d,l,a,r,b);
      if (k>2) m.stone.quad(f(l,a,rear),f(r,a,rear),f(r,a,d),f(l,a,d));
      if (k===n) break;
      m.plum.quad(f(l,b,d),f(r,b,d),f(r,b,rear),f(l,b,rear));
      sheet(m.steel,f,y+.944,y+1.007,l,r,yingtaiWindow.rail);
    }
  };
  const bayWindow = (bay: number, x: number, w: number, balcony: boolean) => {
    if (!openings) throw new Error('Missing bay wall on '+b.way);
    const a = x-w/2, c = x+w/2, depth = b.form==='slab' ? .452 : .307;
    const pier=.288, inset=.243;
    const apron=inner ? .032 : .139;
    if (balcony) {
      for (const s of [-1,1]) band(m.clay,x+s*(w/2+.037),.094,-.354,h,depth+.009);
    }
    for (let k=0;k<n;k++) {
      if (k===2 && !balcony && inner) {
        const cut=openings.get(bay);
        if (!cut) throw new Error('Missing base casements at '+b.way);
        return upperBays(bay,cut,w>3 ? 4 : 3);
      }
      const y = level(k), top = level(k+1);
      const glassWidth = w-(balcony ? .09 : .057);
      const lintel=!balcony && k===n-1 ? .638 : .277;
      glass(bay,k,x,glassWidth,y+(balcony ? .277 : .611),top-lintel,w>3 ? 4 : 3,
        balcony ? inset : yingtaiWindow.bay,!balcony,balcony ? m.clay : m.plum,
        balcony ? y+(k<4 ? -.068 : apron) : undefined);
      if (balcony) {
        if (k<4) {
          band(m.clay,x,w+.046,y-.068,y+.276,depth+.041);
          for (let j=-2;j<=2;j++) {
            const v = x+j*w/6;
            if (k<2) m.steel.strut(f(v,y+.258,depth-.029),f(v,y+1.14,depth-.029),.036);
            else sheet(m.steel,f,y+.258,y+1.154,v-.017,v+.017,depth-.029);
          }
        } else {
          // Both lips end on the same plane as the backing panel.
          const hi = y+.306, lo = y+apron;
          sheet(m.plum,f,lo,hi,a,c,depth);
          m.plum.quad(f(a,hi,depth),f(c,hi,depth),f(c,hi,inset),f(a,hi,inset));
          m.stone.quad(f(a,lo,inset),f(c,lo,inset),f(c,lo,depth),f(a,lo,depth));
        }
        for (const v of [.59,1.133]) {
          const at=(u:number)=>f(u,y+v,depth-.019);
          if (k<2) m.steel.strut(at(a-.026),at(c+.026),.048);
          else sheet(m.steel,f,y+v-.028,y+v+.028,a,c,depth-.019);
        }
      } else if (k<2) {
        // Run the guard back into both jambs, with a full slab under
        // the window. Both ends show in a raking view along the apron.
        const {bay:rim,rail}=yingtaiWindow, mid=y+(k ? .976 : 1.103);
        band(m.stone,x,w+.024,y+.514,y+.611,rim+.048,pier-.012);
        m.steel.strut(f(a,mid,rail),f(c,mid,rail),.056);
        for (const v of [a+.009,c-.009]) m.steel.strut(f(v,mid,pier-.016),f(v,mid,rail),.046);
      } else sheet(m.steel,f,y+.944,y+1.007,a,c,yingtaiWindow.rail);
    }
  };
  const porch = () => yingtaiPorchFront((x,y,d=0)=>f(x+b.door.x,y,d),m,yingtaiPavingTop);
  const bank = (count: number, first=0, guards=true) => {
    const w = (width-.358)/count;
    for (let j=0;j<count;j++) {
      const x = w*(j+.5-count/2);
      bayWindow(first+j,x,w-.521,guards && (j===0 || j===count-1));
      band(m.clay,x-w/2+.032,.232,-.372,h,.466);
    }
    band(m.clay,half-.183,.232,-.372,h,.466);
  };
  // The staircase panels own the finish and glazing over their full
  // width. Reserve that interval when the surrounding brickwork is cut.
  const panel = (slot:number,l:number,r:number) => punch(slot,l,r,0,yingtaiWallBase,h);
  return { h,n,half,bottom:yingtaiWallBase,level,band,glass,service,bayWindow,porch,bank,panel };
}
