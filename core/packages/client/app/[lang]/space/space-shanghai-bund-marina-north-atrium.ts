import { localFace, type Face } from './space-shanghai-block';
import { atriumRoof, axis, box, east, portal, rear, skin, west,
  type Site } from './space-shanghai-bund-marina-north-kit';

// Tim Griffith's B15 atrium photograph shows alternating open metal
// balconies, three panel joints underneath, and horizontal screen rails.
// Keep these as real projections into the void, clear of the opposite wall.
function balcony({m}: Site, f:Face, u:number, y:number, small:boolean) {
  const a=small?1.27:2.008, d=small?1.74:2.011;
  const top=y+1.27;
  box(m.pale,u-a,u+a,y-.278,y+.064,.009,d,f);
  for (const x of [u-a/3,u+a/3]) {
    box(m.charcoal,x-.014,x+.014,y-.292,y-.277,.007,d+.006,f,'posts');
  }
  for (const v of [.508,d-.076]) {
    box(m.charcoal,u-a,u+a,y-.292,y-.275,v-.012,v+.012,f,'rails');
  }
  box(m.steel,u-a-.013,u+a+.013,y+.051,y+.131,d-.108,d+.046,f);
  for(let j=0;j<4;j++) {
    const x=u-a+.03+(2*a-.06)*j/3;
    box(m.nickel,x-.034,x+.034,y+.064,top,d-.064,d+.008,f,'posts');
  }
  for(const x of [u-a+.03,u+a-.03]){
    for(const v of [.47,d*.61]) box(m.nickel,x-.032,x+.032,y+.064,top,v-.031,v+.031,f,'posts');
    box(m.nickel,x-.042,x+.042,top-.021,top+.031,.264,d-.012,f);
  }
  for(let j=0;j<12;j++) {
    const h=y+.161+j*.097;
    box(j===11?m.pale:m.nickel,u-a-.021,u+a+.021,h-.024,h+.026,d+.002,d+.054,f);
    for(const x of [u-a-.009,u+a+.009])
      box(m.nickel,x-.025,x+.025,h-.022,h+.023,.167,d+.008,f);
  }
}

function facade(site:Site, front:boolean) {
  const {m}=site;
  const bottom=west.levels[0]-1.302, width=east.left-west.right;
  const f=localFace(axis,front?portal:rear+.19,front?0:Math.PI);
  const a=width/2;
  skin(m.shade,f,-a,a,bottom,atriumRoof,.017);
  for(let i=0;i<=6;i++) {
    const x=-a+i*width/6;
    const b=i===0||i===6?.09:.036;
    box(m.silver,x-b,x+b,bottom-.011,atriumRoof,-.168,.061,f,'posts');
    box(m.charcoal,x-.017,x+.017,bottom+.01,atriumRoof-.01,.06,.079,f,'posts');
  }
  for(let i=0;i<=11;i++) {
    const y=bottom+(atriumRoof-bottom)*i/11;
    const h=i%2===0?.145:.059;
    if(front){
      // Light is confined to the edge of each beam. Leave the vision
      // glass clear to see through to the offset balconies at night.
      skin(m.wash,f,-a+.03,a-.03,y-.312,y+.298,.13);
      if(i%2)box(m.blue,-a+.04,a-.04,y-.041,y+.036,.083,.104,f,'rails');
    }
    box(i%2===0?m.pale:m.silver,-a,a,y-h,y+h,-.369,.053,f,'rails');
    if (i%2===0) {
      box(m.blue,-a+.04,a-.04,y-.073,y+.068,.082,.107,f,'rails');
      box(m.silver,-a+.016,a-.016,y-.169,y-.132,-.377,-.046,f,'rails');
    }
  }
  for(const d of [-1,1]) {
    const x=d*(a-.217);
    if(front)skin(m.wash,f,x-.125,x+.125,bottom+.02,atriumRoof-.02,.127);
    m.nickel.strut(f(x,bottom-.277,-.294),f(x,atriumRoof,-.294),.123,8);
    for(let j=0;j<5;j++) {
      const y=bottom+(atriumRoof-bottom)*(2*j)/11;
      m.silver.strut(f(x,y,-.276),f(x,y+1.243,-.738),.058,6);
      m.silver.strut(f(x,y+1.243,-.738),f(x,y+2.459,-.276),.058,6);
      m.nickel.strut(f(x,y+1.243,-.736),f(x,y+1.243,-.213),.053,6);
    }
  }
}

export function atrium(site:Site) {
  const {m}=site;
  const lo=west.right, hi=east.left, h=atriumRoof;
  const south=portal+.035, north=rear+.165;
  facade(site,true);
  facade(site,false);

  // The translucent roof is supported by a ladder of rafters and edge
  // channels. The exposed sky remains visible from the central stair.
  m.clear.quad([lo,h,north],[lo,h,south],[hi,h,south],[hi,h,north]);
  for(const x of [lo+.09,hi-.09]) {
    box(m.silver,x-.147,x+.147,h-.324,h+.073,north,south);
    box(m.blue,x-.072,x+.072,h-.348,h-.322,north+.23,south-.23);
    for(const d of [-1,1]) {
      const z=d<0?north:south;
      m.nickel.chain([[x,h-1.263,z-.234*d],[x,h-.844,z-.306*d],
        [x,h-.555,z-.584*d],[x,h-.33,z-1.13*d]],.118,8);
    }
  }
  for (let i=0;i<=13;i++) {
    const z=north+(south-north)*i/13;
    box(m.pale,lo+.118,hi-.118,h-.25,h+.025,z-.067,z+.067,undefined,'rails');
    box(m.silver,lo+.111,hi-.111,h+.023,h+.068,z-.093,z+.093,undefined,'rails');
  }

  const left=localFace(lo,0,-Math.PI/2), right=localFace(hi,0,Math.PI/2);
  for (const [level,z] of [[0,-28.39],[1,-18.9],[1,-24.33],[2,-11.92],[3,-21.03],[4,-14.91]]) {
    balcony(site,left,-z,west.levels[level],level===2||level===4);
  }
  for (const [level,z] of [[1,-10.18],[2,-20.26],[3,-24.43],[4,-14.28],[4,-28.55],[5,-14.28]]) {
    balcony(site,right,z,east.levels[level],level===4||level===5);
  }
}
