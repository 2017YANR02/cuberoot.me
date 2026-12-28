import { type Face, type Plan, type Point } from './space-shanghai-block';
import { at, opening, pair, series, type GlenKit, type Mat } from './space-bund-glen-kit';

export type Light = {
  x: number; y: number; w: number; h: number;
  arch?: number; fanWidth?: number; cols?: number; rows?: number; pane?: number; depth?: number;
  roomGlass?: boolean;
  dressing?: 'lintel'|'frieze'|'service'|'fan'|'plain'|'bow';
};

const aperture = ({x,y,w,h,arch=0}:Light, inset=0) =>
  opening(x,y+inset,w-2*inset,h-2*inset,arch ? arch-inset : 0);

// The steel windows have continuous vertical glazing bars, including through
// their semicircular heads. Trim the individual bars to the actual arch.
export function leadwork(k: GlenKit, f: Face, x: number, bottom: number, w: number, h: number, r: number,
  cols: number, rows: number, d: number, t: number, m: Mat) {
  const {rect}=k;
  const spring=h-r;
  for(let i=1;i<cols;i++) {
    const u=i/cols-.5;
    const high=spring+r*Math.sqrt(1-4*u*u);
    if (Math.abs(u)<.01 && h>1.78 && w>.93) k.panel(f,x,bottom+high*.5,t*1.46,high,d+.019,.032,m);
    else rect(f,x+u*w,bottom+high*.5,t,high,d,m);
  }
  for(let i=1;i<rows;i++) {
    const y=i/rows*h;
    const half=y<=spring ? .5 : .5*Math.sqrt(1-((y-spring)/r)**2);
    if(i===rows-2 && h>1.78 && w>.93) k.panel(f,x,bottom+y,2*half*w,t*1.56,d+.029,.04,m);
    else rect(f,x,bottom+y,2*half*w,t,d+.004,m);
  }
}

function fenestration(k: GlenKit, f: Face, win: Light) {
  const {x,y,w,h,arch=0,dressing,depth=.195}=win;
  const {stone,granite,dressed,shade,joint,iron,glass,rect,panel,fill,surround}=k;
  const service=dressing==='service', bow=dressing==='bow', fan=dressing==='fan';
  const a=w<.78 ? .025 : bow ? .035 : .053;
  const b=service ? a : a*1.5, c=b+.041;
  const loop=aperture(win), rebate=aperture(win,a), outer=aperture(win,b), inner=aperture(win,c);
  surround(f,loop,0,rebate,-.04,fan ? granite : dressed);
  surround(f,rebate,-.04,outer,-depth,service ? shade : y<4 ? granite : stone);
  if(service || bow) surround(f,outer,-depth,inner,-depth,iron);
  const [px,,pz]=f(x,0);
  const hash=Math.abs(Math.sin(px*3.73+pz*2.8+y*5.42)*152.82)%1;
  const tint=win.pane ?? (fan ? 2 : hash<.136 ? 3 : hash<.427 ? 1 : hash<.91 ? 0 : 2);
  if (arch) {
    // The lower rectangular pane retains unit coordinates for the shared
    // window shader. Its upper edge coincides with the spring of the arch.
    rect(f,x,(y+c+y+h-arch)/2,w-2*c,h-arch-c,-depth,glass[tint]);
    fill(f,inner.slice(2),-depth,glass[tint]);
  } else if (!win.roomGlass) fill(f,inner,-depth,glass[tint]);
  const cols=win.cols ?? (fan ? 6 : w<.81 ? 2 : 4);
  const rows=win.rows ?? (fan ? 6 : h<1.75 ? 4 : 6);
  leadwork(k,f,x,y+c,w-2*c,h-2*c,arch ? arch-c : 0,cols,rows,-depth+.016,service ? .034 : .027,iron);
  if(!service && !bow) {
    surround(f,outer,-depth,outer,-depth+.026,iron);
    surround(f,outer,-depth+.026,inner,-depth+.024,iron);
    surround(f,inner,-depth+.024,inner,-depth,iron);
  }
  // A sloped stone sill casts a shadow on the ventilation grille below.
  if (!bow && !service) panel(f,x,y-.055,w+.134,.103,.082,.141,y<4 ? granite : dressed);
  else if (service) panel(f,x,y-.018,w+.117,.069,.073,.118,shade);
  else rect(f,x,y+.022,w,.043,.018,shade);
  if (dressing==='lintel') {
    panel(f,x,y+h+.295,w+.58,.144,.163,.2,dressed);
    panel(f,x,y+h+.207,w+.44,.059,.112,.124,shade);
    k.raised(f,[[x-.073,y+h-.044],[x+.073,y+h-.044],[x+.126,y+h+.366],[x-.126,y+h+.366]],-.02,.192,dressed);
    for(const s of pair) panel(f,x+s*(w*.5+.084),y+h*.5+.085,.134,h+.185,.072,.105,dressed);
    panel(f,x,y-.208,w-.055,.174,.035,.053,dressed);
  }
  if(dressing==='frieze') {
    panel(f,x,y+h*.69,w+.41,.205,.145,.369,dressed);
    panel(f,x,y+h*.69+.108,w+.49,.061,.16,.225,k.bead);
  }
  if (y>11 && y<20 && !service && !bow) {
    rect(f,x,y-.325,.31,.108,.012,joint);
    for (const s of pair) rect(f,x,y-.325+s*.021,.31,.012,.017,shade);
  }
}

export function pierced(k: GlenKit, f: Face, l: number, r: number, low: number, high: number, m: Mat, lights: Light[],
  entrance?: [x: number,w: number,h: number]) {
  const border: Plan=[[l,low]];
  if (entrance) {
    const [x,w,h]=entrance;
    border.push([x-w/2,low],[x-w/2,h],[x+w/2,h],[x+w/2,low]);
  }
  border.push([r,low],[r,high],[l,high]);
  k.fill(f,border,0,m,lights.map(light=>aperture(light)));
  for(const light of lights) fenestration(k,f,light);
}

// Projecting wedges, each with its own bevel. The chord of the inner arch
// exactly follows the 16-segment fanlight. Stone between the rays is recessed.
function voussoirs(k: GlenKit, f: Face, opening: Light) {
  const {x,w,y,h,arch=0,fanWidth=.58}=opening;
  const {granite,bead,shade,surround,fill,panel,raised}=k;
  const centre=at(f,x), spring=y+h-arch;
  const point=(angle:number,outer:boolean):Point => {
    const c=Math.cos(angle), s=Math.sin(angle);
    if (outer) {
      const t=Math.min((w/2+fanWidth)/Math.abs(c),(4.76-spring)/s);
      return [c*t,spring+s*t];
    }
    return [c*w/2,spring+s*arch];
  };
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/8,b=(i+1)*Math.PI/8,mid=(a+b)/2;
    const edge:Plan=[point(a,false),point(a,true)];
    const corner=Math.atan2(4.76-spring,w/2+fanWidth);
    for(const t of [corner,Math.PI-corner]) if(t>a && t<b)edge.push(point(t,true));
    edge.push(point(b,true),point(b,false),point(mid,false));
    const inset=edge.map(([u,v]):Point=>[u*.979+Math.cos(mid)*.031,v*.976+(spring+Math.sin(mid)*1.24)*.024]);
    const out=.093+(i%3)*.009;
    surround(centre,edge,0,inset,out,shade);
    fill(centre,inset,out,granite);
  }
  raised(centre,[[-.156,4.06],[.156,4.06],[.356,4.805],[-.356,4.805]],.065,.246,granite);
  raised(centre,[[-.083,4.19],[.083,4.19],[.211,4.729],[-.211,4.729]],.225,.289,bead);
  panel(centre,0,4.796,.794,.096,.298,.266,k.dressed);
  for (const side of pair) panel(centre,side*.206,4.645,.054,.235,.288,.104,k.dressed);
  for(let i=0;i<4;i++) k.roundel(centre,(i-1.5)*.372,4.992,.104,.327,bead,10);
}

export function sconce(k:GlenKit,f:Face,x:number) {
  k.panel(f,x,2.976,.176,.47,.191,.163,k.metal);
  k.panel(f,x,2.976,.139,.422,.219,.079,k.lamp);
}

// Real shadow joints continue up to the reveals, leaving the stone fan clear.
export function rustication(k: GlenKit, f: Face, l: number, r: number, lamps: Light[],
  entry?: [x:number,w:number,h:number], smoothCentre=false, sconces: number[]=[]) {
  const {granite,shade,surround,rect}=k;
  // One light footprint crosses the bevelled joints of several real stones.
  for(const x of sconces) sconce(k,f,x);
  function courses(low:number, high:number, n:number, strength:number) {
    const pitch=(high-low)/n;
    for(let i=0;i<n;i++) {
      const y=low+pitch*(i+.5), h=pitch-.026;
      const gaps: Point[]=lamps.flatMap(({x,y:b,w,h:wh,arch,fanWidth=.58})=>{
        if (y+h/2<=b || y-h/2>=b+wh+(arch ? .8 : 0)) return [];
        const half = w/2+(arch && y>=b+wh-arch ? fanWidth+.002 : .014);
        return [[x-half,x+half] as Point];
      });
      if(entry && y<entry[2]+.18) gaps.push([entry[0]-entry[1]*.5,entry[0]+entry[1]*.5]);
      if(smoothCentre && y>6) gaps.push([-4.713,4.713]);
      gaps.sort(([a],[b])=>a-b);
      let a=l;
      for (const [end,c] of [...gaps,[r,r]]) {
        const cuts:number[]=[];
        const start=a+1.418+((i+1)%2)*.817;
        for(let j=start;j<end-.552;j+=2.142) cuts.push(j);
        for(const b of [...cuts,end]) {
          if(b-a<.105)continue;
          const w=b-a, u=(a+b)/2;
          const value=Math.sin(u*3.2+i*.79);
          const surface=value<-.918?k.patina:value>.942?k.dressed:granite;
          const z=strength*(.952+.036*value);
          const outline=opening(u,y-h/2,w,h), top=opening(u,y-h/2+.021,w-.04,h-.042);
          surround(f,outline,-.002,top,z,shade);
          const lamp=y<5 ? sconces.find(x=>x>a-.52 && x<b+.52) : undefined;
          if (lamp!==undefined) k.lampWall(f,u,y,w-.04,h-.042,[lamp,2.976],surface,z,1.54);
          else rect(f,u,y,w-.04,h-.042,z,surface);
          a=b;
        }
        a=Math.max(c,a);
      }
    }
  }
  courses(.98,3.23,5,.098);
  courses(3.23,4.76,3,.083);
  courses(6.07,9.16,6,.047);
  for(const lamp of lamps) if(lamp.dressing==='fan') voussoirs(k,f,lamp);
}

export function wallLights(k:GlenKit, f:Face, xs:number[], y:number, d=.25) {
  for(const x of xs) {
    k.panel(f,x,y+.02,.114,.126,d,.127,k.iron);
    const p=f(x,y+.064,d-.049), q=f(x,y+.216,d+.033);
    k.g.beam(p,q,.149,k.metal,.127);
    k.g.beam(f(x,y+.209,d+.03),f(x,y+.235,d+.043),.118,k.lamp,.101);
  }
}

export function stoneRail(k: GlenKit,f:Face,x:number,y:number,count:number,z:number,pitch=.726) {
  const width=pitch*count;
  const panel=y<20 ? k.panel : k.solid;
  // The stone crosses are pierced on the roof terrace and backed by
  // recessed spandrels in the shallow relief on the lower floors.
  if (y<20) k.rect(f,x,y,width,.663,z-.153,k.shade);
  panel(f,x,y+.397,width+.163,.098,z+.037,.211,k.bead);
  panel(f,x,y-.362,width+.113,.081,z+.029,.171,k.dressed);
  for(let i=0;i<=count;i++) panel(f,x+(i-count/2)*pitch,y,.078,.69,z,.125,k.dressed);
  for(const xc of series(count+1,-width/2,width/2).slice(0,-1)) {
    const c=x+xc+pitch/2;
    for(const s of pair) {
      const a=f(c-pitch*.47,y-.338*s,z-.042), b=f(c+pitch*.47,y+.338*s,z-.042);
      k.g.beam(a,b,.11,k.bead,.077);
    }
    k.raised(f,[[c-.16,y],[c,y-.16],[c+.16,y],[c,y+.16]],z-.078,z+.034,k.dressed);
    const rear=z-.078;
    if(y>=20) k.quad(k.dressed,f(c-.16,y,rear),f(c,y+.16,rear),f(c+.16,y,rear),f(c,y-.16,rear));
  }
}
