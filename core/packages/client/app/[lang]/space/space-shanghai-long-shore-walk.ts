import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { offset } from './space-xuhui-kit';
import { up, angle, mix, type Shore } from './space-shanghai-long-shore-kit';
import { deck, grade, edge, trolleyInset } from './space-shanghai-long-shore-survey';

// The long belt-conveyor spine on ways 694647201 and 694647199.
// Approaches, glazed railings and supports share the same cross-sections.
const spine:Plan=[
  [134.469,-115.343],[132.33,-100.187],[127.355,-65.472],[116.49,.014],
  [112.157,4.53],[111.742,15.566],[111.346,97.739],[114.98,105.65],
  [131.386,240.068],[138.527,297.452],
];
type Section = [Point,Point];
const section=(i:number):Section=>[offsetPoint(spine,i,-2.38),offsetPoint(spine,i,2.38)];
function profile(v:number):Section {
  let i=1;
  while(i<spine.length-1&&v>spine[i][1])i++;
  const t=(v-spine[i-1][1])/(spine[i][1]-spine[i-1][1]);
  const a=section(i-1), b=section(i);
  return [between(a[0],b[0],t),between(a[1],b[1],t)];
}
const middle=(s:Section)=>between(s[0],s[1],.5);
const southGrade = 3.61;
export const level=(v:number)=>v<=240.068?deck:mix(deck,southGrade,(v-240.068)/(297.452-240.068));

export function craneFrame(north:boolean) {
  const v=north?-61.96:237;
  const t=Math.atan(edge(v)-edge(v+1));
  return {t,at:(x:number,z:number)=>offset(edge(v)-trolleyInset,v,t,x,z)};
}

function span(q:Shore,a:Section,b:Section,start:number,end:number,open:[boolean,boolean]=[false,false]) {
  const {m}=q;
  const w=length(...a), d=length(middle(a),middle(b));
  const p=(side:number,y:number)=>up(a[side],start+y);
  const r=(side:number,y:number)=>up(b[side],end+y);
  m.plank.quad(p(0,0),p(1,0),r(1,0),r(0,0),0,0,d,w);
  m.girder.quad(p(1,-.198),p(0,-.198),r(0,-.198),r(1,-.198),0,0,d,w);
  for(const side of [0,1]){
    if(!open[side])q.balustrade(a[side],b[side],start,end);
    const plate=[p(side,0),p(side,-.266),r(side,-.266),r(side,0)];
    if(side===0)plate.reverse();
    m.steel.quad(plate[0],plate[1],plate[2],plate[3]);
    const k=side?.82:.18;
    const u=(h:number)=>up(between(...a,k),start+h);
    const v=(h:number)=>up(between(...b,k),end+h);
    m.girder.strut(u(-.478),v(-.478),.096,4,.57);
    m.girder.strut(u(-.753),v(-.753),.31,4,.051);
    m.amber.strut(p(side,-.292),r(side,-.292),.055);
  }
  const n=Math.ceil(d/2.87);
  for(let j=0;j<n;j++) {
    const t=(j+.5)/n, h=mix(start,end,t)-.312;
    m.girder.strut(up(between(a[0],b[0],t),h),up(between(a[1],b[1],t),h),.123,4,.183);
  }
}

function support(q:Shore,s:Section,h:number,paired=true) {
  const {m}=q;
  m.girder.strut(up(s[0],h-.874),up(s[1],h-.874),.462,4,.295);
  for(const d of paired?[.22,.78]:[.5]){
    const a=between(...s,d);
    m.girder.strut(up(a,.26),up(a,h-.943),paired?.281:.414,8);
    m.steel.strut(up(a,h-1.173),up(a,h-.927),paired?.337:.47,8);
    m.pale.strut(up(a,.19),up(a,.565),paired?.493:.635,8);
    for(const k of [-.182,.182]) {
      m.girder.strut(up(a,h-1.998),up(between(...s,d+k),h-.978),.147);
    }
  }
}

function northStairs(q:Shore) {
  const {m,fill,stair,balustrade}=q;
  const b:Point=[127.76,-104.6];
  const bottom:Point=[132.58,-122.235];
  const a=between(bottom,b,.107);
  const c=between(a,b,.446),e=between(a,b,.554), t=angle(a,b);
  stair(a,c,grade,3.41,2.57,18);
  stair(e,b,3.41,deck,2.57,18);
  const end=(x:Point,s:number)=>offset(...x,t,0,s*1.285);
  fill(m.flag,[end(bottom,-1),end(a,-1),end(a,1),end(bottom,1)],grade+.018);
  fill(m.flag,[end(c,-1),end(e,-1),end(e,1),end(c,1)],3.41,3.232);
  for(const d of [-1,1])balustrade(end(c,d),end(e,d),3.41,3.41,false);
  m.girder.strut(up(c,.194),up(c,3.3),.219,7);
  const l=profile(-101.76)[1],r=profile(-98.61)[1];
  const p:Point=[126,-98.59];
  const approach:Plan=[end(b,1),end(b,-1),l,r,p];
  fill(m.plank,approach,deck,deck-.342);
  balustrade(end(b,-1),l,deck);
  balustrade(r,p,deck);
  balustrade(p,end(b,1),deck);
  m.girder.strut(up([127.13,-99.61],.2),up([127.13,-99.61],deck-.305),.24,7);
}

export function skywalk(q:Shore) {
  const {m,balustrade}=q;
  // Cut actual gaps for the two cranes, the museum, pavilion and
  // northern landing. Never run the long glass panes across a junction.
  const gaps:[number,number,number][]=[
    [1,-101.76,-98.61],[0,-66.854,-64.09],[1,-67.127,-63.817],
    [1,13.998,17.228],[1,84.756,87.954],[0,238.68,241.456],
  ];
  const stops=[...spine.map(p=>p[1]),...gaps.flatMap(([ ,u,v])=>[u,v]),274.33].sort((a,b)=>a-b);
  for(let i=1;i<stops.length;i++){
    const lo=stops[i-1],hi=stops[i],mid=(lo+hi)*.5;
    const open=(s:number)=>gaps.some(([d,a,b])=>d===s&&mid>a&&mid<b);
    span(q,profile(lo),profile(hi),level(lo),level(hi),[open(0),open(1)]);
  }
  const near=section(0);
  balustrade(...near,deck);
  for(const v of [-114.3,-100.6,-86.14,-72.73,-65.45,-54.18,-42.5,-30.83,-18.64,-6.63,
    3.9,15.57,28.7,42.15,53,65.44,78.25,90.88,103.35,116.4,129.64,142.88,156.12,
    169.36,184.41,195.55,207.8,220.6,233.6,246.8,260.4,273.6,286.87,296.64]){
    support(q,profile(v),level(v));
  }
  // End railings return beside the narrower flight where the approach
  // slopes gradually down towards the final twenty risers.
  const far=section(spine.length-1);
  const high=middle(far), low=between([139.667,303.756],high,.112);
  q.stair(low,high,grade,southGrade,2.87,20);
  balustrade(far[0],offset(...high,angle(low,high),0,1.435),southGrade);
  balustrade(offset(...high,angle(low,high),0,-1.435),far[1],southGrade);
  northStairs(q);

  const side=(a:number,b:number,s:number):Section=>[profile(a)[s],profile(b)[s]];
  // Wing to the museum doorway, 3.2 m clear at the landing.
  const toMuseum:Section=[[73.1,15],[73.1,18.2]];
  const joint=side(13.998,17.228,1);
  span(q,toMuseum,joint,deck,deck);
  for(const t of [.25,.52,.816]){
    support(q,[between(toMuseum[0],joint[0],t),between(toMuseum[1],joint[1],t)],deck,false);
  }
  // Transverse metal approach retained at the former belt transfer point.
  const transfer:Section=[[58.658,-67.712],[58.658,-64.484]];
  const pier=side(-67.127,-63.817,1);
  span(q,transfer,pier,deck,deck);
  balustrade(...transfer,deck);
  for(let i=0;i<=5;i++) {
    const t=(i+.12)/6;
    support(q,[between(transfer[0],pier[0],t),between(transfer[1],pier[1],t)],deck,i!==0);
  }
  // Two shorter spurs terminate on the viewing platforms. The old
  // maintenance flights above them are guarded, outside the public path.
  for(const north of [true,false]) {
    const {at}=craneFrame(north);
    const join=north?side(-66.854,-64.09,0):side(238.68,241.456,0);
    const base:Section=[at(-5.73,-1.38),at(-5.73,1.38)];
    span(q,join,base,deck,deck);
    support(q,[between(join[0],base[0],.5),between(join[1],base[1],.5)],deck,false);
    const axis=middle(join);
    m.amber.strut(up(axis,deck-.328),up(middle(base),deck-.328),.048);
  }
  // The small building stands slightly apart from the upper walk.
  span(q,[[104.1,84.756],[104.1,87.954]],side(84.756,87.954,1),deck,deck);
}
