import { front, length, sides, type Face, type Plan } from './space-shanghai-block';
import { both, ceiling, deck, grade, hall, type TomsonCentre } from './space-shanghai-tomson-centre-kit';

// The OSM line approximates the projection with four chords. Interpolate
// the bow between its two real end points, keeping every other parcel edge.
function bow(s: TomsonCentre) {
  const a = s.footprint[1], b = s.footprint[5];
  return Array.from({length:25},(_,i):[number,number]=>{
    const u=i/24;
    return [a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])-26.55*u*(1-u)];
  });
}

function recessedWindows(s: TomsonCentre, f: Face, w: number, frontWing: boolean, rear: boolean, id: number) {
  const {m, plate, panel} = s;
  const bays = Math.round(w/(frontWing?2.88:3.173));
  const spacing = w/bays;
  const sill = [grade,5.55,9.87,13.85,deck];
  if (bays<3) {
    plate(m.tile,f,-w/2,w/2,grade,deck,0);
    return;
  }
  for (let row=0;row<4;row++) {
    const l=sill[row], h=sill[row+1], ground=row===0;
    const y0=ground ? .68 : l+.993;
    const y1=ground ? 4.172 : y0+1.722;
    plate(m.tile,f,-w/2,w/2,l,y0,0);
    plate(m.tile,f,-w/2,w/2,y1,h,0);
    for(let j=0;j<bays;j++) {
      const L=-w/2+j*spacing, R=L+spacing, x=(L+R)/2;
      const vent = !frontWing && !ground && ((row===3 && j>2 && j<bays-2) || (j===1 && row===2));
      if ((!frontWing && ((j+2*row+id)%7===2 || j===bays-1)) || (ground && !frontWing && !rear && j%4!==2)) {
        plate(m.tile,f,L,R,y0,y1,0);
        continue;
      }
      const half=ground?spacing*.413:spacing*.238, B=vent?y1-.584:y0;
      const a=x-half,b=x+half;
      plate(m.tile,f,L,a,y0,y1,0);
      plate(m.tile,f,b,R,y0,y1,0);
      if(vent)plate(m.tile,f,a,b,y0,B,0);
      plate(vent?m.zinc:m.shop,f,a,b,B,y1,-.127,id*23+j,row,ground?2:1,1);
      m.sill.quad(f(a,B,0),f(a,y1,0),f(a,y1,-.128),f(a,B,-.128));
      m.sill.quad(f(b,B,-.128),f(b,y1,-.128),f(b,y1,0),f(b,B,0));
      m.sill.quad(f(a,y1,0),f(b,y1,0),f(b,y1,-.128),f(a,y1,-.128));
      m.steel.quad(f(b,B,0),f(a,B,0),f(a,B,-.128),f(b,B,-.128));
      if(!vent) {
        const hinge=y1-(ground?.734:.437);
        plate(m.sill,f,a,b,hinge-.042,hinge,-.116);
        if(ground)plate(m.sill,f,x-.023,x+.023,B,y1,-.105);
        if(!ground && (id+j+row)%5===1){
          m.sky.quad(f(b,hinge,.098),f(b,y1,-.064),f(a,y1,-.064),f(a,hinge,.098),j,row,j+1,row+.29);
          m.shadow.strut(f(b,hinge,.101),f(a,hinge,.101),.044);
        }
      }
    }
  }
  panel(m.ink,f,0,grade+.161,.021,w,.322,.115);
  panel(m.tile,f,0,deck-.196,.066,w,.207,.252);
  panel(m.sill,f,0,deck-.061,.024,w,.077,.179);
}

function roundedClerestory(s: TomsonCentre, curve: Plan) {
  const {plate,m} = s;
  for(let i=1;i<curve.length;i++){
    const a=curve[i-1],b=curve[i],w=length(a,b);
    const f=front(a,b);
    plate(m.clear,f,-w/2,w/2,5.36,ceiling,0);
    plate(m.shop,f,-w/2,w/2,ceiling,deck,0,i,3,1,2);
    m.sill.strut(f(w/2,5.43,0),f(w/2,deck+.09,0),.054);
    for (const y of [14.84,16.11]) plate(m.tile,f,-w/2,w/2,y,y+.605,.039);
    for (const y of [7.21,9.13,11.03,13.07]) plate(m.sill,f,-w/2,w/2,y,y+.044,.027);
    if(i%6===0){
      m.sky.quad(f(w/2,11.08,.31),f(w/2,12.96,.1),f(-w/2,12.96,.1),f(-w/2,11.08,.31),i,3,i+1,3.49);
      m.sill.strut(f(-w/2,11.08,.314),f(w/2,11.08,.314),.048);
    }
    const e=deck+.069;
    m.steel.strut(f(w/2,e,.016),f(w/2,e+.826,.016),.037);
    for(const q of [.396,.826])m.steel.strut(f(-w/2,e+q,.016),f(w/2,e+q,.016),.041);
  }
}

export function tomsonPodium(s: TomsonCentre) {
  const {footprint,m,slab,box} = s;
  const curve=bow(s);
  const full=[footprint[0],...curve,...footprint.slice(6)];
  const ground:Plan=[footprint[0],footprint[1],[-14.42,-21.98],[14.42,-21.98],...footprint.slice(5)];
  slab(m.ink,ground,grade+.066,grade+.066);
  slab(m.cream,ground,hall,hall-grade-.075);
  slab(m.sill,full,deck,.234);
  slab(m.wall,full,ceiling+.209,.209);
  slab(m.steel,[...curve,[14.42,-21.98],[-14.42,-21.98]],5.533,.154);
  // The glazed drum ends above the canopy. The recessed ground-floor
  // frontage has its own return panels, door heads and two clear passages.
  sides(footprint,(a,b,i,w)=>{
    if(i>0 && i<5)return;
    recessedWindows(s,front(a,b),w,i===0||i===5,i>=7&&i<=11,i);
  });
  roundedClerestory(s,curve);
  for(const [a,b] of [[ground[1],ground[2]],[ground[3],ground[4]]]){
    const f=front(a,b),w=length(a,b);
    s.plate(m.clear,f,-w/2,w/2,hall,5.43,0);
    for(const t of [-.5,0,.5])m.brass.strut(f(w*t,hall,0),f(w*t,5.43,0),.077);
    s.plate(m.leaf,f,-w/2,w/2,hall+1.149,hall+1.201,.018);
  }
  // Outside of the side shops is closed at the limits of the central hall.
  for(const sign of both) {
    box(m.sand,sign*18.075,5.332,-7.692,.30,9.03,24.985);
    box(m.ink,sign*17.90,1.077,-7.692,.065,.446,24.988);
    box(m.wall,sign*11.82,5.352,4.2,12.42,9.107,.31);
  }
}
