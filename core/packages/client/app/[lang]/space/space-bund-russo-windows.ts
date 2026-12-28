import { PlaneGeometry } from 'three';
import { onFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, both, offset, rect, steps, type BankKit } from './space-bund-russo-kit';
import type { bankReliefs } from './space-bund-russo-relief';

const centreBays = [-5.63, 0, 5.63];
const wingBays = [-12.74, 12.74];
const sideSpacing = [-.4,-.274,-.149,0,.149,.274,.4];
const rearSpacing = [-.397,-.218,0,.218,.397];
type Wall = 'east' | 'north' | 'south' | 'west';
type Relief = ReturnType<typeof bankReliefs>;
type Opening = { x: number; r: number; door: boolean };

export function bankWindows(k: BankKit, decoration: Relief) {
  const { m, box, flat, skin, edge, solid, rib, reveal, cornice } = k;
  const lowerHead = (x: number, r: number, t: number): Point => [x+t*r,2.28+.252*(1-t*t)];
  const segment = (x: number,r: number): Plan => [[x-r,.037],
    ...steps(11).map(i=>lowerHead(x,r,i/5-1)),[x+r,.037]];

  function grille(f: Face, r: number, main: boolean) {
    const p = segment(0,r);
    reveal(f,p,.011,-.353,m.inset);
    flat(f,0,1.274,-.374,2*r+.08,2.6,main?m.drape:m.dark);
    edge(f,p,-.348,p.map(([x,y])=>[x*.942,.93*y+.081]),-.316,m.iron);
    box(f,0,1.842,-.218,r*2,.083,.06,m.iron);
    box(f,0,.125,-.243,2*r,.093,.091,m.iron);
    const bars = main ? 13 : 9;
    for(let i=0;i<bars;i++){
      const x = (i-(bars-1)/2)*2*r/(bars+1);
      const h=lowerHead(0,r,x/r)[1]-.12;
      box(f,x,.077+h/2,-.245,i%3===0 ? .043 : .028,h,.043,m.iron);
    }
    if(!main)return;
    box(f,0,.737,-.226,2*r,.034,.035,m.graphite);
    box(f,0,1.647,-.208,2*r,.044,.051,m.graphite);
    for(let j=-5;j<=5;j++){
      const u=j*.176;
      rib(f,arc(u,1.73,.071,.069,8,0,Math.PI*2),-.219,.022,m.graphite);
    }
    for(const i of steps(6)){
      const u=(i-2.5)*.341;
      rib(f,arc(u,.124,.169,.241,9),-.216,.028,m.graphite);
      rib(f,arc(u+.045,.228,.069,.079,9,-1.024,Math.PI*1.531),-.211,.026,m.graphite);
    }
    for (const s of both) {
      rib(f,[[0,1.91],[s*.224,2.19],[s*.584,2.335],[s*.92,2.27]],-.202,.036,m.graphite);
      rib(f,arc(s*.566,2.084,.156,.153,10,0,Math.PI*2),-.201,.032,m.graphite);
      for(const i of [0,1,2]) decoration.leaf(f,[s*.217,1.927],[s*(.29+i*.176),2.07-i*.048],.072,-.194,m.graphite);
    }
  }

  // Rustication is laid around the opening rather than drawn across it.
  // The voussoirs follow the same sampled intrados as the ironwork.
  function basement(f: Face, w: number, wall: Wall, side?: number) {
    const east=wall==='east', street=wall==='north';
    if(east && w>20) {
      const half=8.41, projection=.236, width=w/2-half;
      basement(offset(f,0,0,projection),2*half,wall);
      for(const s of both){
        const x=s*(half+width/2);
        basement(offset(f,x),width,wall,s*12.74-x);
        box(f,s*(half-.018),1.786,.07,.038,4.092,.318,m.rust);
      }
      box(f,0,4.085,.373,2*half+.142,.376,.287,m.stone);
      return;
    }
    const xs = east ? side===undefined ? centreBays.slice() : [side] : wall==='south' ? [-.4,.149,.274,.4].map(t=>t*w)
      : (wall==='west' ? rearSpacing : sideSpacing).map(t=>t*w);
    const bays: Opening[] = xs.sort((a,b)=>a-b).map(x=>{
      const door=x===0 && (east||street);
      return {x,r:door ? east ? 1.811 : 1.505 : east ? 1.126 : .981,door};
    });
    const holes = bays.map(({x,r,door})=>door?rect(x,-.106,2*r,3.529):segment(x,r));
    skin(f,rect(0,-.322,w,3.812),-.058,m.joint,holes);
    const stone = (points: Plan, seed: number, z=.012) => {
      const p = [...points,points[0]];
      const mat=seed%7===3 ? m.block : m.rust;
      skin(f,points,z,mat);
      edge(f,p,-.061,p,z,mat);
    };
    // Horizontal joints recur at 570 mm. Alternate header lengths avoid
    // continuing a vertical joint through the second course of a pier.
    for(let row=0;row<7;row++) {
      const lo = row===0 ? -.223 : row*.57+.016, hi = Math.min(3.785,(row+1)*.57-.016);
      let start=-w/2;
      for(let i=0;i<=bays.length;i++){
        const b=bays[i];
        if(row===6 && b && !b.door) continue;
        const end=b ? b.x-b.r : w/2;
        const left=!!i&&!bays[i-1].door, right=b&&!b.door;
        const taper=(y:number)=>row===4 ? (y-2.28)*.37 : row===5 ? .211+(y-2.85)*.173 : 0;
        const a=start+(left?taper((lo+hi)/2):0), c=end-(right?taper((lo+hi)/2):0);
        const count=Math.max(1,Math.round((c-a)/1.369));
        const split = (j: number) => a+(c-a)*(j+(j===0||j===count ? 0 : row%2 ? -.21 : .21))/count;
        for(let j=0;j<count;j++){
          const x0 = (y: number)=>j ? split(j)+.009 : start+(left?taper(y):0)+.011;
          const x1 = (y: number)=>j+1<count ? split(j+1)-.009 : end-(right?taper(y):0)-.011;
          stone([[x0(lo),lo],[x0(hi),hi],[x1(hi),hi],[x1(lo),lo]],j+i*8+row*5);
        }
        if(b)start=b.x+b.r;
      }
    }
    for(const {x,r,door} of bays) {
      if(door)continue;
      const top = [-r-.31,-.758*r,-.252*r,.252*r,.758*r,r+.31];
      for(let i=0;i<5;i++){
        const a=-1+i*.4, b=a+.4;
        const stonePts: Plan = [lowerHead(x,r,a+.005)];
        if(i===0)stonePts.push([x-r-.199,2.85]);
        stonePts.push([x+top[i]+.012,3.406],[x+top[i+1]-.012,3.406]);
        if(i===4)stonePts.push([x+r+.199,2.85]);
        stonePts.push(lowerHead(x,r,b-.005),lowerHead(x,r,a+.2));
        stone(stonePts,i,i===2 ? .049 : .014);
      }
      solid(f,[[x-.168,2.444],[x-.274,3.393],[x+.274,3.393],[x+.168,2.444]],.046,.113,m.stone);
      skin(f,[[x-.127,2.522],[x-.217,3.357],[x+.217,3.357],[x+.127,2.522]],.164,m.rust);
      grille(offset(f,x),r,east);
    }
  }

  const roundOpening = (x:number,r:number,spring:number,base:number):Plan =>
    [[x-r,base],...arc(x,spring,r),[x+r,base]];
  const galleryOpening = (x:number):Plan => [[x-2,10.586],[x-2,13.86],[x-1.87,13.88],
    [x-1.72,14.016],[x-1.638,14.185],[x-1.618,14.335],[x+1.618,14.335],
    [x+1.638,14.185],[x+1.72,14.016],[x+1.87,13.88],[x+2,13.86],[x+2,10.586]];

  // Pleated panels of the enclosed upper gallery gather to the jambs.
  // Keep them within the recess, behind both frames and the transom.
  function curtains(f: Face, x: number, z: number) {
    for (const s of both) {
      const geo=new PlaneGeometry(1,1,32,4), p=geo.attributes.position;
      for(let i=0;i<p.count;i++) {
        const u=.5-p.getX(i)*s, v=.5+p.getY(i);
        const run=(.112+1.423*Math.pow(v,1.464))*u;
        p.setXYZ(i,x+s*(1.959-run),10.914+v*3.41-.31*Math.sin(Math.PI*u)*v*(1-v),
          z+(.003+.011*v)*Math.cos(u*13*Math.PI+.512*Math.sin(2*v)));
      }
      onFace(k.g,f,geo,m.linen);
    }
  }

  function sashes(f: Face, profile: Plan, x: number, sill: number, width: number, transom: number,
    top: number, bay: number, kind: 'arch'|'upper'|'double'|'gallery'|'louvre') {
    const centre=(top+sill)/2, h=top-sill;
    const depth=kind==='gallery'?-.191:-.26;
    const shade = [m.drape,m.blue,m.lit,m.dark,m.blue,m.drape,m.dark][(bay+7)%7];
    reveal(f,profile,.008,depth,m.inset);
    // An actual reveal hides the rectangular corners behind the arch.
    // Only the three enclosed Bund loggia bays receive clear glass in bundRussoGold.
    if(kind!=='gallery')flat(f,x,centre,depth-.062,width+.033,h+.042,kind==='louvre'?m.dark:shade);
    if(kind==='gallery')curtains(f,x,depth-.028);
    const inset: Plan = profile.map(([u,y])=>[x+(u-x)*(1-.132/width),centre+(y-centre)*(1-.132/h)]);
    edge(f,profile,depth,inset,depth+.014,m.frame);
    const closed=[...inset,inset[0]];
    edge(f,closed,depth+.014,closed,depth-.068,m.frame);
    if(kind==='louvre') {
      const count=Math.floor(h/.104);
      for(const i of steps(count)){
        const y=sill+.068+(h-.136)*i/count, r=width/2;
        const w=profile.length===4||y<=transom ? width : 2*Math.sqrt(r*r-(y-transom)**2);
        box(f,x,y,depth+.021,w,.051,.063,m.frame);
      }
      return;
    }
    box(f,x,transom,depth+.029,width,.14,.097,m.frame);
    box(f,x,sill+.061,depth+.022,width,.106,.066,m.frame);
    const bars = kind==='gallery'?[-1,0,1]:[0];
    const y = kind==='gallery'||kind==='double' ? top-.03 : transom;
    for (const i of bars) box(f,x+i,(sill+y)/2,depth+.039,i===0 ? .112 : .083,y-sill,.11,m.frame);
    for (const s of both) {
      box(f,x+s*(width*.5-.044),sill+(transom-sill)/2,depth+.032,.065,transom-sill,.084,m.frame);
      if(kind==='gallery'||kind==='arch'){
        const z=depth+.084;
        flat(f,x+s*width*.25,transom-.101,z,width*.463,.04,m.graphite);
        flat(f,x+s*.084,(sill+transom)/2,z,.028,transom-sill-.214,m.graphite);
      }
    }
  }

  function archTrim(f: Face, spring: number, r: number, center: boolean) {
    const a=(dr:number)=>arc(0,spring,r+dr,r+dr,center ? 24 : 16);
    const molding = center ? [[.58,.005],[.58,.093],[.502,.126],[.476,.088],
      [.238,.087],[.168,.159],[.122,.159],[.093,.142],[.029,.139],[.007,.087],[0,-.071]]
      : [[.209,.003],[.201,.072],[.127,.114],[.022,.087],[0,-.072]];
    for(let i=1;i<molding.length;i++) {
      const [r0,z0]=molding[i-1], [r1,z1]=molding[i];
      edge(f,a(r0),z0,a(r1),z1,i===2?m.trim:m.stone);
    }
    if(center){
      for(const j of [2,4,6,8,10]) {
        const a = j*Math.PI/12;
        rib(f,[[ -(r+.106)*Math.cos(a),spring+(r+.106)*Math.sin(a)],
          [-(r+.562)*Math.cos(a),spring+(r+.562)*Math.sin(a)]],.114,.018,m.inset,.016);
      }
    } else {
      solid(f,[[-.104,spring+r-.042],[-.149,spring+r+.22],[.149,spring+r+.22],[.104,spring+r-.042]],
        .041,.132,m.stone);
    }
  }

  function gable(f: Face, x: number, y: number, w: number, rise: number) {
    const slope:Plan=[[x-w/2,y],[x,y+rise],[x+w/2,y]];
    const inner:Plan=slope.map(([x,y])=>[x,y-.135]);
    solid(f,[[x-w*.468,y-.065],[x,y+rise-.048],[x+w*.468,y-.065]],-.016,.201,m.stone);
    edge(f,slope,.451,inner,.451,m.trim);
    edge(f,inner,.451,inner,.142,m.inset);
    edge(f,slope,.064,slope,.451,m.trim);
    rib(f,slope,.448,.06,m.trim);
    rib(f,[[x-w*.412,y+.035],[x,y+rise-.246],[x+w*.412,y+.035]],.193,.052,m.trim);
    for(const side of both)for(const j of steps(4)) {
      const t = (j+.58)/4.68;
      box(f,x+side*w*.5*t,y+rise*(1-t)-.192,.295,.125,.094,.18,m.trim);
    }
  }

  function surround(f: Face, x: number, i: number, wall: Wall) {
    const louvre=wall==='south'&&i===0;
    const double=i===3 && wall==='north';
    const f2=offset(f,x);
    const r=double ? 1.152 : .926;
    if(double){
      const opening=rect(x,4.86,2*r,7.917);
      sashes(f,opening,x,4.86,2*r,7.218,7.917,i,'double');
      box(f,x,6.378,-.062,.253,3.184,.454,m.stone);
      box(f,x,7.942,-.021,.337,.131,.451,m.trim);
    }else{
      sashes(f,roundOpening(x,r,7.013,4.86),x,4.86,2*r,7.013,7.013+r,i,louvre?'louvre':'arch');
      archTrim(f2,7.013,r,false);
    }
    const paired = i===3;
    const topR=paired?1.207:.915;
    sashes(f,rect(x,10.595,2*topR,13.282),x,10.595,2*topR,12.13,13.282,i+3,louvre?'louvre':paired?'double':'upper');
    if(paired) {
      box(f,x,11.937,-.068,.235,2.754,.438,m.stone);
      box(f,x,13.271,-.031,.361,.121,.478,m.trim);
      box(f,x,10.687,-.034,.356,.191,.447,m.stone);
    }
    // Three-quarter and half-round jambs below, flat architraves above.
    const rich=wall==='east';
    const h=2*r+1.16;
    for(const s of both) {
      const u=x+s*(r+.349);
      box(f,u,4.611,.129,.527,.784,.427,m.stone);
      box(f,u,6.517,.069,.373,3.186,.174,m.stone);
      if(rich) {
        k.turned(f,u,.174,[[.227,4.967],[.227,5.021],[.18,5.058],[.164,5.12],[.143,7.974],[.184,8.04]],m.shaft,10);
        for(const j of both) {
          const p=offset(f,u+j*.145,7.951,.363);
          decoration.scroll(p,0,0,0,.075,j,m.trim);
        }
        box(f,u,7.951,.221,.428,.109,.287,m.stone);
        box(f,u,7.815,.213,.369,.049,.328,m.trim);
      }
      box(f,u,8.076,.154,.501,.166,.445,m.trim);
      box(f,x+s*(topR+.173),11.937,.095,.348,2.74,.25,m.stone);
      box(f,x+s*(topR+.18),10.37,.096,.39,.332,.246,m.stone);
      box(f,x+s*(topR+.177),13.231,.142,.418,.148,.32,m.trim);
    }
    box(f,x,4.671,.032,2*r+.253,.32,.187,m.stone);
    box(f,x,4.83,.179,2*r+.238,.087,.42,m.trim);
    box(f,x,8.338,.109,h,.37,.286,m.stone);
    box(f,x,8.198,.18,h+.027,.11,.348,m.trim);
    box(f,x,8.44,.132,h+.058,.058,.316,m.trim);
    for(const j of steps(9))box(f,x+(j-4)*h/9.17,8.555,.245,.139,.106,.218,m.trim);
    cornice(f,x,8.523,0,h+.346,.181,.431,m.trim);
    gable(f,x,8.716,h+.469,.859);
    box(f,x,10.513,.145,2*topR+.773,.18,.412,m.stone);
    box(f,x,13.451,.085,2*topR+.688,.28,.237,m.stone);
    cornice(f,x,13.647,0,2*topR+1.004,.192,.4,m.trim);
    for(const j of steps(8))box(f,x+(j-3.5)*.314,13.61,.207,.146,.113,.183,m.trim);
  }

  function wallWindows(f: Face, w: number, wall: Wall) {
    // From Jiujiang Road the west return has a wide blank pier, then a
    // close group of plain arched windows. Fewer lights above. Repeat the
    // visible north end at the far end, which is hidden by the annex.
    if(wall==='west'){
      const arches=[-.397,-.218,-.134,-.045,.045,.134,.218,.397].map(t=>t*w);
      const lights=rearSpacing.map(t=>t*w);
      const holes=[...arches.map(x=>roundOpening(x,.923,7.013,4.86)),...lights.map(x=>rect(x,10.595,1.59,13.282))];
      skin(f,rect(0,4.12,w,15.198),0,m.stone,holes);
      for(const [i,x] of arches.entries()){
        sashes(f,holes[i],x,4.86,1.846,7.013,7.936,i,'arch');
        archTrim(offset(f,x),7.013,.923,false);
        box(f,x,4.808,.068,2.13,.109,.204,m.stone);
      }
      for(const [i,x] of lights.entries()){
        sashes(f,holes[i+arches.length],x,10.595,1.59,12.13,13.282,i+2,'upper');
        box(f,x,10.541,.068,1.801,.118,.22,m.stone);
      }
      box(f,0,10.441,.049,w,.133,.132,m.stone);
      box(f,0,10.574,.104,w,.128,.15,m.trim);
      return;
    }
    const east=wall==='east';
    const openings=east ? wingBays : sideSpacing.map(t=>t*w);
    const holes = openings.flatMap((x,i)=>{
      return [wall==='north'&&i===3?rect(x,4.86,2.304,7.917):roundOpening(x,.926,7.013,4.86),
        rect(x,10.595,i===3?2.414:1.83,13.282)];
    });
    if(east){
      for(const s of both) skin(f,rect(s*(w/2+8.63)*.5,4.127,w/2-8.63,15.213),0,m.ivory,
        holes.filter(p=>p[0][0]*s>0));
      const recess = offset(f,0,0,-.374);
      const voids=centreBays.flatMap(x=>[roundOpening(x,1.201,7.299,4.866),galleryOpening(x)]);
      skin(recess,rect(0,4.079,17.41,15.161),0,m.ashlar,voids);
      for(const s of both){
        // Return the stone from the pilaster into the recessed gallery.
        box(f,8.634*s,9.577,-.218,.512,11.098,.434,m.inset);
        box(f,12.884*s,10.479,.041,w/2-8.426,.4,.144,m.stone);
        box(f,12.884*s,10.629,.112,w/2-8.424,.093,.139,m.trim);
      }
      for(const [i,x] of centreBays.entries()) {
        const bay=offset(recess,x);
        sashes(recess,roundOpening(x,1.201,7.299,4.866),x,4.866,2.402,7.299,8.5,[0,5,1][i],'arch');
        sashes(recess,galleryOpening(x),x,10.586,4,13.094,14.335,[4,1,4][i],'gallery');
        archTrim(bay,7.299,1.201,true);
        decoration.spandrel(bay);
        box(bay,0,4.678,.077,2.727,.274,.251,m.stone);
        box(bay,0,4.832,.142,2.947,.126,.355,m.trim);
        for(const s of both){
          box(bay,s*1.699,7.247,.067,.963,.217,.185,m.stone);
          cornice(bay,s*1.719,7.301,.012,1.026,.118,.208,m.trim);
          box(bay,s*1.648,6.017,.018,.78,2.283,.082,m.stone);
        }
      }
    } else {
      skin(f,rect(0,4.12,w,15.198),0,m.ivory,holes);
      box(f,0,10.431,.043,w,.247,.12,m.stone);
      box(f,0,10.579,.124,w,.099,.171,m.trim);
    }
    openings.forEach((x,i)=>surround(f,x,i,wall));
  }
  return { basement, wallWindows };
}
