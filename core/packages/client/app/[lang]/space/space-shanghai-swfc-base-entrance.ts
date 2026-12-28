import * as THREE from 'three';
import { type Hall, floor, frontage, lite, panel, podium, spot } from './space-shanghai-swfc-base-kit';

const axis = -7.35;
const pitch = 3.58;

// Sweep a closed metal section along the frontage. The section is drawn
// in local (depth, height), with the street on the negative depth side.
function section(k: Hall, metal: THREE.Material, x: number, width: number, profile: [number, number][]) {
  const shape=new THREE.Shape(profile.map(([z,y])=>new THREE.Vector2(-z,y)));
  const rail=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false});
  k.add(metal,rail.rotateY(Math.PI/2),x-width/2);
}

// Match the dark outer edge and the lower, separate sign band in the
// Century Avenue photograph. Folds, joints and recess depths are estimated.
// https://img.jxtxzzw.com/i/2024/01/22/ceppar.png
function canopy(k: Hall) {
  const {m}=k;
  const center=-5.224;
  panel(k,m.graphite,center,5.22,-.93,14.905,.411,2.049);
  // A turned-down lip shades the row of recessed lamps. Stop the rear
  // return short of the lamp apertures and leave the lenses exposed.
  section(k,m.bronze,center,14.952,[
    [-2.015,5.428],[-2.015,4.96],[-1.991,4.936],[-1.955,4.936],
    [-1.955,4.973],[-1.879,4.973],[-1.879,5.025],[-1.931,5.025],[-1.931,5.428],
  ]);
  section(k,m.nickel,center,14.988,[
    [-2.032,5.404],[-2.032,5.452],[-2.007,5.467],[-1.842,5.456],
    [-1.842,5.424],[-2.011,5.424],[-2.011,5.404],
  ]);
  for(let j=0;j<7;j++)spot(k,-11.523+j*1.978,5.008,-1.751,.065);

  // The lower soffit turns up on both sides of a recessed lining. Its
  // two broad centre panels line up with the glazed door banks below.
  section(k,m.bronze,axis,9.299,[
    [-1.474,5.023],[-1.474,4.244],[-1.381,4.244],[-1.311,4.314],
    [-1.311,4.362],[.013,4.362],[.013,4.314],[.076,4.251],[.154,4.251],[.154,5.023],
  ]);
  for(const side of [-1,1]) {
    for(const [offset,width] of [[pitch/2,pitch],[(pitch+4.63)/2,4.63-pitch]]) {
      section(k,m.nickel,axis+side*offset,width-.021,[
        [-1.276,4.368],[-1.276,4.329],[-1.247,4.3],[-.054,4.3],[-.025,4.329],[-.025,4.368],
      ]);
    }
  }
  panel(k,m.graphite,axis,4.621,-1.511,9.315,.783,.092);
  for(const s of [-1,1])for(let j=0;j<10;j++)
    panel(k,m.bronze,axis+s*(3.695+j*.087),4.648,-1.589,.035,.731,.067);
}

// Door sets seen from Century Avenue. The two successive banks are shown
// retracted so the walking mesh can cross each threshold in either direction.
function bank(k: Hall, inner: boolean) {
  const {m} = k;
  const z = inner ? 4.89 : .24;
  for (let j=-1;j<=1;j++) {
    const x=axis+j*pitch;
    panel(k,m.steel,x,1.56,z,.174,3.024,.337);
    panel(k,m.nickel,x,.15,z,.186,.189,.349);
    if(!j) {
      for(const s of [-1,1]) {
        panel(k,m.bronze,x+s*.092,1.315,z,.024,.38,.185);
        panel(k,m.blue,x+s*.109,1.375,z,.013,.116,.102);
      }
    }
  }
  for(const s of [-1,1]) {
    const x=axis+s*pitch/2;
    // Rebate the drive cover above the two sliding tracks so the shadow
    // joint reads from inside the vestibule as well as from the pavement.
    section(k,m.steel,x,pitch-.006,[
      [z-.2145,3.09],[z-.2145,3.311],[z-.18,3.346],[z+.18,3.346],
      [z+.2145,3.311],[z+.2145,3.09],[z+.178,3.09],[z+.178,3.053],
      [z-.178,3.053],[z-.178,3.09],
    ]);
    panel(k,m.graphite,x,3.025,z,pitch-.19,.095,.46);
    panel(k,m.bronze,x,2.955,z,2.33,.052,.297);
    panel(k,m.enamel,x,2.965,z-.156,.31,.032,.022);
    panel(k,m.nickel,x,3.41,z-.041,.433,.145,.214);
    panel(k,m.enamel,x,3.41,z-.153,.312,.092,.018);
    for (const dir of [-1,1]) {
      // Stacked door wings along the jambs, two leaves per side.
      const u=x+dir*1.313;
      for(let j=0;j<2;j++) {
        const xs=u+dir*(.015-.104*j), zz=z+.104*j;
        lite(k,xs,zz,.745,floor+.051,2.948,.039,.061);
        panel(k,m.nickel,xs,.223,zz-.019,.693,.124,.048);
        for(const y of [1.008,1.093])
          panel(k,m.steel,xs,y,zz-.031,.694,.022,.018);
        panel(k,m.bronze,xs-dir*.346,1.49,zz-.042,.022,2.75,.026);
      }
      const cap=x+dir*.54;
      panel(k,m.graphite,cap,2.94,z-.219,.112,.097,.076);
      panel(k,m.enamel,cap,2.938,z-.262,.057,.035,.015);
    }
    lite(k,x,z,pitch-.035,3.352,4.271,.06,.091,m.nickel);
    const edge=x+s*.18;
    panel(k,m.nickel,edge,4.282,z,pitch-.38,.061,.124);
  }
  // Recessed brushed threshold with a pair of guide grooves.
  panel(k,m.steel,axis,.078,z,7.43,.022,.388);
  for(const s of [-1,1])panel(k,m.bronze,axis,.09,z+s*.087,7.31,.006,.013);
}

export function entrance(k: Hall) {
  const {m} = k;
  k.place(10.75,0,-67.55,frontage,()=>{
    // The existing jambs in the podium end at u=-12.6 and +2, y=5.024.
    // Keep the mullions in the upper glass and the adjacent retail bays.
    for (const [a,b,count] of [[-12.55,-11,1],[-3.7,1.962,3]]) {
      const w=(b-a)/count;
      for(let i=0;i<count;i++) {
        const u=a+(i+.5)*w;
        lite(k,u,.217,w-.007,3.097,4.994,.046,.113);
        // Keep the side pair closed. Each pull returns to its own glass
        // leaf; the kick rails and safety bands stop at the meeting stile.
        const leaves=i===1?2:1, span=w/leaves, glass=.217;
        for(let j=0;j<leaves;j++) {
          const x=u+(j-(leaves-1)/2)*span;
          lite(k,x,glass,span-.007,floor,3.091,leaves===2 ? .035 : .055,.093);
          panel(k,m.steel,x,1.079,glass-.003,span-.08,.035,.008);
          panel(k,m.nickel,x,.14,.189,span-.069,.153,.084);
          if(leaves!==2)continue;
          const hand=u+(j?1:-1)*.094, front=glass-.108, back=glass+.108;
          for(const depth of [front,back])
            k.rod(m.steel,[hand,1.117,depth],[hand,1.5,depth],.031);
          for(const y of [1.165,1.452])
            k.rod(m.nickel,[hand,y,front],[hand,y,back],.026);
        }
      }
    }
    for(const side of [-1,1]) {
      const x=axis+side*3.669;
      k.place(x,0,2.566,Math.PI/2,()=>{
        for (const t of [-1,1]) {
          lite(k,t*1.139,0,2.269,floor,3.23,.06,.097);
          lite(k,t*1.139,0,2.269,3.234,4.279,.052,.089,m.nickel);
          panel(k,m.steel,t*1.139,1.09,0,2.151,.055,.12);
          panel(k,m.nickel,t*1.139,.133,-.018,2.168,.123,.105);
        }
      });
      panel(k,m.steel,x,4.289,2.566,.128,.14,4.83);
      panel(k,m.nickel,x,3.237,2.566,.12,.16,4.83);
    }
    // The paving abuts swfcYard at +.024. Keep a small overlap over the
    // surveyed 57 mm kink in the footprint, beneath the sill and floor mat.
    panel(k,m.paving,-5.3,.034,-.116,14.51,.041,.249);
    panel(k,m.mesh,axis,.063,2.586,7.166,.016,4.842);
    for(let i=0;i<61;i++) {
      const z=.414+i*.071;
      panel(k,m.graphite,axis,.0716,z,6.932,.003,.014);
    }
    for (const s of [-1,1]) {
      const x=axis+s*pitch/2;
      panel(k,m.steel,x,4.242,2.567,pitch-.013,.117,4.739);
      panel(k,m.chalk,x,4.163,2.567,pitch-.118,.048,4.625);
      for(const z of [1.11,2.567,4.026])spot(k,x,4.143,z,.085);
      for (const x0 of [-1.21,1.21])
        panel(k,m.nickel,x+x0,4.121,2.567,.079,.044,4.46);
    }
    panel(k,m.bronze,axis,4.544,4.858,7.418,.581,.27);
    panel(k,m.nickel,axis,4.818,2.519,7.384,.088,4.776);
    for(let i=0;i<13;i++) {
      panel(k,m.bronze,axis-3.448+i*.5747,4.597,2.523,.062,.386,4.358);
    }
    bank(k,false);
    bank(k,true);
    // Asymmetric stepped stone shoulder visible at the left of the entrance.
    for (const [u,w,d] of [[2.286,.61,1.51],[2.998,.795,1.835],[3.982,1.164,2.132]]) {
      panel(k,m.stone,u,7.512,-d/2+.032,w,14.979,d);
      panel(k,m.nickel,u,.132,-d+.025,w-.006,.195,.046);
    }
    panel(k,m.steel,-12.96,5.021,-.604,.654,9.998,1.243);
    for(let j=0;j<=9;j++)panel(k,m.bronze,-12.951,.399+j*1.03,-1.231,.668,.024,.018);
    panel(k,m.steel,-5.377,10.13,-.564,15.824,.217,1.419);
    panel(k,m.graphite,-5.394,10,-.57,15.805,.044,1.369);
    for(let j=0;j<=8;j++)panel(k,m.nickel,-12.616+1.8*j,9.966,-.583,.027,.037,1.293);
    panel(k,m.nickel,-10.538,10.27,-1.061,4.848,.071,.245);

    canopy(k);
    panel(k,m.graphite,-12.368,2.552,-.97,.4,5.066,2.018);
    panel(k,m.bronze,-12.133,2.548,-.971,.058,5.013,1.984);
    for(const u of [-12.365,-11.597,-3.262,.829]) {
      panel(k,m.bronze,u,4.95,-.304,.154,.13,1.694);
      panel(k,m.nickel,u,4.89,-.967,.17,.027,.4);
    }
    // Small interlocking strokes over the initials, separate from the
    // larger name to their right. The fins return to the black fascia.
    const mark=axis+3.073;
    panel(k,m.ivory,mark,4.501,-1.603,.696,.023,.083);
    panel(k,m.ivory,mark+.047,4.664,-1.602,.052,.303,.078);
    panel(k,m.ivory,mark-.088,4.685,-1.599,.209,.024,.072);
    panel(k,m.ivory,mark+.047,4.875,-1.602,.03,.125,.076);
    for(const u of [-11.613,-2.766]) {
      k.ring(m.nickel,u,1.517,.16,.217,.019,.217,true,20);
      k.ring(m.blue,u,1.517,.13,.191,.006,.191,true,20);
      for(const d of [-1,0,1])panel(k,m.steel,u+.051*d,1.521,.135,.026,.159,.015);
    }
    // Airlock exit indicators on the inward face.
    for (const x of [axis-pitch/2,axis+pitch/2]) {
      panel(k,m.graphite,x,3.166,5.087,.634,.254,.078);
      panel(k,m.enamel,x,3.166,5.131,.558,.205,.029);
      const p=(u:number,y:number)=>[x+u,y,5.15] as [number,number,number];
      for(const s of [-1,1])k.rod(m.ivory,p(-.034,3.16),p(.018,3.16+s*.056),.015,.014,false);
      panel(k,m.ivory,x+.036,3.16,5.151,.144,.018,.012);
    }
  });
  k.sign('SWFC',podium(-10.535,10.891,-1.176),frontage+Math.PI,4.79,1.187,k.m.steel);
  k.sign('上海环球金融中心',podium(axis-.14,4.629,-1.561),frontage+Math.PI,5.366,.594);
  k.sign('SWFC',podium(axis+3.073,4.401,-1.559),frontage+Math.PI,.557,.111);
}
