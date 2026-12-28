import { localFace, type Point } from './space-shanghai-block';
import { band, deg, faceAt, polar, TAU, trim } from './space-shanghai-pearl-base-kit';
import { level as y, roof, type FlightKit } from './space-shanghai-pearl-orbit-kit';

// A freestanding, unbranded sculpture. Field reporting from the 98 m
// hall distinguishes the permanent gate and rocket from temporary exhibits.
// https://www.ali213.net/news/html/2026-8/1028839.html
const bearing = 335*deg, radius = 17.79;
const [cx,,cz] = polar(bearing,radius,y);
const centre:Point=[cx,cz];

function stand({m,pin,box}:FlightKit) {
  band(m.rim,[[1.61,y],[1.61,y+.086],[1.535,y+.166],[1.455,y+.166],
    [1.455,y+.264],[1.348,y+.362],[.97,y+.362]],48,0,TAU,centre);
  band(m.silver,[[.97,y+.361],[.778,y+.435],[.632,y+.435],
    [.488,y+.513],[.314,y+.513]],48,0,TAU,centre);
  trim(m.blue,1.45,1.494,y+.191,y+.224,48,0,TAU,centre);
  band(m.aqua,[[1.238,y+.366],[1.211,y+.366]],48,0,TAU,centre);
  pin(m.steel,[cx,y+.482,cz],[cx,y+1.102,cz],.321,28,.273);
  // A continuous low glass guard keeps the viewing route off the plinth.
  const n=32,r=1.906;
  band(m.glass,[[r,y+.123],[r,y+.917]],n,0,TAU,centre);
  trim(m.steel,r-.047,r+.047,y+.018,y+.133,n,0,TAU,centre);
  trim(m.silver,r-.031,r+.031,y+.916,y+.969,n,0,TAU,centre);
  for(let i=0;i<n;i+=2) {
    const f=faceAt(i*TAU/n,r,false,centre);
    box(m.steel,f,[.048,.92,.055],[0,y+.458,0]);
    box(m.rim,f,[.135,.086,.133],[0,y+.042,0]);
    for(const h of [.184,.836])box(m.silver,f,[.081,.057,.077],[0,y+h,0]);
  }
  for(let i=0;i<3;++i) {
    const a=i*TAU/3+.335;
    const f=faceAt(a,.616,false,centre);
    const foot=f(0,y+.418,.162);
    m.rim.strut(foot,f(0,y+1.074,-.224),.119);
    box(m.steel,f,[.146,.093,.307],[0,y+.436,.151]);
    pin(m.silver,f(-.121,y+.996,-.177),f(.121,y+.996,-.177),.088);
  }
}

function sculpture({m,pin}:FlightKit) {
  const body=(profile:Point[])=>profile.map(([r,h])=>[r,y+h] as Point);
  const belt=(r0:number,r1:number,h:number,l:number,orange=false)=>
    trim(orange?m.orange:m.rim,r0,r1,y+h,y+h+l,36,0,TAU,centre);
  band(m.plate,body([[.145,.916],[.371,.916],[.433,1.136],[.433,2.757],
    [.367,2.924],[.367,3.953],[.461,4.124],[.461,4.523],[.426,4.734],
    [.347,4.933],[.211,5.125],[.097,5.233],[.033,5.261]]),36,0,TAU,centre);
  pin(m.orange,[cx,y+5.251,cz],[cx,y+5.277,cz],.063,12,.022);
  belt(.424,.449,1.213,.108);
  belt(.426,.451,2.593,.056,true);
  belt(.357,.381,2.997,.121);
  belt(.361,.38,3.891,.053,true);
  belt(.453,.47,4.281,.038);
  for(let i=0;i<3;++i) {
    const a=i*TAU/3+.335;
    const f=faceAt(a,.422,false,centre);
    const [x,,z]=f(0,y,.036);
    const c:Point=[x,z];
    band(m.enamel,body([[.05,1.127],[.174,1.127],[.181,1.298],[.181,2.174],
      [.132,2.31],[.067,2.423],[.014,2.458]]),14,0,TAU,c);
    pin(m.orange,[x,y+1.096,z],[x,y+1.172,z],.182,14);
    pin(m.steel,[x,y+2.439,z],[x,y+2.472,z],.04,12,.013);
    // Raised rings and enamel strips are part of the display finish.
    trim(m.rim,.171,.19,y+2.016,y+2.066,14,0,TAU,c);
    const face=localFace(cx,cz,a+.815);
    m.orange.strut(face(.4,y+1.407),face(.4,y+2.434),.115,6);
  }
  for(let i=0;i<9;++i) {
    const t=TAU*i/9;
    const f=faceAt(t,.369,false,centre);
    m.steel.strut(f(0,y+3.188,-.004),f(0,y+3.813,-.004),.021);
  }
}

function plate({m,box}:FlightKit) {
  const f=faceAt(bearing-Math.PI/2,1.942,false,centre);
  const p=(u:number,v:number,d=0)=>f(u,y+1.119+v*.672+d*.74,.087-v*.74+d*.672);
  box(m.rim,f,[.512,.075,.193],[0,y+.989,.025]);
  for(const sign of [-1,1]) m.steel.strut(f(.227*sign,y+.943),p(.227*sign,.126,-.043),.047);
  m.rim.quad(p(-.369,-.183),p(.369,-.183),p(.369,.183),p(-.369,.183));
  m.rim.quad(p(.369,-.183,-.027),p(-.369,-.183,-.027),p(-.369,.183,-.027),p(.369,.183,-.027));
  for(const s of [-1,1]) {
    m.silver.strut(p(s*.369,-.183,-.013),p(s*.369,.183,-.013),.038);
    m.silver.strut(p(-.369,s*.183,-.013),p(.369,s*.183,-.013),.038);
  }
  // A diagrammatic elevation and ticks, without copied text or insignia.
  m.white.chain([p(-.257,-.128,.009),p(-.257,.067,.009),p(-.226,.124,.009),
    p(-.195,.067,.009),p(-.195,-.128,.009)],.009);
  m.aqua.strut(p(-.129,.098,.009),p(.168,.098,.009),.016);
  for(let i=0;i<4;++i) {
    const left=-.124+i*.104;
    m.steel.strut(p(left,-.102,.009),p(left,.028,.009),.006);
    for(let j=0;j<3;++j)m.silver.strut(p(left+.021,.02-j*.044,.009),
      p(left+.046+(i+j)%3*.015,.02-j*.044,.009),.008);
  }
}

export function rocket(k:FlightKit) {
  stand(k);
  sculpture(k);
  plate(k);
  // The lamp plugs into a physical crossbar, clear of the aluminium edge.
  const s=faceAt(327*deg,19.607);
  k.box(k.m.rim,s,[.614,.163,.45],[0,roof-.075,0]);
  k.spot(s(0,roof-.157,0),.179,true);
}
