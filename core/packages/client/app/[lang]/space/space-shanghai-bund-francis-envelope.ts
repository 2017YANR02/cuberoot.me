import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, back, branch, crossing, eave, floor, half, indexes, north, pavement, pi, piers, rect, ridge, ring, signs, south, spring, transom, walls, type Workshop } from './space-shanghai-bund-francis-kit';
import type { Vec3 } from './space-state';

export const pitch=(ridge-eave)/half;
export const shoulder=branch+.51;
const westEast=(s:number,x:number)=>localFace(s*x,0,-s*pi/2);
const yRoof=(x:number)=>ridge-pitch*x;
const step=piers[0], lastEave=yRoof(back);

// Half-round side windows above the string course. The roof is a single
// pitched roof with cross gables, so there is no clerestory or dome.
function fanlight(k:Workshop,f:Face,x:number,y:number,r:number,h:number) {
  const { m,box,panel,band }=k;
  const light=(dr:number)=>arc(x,y,r+dr,h+dr,16);
  const rim=(t:number)=>arc(x,y,r*t,h*t,16);
  panel(m.glass,f,light(.008),-.249,0);
  band(m.stone,f,light(0),light(.178),-.064,.13);
  band(m.trim,f,light(-.035),light(.185),-.683,.088);
  band(m.iron,f,light(-.081),light(.027),-.277,.117);
  band(m.wine,f,rim(.85),rim(.894),-.244,.033);
  band(m.bronze,f,rim(.484),rim(.513),-.258,.071);
  band(m.gold,f,rim(.193),rim(.224),-.242,.048);
  // Small lozenges of colour interrupt the clear glass. The transept
  // lights have a darker, less colourful outer ring than the aisles.
  for(const i of indexes(16)) {
    const a=pi*(i+.5)/16,b=pi/32;
    const p=(t:number,v:number) => f(x+r*t*Math.cos(a+b*v),y+h*t*Math.sin(a+b*v),-.241);
    const paint=y===spring?m.bronze:i%3===1?m.leaves:m.blue;
    paint.quad(p(.52,0),p(.66,-.87),p(.848,0),p(.66,.87));
    (i%2?m.ochre:m.blue).triangle(p(.794,.88),p(.841,.06),p(.849,.916));
    m.iron.quad(p(.915,-.94),p(.915,.94),p(.938,.91),p(.938,-.91));
  }
  for(let i=1;i<16;i++) {
    const u=pi*i/16;
    const p=(t:number,a=u):Point=>[x+r*t*Math.cos(a),y+h*t*Math.sin(a)];
    k.stroke(m.iron,f,p(i%2===1?.504:.21),p(1),i%2===1?.033:.053,-.223);
    const t=(i-.5)*pi/16;
    const p0=p(.5,t);
    k.stroke(m.bronze,f,p0,p(.631),.029,-.216);
    k.stroke(m.bronze,f,p0,p(.631,u-pi/16),.029,-.216);
  }
  box(m.dark,x,y+.022,-.213,2*r+.208,.098,.176,f);
  box(m.stone,x,y-.063,-.302,2*r+.451,.128,.949,f);
}

function oculus(k:Workshop,f:Face,x:number) {
  const { m,panel,band,box }=k;
  const y=14.018,r=.921;
  const circle=(q:number)=>ring(x,y,q,24);
  panel(m.glass,f,circle(r+.01),-.296,0);
  band(m.wall,f,circle(r-.009),circle(r+.114),-.048,.119,true);
  band(m.shade,f,circle(r-.082),circle(r+.002),-.31,.184,true);
  for(const i of [-2,-1,0,1,2]) {
    const u=i*.291,h=Math.sqrt(.856**2-u*u);
    box(m.trim,x+u,y,-.221,.058,h*2,.084,f);
    if(Math.abs(i)<2) box(m.grey,x,y+u,-.173,h*2,.041,.055,f);
  }
  return circle(r);
}

function side(k:Workshop,s:number) {
  const { m,box,panel }=k;
  const f=westEast(s,half);
  const q=(z:number)=>-z*s;
  const openings:Plan[]=[];
  const low=[(piers[0]+piers[1])/2,(piers[2]+piers[3])/2,(piers[3]+piers[4])/2,20.712];
  for (const z of low) {
    const r=z===low[3]?2.139:2.39;
    openings.push(arc(q(z),transom,r,r,16));
    fanlight(k,f,q(z),transom,r,r);
  }
  openings.push(arc(q(crossing),spring,3.873,3.34,16));
  fanlight(k,f,q(crossing),spring,3.873,3.34);
  openings.push(oculus(k,f,q(crossing)));
  const path:Plan=[
    [q(step),0],[q(south-.423),0],[q(south-.423),eave],
    [q(crossing+shoulder),eave],[q(crossing+shoulder),yRoof(shoulder)-.063],[q(crossing),ridge-.063],
    [q(crossing-shoulder),yRoof(shoulder)-.063],[q(crossing-shoulder),eave],[q(step),eave],
  ];
  panel(m.wall,f,path,-walls,walls,openings);
  for(const t of signs) {
    m.tile.strut(f(q(crossing),ridge-.082,0),f(q(crossing+t*shoulder),yRoof(shoulder)-.082,0),.179);
  }
  // Dressing courses are interrupted by the higher transept volume.
  for(const [a,b] of [[step,crossing-shoulder],[crossing+shoulder,south-.345]]) {
    const x=q((a+b)/2);
    for(const [y,h,d,mat] of [[9.022,.15,.189,m.stone],[9.225,.234,.231,m.wall],
      [9.393,.104,.294,m.stone],[9.455,.08,.355,m.shade]] as const)
      box(mat,x,y,.026,b-a,h,d,f);
    for(const y of [5.092,5.237]) box(m.trim,x,y,-.688,b-a,.128,.163,f);
  }
  for(const z of [crossing-shoulder,crossing+shoulder]) box(m.wall,q(z),11.28,-.014,.245,3.734,.261,f);
  box(m.sill,q((step+south)/2),.467,.011,south-step,.508,.147,f);
  box(m.stone,q((step+south)/2),.781,.079,south-step,.126,.138,f);
  for (const u of [step+.74,piers[1]-.054,piers[2]+.053,piers[3],piers[4],south-1.06]) {
    box(m.wall,q(u),4.899,.012,.422,8.331,.198,f);
  }
  // The last bay steps in at the north, as shown in the survey.
  const n=westEast(s,back);
  const center=q((north+step)/2);
  const window=arc(center,transom,2.113,1.761,16);
  panel(m.wall,n,rect(center,step-north,0,lastEave-.057),-walls,walls,[window]);
  fanlight(k,n,center,transom,2.113,1.761);
  box(m.stone,q((north+step)/2),lastEave-.265,.033,step-north,.291,.283,n);
  box(m.sill,q((north+step)/2),.505,.02,step-north,.573,.146,n);
  const ret=localFace(0,step,pi);
  const x=(back+half-walls)/2,d=half+walls-back;
  // The return sits directly beneath the roof seam. Keep both ends
  // below the same pitch so its lime cap cannot show through the tiles.
  const u0=x-d/2,u1=x+d/2;
  panel(m.wall,ret,[[q(u0),0],[q(u1),0],[q(u1),yRoof(u1)-.057],[q(u0),yRoof(u0)-.057]],-.561,.561);
  box(m.stone,q(x),.474,.061,d,.604,.159,ret);
  // Two small side vestibules behind the façade. Limit their depth to
  // the mapped service lane. No off-site ancillary wing is inferred.
  const u=(half+16.05)/2, dz=5.816;
  const z=19.998, r=(16.05-half)/2;
  const peak:Vec3=[s*(half+.117),5.877,z];
  const corner=(b:number,t:number):Vec3=>[s*(u+b*(r+.182)),5.133,z+t*(dz/2+.175)];
  for(const t of signs) {
    const end=localFace(s*u,z+t*dz/2,t>0?0:pi);
    panel(m.wall,end,rect(0,2*r,0,5.155),-.292,.292);
    m.tile.triangle(corner(-1,t),peak,corner(1,t));
    m.tile.triangle(corner(t,-1),peak,corner(t,1));
    m.shade.strut(corner(-1,t),corner(1,t),.148);
    m.shade.strut(corner(t,1),corner(t,-1),.148);
    m.tile.strut(peak,corner(1,t),.101);
  }
  const out=westEast(s,16.05);
  const door=(w:number,b=.221):Plan=>[[q(z)-w,b],...arc(q(z),2.515,w,w,12),[q(z)+w,b]];
  panel(m.wall,out,rect(q(z),dz,0,5.154),-.378,.378,[door(.784)]);
  panel(m.dark,out,door(.793,.207),-.268,.109);
  k.band(m.stone,out,door(.782),door(.911),-.052,.107);
  for(const t of signs) {
    box(m.sill,q(z)+t*(dz/4+.462),.42,.019,dz/2-.924,.411,.143,out);
    box(m.wood,q(z)+.381*t,1.414,-.14,.724,2.14,.063,out);
    box(m.bronze,q(z)+.089*t,1.432,-.087,.052,.348,.062,out);
  }
  box(m.sill,q(z),.118,-.196,1.603,.236,.603,out);
  box(m.dark,q(z),2.481,-.062,1.587,.099,.18,out);
  box(m.stone,q(z),5.076,.042,dz+.169,.177,.211,out);
  box(m.wall,q(z),3.922,-1.208,dz,.167,2.357,out);
}

function roof(k:Workshop) {
  const { m,box,panel }=k;
  const depth=.165, over=.292, edge=half+over, rear=north-over;
  for(const s of signs) {
    const roofPoint=(x:number,z:number):Vec3=>[s*x,yRoof(x),z];
    for(const t of signs) {
      const a=crossing+t*shoulder,b=t>0?south-.427:step;
      // The two pitch planes meet at a valley. Cut both back to that
      // valley instead of intersecting a hidden longitudinal roof.
      m.tile.triangle(roofPoint(0,crossing),roofPoint(shoulder,a),roofPoint(0,a));
      m.tile.quad(roofPoint(0,a),roofPoint(edge,a),roofPoint(edge,b),roofPoint(0,b));
      m.iron.strut(roofPoint(0,crossing),roofPoint(shoulder,a),.103);
      const cross=(x:number,q:number):Vec3=>[s*x,yRoof(q),crossing+t*q];
      m.tile.quad(cross(0,0),cross(edge,0),cross(edge,shoulder),cross(shoulder,shoulder));
      m.tile.strut(cross(edge,0),cross(edge,shoulder),.177,4,.196);
      m.tile.strut(cross(shoulder,shoulder),cross(edge,shoulder),.149);
      const f=localFace(0,a,t>0?0:pi);
      panel(m.wall,f,[[s*t*shoulder,yRoof(shoulder)-.058],[s*t*half,eave-.06],[s*t*half,yRoof(shoulder)-.058]],-.19,.19);
      m.tile.strut(roofPoint(edge,a),roofPoint(edge,b),depth,4,.193);
      m.shade.strut(roofPoint(edge-.088,a),roofPoint(edge-.088,b),.091,6);
      // Narrow raised tile rolls running down the slope are visible
      // from the neighbouring taller buildings.
      for (const i of indexes(Math.floor(Math.abs(a-b)/.76))) {
        const z=a+t*(i+.49)*.76;
        const skip=t===1 && (Math.abs(z-7.28)<3.218||Math.abs(z-16.9)<3.218);
        m.tile.strut(roofPoint(.024,z),roofPoint(skip?4.61:edge,z),.036);
        if (skip) m.tile.strut(roofPoint(6.95,z),roofPoint(edge,z),.036);
      }
    }
    m.tile.quad(roofPoint(0,step),roofPoint(back+over,step),roofPoint(back+over,rear),roofPoint(0,rear));
    m.tile.strut(roofPoint(back+over,step),roofPoint(back+over,rear),.162);
    m.tile.strut(roofPoint(edge,step),roofPoint(back+over,step),.173);
    m.tile.strut(roofPoint(0,rear),roofPoint(back+over,rear),.187);
    m.tile.strut([0,ridge-.082,north],[s*back,lastEave-.082,north],.179);
    // Two long low eyebrow vents in each slope, visible in aerial views.
    for(const z of [7.28,16.9]) {
      const a=4.55,b=6.974,h=yRoof(a)-.064,halfLength=3.161;
      const f=westEast(s,b-.142);
      box(m.iron,-s*z,h-.6,.012,halfLength*2-.217,.704,.157,f);
      for (let i=0;i<5;i++) box(m.shade,-s*z,h-.995+.148*i,.076,halfLength*2-.287,.059,.141,f);
      box(m.stone,-s*z,h-.223,.036,halfLength*2-.096,.156,.198,f);
      for(const t of signs) {
        const g=localFace(0,z+t*(halfLength-.073),t>0?0:pi);
        panel(m.wall,g,[[s*t*a,yRoof(a)],[s*t*(b-.091),h-.129],[s*t*(b-.091),yRoof(b)-.066]],-.129,.129);
      }
      m.tile.quad([s*a,yRoof(a)+.046,z-halfLength],[s*b,h-.086,z-halfLength],
        [s*b,h-.086,z+halfLength],[s*a,yRoof(a)+.046,z+halfLength]);
    }
  }
  m.tile.strut([0,ridge,rear],[0,ridge,south-.272],.243,8);
  m.tile.strut([-edge,ridge,crossing],[edge,ridge,crossing],.241,8);
}

function court(k:Workshop) {
  const { box,shaft,m }=k;
  // Clear the service roads on the south and east. The pavement stops
  // short of the original road meshes and uses the same city datum.
  box(m.paving,0,.105,29.338,32.771,.21,6.062);
  for (const s of signs) {
    box(m.sill,s*13.606,.214,29.373,.189,.019,5.968);
    box(m.sill,s*7.746,.214,29.381,.165,.019,5.961);
    box(m.sill,s*2.196,.214,29.42,.172,.019,5.857);
    for(const x of [2.217,9.759]) {
      const a=s*x,z=27.016;
      shaft(m.shade,a,z,[[.244,pavement],[.344,.643],[.391,.658],[.382,.753],[.316,.752],[.312,.683],[0,.688]],10);
      shaft(m.dark,a,z,[[.072,.656],[.052,1.141]],6);
      for (const j of indexes(23)) {
        const t=2.4*j,r=.556-.009*j,y=1.277+.037*j;
        const p=(dx:number,dz:number,h:number):Vec3=>[a+dx*Math.cos(t)-dz*Math.sin(t),h,z+dx*Math.sin(t)+dz*Math.cos(t)];
        const q=p(.51*r,0,y),l=p(.51*r,.081,y-.069),u=p(.51*r,-.081,y-.069);
        for (const d of [l,u]) {
          m.leaves.triangle(p(0,0,.957),q,d);
          m.leaves.triangle(q,p(r,0,y-.17),d);
        }
      }
    }
  }
  for(const z of [28.641,31.946]) box(m.stone,0,.214,z,31.376,.013,.144);
}

export function envelope(k:Workshop) {
  const { box,panel,m }=k;
  // The aisle and sanctuary platforms have actual faces for walking.
  box(m.floor,0,floor/2,(south+piers[0])/2,half*2-.437,floor,south-piers[0]);
  box(m.floor,0,floor/2,(north+piers[0])/2,back*2-.411,floor,piers[0]-north+.006);
  panel(m.wall,localFace(0,north,pi),[[-back,0],[back,0],[back,lastEave-.063],[0,ridge-.063],[-back,lastEave-.063]],-walls,walls);
  for(const s of signs) side(k,s);
  roof(k);
  court(k);
}
