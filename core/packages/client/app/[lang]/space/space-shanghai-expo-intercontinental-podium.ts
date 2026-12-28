import { length, localFace, type Face } from './space-shanghai-block';
import { bearing, both, frame, guestBase, pavement, polygon, portico, seq, type Hotel } from './space-shanghai-expo-intercontinental-kit';

const cap=guestBase-.66;
const glassHead=10.34;

export function expoPodium(h:Hotel) {
  const {m,podium,box,slab,L,N,deck,pane,A}=h;
  slab(podium,0,pavement,m.marble);
  slab(podium,glassHead,.295,m.chalk);
  slab(podium,cap-.23,.23,m.zinc);

  for(const i of seq(podium.length)){
    const a=podium[(i+1)%podium.length],b=podium[i];
    const span=length(a,b);
    const f=localFace(...a,bearing(a,b));
    if(i===2||i===3||i===1) {
      ballroom(h,f,span,i===2);
    } else {
      const bays=Math.round(span/2.38);
      const w=span/bays;
      if(i!==5) {
        const clear=i===6||i===4;
        for(const j of seq(bays)){
          const x=j*w;
          if(clear) pane(f,x,x+w,.118,glassHead,.02,m.clear);
          else pane(f,x,x+w,.118,glassHead,0,m.bay,j+i*10,0,1,2);
        }
        for(let j=0;j<=bays;j++){
          box(f,j*w,glassHead/2,0,.096,glassHead,.19,m.night,'y');
        }
        for(const y of [.184,2.92,5.28,7.76,10.24]){
          box(f,span*.5,y,.018,span,.1,.181,m.zinc,'x');
        }
      }
      for(const j of seq(3)){
        const d=(cap-glassHead)/3;
        const y=glassHead+j*d;
        pane(f,0,span,y,y+d-.575,0,m.bay,i*17,j+27,bays,1);
        pane(f,0,span,y+d-.575,y+d,-.02,m.storm);
        box(f,span*.5,y+d-.061,.085,span,.125,.274,m.zinc,'x');
        box(f,span*.5,y+.024,.073,span,.09,.173,m.night,'x');
      }
      for(let j=0;j<=bays;j++) {
        const x=j*w;
        box(f,x,(glassHead+cap)/2,.047,.079,cap-glassHead,.163,m.zinc,'y');
        for(const k of seq(3)){
          if(j!==bays && (j+k)%3===1){
            pane(f,x+.08,x+w-.09,glassHead+2.19+k*3.68,glassHead+2.267+k*3.68,.057,m.night);
          }
        }
      }
    }
    box(f,span/2,cap+.11,-.12,span,.31,.31,m.storm);
    box(f,span/2,cap+.273,-.11,span,.062,.356,m.zinc);
  }
  // The public decks sit behind real glass only where there is space to
  // visit. The opaque side of the hall hides the kitchens and lift shafts.
  box(A,.04,4.95,-41.8,44,10.04,.35,m.taupe);
  box(A,18.72,5.05,-32.965,.4,10.12,17.884,m.chalk);
  box(A,29.07,5.05,-20.89,.57,10.14,6.84,m.chalk);
  box(A,23.64,5.03,-24.10,10.51,10.08,.19,m.chalk);

  // Planting over the function rooms and the narrow roof outside the
  // west wing stop short of the cladding, with perimeter maintenance paths.
  const meadow=[
    ...polygon(L,[[-21.29,-7.19],[-21.29,-20.86],[-.984,-18.977],[2.118,-51.63]]),
    ...polygon(N,[[44.136,23.553],[44.136,73.211],[9.071,73.211],[9.071,66.42]]),
    ...polygon(L,[[19.865,-7.19]]),
  ];
  slab(meadow,cap+.011,.057,m.leaf);
  box(L,10.41,cap+.086,-13.171,1.019,.054,11.971,m.granite);
  box(N,19.99,cap+.092,35.41,.981,.062,22.432,m.granite);
  for(const z of [26.986,43.72]) {
    box(N,22.741,cap+.088,z,19.614,.053,.946,m.granite);
  }
  for(const x of [12.4,33.7]){
    box(N,x,cap+.42,35.46,4.31,.811,18.04,m.storm);
    for(const j of seq(7)) box(N,x+.48*(j-3),cap+.87,35.46,.17,.092,17.79,m.zinc);
  }
  for(const x of [-18.7,14.61]){
    box(L,x,cap+.243,-12.17,2.44,.45,8.61,m.storm);
    deck(L,x-1.06,x+1.06,-16.25,-8.1,cap+.479,m.bay);
    for(const j of seq(6)) box(L,x,cap+.53,-16.26+j*1.61,2.31,.11,.091,m.zinc);
  }
  entrance(h);
}

function ballroom(h:Hotel,f:Face,span:number,front:boolean) {
  const {m,box,pane}=h;
  const bays=Math.max(2,Math.round(span/6.2));
  const w=span/bays;
  box(f,span*.5,cap*.5,-.51,span,cap,1,m.stone,'x');
  for(const i of seq(bays)){
    if(front && (i===0 || i===bays-1)) continue;
    const x=i*w;
    const curtain=front && i===1;
    const slots=curtain ? [[.45,18.6]] : front ? [[.6,3.8],[5.44,10.1],[14.98,18.26]] : [[.24,4.81],[5.19,9.85],[14.47,18.68]];
    for(const [j,[low,high]] of slots.entries()){
      const l=x+.17,r=x+w-.17;
      const y=(low+high)*.5,t=high-low;
      pane(f,l,r,low,high,.05,m.bay,i+4,j+23,3,curtain?4:1);
      for(const s of [0,1,2,3]) {
        box(f,l+s*(r-l)/3,y,.106,.097,t,.174,m.zinc,'y');
      }
      box(f,x+w/2,low+.028,.151,w-.18,.124,.284,m.storm);
      box(f,x+w/2,high-.04,.215,w-.23,.13,.491,m.stone);
      if(curtain) for(const y0 of [4.93,9.86,13.54]){
        box(f,x+w/2,y0,.612,w-.12,.417,1.28,m.storm);
        pane(f,l,r,y0+.216,y0+1.312,1.214,m.clear);
        box(f,x+w/2,y0+1.299,1.214,w-.38,.067,.062,m.chrome);
      }
    }
    box(f,x+.078,cap*.5,.153,.242,cap,.36,m.stone,'y');
  }
  box(f,span/2,cap-.62,.085,span,1.19,.21,m.stone);
}

function entrance(h:Hotel){
  const {m,box,pane,turn,drum,deck,A,L,slab}=h;
  const door=frame(A,0,portico);
  const height=glassHead-pavement;
  // The central open axis is flanked by curved draught screens. The flat
  // parts of the storefront end at the jamb, never across the way in.
  for(const s of both){
    const limit=s>0?20.32:22.24;
    const start=2.01,bays=8,w=(limit-start)/bays;
    for(const i of seq(bays)){
      const x=s*(start+i*w);
      pane(door,x,x+s*w,-.038,height,.022,m.clear);
      box(door,x,height/2,.007,.082,height,.141,m.night,'y');
    }
    for(const y of [.138,3.023,5.26,7.81,9.98]){
      box(door,s*(limit+start)/2,y,.046,limit-start,.098,.193,m.storm,'x');
    }
    const angle=(s<0?Math.PI:0)-.89;
    turn(door,0,0,[[2.01,.035],[2.01,2.939]],m.clear,14,1,angle,1.78);
    for(const r of [0,.89,1.78]) {
      const x=2.017*Math.cos(angle+r),z=2.017*Math.sin(angle+r);
      box(door,x,1.487,z,.068,2.943,.089,m.brass);
    }
    const folded=frame(door,s*1.36,-.66,-s*.31);
    pane(folded,-.04,.04,.119,2.889,0,m.brass);
    box(folded,0,1.486,.42,.084,2.832,1.33,m.clear);
    box(folded,0,1.043,1.071,.148,.49,.058,m.chrome);
    turn(door,0,0,[[2,.03],[2.064,.058],[2.061,.128],[2.012,.151]],m.brass,14,1,angle,1.78);
    // Paired travertine piers and flush lanterns below the cantilever.
    box(door,s*5.41,4.157,.893,1.61,8.314,1.92,m.stone,'y');
    for(const y of [.23,1.27,7.83])box(door,s*5.41,y,.89,1.654,.068,1.988,m.night);
    box(door,s*5.41,2.43,1.916,.235,1.16,.154,m.brass);
    box(door,s*5.41,2.43,2.014,.145,.85,.059,m.glow);
  }
  pane(door,-2.088,2.088,3.051,height,0,m.clear);
  for(const y of [5.26,7.81,9.98])box(door,0,y,.048,4.08,.109,.144,m.storm);
  drum(door,0,3.067,0,2.178,.362,m.night,40);
  drum(door,0,2.872,0,2.113,.062,m.brass,40);
  drum(door,0,2.837,0,1.963,.03,m.chalk,40);
  for(const j of seq(12)){
    const a=j*Math.PI/6;
    drum(door,Math.sin(a)*1.611,2.813,Math.cos(a)*1.611,.047,.028,m.glow,8);
  }

  // The centre of the canopy is open for four actual roof lights.
  for(const s of both){
    box(A,s*10.32,8.428,-.29,11.63,.447,12.42,m.storm);
    for(const j of seq(7)){
      const x=s*(5.08+j*1.67);
      box(A,x,8.196,-.29,.025,.044,12.15,m.night,'z');
      for(const z of [-3.128,1.312,4.38]) {
        if(j%2 && z<4.3) continue;
        drum(A,x+.25,8.17,z,.098,.063,m.glow,8);
      }
    }
  }
  box(A,0,8.424,-5.399,9.136,.46,2.146,m.storm);
  box(A,0,8.425,4.9,9.135,.46,2.054,m.storm);
  for(const i of seq(5)){
    box(A,-4.5+2.25*i,8.355,-.19,.225,.402,8.362,m.zinc);
    if(i<4) deck(A,-4.46+i*2.25,-2.292+i*2.25,-4.36,3.901,8.485,m.clear);
  }
  for(const z of [-1.65,1.1])box(A,0,8.394,z,8.94,.233,.087,m.storm);
  box(A,0,8.467,5.986,32.289,.325,.185,m.zinc);
  box(A,0,8.248,5.992,32.253,.095,.125,m.night);
  box(A,0,8.207,5.804,31.914,.045,.044,m.gold);
  slab(polygon(L,[[-23.29,-6.32],[21.51,-6.305],[23.46,-.04],[19.26,4.23],[15.18,7.2],[13.45,10.21],[14.76,14.75],[-5.27,14.74],[-12.86,8.06],[-22.19,5.44],[-24.92,1.87]]),.009,pavement-.019,m.granite);
  for(const x of [-5.2,-4.93,4.93,5.2]) {
    deck(A,x-.047,x+.047,portico+.025,4.55,-.007,m.zinc);
  }
  for(const x of [-7.14,7.14]){
    box(A,x,.038,-1.61,3.53,.079,4.34,m.taupe);
    for(const z of [-3.78,-2.34,-.91,.546])box(A,x,.08,z,3.528,.009,.028,m.chrome);
  }
}
