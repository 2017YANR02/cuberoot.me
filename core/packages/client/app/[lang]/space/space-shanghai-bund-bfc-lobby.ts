import { CylinderGeometry } from 'three';
import { wordmark, type Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { box, shift, signs, threshold, type Bfc } from './space-shanghai-bund-bfc-kit';
import { consoleScreen, palm, seat } from './space-shanghai-bund-bfc-fittings';

const head = 4.235, ceil = 11.77;

function revolvingDoor({g,m}: Bfc, f: Face) {
  const y = threshold;
  const r = 1.867, h = head-y;
  g.add(new CylinderGeometry(r+.085,r+.085,.237,32),m.copper.material,f(0,head-.095));
  g.add(new CylinderGeometry(r-.084,r-.084,.032,32),m.ivory.material,f(0,head-.222));
  g.add(new CylinderGeometry(.111,.111,h,12),m.gold.material,f(0,y+h/2));
  for (const s of signs) {
    const arc = (i: number, y: number) => {
      const a = (i-5)*.171 + (s<0?Math.PI:0);
      return f(r*Math.cos(a),y,r*Math.sin(a));
    };
    for (let i=0;i<10;i++) {
      m.clear.quad(arc(i,y),arc(i,y+h-.219),arc(i+1,y+h-.219),arc(i+1,y));
      for (const hi of [y+.081,head-.233]) m.gold.strut(arc(i,hi),arc(i+1,hi),.097);
    }
    for (const i of [0,10]) m.copper.strut(arc(i,y),arc(i,head-.136),.094);
  }
  for (let i=0;i<3;i++) {
    const leaf = shift(f,0,0,2*Math.PI*i/3+.149);
    sheet(m.clear,leaf,y+.063,head-.238,.074,r-.069,0);
    box(leaf,m.gold,r-.083,(y+head-.199)/2,0,.054,h-.233,.072);
    box(leaf,m.copper,.896,y+.089,0,1.745,.147,.082);
    box(leaf,m.copper,1.179,y+1.085,.086,1.142,.078,.074);
  }
}

export function entrance(k: Bfc, f: Face, open: boolean) {
  const {m,g,font} = k;
  const y = threshold;
  // The open pair of straight door leaves between the revolving drums
  // leaves a continuous 2.64 m path to the mat. Keep the glass broken at it.
  if (open) box(f,m.marble,0,y-.072,.755,18.92,.144,1.51);
  else box(f,m.marble,0,y-.072,-1.885,18.92,.144,6.79);
  box(f,m.copper,0,head+.072,-.151,18.98,.389,2.946);
  box(f,m.shade,0,head+.365,-.357,18.935,.303,1.557);
  box(f,m.gold,0,head+.166,1.335,18.985,.067,.056);
  box(f,m.led,0,head-.123,1.21,18.86,.049,.099);
  sheet(m.clear,f,head+.48,ceil,-9.469,9.469,-.537);
  for (let j=-5;j<=5;j++) box(f,m.frame,j*1.578,(head+ceil+.476)/2,-.482,.091,ceil-head-.472,.19);
  for (const hi of [7.837,11.702]) box(f,m.copper,0,hi,-.472,18.936,.141,.232);
  for (const s of signs) {
    revolvingDoor(k,shift(f,s*4.079,-.657));
    for (const u of [1.386,2.139,6.033,7.764]) {
      box(f,m.copper,s*u,(head+y)/2,-.543,.127,head-y,.308);
      box(f,m.gold,s*u,(head+y)/2,-.38,.043,head-y,.034);
    }
    for (const [a,b] of [[1.446,2.087],[5.899,9.478]]) {
      sheet(m.clear, f,y,head,Math.min(s*a,s*b),Math.max(s*a,s*b),-.548);
    }
    const hinge = shift(f,s*1.399,-.549,Math.PI/2);
    sheet(m.clear,hinge,y+.053,head-.171,-1.313,0,0);
    box(hinge,m.copper,-1.314,(head+y-.134)/2,0,.077,head-y-.157,.091);
    box(hinge,m.gold,-1.109,y+1.166,s*.088,.058,.823,.064);
  }
  if (!open) {
    // A second set of doors closes the S1 wind lobby. The full reception
    // and lift arcade are modelled in S2 on the Renmin Road side.
    sheet(m.display,f,y,ceil,-9.59,9.59,-5.11,44,0,56,2);

    box(f,m.ivory,0,ceil,-2.72,19.147,.269,5.132);
    for (const side of signs) box(f,m.copper,9.53*side,5.944,-2.82,.214,11.659,4.88);
    for (const z of [-2.904,-3.8,-4.701]) box(f,m.pearl,0,ceil-.151,z,18.86,.045,.062);
  }
  // Letter trays sit on the bronze wall; the upper glass is unobstructed.
  wordmark(g,f,font,'BFC',[0,head+.121,1.357],2.268,.382,m.pearl.material,
    {depth:.077,weight:0,spacing:.058,curveSegments:2});
  for (const side of signs) {
    const post=shift(f,side*8.868,-.024);
    box(post,m.frame,0,1.14,0,.604,1.74,.291);
    box(post,m.gold,0,1.069,.152,.565,1.517,.021);
    box(post,m.shade,0,1.435,.177,.481,.528,.041);
    for(let i=0;i<5;i++) box(post,m.led,-.021,1.561-i*.063,.206,.303-i*.013,.015,.017);
  }
}

function screen(k: Bfc, f: Face, width: number, count: number) {
  const {m} = k;
  box(f,m.bronze,0,5.907,-.211,width,11.469,.411);
  box(f,m.shade,0,.449,.057,width,.392,.23);
  box(f,m.gold,0,.619,.159,width,.077,.122);
  const pitch = width/count;
  for (let i=0;i<count;i++) {
    const u = -width/2+(i+.5)*pitch;
    const middle = 3.859+.231*Math.sin(i*.544);
    // Folded three-piece flutes wrap the chamfered corner behind the desk.
    // The upper third has a shallower, brighter reveal than the lower two.
    const levels = [.639,middle,middle+3.723,11.627];
    for(let j=0;j<3;j++) {
      const a=levels[j], b=levels[j+1];
      const d = [.293,.373,.23][j];
      const metal = j===2 ? m.gold : j===1 ? m.copper : m.bronze;
      const l = u-.479*pitch, r = u+.479*pitch;
      metal.quad(f(u,a,d),f(u,b,d),f(l,b,.009),f(l,a,.009));
      metal.quad(f(r,a,.009),f(r,b,.009),f(u,b,d),f(u,a,d));
      sheet(m.gold,f,a+.004,b-.004,u-.019,u+.019,d+.002);
      if (j===2) {
        for (let t=0;t<4;t++) {
          const y=b-.478-.735*t;
          const point = (v: number, t: number) => f(u+(r-u)*t,v,d+(.009-d)*t+.003);
          m.pearl.quad(point(y,.68),point(y+.036,.68),point(y+.036,.09),point(y,.09));
        }
      }
    }
  }
}

function desk(k: Bfc, f: Face) {
  const {m} = k;
  const h = threshold;
  box(f,m.shade,0,h+.088,0,10.988,.176,1.008);
  box(f,m.copper,0,h+.579,0,11.131,.913,1.076);
  box(f,m.gold,0,h+.327,.557,11.136,.041,.057);
  box(f,m.marble,0,h+1.038,0,11.274,.097,1.176);
  box(f,m.frame,0,h+1.136,.373,11.207,.108,.39);
  box(f,m.gold,0,h+1.195,.344,11.235,.03,.461);
  for(let j=-4;j<=4;j++) box(f,m.bronze,j*1.228,h+.566,.547,.021,.807,.037);
  for(const s of signs){
    consoleScreen(k,f,2.886*s,h+1.087,-.185,Math.PI-.069*s);
    seat(k,f,2.886*s,h,-1.117,0);
    box(f,m.ivory,4.478*s,h+1.2,-.096,.305,.241,.063);
  }
}

function security(k: Bfc, f: Face) {
  const {m} = k;
  const y = threshold;
  for (let j=-2;j<=2;j++){
    const x = j*1.46;
    const bank = shift(f,x,0);
    box(bank,m.shade,0,y+.066,0,.273,.132,1.517);
    box(bank,m.copper,0,y+.511,0,.241,.924,1.66);
    box(bank,m.gold,0,y+.978,0,.255,.073,1.707);
    box(bank,m.shade,0,y+1.025,.553,.213,.031,.347);
    box(bank,m.pearl,0,y+1.05,.615,.145,.018,.052);
    if(j!==0) {
      const gate = shift(bank,j<0?.175:-.175,.031);
      box(gate,m.clear,0,y+.651,0,.051,.83,.667);
      box(gate,m.frame,0,y+1.065,0,.063,.029,.689);
    }
  }
}

function lift({m}: Bfc, f: Face) {
  const y = threshold;
  box(f,m.shade,0,y+1.391,.021,2.277,2.786,.099);
  for (const s of signs) {
    box(f,m.copper,.46*s,y+1.298,.093,.894,2.593,.074);
    box(f,m.gold,1.022*s,y+1.338,.193,.163,2.676,.322);
  }
  box(f,m.gold,0,y+2.752,.194,2.218,.177,.315);
  box(f,m.shade,0,y+2.514,.143,.446,.078,.051);
  box(f,m.pearl,0,y+2.514,.174,.224,.048,.017);
  box(f,m.frame,1.268,y+1.237,.081,.136,.487,.116);
  box(f,m.led,1.268,y+1.336,.153,.077,.052,.036);
}

export function lobby(k: Bfc, f: Face) {
  const {m,g,font} = k;
  const y = threshold;
  // The marble slab passes under both parts of the storefront. Terminate
  // the mat short of the swing diameter to keep walkable surfaces continuous.
  box(f,m.marble,0,y-.173,-9.063,45.863,.346,18.126);
  box(f,m.carpet,12.66,y+.009,-3.983,14.442,.018,2.786);
  for (const u of [-20.82,-14.17,-1.804,1.668,19.815,21.404])
    box(f,m.gold,u,y+.004,-9.984,.021,.009,13.402);
  for (const d of [-5.627,-6.172,-10.116,-15.037]) box(f,m.gold,0,y+.003,d,45.695,.006,.024);
  box(f,m.ivory,0,ceil+.103,-9.126,45.676,.316,18.071);
  for (const s of signs) {
    box(f,m.coping,s*22.637,6.024,-9.03,.385,11.846,17.827);
    box(f,m.copper,s*22.377,5.913,-6.88,.227,11.306,2.39);
    box(f,m.granite,s*2.391,5.975,-.596,1.972,11.765,1.24);
    box(f,m.copper,s*2.405,5.825,-1.226,2.137,11.177,.12);
  }
  box(f,m.coping,0,5.989,-17.717,45.465,11.745,.748);
  for (const s of signs) {
    const flank=shift(f,s*22.424,-6.88,s*Math.PI/2);
    for (const t of signs) {
      box(flank,m.gold,t*1.276,5.911,.081,.079,11.295,.182);
      sheet(m.pearl,flank,.416,11.452,t*1.335-.031,t*1.335+.031,.012);
    }
    for (const x of [-2.936,2.936,4.53])
      box(flank,m.marble,x,5.951,.022,1.581,11.365,.092);
    box(flank,m.frame,0,.324,.072,10.62,.137,.137);
  }
  // Flush opal blades and bronze soffits, as in the published lobby photos.
  box(f,m.copper,0,11.385,-1.443,44.981,.532,2.351);
  for (const [u,w] of [[-16.989,10.304],[-5.866,10.995],[5.722,11.267],[16.997,10.774]]) {
    const length = u<0?14.369:8.57;
    const d = -2.791-length/2;
    box(f,m.ivory,u,11.479,d,w,.276,length);
    for(let i=-3;i<=3;i++)
      box(f,m.pearl,u+(w-.31)*i/6,11.319,d,.087,.044,length-.248);
    for (const s of signs) box(f,m.pearl,u,11.317,d+s*(length-.188)/2,w-.244,.048,.084);
    for (const s of signs) box(f,m.frame,u+s*w*.45,11.331,-3.241,.142,.032,.142);
  }
  for (const u of [-21.517,-11.422,-1.955,16.711,21.538]) {
    box(f,m.granite,u,5.94,-11.135,1.062,11.491,1.225);
    box(f,m.gold,u,.404,-11.135,1.127,.267,1.289);
  }
  // A corner return frames the lift bank. All the metalwork is modelled
  // in relief, with a concealed dark backing at the joints.
  screen(k,shift(f,7.274,-11.296),16.999,42);
  screen(k,shift(f,15.99,-14.382,-Math.PI/2),5.84,15);
  box(f,m.bronze,7.551,5.842,-14.497,16.589,11.314,5.473);
  box(f,m.coping,-1.053,5.857,-14.405,.853,11.374,5.865);
  desk(k,shift(f,8.268,-8.801));
  for (const u of [-6.77,19.25]) {
    security(k,shift(f,u,-10.868));
    for (const i of u<0?[-1,0,1]:[0]) lift(k,shift(f,u+i*2.877,-17.329));
    box(f,m.ivory,u,3.842,-14.391,u<0?8.553:5.703,.454,5.901);
    box(f,m.pearl,u,3.585,-14.391,u<0?7.432:4.763,.071,.113);
  }
  for (const u of [-17.83,-14.011]) {
    for (const s of signs) seat(k,f,u+s*.614,y,-7.539,.217*s,true);
    g.add(new CylinderGeometry(.445,.445,.066,12),m.marble.material,f(u,y+.432,-6.495));
    g.add(new CylinderGeometry(.078,.284,.409,12),m.copper.material,f(u,y+.208,-6.495));
  }
  palm(k,f,-20.757,y,-6.643,1.793);
  palm(k,f,-10.901,y,-7.761,1.385);
  wordmark(g,f,font,'BFC',[-16.69,3.272,-17.249],3.982,1.147,m.copper.material,{weight:0,depth:.134,curveSegments:2});
}
