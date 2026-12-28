import { ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { courtReveal, flat, pavement, signs, terrace, threshold, trading, turn, type PostOffice } from './space-shanghai-bund-post-kit';
import { vintageFleet } from './space-shanghai-bund-post-mail';

const middle=-39.5;
const axis=-30.5;

// The yard is covered by an amber-framed glazed roof. Form the two quarter
// bends in section instead of placing a gabled roof above the old brick wing.
function daylightRoof(k: PostOffice) {
  const {g,box,m,relief}=k;
  const section=(dir: number,r: number):Plan=>Array.from({length:5},(_,i)=>{
    const a=Math.PI*i/8;
    return [axis+dir*(8.164+r*Math.cos(a)),terrace+r*Math.sin(a)];
  });
  const curve=(r: number)=>[...section(-1,r),...section(1,r).reverse()];
  const face=(x: number):Face=>turn(flat,x,0,Math.PI/2);
  const profile=curve(3.38);
  const line=(x: number)=>profile.map(([z,y])=>face(x)(z,y,0));
  ribbon(g,line(-68),line(-11),m.glass);
  for(let i=0;i<24;i++) {
    const x=-67.976+i*56.949/23;
    const outline:Plan=[...curve(3.418),...curve(3.203).reverse()];
    relief(face(x),outline,-.073,.141,m.brass);
  }
  for(const [z,y] of [...profile,...Array.from({length:7},(_,j):Point=>[axis+(j-3)*2.041,terrace+3.38])])
    box(flat,middle,y-.056,z,57.209,.166,.122,m.brass);
  for(const x of [-68,-11]) {
    relief(face(x),profile,0,0,m.glass);
    for(let i=-5;i<=5;i++) box(flat,x,terrace+1.629,axis+i*1.741,.148,3.31,.125,m.brass);
  }
}

function galleries(k: PostOffice) {
  const {m,box,sheet}=k;
  for(const s of signs) {
    const f=turn(flat,middle,axis-s*11.5,s>0?0:Math.PI);
    const x=-5*s;
    const part=(a: number,b: number,y: number,h: number)=>box(f,(a+b)/2,y,-.197,b-a,h,.398,m.brick);
    // A passage from Tiantong Road at grade and two aligned doors on the
    // upper gallery connect the exhibits to the public cross-aisle.
    if(s>0) {
      part(-28.51,x-3.491,3.031,5.698);
      part(x+3.491,28.51,3.031,5.698);
    } else part(-28.51,28.51,3.072,5.708);
    part(-28.51,x-1.47,8.61,5.677);
    part(x+1.47,28.51,8.61,5.677);
    part(x-1.478,x+1.478,10.617,1.683);
    box(f,0,16.167,-.199,57.012,9.632,.398,m.brick);
    // Tall window openings keep the centre unobstructed at eye level.
    for(let i=0;i<15;i++) {
      const u=(i-7)*3.754;
      for(let j=0;j<4;j++) {
        if((!j&&s>0&&Math.abs(u-x)<4.63)||(j===1&&Math.abs(u-x)<2.721)) continue;
        const y=[3.413,8.443,13.695,18.662][j],h=j===3?2.033:2.683;
        sheet(f,u,y,.014,1.774,h,(j*3+i)%7===0?m.lit:m.pane);
        sheet(f,u,y,.024,.067,h,m.metal);
        sheet(f,u,y+.566,.025,1.748,.073,m.metal);
        sheet(f,u,y+h/2+.143,.054,2.255,.307,m.light);
        sheet(f,u,y-h/2-.031,.057,2.072,.154,m.shaft);
      }
      if(i<14) {
        const dx=u+1.877;
        box(f,dx,13.47,.084,.374,14.602,.296,m.brick);
        if(s<0||Math.abs(dx-x)>3.71) box(f,dx,3.457,.114,.379,4.741,.354,m.stone);
      }
      box(f,u,6.568,1.933,.043,1.07,.054,m.copper);
    }
    for(const d of signs) {
      box(f,x+d*1.594,7.877,.118,.279,3.883,.324,m.light);
      box(f,x+d*1.369,7.867,-.147,.16,3.751,.488,m.nero);
    }
    box(f,x,9.847,.058,3.885,.333,.446,m.light);
    // The inner edge bears on the slab reveal, including the unobstructed
    // door width. The old yard walls must not leave a slot at the threshold.
    const bearing=courtReveal+.091, edge=2.001;
    box(f,0,trading-.227,(edge-bearing)/2,57.09,.46,edge+bearing,m.white);
    box(f,0,trading-.397,1.893,57.044,.429,.342,m.light);
    box(f,0,trading+.555,1.938,57.068,.859,.04,m.glass);
    for(const y of [trading+.129,trading+1.026]) box(f,0,y,1.943,57.095,.062,.097,m.copper);
    for(const y of [16.526,16.892,20.256,20.783]) box(f,0,y,.113,57.039,.271,.739,m.light);
    const ground=(a: number,b: number)=>{
      for(let j=0;j<5;j++) {
        const h=(threshold-pavement)*(j+1)/5;
        box(f,(a+b)/2,pavement+h/2-.017,2.823-j*.297,b-a,h+.034,.304,m.marble);
      }
      box(f,(a+b)/2,.622,.694,b-a,.914,1.371,m.marble);
    };
    if(s>0) { ground(-28.49,x-3.495); ground(x+3.495,28.49); }
    else ground(-28.49,28.49);
  }
}

function endWalls(k: PostOffice) {
  const {g,box,m,lathe,sheet}=k;
  for(const s of signs) {
    const f=turn(flat,middle+s*28.5,axis,s*Math.PI/2);
    for(const side of signs) {
      for(let i=0;i<4;i++) {
        const y=[3.366,8.584,13.737,18.885][i];
        sheet(f,side*7.472,y,.081,5.716,2.644,m.pane);
        box(f,side*7.472,y-1.299,.169,5.966,.164,.449,m.light);
        for(let j=-1;j<=1;j++) sheet(f,side*7.472+j*1.351,y,.105,.093,2.61,m.metal);
      }
      box(f,side*4.682,10.512,.116,.756,20.617,.361,m.shaft);
    }
    for(const y of [5.806,16.635,20.495]) box(f,0,y,.574,23.176,.492,1.337,m.light);
  }
  const rear=turn(flat,-11,axis,Math.PI/2);
  const turret=rear(0,pavement,.569);
  lathe(turret,[[3.185,0],[3.211,16.276],[3.468,16.411],[3.447,16.924],
    [3.119,17.271],[3.101,19.952],[3.424,20.227],[3.37,20.643],[.144,20.677]],m.light,10);
  for(let i=0;i<5;i++) {
    const angle=(i-2)*Math.PI/5;
    const face=turn(rear,0,.569,angle);
    for(let j=0;j<4;j++) if((i+j)%2===0) sheet(face,0,4.118+j*4.721,3.273,1.089,2.092,m.pane);
  }
  for(let i=0;i<5;i++) {
    const h=(i+1)*.178;
    box(rear,0,pavement+h/2,6.239-.313*i,10.514,h,.318,m.red);
  }
  box(rear,0,.613,2.327,10.586,.966,4.982,m.red);
  // Stamp-shaped backdrop with a modelled architectural vignette.
  box(rear,0,3.428,4.156,9.484,4.674,.202,m.teak);
  sheet(rear,0,3.428,4.263,9.023,4.381,m.marble);
  sheet(rear,0,3.433,4.281,7.234,3.617,m.aqua);
  for(let j=0;j<14;j++) for(const s of signs) k.disc(rear,(j-6.5)*.609,3.429+s*2.146,4.264,.092,0,m.teak,6);
  sheet(rear,0,2.891,4.289,5.754,1.675,m.stone);
  for(let j=-5;j<=5;j++) sheet(rear,j*.487,2.781,4.297,.263,1.159,m.metal);
  sheet(rear,1.786,3.873,4.299,.715,1.565,m.marble);
  k.disc(rear,1.782,4.167,4.318,.154,0,m.metal,10);
  k.relief(rear,[[1.235,4.61],[1.784,5.012],[2.316,4.61]],4.313,0,m.copper);
  // The dark lift cage beside the pale return stair.
  box(rear,7.011,10.749,1.531,2.419,21.098,2.518,m.pane);
  for(const s of signs) {
    for(const t of signs) box(rear,7.011+s*1.187,10.978,1.531+t*1.267,.147,21.591,.139,m.copper);
    for(let i=0;i<8;i++) {
      const a=rear(7.011+s*1.146,1.298+i*2.471,2.851);
      const b=rear(7.011-s*1.146,1.298+(i+1)*2.471,2.851);
      g.beam(a,b,.063,m.copper);
    }
  }
}

export function marshallingYard(k: PostOffice) {
  daylightRoof(k);
  galleries(k);
  endWalls(k);
  vintageFleet(k);
  k.inlay([[-67.94,-41.94],[-11.06,-41.94],[-11.06,-19.06],[-67.94,-19.06]],pavement+.014,k.m.marble);
}

