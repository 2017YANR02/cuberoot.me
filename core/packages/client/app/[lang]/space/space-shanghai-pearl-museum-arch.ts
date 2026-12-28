import type { Face } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { face, sides, turned, zero, type Hall } from './space-shanghai-pearl-museum-kit';

// A real passage with a segmental brick arch and a cut intrados. The stone
// joints are cut on radii of the ellipse and continue along the reveal.
export function arch(f: Face, mat: Members, pier: number, spring: number, rise: number,
  thickness: number, front: number, back: number, count=22, insert?: Members) {
  const at=(a:number,d:number,z:number)=>f((pier+d)*Math.cos(a),spring+(rise+d)*Math.sin(a),z);
  const accent=(i:number)=>i%4===1 || i===Math.floor(count/2);
  for (let i=0;i<count;i++) {
    const a=i*Math.PI/count, b=(i+1)*Math.PI/count;
    const block=insert && accent(i) ? insert:mat;
    const depth=front+(block===insert ? .026:0);
    const p=at(a,0,depth), q=at(a,thickness,depth), r=at(b,thickness,depth), s=at(b,0,depth);
    const P=at(a,0,back), Q=at(a,thickness,back), R=at(b,thickness,back), S=at(b,0,back);
    block.quad(p,q,r,s); block.quad(P,S,R,Q);
    block.quad(p,s,S,P); block.quad(q,Q,R,r);
    if(i===0) block.quad(p,P,Q,q);
    if(i===count-1) block.quad(s,r,R,S);
    if (insert && block===insert) {
      if (!accent(i-1)) block.quad(p,at(a,0,front),at(a,thickness,front),q);
      if (!accent(i+1)) block.quad(s,r,at(b,thickness,front),at(b,0,front));
    }
  }
}

function fanlight(k:Hall,f:Face,centre:number) {
  const {m,box}=k;
  box(f,m.wood,centre,1.812,.025,1.23,2.68,.095);
  for(let i=-1;i<=1;i++) for(let j=0;j<6;j++) {
    const x=centre+.329*i, y=.845+.39*j;
    const glass=(i===0 || j===0 || j===5) ? m.milk : j%2 ? m.silk : m.jade;
    box(f,glass,x,y,.084,.297,.36,.042);
    if(j===2 || j===3) {
      const a=f(x,y+.173,.115), b=f(x+.132,y,.115), c=f(x,y-.173,.115), d=f(x-.132,y,.115);
      m.brass.chain([a,b,c,d],.02,4,true);
      m.paper.quad(a,d,c,b);
    }
  }
  for (const s of sides) box(f,m.stone,centre,1.812+s*1.347,.11,1.502,.128,.343);
  for (let j=0;j<5;j++) {
    const u=centre+(j-2)*.225;
    box(f,m.brass,u,3.541,.053,.121,.469,.14);
    box(f,m.stone,u,3.352,.148,.13,.109,.187);
  }
}

function inspection(k:Hall,f:Face,x:number) {
  const {m,box}=k;
  box(f,m.wood,x,.784,.228,.396,1.082,1.51);
  for(const s of sides) {
    box(f,m.pine,x+s*.149,.801,.988,.036,.92,.046);
    box(f,m.brass,x,.796+s*.435,.997,.272,.034,.047);
    box(f,m.iron,x,.855,.236+s*.678,.479,.957,.052);
  }
  box(f,m.brass,x,1.348,.221,.465,.057,1.598);
  box(f,m.ink,x,1.394,.681,.354,.05,.461);
  box(f,m.jade,x,1.422,.693,.212,.015,.174);
  box(f,m.light,x,1.431,.784,.152,.006,.012);
  box(f,m.lake,x,1.431,.556,.043,.006,.04);
}

export function portico(k:Hall) {
  const {m,box,sign}=k;
  const f=face(63,14.5,true);
  const spring=2.382, radius=2.221;
  for (const s of sides) {
    // Grey brick screen, pale stone strips and stained-glass sidelights.
    box(f,m.blue,s*3.361,2.635,-.254,2.28,4.798,.508);
    for(const x of [2.636,4.235]) {
      box(f,m.stone,s*x,2.238,.095,.365,3.915,.284);
      for (const [y,w,h,d] of [[.421,.653,.391,.45],[.67,.527,.136,.386],[.781,.45,.074,.33],
        [2.36,.584,.124,.365],[2.49,.507,.111,.337],[3.923,.489,.092,.386],
        [4.014,.563,.096,.429],[4.165,.686,.212,.536]]) {
        box(f,m.lime,s*x,y,.115,w,h,d);
      }
      for (let j=-1;j<=1;j++) box(f,m.floor,s*x+j*.093,1.572,.254,.04,1.396,.05);
    }
    box(f,m.stone,s*2.305,(zero+spring)*.5,.061,.169,spring-zero,.254);
    box(f,m.red,s*2.445,(zero+spring)*.5,.047,.114,spring-zero,.254);
    box(f,m.brass,s*2.235,(zero+spring)*.5,.205,.04,spring-zero,.068);
    box(f,m.wood,s*2.124,(zero+spring)*.5,-.422,.18,spring-zero,.197);
    for(const j of [0,1,2,3]) box(f,m.lime,s*2.428,zero+.174+j*.535,.124,.183,.138,.185);
    fanlight(k,f,s*3.441);
    inspection(k,f,s*1.323);
    const side=face(63+s*16.415,15.102,true);
    box(side,m.wood,0,.969,.422,1.263,1.458,.675);
    box(side,m.ink,0,.327,.419,1.292,.174,.73);
    box(side,m.pine,0,.991,.759,1.03,1.002,.034);
    box(side,m.wood,0,.991,.786,.929,.901,.033);
    box(side,m.brass,0,1.736,.426,1.321,.082,.764);
    box(side,m.ink,0,2.213,.496,.931,.851,.117);
    box(side,m.milk,0,2.206,.564,.839,.761,.022);
    box(side,m.lake,0,2.473,.588,.841,.084,.034);
    for(let n=0;n<6;n++) box(side,m.wood,0,2.323-n*.071,.581,n===0?.534:.694,.03,.011);
  }
  // The wall closes above the arch, including the rear seen from the tram.
  for(let i=0;i<22;i++){
    const p=(j:number,z:number,top=false)=>f(Math.cos(j*Math.PI/22)*radius,
      top?5.034:spring+1.224*Math.sin(j*Math.PI/22),z);
    m.blue.quad(p(i,0),p(i,0,true),p(i+1,0,true),p(i+1,0));
    m.blue.quad(p(i,-.508),p(i+1,-.508),p(i+1,-.508,true),p(i,-.508,true));
  }
  arch(f,m.stone,radius,spring,1.224,.133,.238,-.508);
  arch(f,m.red,2.354,spring,1.357,.258,.185,-.011,25,m.lime);
  arch(f,m.stone,2.612,spring,1.615,.063,.221,-.014);
  arch(f,m.brass,2.684,spring,1.687,.024,.198,.064);
  box(f,m.stone,0,3.934,.147,.396,.494,.338);
  box(f,m.lime,0,4.048,.26,.521,.131,.295);
  for(const [w,y,h,d] of [[8.98,4.216,.096,.315],[9.18,4.885,.114,.283],[9.327,5.01,.136,.48]]) {
    box(f,m.stone,0,y,.132,w,h,d);
  }
  box(f,m.brass,0,4.535,.284,5.949,.722,.097);
  box(f,m.ink,0,4.535,.344,5.89,.661,.046);
  sign(f,m.brass,'上海城市历史发展陈列馆',0,4.526,.371,5.537,.455);
  for (const s of sides) {
    const x=s*3.657;
    box(f,m.ink,x,4.544,.197,1.213,.523,.115);
    for(let j=-1;j<=1;j++) {
      const b=x+j*.283;
      m.brass.chain([f(b,4.718,.259),f(b+.129,4.543,.259),f(b,4.368,.259),f(b-.129,4.543,.259)],.017,4,true);
    }
  }
  box(f,m.blue,0,5.863,-.472,9.013,1.64,.21);
  box(f,m.stone,0,5.101,.029,9.235,.163,1.09);
  box(f,m.wood,0,6.001,.512,9.261,.074,.104);
  for(let i=-14;i<=14;i++){
    const x=i*.311;
    turned(m.lime,f,x,.511,[[.072,5.172],[.084,5.329],[.054,5.435],[.077,5.704],[.047,5.901],[.076,5.976]],6);
  }
  box(f,m.lime,0,6.438,-.014,9.204,.092,.866);
  // Cantilevered picture light clears both the balusters and the stone lip.
  for (const s of sides) {
    box(f,m.iron,s*.608,6.333,.841,.054,.073,1.131);
    m.iron.strut(f(s*.608,6.329,1.337),f(s*.608,6.032,1.337),.048);
  }
  box(f,m.iron,0,6.059,1.331,1.36,.149,.242);
  box(f,m.light,0,5.967,1.331,1.301,.042,.198);
  for(const s of sides) for(const x of [1.124,3.238]) {
    box(f,m.iron,s*x,6.285,.341,.276,.195,.376);
    box(f,m.light,s*x,6.178,.312,.187,.032,.253);
  }
}
