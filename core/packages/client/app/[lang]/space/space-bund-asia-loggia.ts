import { ribbon, type Face, type Plan } from './space-shanghai-block';
import { arc, arch, axes, centre, each, inset, pitch, rect, shadow, sides, upperDeck, type Yard } from './space-bund-asia-masonry';
import { channel, sash } from './space-bund-asia-street';
import { ionic } from './space-bund-asia-portico';

const decks = [8.771,12.568,16.372,upperDeck,23.742];
const r = 1.742;
const spring = 17.087;

// The floor plates and paired casements sit nearly three metres behind
// the piers. At the fifth floor the windows are seen under the arches.
function casements(k: Yard, f: Face, river: boolean) {
  const {m,box,skin} = k;
  const openings: Plan[] = [];
  for (const [i,deck] of decks.entries()) {
    const lo = deck+.058;
    const hi = deck + [2.32,2.247,2.594,1.973,2.453][i];
    for (const x of axes) {
      for (const side of sides) {
        const u=x+side*.968;
        openings.push(rect(u,lo,hi,1.516));
        const glass = i===0 ? null : (i===1&&x>0)||(i===3&&!river&&x===0) ? m.lit : m.cool;
        // One working pair of leaves per loggia opens into the museum.
        if (i!==0 || x!==0 || side!==1) sash(k,f,u,lo,hi,1.516,shadow-.19,glass,3,3);
        box(f,u,hi+.071,shadow+.021,1.824,.127,.184,m.stucco);
        box(f,u,hi+.143,shadow+.019,.313,.267,.246,m.cut);
      }
    }
    box(f,0,hi+.531,shadow+.041,2*centre,.104,.159,m.stucco);
  }
  skin(f,rect(0,8.52,27.751,2*centre),openings,shadow,.208,m.shade);
  for (const sign of sides) {
    // Turn inwards at the two ends of the balcony. Seen lengthwise the
    // upper ironwork meets a tall dark, divided door beneath the cornice.
    const end: Face=(u,y,d=0)=>f(sign*(centre-.026-d),y,(shadow+inset)/2+sign*u);
    const lights = decks.slice(3).map(y=>rect(0,y+.038,y+2.411,1.622));
    skin(end,rect(0,8.804,27.645,inset-shadow+.028),lights,0,.159,m.shade,m.stucco);
    for (const y of decks.slice(3)) {
      sash(k,end,0,y+.038,y+2.411,1.622,-.143,m.cool,4,5);
      box(end,0,y+2.513,.036,1.934,.179,.196,m.limestone);
    }
  }
}

function balusters(k: Yard, f: Face, x: number, y: number) {
  const {m,box,turn} = k;
  const z = inset-.112;
  box(f,x,y+.086,z,2*r+.036,.193,.293,m.cut);
  box(f,x,y+.709,z,2*r+.042,.149,.285,m.lip);
  for (const s of sides) box(f,x+s*.722,y+.415,z,.244,.514,.231,m.limestone);
  // Three separated groups of turned balusters per opening.
  for (const j of [-6,-5,-4,-2,-1,0,1,2,4,5,6]) {
    turn(f,x+j*.248,y,z,[[.078,.163],[.046,.291],[.089,.401],[.048,.536],[.077,.641]],m.lip,6);
  }
}

function arcade(k: Yard, f: Face) {
  const {m,box,skin,slab} = k;
  const windows = axes.map(x=>arch(x,8.834,spring,r));
  skin(f,rect(0,8.723,20.216,2*centre),windows,inset,.752,m.limestone,m.cut,m.shade);
  for (const j of each(23)) {
    const y=9.237+j*.452;
    const d=y-spring;
    const radius=d<=0 ? r : Math.sqrt(Math.max(0,(r+.583)**2-d*d));
    channel(k,f,-centre,centre,y,inset,radius?axes.map(x=>[x,radius]):[]);
  }
  for (const x of axes) {
    for (const i of each(13)) {
      const a=(i/13-.5)*Math.PI+.004, b=((i+1)/13-.5)*Math.PI-.004;
      const shape = [...arc(x,spring,r,a,b,2),...arc(x,spring,r+.593,b,a,2)];
      slab(f,shape,inset-.012,.049,m.limestone);
    }
    slab(f,[[x-.122,18.814],[x+.122,18.814],[x+.245,20.245],[x-.245,20.245]],
      inset+.038,.142,m.cut);
    for (let j=0;j<3;j++) balusters(k,f,x,decks[j]);
  }
  for (const y of decks.slice(0,3)) {
    box(f,0,y-.173,(inset+shadow)/2,centre*2-.017,.342,inset-shadow-.036,m.stucco);
    box(f,0,y-.297,inset-.272,centre*2-.012,.106,.435,m.cut);
  }
}

// The upper and lower rails already close the baluster ends.
function post(k: Yard, f: Face, x: number, lo: number, hi: number, z: number, w: number, d: number) {
  const ring=(y:number)=>[
    f(x-w/2,y,z-d/2),f(x-w/2,y,z+d/2),f(x+w/2,y,z+d/2),f(x+w/2,y,z-d/2),f(x-w/2,y,z-d/2),
  ];
  ribbon(k.g,ring(hi),ring(lo),k.m.iron);
}

function lowerRailing(k: Yard, f: Face, x: number) {
  const {m,box,beam} = k;
  const z=inset-.216, y=upperDeck;
  const h=(a:number)=>y+.696+.16*(a/1.934)**2;
  for (const i of each(12)) {
    const a=(i/6-1)*1.934,b=a+1.934/6;
    beam(f,[x+a,h(a),z],[x+b,h(b),z],.051,m.iron);
    for (const dx of [a,a+.161]) post(k,f,x+dx,y,h(dx),z,.024,.036);
  }
  box(f,x,y+.131,z,3.925,.049,.074,m.iron);
  for (const s of sides) {
    const a=x+s*1.934;
    box(f,a,y+.493,z,.083,1.039,.083,m.iron);
    box(f,a,y+.974,z,.123,.12,.123,m.zinc);
    const b=x+s*.86;
    box(f,b,y+.636,z-.031,1.106,.053,.127,m.iron);
    beam(f,[b-s*.502,y+.151,z+.062],[b+s*.502,y+.626,z+.062],.042,m.iron);
    beam(f,[b+s*.502,y+.151,z+.061],[b-s*.502,y+.626,z+.061],.042,m.iron);
  }
}

function crescent(k: Yard, f: Face, x: number) {
  const {g,m} = k;
  const y = decks[4];
  const end=Math.min(centre-x,pitch/2), start=Math.max(-centre-x,-pitch/2);
  const front = (u:number) => inset-.581+.774*(1-(u/(pitch/2))**2);
  const points=each(25).map(i=>start+(end-start)*i/24);
  const edge=(h:number,d=0)=>points.map(u=>f(x+u,y+h,front(u)+d));
  const inner=(h:number,back:number)=>points.map(u=>f(x+u,y+h,back));
  ribbon(g,edge(-.037),edge(-.329),m.lip);
  ribbon(g,edge(-.158,.027),edge(-.192,.027),m.cut);
  ribbon(g,inner(-.037,shadow),edge(-.037),m.stucco);
  ribbon(g,edge(-.329),inner(-.329,shadow),m.limestone);
  // Black iron follows the bow of the slab, including its raised top
  // cap and two thin rails below. Join the top at the columns.
  for (const h of [.083,.796,.974]) {
    const high=h+.034, low=h-.026;
    const a=-.142,b=-.062;
    ribbon(g,edge(high,b),edge(low,b),m.iron);
    ribbon(g,edge(low,a),edge(high,a),m.iron);
    ribbon(g,edge(high,a),edge(high,b),h>.9?m.zinc:m.iron);
    ribbon(g,edge(low,b),edge(low,a),m.iron);
  }
  for (const i of each(29)) {
    const u=(i/28-.5)*4.382;
    const width=i%7===0?.071:.028;
    post(k,f,x+u,y-.05,y+.977,front(u)-.104,width,width+.007);
  }
}

export function loggia(k: Yard, f: Face, river: boolean) {
  const {m,box,turn} = k;
  casements(k,f,river);
  arcade(k,f);
  box(f,0,20.031,(shadow+inset)/2,centre*2+.032,.613,inset-shadow+.088,m.limestone);
  box(f,0,20.241,(shadow+inset)/2+.212,centre*2+.022,.234,inset-shadow+.55,m.cut);
  for (const x of axes) {
    lowerRailing(k,f,x);
    crescent(k,f,x);
  }
  for (const side of sides) {
    for (const u of [2.078,3.162,7.261]) ionic(k,f,u*side,inset+.017,upperDeck,27.124,.332);
    for (const y of [20.507,27.067]) {
      turn(f,side*7.261,y,inset+.017,[[.368,-.062],[.399,0],[.392,.058]],m.cut,14);
    }
  }
  box(f,0,28.456,(inset+shadow)*.5,2*centre,2.688,inset-shadow,m.stucco);
  for (const z of [shadow+.207,inset-.394]) {
    box(f,0,27.057,z,2*centre-.041,.148,.303,m.limestone);
    for (const i of each(39)) box(f,(i-19)*.396,26.907,z,.194,.166,.184,m.cut);
  }
  for (const [y,h,d] of [[27.152,.161,.179],[27.318,.128,.135],[27.742,.109,.168],[28.18,.161,.204]]) {
    box(f,0,y,inset+d/2,2*centre,h,d,m.lip);
  }
}
