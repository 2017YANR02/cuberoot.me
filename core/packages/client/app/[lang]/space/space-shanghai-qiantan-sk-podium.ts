import { front, length, type Point } from './space-shanghai-block';
import { eastWall, frontWall, pair, podiumTop, rectPlan, retail, type Sk } from './space-shanghai-qiantan-sk-kit';

// The retail frontage uses two lights per bay. Above the recessed shops
// the lower sheet leans out into the small triangular white knee seen on
// the south-west corner. Higher glazing is vertical and less reflective.
function upper(k:Sk, a:Point, b:Point, index:number) {
  const {m,pane,panel} = k;
  const f=front(a,b), w=length(a,b), count=Math.round(w/3.82), pitch=w/count;
  const lo=5.543, knee=7.461, belt=10.13, hi=podiumTop-.16;
  const l=-w/2, r=w/2;
  const u=index*48;
  const corner=.345;
  m.shop.quad(f(r,lo),f(r,knee,-corner),f(l,knee,-corner),f(l,lo),u,.018,u+count*2,.462);
  pane(m.shop,f,l,r,knee,hi,-corner,u,.462,u+count*2,2.017);
  for(let j=0;j<count;j++) {
    const x=l+pitch*j;
    m.snow.triangle(f(x,lo,.038),f(x+pitch*.455,lo,.038),f(x,knee,-.284));
    m.snow.strut(f(x,lo,.047),f(x,knee,-.235),.131,4,.119);
    m.reveal.strut(f(x+pitch/2,lo,.009),f(x+pitch/2,knee,-.324),.039,4,.056);
    panel(m.snow,f,x,(hi+knee)/2,-.241,.126,hi-knee,.204);
    // Narrow mullions between major ribs sit flush with the glazing.
    pane(m.steel,f,x+pitch/2-.022,x+pitch/2+.022,knee,hi,-.292);
  }
  panel(m.frame,f,0,5.374,-.446,w,.249,1.222);
  panel(m.steel,f,0,5.494,.029,w,.142,.219);
  panel(m.trim,f,0,5.491,.158,w-.042,.069,.038);
  panel(m.steel,f,0,knee,-.313,w,.049,.116);
  panel(m.reveal,f,0,belt,-.274,w,.091,.126);
  panel(m.frame,f,0,13.416,-.31,w,.054,.091);
  panel(m.snow,f,0,podiumTop-.076,-.203,w,.211,.55);
  panel(m.clear,f,0,4.912,-.212,w,.602,.075);
  panel(m.steel,f,0,4.642,-.218,w,.091,.208);
}

function shopFront(k:Sk,a:Point,b:Point,index:number) {
  const {m,pane,panel}=k;
  const w=length(a,b), f=front(a,b), n=Math.round(w/2.248);
  const u=index*47;
  pane(m.shop,f,-w/2,w/2,.064,4.448,0,u,7.005,u+n,7.979);
  for(let i=0;i<n;i++) {
    const x=w*(i/n-.5);
    panel(m.frame,f,x,2.24,.035,.062,4.49,.119);
    if(i%7===2) {
      const mid=x+w/n/2;
      for(const d of pair) {
        panel(m.steel,f,mid+d*.871,1.574,.138,.087,3.14,.116);
        panel(m.steel,f,mid+d*.083,1.393,.214,.034,1.468,.065);
      }
      panel(m.steel,f,mid,3.122,.138,1.784,.078,.118);
      panel(m.frame,f,mid,1.587,.115,.059,3.071,.053);
      panel(m.light,f,mid,4.023,.073,2.05,.077,.11);
    }
  }
  panel(m.frame,f,0,.077,.013,w,.143,.154);
  panel(m.steel,f,0,4.441,.207,w,.115,.668);
  panel(m.black,f,0,4.523,.52,w,.089,1.062);
}

// Group the exposed mechanical grilles on the west and north returns,
// above the shop volume where there is no office tower.
function mechanical(k:Sk) {
  const {m,box,turn,disc}=k;
  for(let i=0;i<7;i++) {
    const z=-35.81+i*8.735;
    for (const x of [-41.63,-34.89]) {
      box(m.reveal,x,podiumTop+.277,z,5.766,.587,5.47);
      box(m.plant,x,podiumTop+.847,z,4.86,.818,4.713);
      turn(m.reveal,[x,podiumTop+1.2,z],[[1.841,0],[1.94,.236],[1.848,.331],[1.667,.331],[1.67,.04]],12);
      disc(m.frame,[x,podiumTop+1.25,z],1.67,.059,12);
      for(const a of [-1.2,-.6,0,.6,1.2]) {
        box(m.steel,x+a,podiumTop+1.373,z,.066,.114,2*Math.sqrt(2.799-a*a));
      }
    }
  }
  for(const x of [-46.38,-45.79,-30.628,-30.09]) {
    m.steel.strut([x,podiumTop+.66,-39.85],[x,podiumTop+.66,20.053],.311,8);
    for(let j=0;j<7;j++) box(m.frame,x,podiumTop+.279,-36+j*8.591,.676,.593,.195);
  }
  for(let j=0;j<8;j++) {
    const x=-20.675+5.527*j;
    box(m.plant,x,podiumTop+.789,-42.77,4.069,1.613,3.752);
    box(m.snow,x,podiumTop+1.594,-42.77,4.198,.184,3.863);
  }
}

export function podium(k:Sk) {
  const {m,box,slab}=k;
  const {west:w,east:e,south:s,north:n}=retail;
  const ring = rectPlan(w,e,n,s);
  slab(m.reveal,ring,podiumTop,.364);
  slab(m.frame,rectPlan(w+.272,e-.272,n+.272,s-.272),5.302,.273,[rectPlan(-21.85,21.73,-8.34,21.79)]);
  // Leave the south-east lobby entirely open above L01. The overhang
  // slab is cut around it instead of hiding a board inside the high hall.
  // The adjacent commercial floors do not contribute walkable interiors.
  const storefront = rectPlan(w+1.14,eastWall,n+1.19,frontWall);
  for(let i=0;i<4;i++) {
    const j=(i+1)%4;
    upper(k,ring[i],ring[j],i);
    const a=storefront[i], b=storefront[j];
    if(i===1) shopFront(k,a,[eastWall,-8.34],i);
    else if(i===2) shopFront(k,[-21.845,frontWall],b,i);
    else shopFront(k,a,b,i);
  }
  for(const [x,z] of ring) box(m.snow,x,11.423,z,.318,11.926,.319);
  mechanical(k);
}
