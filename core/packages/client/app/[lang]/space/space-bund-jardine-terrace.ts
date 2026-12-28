import { front, length, type Face, type Plan } from './space-shanghai-block';
import { bundFlag } from './space-bund-flag';
import { skyBar } from './space-bund-jardine-bar';
import { level8, level9, seq, shifted, signs, type Kit } from './space-bund-jardine-kit';

function parapet(k:Kit,f:Face) {
  const {m,box,lip,section,turn}=k;
  box(f,0,32.397,-7.956,15.284,3.744,15.251,m.stone);
  box(f,0,34.266,-7.934,15.515,.183,15.387,m.edge);
  box(f,0,32.556,-.155,15.576,3.786,.403,m.edge);
  box(f,0,34.342,-.131,15.833,.176,.672,m.warm);
  box(f,0,34.489,-.102,16.038,.162,.858,m.edge);
  box(f,0,34.665,-.178,6.423,.391,.917,m.stone);
  box(f,0,34.901,-.157,6.667,.142,1.084,m.edge);
  for(const s of signs){
    section(f,[[s*7.678,30.792],[s*9.128,30.792],[s*9.128,31.352],
      [s*8.782,31.42],[s*8.415,31.592],[s*8.076,31.958],[s*7.845,32.455],
      [s*7.775,33.096],[s*7.678,33.096]],-.521,.564,m.edge);
    lip(f,s*5.249,32.722,.081,3.128,1.683,.051,m.rock);
    lip(f,s*5.249,32.722,.095,3.002,1.547,.017,m.edge);
    lip(f,s*2.496,33.414,.32,.483,2.36,.344,m.warm);
    lip(f,s*2.496,33.524,.372,.346,1.623,.069,m.edge);
    for(const y of [32.459,34.321])lip(f,s*2.496,y,.418,.559,.282,.38,m.edge);
  }
  for(const j of seq(16))lip(f,(j-7.5)*.287,34.328,.279,.144,.219,.26,m.edge);
  for(const x of [-7.2,-4.8,-1.67,1.67,4.8,7.2]){
    box(f,x,31.112,.257,.052,.499,.079,m.steel);
    box(f,x,31.324,.18,.244,.123,.24,m.iron);
    box(f,x,31.389,.157,.21,.027,.141,m.alcove);
  }
  // Bell-shaped flagstaff socket directly behind the raised central panel.
  box(f,0,34.814,-1.027,2.622,.86,1.101,m.stone);
  turn(f,0,-1.036,[[.516,35.195],[.6,35.28],[.579,35.367],[.268,35.632],[.181,35.817],
    [.162,36.002],[.082,36.033]],m.warm,16);
  bundFlag(k.g,k.finish,f(0,35.942,-1.036),5.139,2.127);
  for(const s of signs){
    const fixture=shifted(f,s*1.652,-1.023,s*.31);
    box(fixture,0,34.511,0,.291,.126,.306,m.shadow);
    box(fixture,0,34.684,0,.066,.29,.067,m.steel);
    box(fixture,0,34.824,0,.282,.056,.051,m.iron);
    const lamp:Face=(x,y,z=0)=>fixture(x,34.855+y*.799+z*.601,-y*.601+z*.799);
    box(lamp,0,0,0,.26,.181,.167,m.steel);
    lip(lamp,0,0,.113,.204,.129,.04,m.alcove);
    const wing=shifted(f,7.65*s,-7.934,-s*Math.PI/2);
    for(const i of seq(6)){
      const x=(i-2.5)*2.312;
      lip(wing,x,32.117,.048,2.136,2.925,.09,m.window[i%3]);
      for(const d of signs)lip(wing,x+d*1.059,32.117,.092,.072,2.935,.086,m.bronze);
      lip(wing,x,32.883,.108,2.129,.062,.077,m.bronze);
    }
  }
}

function glassRail(k:Kit,f:Face,w:number) {
  const {m,rect,box}=k;
  const n=Math.ceil(w/1.553);
  box(f,0,.096,0,w,.205,.121,m.iron);
  for(const j of seq(n)){
    rect(f,w*((j+.5)/n-.5),.653,0,w/n-.018,1.037,m.clear);
    box(f,w*(j/n-.5),.578,-.028,.051,1.134,.062,m.steel);
  }
  box(f,0,1.177,0,w,.022,.04,m.steel);
}

function decks(k:Kit,base:Face) {
  const {m,box,quad}=k;
  for(const i of [8,9]){
    const wide=i===8,w=wide?44.11:15.37,d=wide?18.39:14.957;
    const z=wide?-9.901:-8.119;
    const f=shifted(base,0,z,0,wide?level8:level9);
    box(f,0,-.094,0,w,.16,d,m.wood);
    quad(f,m.chestnut,[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]);
    for(const s of signs){
      glassRail(k,shifted(f,s*(w/2-.097),0,-s*Math.PI/2),d-.195);
      const l=wide?7.83:1.362;
      glassRail(k,shifted(f,s*(l+w/2-.101)/2,d/2-.1),w/2-.1-l);
    }
    if(wide)glassRail(k,shifted(f,0,-d/2+.161,Math.PI),w-.227);
    else for(const [l,r] of [[-7.558,3.138],[5.19,7.558]])
      glassRail(k,shifted(f,(l+r)/2,-d/2+.075,Math.PI),r-l);
  }
}

// The visitor route takes one flight from the lower dining terraces.
// Keep each tread separate and reserve a 2 m wide upper landing.
function stair(k:Kit,f:Face) {
  const {m,g,box}=k;
  const y0=level8,rise=level9-level8,n=22,tread=.29;
  for(const j of seq(n)){
    const x=(j+.5-n/2)*tread,h=(j+1)*rise/n;
    box(f,x,y0+h-.101,-16.433,tread,.2,1.636,m.wood);
    box(f,x-tread/2+.033,y0+h-.016,-16.433,.052,.04,1.623,m.alcove);
  }
  box(f,4.19,level9-.123,-16.43,1.999,.246,1.665,m.chestnut);
  for(const s of signs){
    const z=-16.433+s*.77;
    g.beam(f(-3.19,y0+.016,z),f(3.19,level9-.092,z),.167,m.iron);
    for(const j of [0,4,8,12,16,21]){
      const x=(j+.5-n/2)*tread,y=y0+(j+1)*rise/n;
      box(f,x,y+.472,z,.051,.951,.047,m.steel);
    }
    g.beam(f(-3.074,y0+1.129,z),f(3.092,level9+.973,z),.067,m.bronze);
    box(f,5.117,level8+rise*.5,z,.127,rise,.127,m.iron);
  }
  glassRail(k,shifted(f,4.148,-17.189,Math.PI,level9),2.079);
  glassRail(k,shifted(f,5.121,-16.343,-Math.PI/2,level9),1.683);
}

// Low plant on the two rear service wings. The sizes and setbacks are
// estimates. Neither enclosure rises into the riverfront parapet profile.
function serviceRoofs(k:Kit,f:Face){
  const {m,box,lip,rect,cyl}=k;
  for(const [x,z,angle,n] of [[-12.062,-33.542,-.021,2],[17.636,-36.489,.096,3]]){
    const roof=shifted(f,x,z,angle,level8-.12);
    const span=1.486*n;
    box(roof,0,.074,0,span+.673,.162,3.023,m.shadow);
    box(roof,0,.788,0,span,1.322,2.36,m.steel);
    for(const i of seq(n)){
      const u=(i-(n-1)/2)*1.486;
      cyl(roof,u,1.45,.334,.541,.163,m.steel,.581,12);
      cyl(roof,u,1.539,.334,.522,.021,m.iron,.522,12);
      for(const s of signs)box(roof,u,1.571,.334+s*.22,.946,.043,.045,m.steel);
      for(const side of signs){
        const panel=shifted(roof,u,side*1.18,side<0?Math.PI:0);
        rect(panel,0,.792,.011,1.349,1.093,m.iron);
        for(const j of seq(8))lip(panel,0,.32+.134*j,.067,1.346,.044,.068,m.steel,'rail');
      }
    }
    box(roof,0,.769,-2.086,span-.303,.728,1.91,m.steel);
    box(roof,0,.533,-2.703,span-.451,1.113,.638,m.steel);
    box(roof,0,.063,-2.741,span+.104,.168,1.131,m.shadow);
    const walk=span/2+.782;
    box(roof,walk,.027,3.185,.884,.067,10.223,m.pavement);
    for(const t of [2.124,4.583,7.014]){
      box(roof,0,.134,t,.424,.314,.398,m.shadow);
    }
    box(roof,0,.348,4.312,.332,.256,6.561,m.steel);
    box(roof,0,.193,7.478,.397,.422,.352,m.steel);
    box(roof,-walk,.121,3.58,1.285,.257,2.171,m.shadow);
    box(roof,-walk,.283,3.58,1.339,.096,2.187,m.steel);
  }
}

export function terraces(k:Kit,f:Face,p:Plan) {
  const {m,box}=k;
  parapet(k,f);
  decks(k,f);
  stair(k,f);
  skyBar(k,f);
  serviceRoofs(k,f);
  for(const i of seq(p.length)){
    const a=p[i],b=p[(i+1)%p.length],side=front(b,a),w=length(a,b);
    box(side,0,30.768,-.269,w,.49,.329,m.stone);
    box(side,0,31.002,-.265,w,.094,.408,m.edge);
  }
}
