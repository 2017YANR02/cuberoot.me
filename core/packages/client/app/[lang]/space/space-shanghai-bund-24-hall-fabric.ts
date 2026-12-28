import { entry, pi, piers, rear, seq, side, sides, wallTop, type Hall, type Mat }
  from './space-shanghai-bund-24-hall-kit';

export const frontWall = 2.94;
export const backWall = 50.18;

// Inlaid paving lies on a single walk plane. The historic blue fillets sit
// between the broader black and buff borders seen in the restored hall.
function floor(k:Hall) {
  const { m, box, plane } = k;
  const start = 2.778;
  box(0,-.132,(backWall+start)/2,side*2+.13,.163,backWall-start+.11,m.ink);
  const bands:[number,Mat][] = [[1.454,m.floor],[1.703,m.sand],[3.247,m.floor],[3.368,m.sand],
    [3.55,m.ink],[3.849,m.floor],[3.895,m.blue],[4.251,m.ink],[5.836,m.sand],[6.315,m.ink],
    [10.86,m.floor],[10.998,m.ink],[11.358,m.floor],[side,m.ink]];
  const rows = [start,3.784,5.144,7.231,8.48,entry,...piers.flatMap(d=>[d-1.756,d,d+1.756]),
    rear,43.489,47.68,49.394,backWall];
  for (let j=1;j<rows.length;j++) {
    const a=rows[j-1], b=rows[j];
    const major = j>5 && j<18 && (j-5)%3===2;
    const c=b-(major?.118:.067);
    for (const s of sides) {
      let x=0;
      for (const [t,mat] of bands) {
        const at=s*(x+t)/2;
        plane(at,0,(a+c)/2,t-x,c-a,mat,true,2.08);
        const border=t>3.35&&t<6.35 ? (major?m.floor:mat) : major ? m.ink : m.sand;
        plane(at,0,(c+b)/2,t-x,b-c,border,true,4.55);
        x=t;
      }
    }
  }
  // The two circular insets pick up the central coffer of each small hall.
  for (const d of [6.597,45.568]) {
    const ring = (r:number) => seq(48).map((i):[number,number]=>
      [r*Math.cos(i*pi/24),d+r*Math.sin(i*pi/24)]);
    k.slab(ring(1.493),-.006,.011,m.ink,[ring(1.274)]);
    k.slab(ring(1.247),-.004,.008,m.brass,[ring(1.215)]);
  }
}

function windowBay(k:Hall,s:number,d:number,w:number,split:boolean) {
  const {m}=k;
  const {box,rim}=k.station(side*s,d,s*pi/2);
  const pane = (bottom:number,top:number,divisions:number) => {
    const h=top-bottom, y=(top+bottom)/2;
    box(0,y,.084,w+.62,h+.422,.18,m.sand);
    box(0,y,.17,w+.187,h+.186,.087,m.ebony);
    box(0,y,.216,w,h,.028,m.frost);
    rim(0,y,.214,w+.085,h+.076,.091,.077,m.black);
    rim(0,y,.25,w-.115,h-.123,.021,.03,m.bronze);
    for(let i=1;i<divisions;i++) box(w*(i/divisions-.5),y,.269,.049,h-.077,.073,m.black);
    if(!split && h>3.5) box(0,top-.921,.268,w-.069,.083,.068,m.black);
    if(h>2) for (const t of sides) {
      box(t*(w/2-.191),y,.284,.027,h-.112,.043,m.bronze);
      box(0,y+t*(h/2-.221),.276,w-.127,.032,.055,m.black);
    }
  };
  pane(.99,split?4.192:5.465,4);
  if (split) pane(5.233,6.702,4);
  else pane(5.803,6.693,5);
  box(0,.956,.202,w+.52,.119,.579,m.ink);
  box(0,.889,.159,w+.308,.076,.408,m.sand);
  box(0,5.656,.217,w+.46,.12,.267,m.brass);
  box(0,6.866,.153,w+.862,.171,.362,m.alabaster);
  for(const u of sides) box(u*(w/2+.356),3.771,.061,.115,6.055,.158,m.shadow);
}

function sideWalls(k:Hall) {
  const {m,box}=k;
  for (const s of sides) {
    const x=side*s;
    box(x+s*.136,3.725,(frontWall+backWall)/2,.273,7.76,backWall-frontWall+.203,m.sand);
    for (const [y,h,w,mat] of [[.362,.762,.238,m.ink],[.777,.071,.301,m.black],
      [.826,.033,.284,m.brass],[6.966,.156,.371,m.alabaster],[7.092,.082,.418,m.brass]] as const)
      box(x-s*w*.38,y,(frontWall+backWall)/2,w,h,backWall-frontWall,mat);
    // First bays register with the returns on the original shell. The
    // north wing widens behind No. 26, so its last two lights are screens.
    const stations = s>0 ? [14.737,19.502,24.079,28.526,33.191,38.367]
      : [13.063,17.946,22.918,28.137,33.036,38.105];
    for (const d of stations) windowBay(k,s,d,d<17?1.664:d>32&&s<0?2.414:1.819,d<17);
    windowBay(k,s,4.934,1.622,true);
    if (s<0) windowBay(k,s,8.218,1.664,true);
    if (s>0) {
      const e=k.station(side,8.82,pi/2);
      e.box(0,3.764,.079,2.06,5.5,.206,m.stone);
      e.rim(0,3.764,.151,1.885,5.014,.105,.143,m.sand);
      e.rim(0,3.764,.22,1.704,4.874,.023,.088,m.brass);
    }
    for (let i=1;i<stations.length;i++) {
      const d=(stations[i]+stations[i-1])/2;
      box(x-.108*s,3.721,d,.219,7.469,.498,m.sand);
      box(x-.179*s,6.789,d,.313,.256,.719,m.shadow);
      box(x-.207*s,6.941,d,.344,.115,.819,m.brass);
    }
  }
}

function screenWall(k:Hall,s:number) {
  const {m}=k;
  const d=s<0?entry:rear;
  const e=k.station(0,d,s<0?0:pi);
  const {box,span,rim}=e;
  const opening=3.216;
  span(0,side*2,4.811,wallTop+.05,-.214,.21,m.sand);
  box(0,6.986,.212,side*2,.139,.414,m.alabaster);
  box(0,6.879,.305,side*2,.134,.309,m.brass);
  box(0,6.683,.143,side*2,.22,.219,m.shadow);
  for (const t of sides) {
    span(t*(side+opening)/2,side-opening,-.043,4.825,-.203,.205,m.sand);
    span(t*(side+opening)/2,side-opening,-.046,.877,-.254,.293,m.ink);
    box(t*3.366,2.686,.051,.327,5.394,.789,m.stone);
    box(t*3.363,.426,.079,.456,.858,.923,m.ink);
    box(t*3.369,4.849,.087,.451,.424,.887,m.brass);
    for (const x of [4.017,6.32,10.836]) {
      box(t*x,3.583,.192,.546,6.322,.281,m.stone);
      box(t*x,.503,.206,.682,1.032,.443,m.ink);
      box(t*x,6.42,.235,.842,.248,.462,m.alabaster);
      box(t*x,6.268,.245,.725,.143,.496,m.brass);
    }
    const end = k.station(t*8.636,d,s<0?0:pi);
    end.box(0,3.004,.215,3.18,4.176,.145,m.shadow);
    end.rim(0,3.003,.264,3.263,4.317,.173,.122,m.alabaster);
    end.rim(0,3.002,.303,2.833,3.929,.041,.056,m.brass);
    end.box(0,3.007,.276,2.619,3.688,.064,m.sand);
    end.box(0,3.004,-.226,3.183,3.961,.074,m.alabaster);
  }
  // Deep open portals with a dark, divided light over the central passage.
  box(0,4.852,.056,6.891,.224,.888,m.alabaster);
  box(0,4.998,.214,6.597,.087,.523,m.brass);
  for (const x of [-8.516,0,8.516]) {
    const w=x?3.053:5.943;
    box(x,5.776,.224,w,1.275,.102,m.ebony);
    rim(x,5.776,.273,w,1.267,.09,.056,m.bronze);
    for(let i=1;i<(x?6:12);i++) box(x-w/2+i*w/(x?6:12),5.78,.285,.038,1.113,.066,m.black);
    box(x,5.795,.297,w-.1,.043,.058,m.black);
  }
  // The inner edges frame the returning view from the vestibules.
  for (const t of sides) {
    box(t*3.578,2.397,-.257,.372,4.872,.173,m.alabaster);
    box(t*4.29,3.036,-.277,.064,3.443,.163,m.brass);
  }
  box(0,4.949,-.285,7.623,.216,.327,m.sand);
}

export function hallFabric(k:Hall) {
  floor(k);
  sideWalls(k);
  for (const s of sides) screenWall(k,s);
}
