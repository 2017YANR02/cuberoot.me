import type { Face, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { east, ground, landing, PI, rise, side, signs, stairFoot, stairHead, tread, treads, upper, west,
  type Kit, type Mat } from './space-shanghai-bund-27-hall-kit';
import { chandelier, cornice, westWing } from './space-shanghai-bund-27-hall-decor';
import { doors } from './space-shanghai-bund-27-hall-joinery';

// West court, edge 4 of way/177930855. Replace the removed horizontal
// piece on its own oblique plane, retaining the upper sills, mullions
// and reveals in jardineHouse. The two windows light the half-landing.
function courtLights(k:Kit) {
  const {court:f,courtSpan:w,m,quad,rect,panel}=k;
  const pitch=w/5,r=.7785,b=3.3145,t=5.1875,top=7.5025;
  const strip=(a:number,e:number)=>rect(f,(a+e)/2,(b+t)/2,0,e-a,t-b,m.ashlar);
  strip(-w/2,-r);strip(r,pitch-r);strip(pitch+r,w/2);
  for(const u of [0,pitch]){
    rect(f,u,(t+top)/2,-.182,2*r,top-t,m.glass);
    rect(f,u,(b+t)/2,-.182,2*r,t-b,m.glass);
    for(const s of signs) {
      const x=u+s*r;
      const lo=s<0?0:-.182,hi=s<0?-.182:0;
      quad(m.reveal,f(x,b,lo),f(x,b,hi),f(x,t,hi),f(x,t,lo));
      panel(f,u+s*(r-.032),(b+t)/2,-.151,.067,t-b,.111,m.iron,true);
    }
    panel(f,u,(b+t)/2,-.136,.054,t-b,.122,m.iron,true);
    panel(f,u,4.703,-.14,r*2,.047,.137,m.iron,true);
    panel(f,u,b+.047,-.112,r*2,.093,.192,m.copper,true);
    // The inside edges are square returns, with a second rail behind
    // the existing outer sill at the junction of the two panes.
    panel(f,u,t-.047,-.239,r*2,.082,.107,m.copper,true);
  }
  const inside:Face=(u,y,v=0)=>f(pitch/2-u,y,-.431-v);
  const left=pitch/2-r,right=pitch/2+r;
  const boundary=2.49;
  for(const s of signs){
    for(const [x,w] of [[left/2,left],[(boundary+right)/2,boundary-right]])
      rect(inside,x*s,(b+top)/2,0,w,top-b,m.pale,.42);
    for(const u of [left,right]){
      const a=s*u,z=s*(u===left?1:-1);
      quad(m.pale,inside(a,b,z>0?0:-.251),inside(a,b,z>0?-.251:0),
        inside(a,top,z>0?-.251:0),inside(a,top,z>0?0:-.251));
      panel(inside,a,(b+top)/2,.003,.067,top-b,.067,m.wall);
    }
    const x=s*pitch/2;
    panel(inside,x,b-.041,-.103,r*2+.14,.104,.412,m.pale);
    panel(inside,x,top+.033,-.096,r*2+.057,.081,.332,m.wall);
    for(const v of [0,t-b]) {
      const y=b+v,q=(v===0?t:top);
      panel(inside,x,(y+q)/2,-.204,.042,q-y,.06,m.iron,true);
    }
  }
  rect(inside,0,(b+2.387)/2,0,2*boundary,b-2.387,m.wall,.48);
  rect(inside,0,(top+8.411)/2,0,2*boundary,8.411-top,m.plaster,.47);
  panel(inside,0,b-.111,.023,2*boundary,.088,.104,m.pale);
  panel(inside,0,landing+.085,.034,2*boundary,.16,.084,m.black);
  const [x,,z]=inside(0,0,.102);
  k.turn(x,0,z,[[.253,landing],[.253,landing+.118],[.217,landing+.157],[.218,landing+.228],
    [.172,landing+.25],[.166,7.281],[.208,7.323],[.207,7.428],[.258,7.479],[.258,7.54]],m.pale,18);
  panel(inside,0,7.568,.103,.577,.113,.612,m.pale,true);
  for(const s of signs)for(const y of [3.86,5.787]){
    const [a,,d]=inside(s*pitch/2,0,.417);
    k.sources.push({x:a,y,z:d,power:.167});
  }
}

function steps(k:Kit) {
  const {axis,north,south,box,deck,quad,m,g}=k;
  deck(north,south,stairHead,22.223,landing,m.pale,.384);
  box(axis,landing-.131,20.804,4.882,.241,2.893,m.wall);
  deck(north,south,10.603,stairFoot,upper,m.pale,.476);
  box(axis,upper-.131,12.661,4.884,.245,4.138,m.plaster);
  for(const s of signs) {
    const start=s>0?stairFoot:stairHead,h=s>0?ground:landing;
    const x=axis+s*1.241;
    const front=(i:number)=>start+s*tread*i;
    for(let i=0;i<=treads;i++){
      const z=front(i),y=h+rise*(i+1),lip=.024;
      if(s>0&&i<3){
        // Three diminishing arcs share one centre, leaving the free end
        // of the second tread broad enough to carry the cast newel.
        const curved=(r:number):Plan=>{
          const cx=axis+.186,cz=15.652,ring:Plan=[[south+.016,cz-r],[south+.016,cz]];
          for(let j=0;j<=14;j++)ring.push([cx-r*Math.cos(PI*j/28),cz-r*Math.sin(PI*j/28)]);
          return ring;
        };
        g.extrude({points:curved(15.652-z)},y-rise-.002,rise-.039,m.wall);
        g.extrude({points:curved(15.652-z+lip)},y-.045,.045,m.pale);
      } else {
        // The open string and plaster soffit hide the back of each riser.
        const a=axis+s*.034,b=axis+s*2.451;
        const at=(u:number,v:number,t:number):Vec3=>[u,y+v,z+s*t];
        quad(m.wall,at(a,-rise,.002),at(a,-.032,.002),at(b,-.032,.002),at(b,-rise,.002));
        box(x,y-.021+(i===treads?.002:0),z+s*.008,2.405,.042,.064,m.pale);
        if(i<treads) {
          deck(Math.min(a,b),Math.max(a,b),Math.min(z+s*.04,front(i+1)+s*.003),
            Math.max(z+s*.04,front(i+1)+s*.003),y,m.pale,Infinity);
        }
      }
      // Copper slip plates wrap over the worn front edge. The two
      // narrow beads are separate from the walkable tread.
      box(x,y+.005,z+s*.112,1.726,.01,.274,m.copper);
      box(x,y-.009,z-s*.028,1.724,.031,.01,m.copper);
      for(const t of [.012,.026])
        box(x,y+.0115,z+s*t,1.708,.0028,.004,m.bronze);
    }
    const a=axis+s*.028,b=axis+s*2.451;
    quad(m.plaster,[a,h-.137,start],[b,h-.137,start],[b,h+rise*treads-.137,front(treads)],[a,h+rise*treads-.137,front(treads)]);
    // Narrow returns below each of the marble treads.
    for(let i=0;i<treads;i++) {
      if(s===1&&i<3)continue;
      const z=front(i),q=front(i+1),y=h+rise*(i+1);
      quad(m.wall,[a,y-rise-.143,z],[a,y-.141,q],[a,y,q],[a,y,z]);
    }
  }
}

// A sloping band with upright cut ends. Useful for the stone stringer,
// for the timber handrail and for the plaster panelling up each flight.
function band(k:Kit,m:Mat,a:Vec3,b:Vec3,w:number,h:number) {
  const {quad}=k;
  const span=Math.hypot(b[0]-a[0],b[2]-a[2]);
  const dx=(b[2]-a[2])*w/(2*span), dz=(a[0]-b[0])*w/(2*span);
  const edge=(p:Vec3,s:number,y:number):Vec3=>[p[0]+s*dx,p[1]+y*h/2,p[2]+s*dz];
  for(const s of signs) {
    quad(m,edge(a,-s,s),edge(b,-s,s),edge(b,s,s),edge(a,s,s));
    quad(m,edge(a,s,s),edge(b,s,s),edge(b,s,-s),edge(a,s,-s));
  }
}

function panelWork(k:Kit) {
  const {m,rect,north,south,panel}=k;
  for(const s of signs) {
    const x=s>0?south:north, f=side(x,0);
    const z0=s>0?stairFoot:stairHead,h=s>0?ground:landing;
    const yAt=(z:number)=>h+((z-z0)*s/tread+1)*rise;
    const end=22.209;
    rect(f,s*(westWing+end)/2,4.319,0,end-westWing,8.149,m.plaster,.527);
    const corniceWall=side(x,(westWing+end)/2);
    cornice(k,corniceWall,end-westWing,8.356);
    const flight=(a:number,b:number,y1:number,y2:number,n:number)=>{
      for(const [v,w,t] of [[.45,.037,.981],[.965,.063,.049],[1.024,.091,.068],[1.08,.062,.033]])
        band(k,v===.45?m.wall:m.pale,[x-s*w/2,y1+v,a],[x-s*w/2,y2+v,b],w,t);
      for(let i=0;i<n;i++){
        const span=(b-a)/n,l=a+i*span+.087,r=l+span-.174;
        const depth=x-s*.044;
        const y=(z:number)=>y1+(y2-y1)*(z-a)/(b-a);
        for(const v of [.191,.805])
          band(k,m.shade,[depth,y(l)+v,l],[depth,y(r)+v,r],.019,.026);
        for(const z of [l,r])panel(f,s*z,y(z)+.498,.047,.024,.639,.017,m.shade);
      }
    };
    flight(stairFoot,stairHead,yAt(stairFoot),yAt(stairHead),5);
    flight(stairHead,end,landing,landing,3);
    flight(westWing,stairFoot,s>0?ground:upper,s>0?ground:upper,2);
    const mould=(a:number,b:number,middle:number,risePerMetre:number,height:number)=>{
      const y=(z:number)=>middle+(z-(a+b)/2)*risePerMetre;
      const offset=x-s*.013;
      for(const v of [-height/2,height/2])
        band(k,m.cream,[offset,y(a)+v,a],[offset,y(b)+v,b],.037,.042);
      for(const z of [a,b]){
        panel(f,s*z,y(z),.017,.044,height+.028,.039,m.cream);
        for(const v of [-height/2,height/2]){
          const u=s*(z+(z===a?.083:-.083)),h=y(z)+v+Math.sign(v)*.063;
          panel(f,u,h,.021,.099,.104,.047,m.cream);
          panel(f,u,h,.049,.057,.059,.015,m.plaster);
        }
      }
    };
    for(let i=0;i<3;i++){
      const start=stairFoot+1.55*i;
      mould(start+.166,start+1.381,yAt(start+.773)+2.209,s*rise/tread,1.71);
    }
    if(s>0)mould(westWing+.181,stairFoot-.17,2.445,0,1.994);
    mould(stairHead+.162,end-.308,4.812,0,1.898);
  }
}

function post(k:Kit,x:number,y:number,z:number,lit:boolean) {
  const {box,m,turn,g}=k;
  for(const [v,w,h] of [[.127,.295,.254],[.274,.323,.051],[.306,.287,.057],
    [.974,.299,.063],[1.033,.326,.051],[1.086,.252,.072],[1.144,.179,.046]])
    box(x,y+v,z,w,h,w,m.iron);
  for(const s of signs)for(const t of signs) {
    box(x+s*.103,y+.636,z+t*.103,.047,.639,.047,m.iron);
    const a:[number,number]=[x+s*.112,z+t*.112];
    for(const v of [.319,.946]) {
      g.beam([a[0],y+v,z],[a[0],y+.635,a[1]],.021,m.copper);
      g.beam([x,y+v,a[1]],[a[0],y+.635,a[1]],.021,m.copper);
    }
  }
  turn(x,y,z,[[.047,1.129],[.067,1.176],[.051,1.193],[.094,1.217],[.089,1.243]],m.bronze,10);
  turn(x,y,z,[[.063,1.241],[.111,1.293],[.116,1.36],[.088,1.421],[.025,1.452],[.007,1.455]],
    lit?m.opal:m.wood,12);
  if(lit)k.sources.push({x,y:y+1.37,z,power:.314});
}

// A continuous S scroll occupies each inclined panel. The small tendrils
// turn back around the main stem, with no solid plate in the openings.
function scroll(k:Kit,p:(u:number,v:number)=>Vec3) {
  const {m,tube}=k;
  const line=(pairs:Plan,r:number,n:number)=>tube(pairs.map(([u,v])=>p(u,v)),r,m.iron,n,4);
  const spine:Plan=[[.247,.32],[.191,.341],[.148,.27],[.176,.183],[.298,.151],[.396,.213],
    [.466,.369],[.51,.606],[.582,.744],[.71,.822],[.814,.773],[.863,.681],[.852,.609],[.777,.579],[.74,.634]];
  line(spine,.021,25);
  for(const s of signs) {
    const mirror=(points:Plan):Plan=>s<0?points.map(([u,v])=>[1-u,.971-v]):points;
    line(mirror([[.008,.49],[.044,.355],[.128,.181],[.252,.097],[.43,.105],
      [.572,.208],[.6,.32],[.555,.353],[.541,.291]]),.013,13);
    line(mirror([[.12,.197],[.147,.128],[.105,.071],[.045,.097],[.062,.141]]),.01,6);
    line(mirror([[.293,.151],[.251,.097],[.235,.041],[.231,.005]]),.012,5);
    line(mirror([[.48,.43],[.378,.502],[.379,.569],[.421,.577],[.422,.536]]),.009,6);
    line(mirror([[.371,.14],[.435,.174],[.499,.14],[.464,.106],[.391,.103],[.371,.14]]),.011,7);
  }
}

function balustrade(k:Kit) {
  const {axis,m,tube}=k;
  const x=axis-.157,z=15.367,y=ground+2*rise;
  // A swept cheek follows the rounded stone steps into the first post.
  const root:Vec3=[x,y+.114,z],throat:Vec3=[axis+.096,y+.18,15.572];
  k.turn(x,y,z,[[.157,-.003],[.157,.068],[.14,.081],[.14,.149],[.168,.177],[.168,.191]],m.pale,14);
  post(k,x,y+.185,z,true);
  for(const s of signs){
    const a=s===1?15.681:stairFoot,b=stairHead;
    const u=axis+s*.128;
    const bottom=(d:number)=>s>0?ground+rise+(d-stairFoot)*rise/tread:
      landing+rise+(stairHead-d)*rise/tread;
    const line=(d:number,h:number):Vec3=>[u,bottom(d)+h,d];
    for(const [w,h,v,mat] of [[.191,.419,-.061,m.wall],[.222,.044,.145,m.pale],[.207,.054,.192,m.pale],
      [.046,.039,.271,m.iron],[.035,.018,.319,m.copper],[.049,.035,1.039,m.iron],[.093,.063,1.077,m.wood]] as const)
      band(k,mat,line(a,v),line(b,v),w,h);
    const n=s>0?5:6;
    for(let i=0;i<n;i++){
      const p=(t:number,h:number)=>line(a+(b-a)*(i+t)/n,.28+h*.766);
      scroll(k,p);
      k.g.beam(p(0,-.105),p(0,.99),.029,m.iron);
    }
    tube([line(a,1.116),line((a+b)/2,1.116),line(b,1.116)],.047,m.rail,3,8);
    if(s>0){
      band(k,m.wall,root,throat,.243,.232);
      band(k,m.wall,throat,line(a,.074),.213,.237);
      tube([[x,y+1.113,z], [axis+.02,y+1.116,15.409], [u,y+1.15,15.554],line(a,1.116)],.053,m.rail,9,8);
      tube([[x,y+.231,z],[axis+.039,y+.281,15.438],line(a,.179)],.056,m.pale,8,8);
    }
  }
  // U return at the half landing. Both handrails join the same path.
  for(const [v,r,mat] of [[.178,.112,m.pale],[.278,.021,m.iron],[1.116,.049,m.rail]] as const) {
    const points:Vec3[]=[];
    for(let i=0;i<=6;i++){
      const a=i*PI/6;
      points.push([axis+.128*Math.cos(a),landing+v+rise*i/6,stairHead+.139*Math.sin(a)]);
    }
    tube(points,r,mat,11,8);
  }
  for(const s of signs)k.g.beam([axis+s*.128,landing+.172,stairHead],
    [axis+s*.128,landing+1.117+(s<0?rise:0),stairHead],.042,m.iron);
  post(k,axis-.128,upper,stairFoot-.095,false);
  // Guard above the stair opening at the upper threshold.
  const left=axis-.124,right=k.south;
  for(const [v,h,mat] of [[.091,.182,m.wall],[.207,.046,m.iron],[1.004,.044,m.iron],[1.056,.075,m.rail]] as const)
    k.box((left+right)/2,upper+v,stairFoot-.096,right-left,h,.123,mat);
  for(let i=0;i<3;i++){
    const p=(t:number,h:number):Vec3=>[left+(right-left)*(i+t)/3,upper+.217+.787*h,stairFoot-.096];
    scroll(k,p);
    k.g.beam(p(0,-.02),p(0,1),.029,m.iron);
  }
}

// The stair photograph shows a freestanding notice and silver louvres
// in this narrow recess. The drawing is an interpretation of the house,
// avoiding a dated exhibition programme or a current tenant assumption.
function recess(k:Kit) {
  const {m,rect,panel,frame,word,quad}=k;
  const sign=west(k.axis-.983,16.362);
  panel(sign,0,.314,0,.804,.058,.315,m.iron,true);
  for(const s of signs)panel(sign,.269*s,.464,0,.044,.248,.049,m.bronze,true);
  panel(sign,0,1.343,0,.744,1.582,.056,m.bronze,true);
  frame(sign,0,1.343,.031,.733,1.573,.012,.024,m.brass);
  rect(sign,0,1.343,.036,.709,1.549,m.print);
  word(sign,'27',0,1.778,.041,.292,.222,m.cream);
  word(sign,'THE BUND',0,1.582,.041,.4,.038,m.cream);
  word(sign,'怡和洋行',0,1.415,.041,.478,.109,m.cream);
  word(sign,'1922',0,.758,.041,.225,.054,m.cream);
  for(const [y,w,h] of [[2.035,.562,.009],[1.288,.49,.007],[1.176,.624,.014],[1.149,.581,.009],
    [.999,.593,.014],[.902,.62,.006],[.884,.595,.009],[.629,.564,.008]])rect(sign,0,y,.041,w,h,m.cream);
  for(let b=-4;b<=4;b++) {
    const x=b*.065,arc=(a:number,r:number)=>sign(x+Math.cos(a)*r,.959+Math.sin(a)*r,.042);
    for(let i=0;i<7;i++){
      const a=PI*i/7,c=PI*(i+1)/7;
      quad(m.cream,arc(a,.026),arc(c,.026),arc(c,.021),arc(a,.021));
    }
    for(const s of signs)rect(sign,x+s*.0235,.936,.042,.005,.046,m.cream);
    if(Math.abs(b)!==2)for(let j=0;j<3;j++)rect(sign,x,1.029+j*.043,.042,.02,.029,m.cream);
  }
  for(const i of [-1.5,-.5,.5,1.5]) {
    rect(sign,i*.067,1.072,.043,.009,.132,m.cream);
    for(const s of signs)rect(sign,i*.067,1.072+s*.059,.044,.016,.009,m.cream);
  }
  const vent=west(k.north+.441,16.319);
  panel(vent,0,.341,0,.475,.108,.316,m.copper,true);
  panel(vent,0,1.145,0,.535,1.545,.346,m.satin,true);
  for(const [y,h,n] of [[.791,.647,23],[1.668,.277,9]]) {
    const z=.176;
    rect(vent,0,y,z,.449,h,m.iron);
    for(let i=0;i<n;i++)
      panel(vent,0,y+h*((i+.5)/n-.5),z+.009,.443,h*.568/n,.023,m.satin);
    panel(vent,0,y,z+.027,.009,h,.016,m.satin);
  }
  panel(vent,0,1.415,.177,.071,.044,.014,m.copper);
}

export function stairs(k:Kit) {
  const {north,south,m,box,rect,panel,axis}=k;
  courtLights(k);
  steps(k);
  panelWork(k);
  balustrade(k);
  recess(k);
  // End the short ground-level recess beneath the returning flight.
  const w=axis-north+.051,alcove=west(north+w/2,16.601);
  rect(alcove,0,1.941,0,w,3.45,m.plaster,.535);
  panel(alcove,0,.837,.024,w,1.115,.053,m.wall);
  panel(alcove,0,1.409,.026,w,.066,.083,m.pale);
  panel(alcove,0,.389,.044,w,.199,.096,m.black);
  rect(side(north,14.724),0,2.079,.011,3.818,3.619,m.wall,.53);
  // First upper landing only. Neither the meeting room nor another floor
  // is assumed behind these closed, panelled double doors.
  const upperEnd=east(axis,10.655);
  rect(upperEnd,0,6.485,0,4.958,3.749,m.plaster,.586);
  rect(side(north,11.727),0,6.501,0,2.236,3.793,m.plaster,.427);
  rect(side(south,11.727),0,6.501,0,2.236,3.793,m.plaster,.427);
  for(const s of signs) {
    const f=side(s===1?south:north,12.681);
    panel(f,0,upper+.412,.042,4.032,.844,.114,m.wood);
    panel(f,0,upper+.851,.068,4.036,.062,.151,m.rail);
    for(let j=-2;j<=2;j++)k.frame(f,.789*j,upper+.439,.109,.732,.618,.039,.034,m.ebony);
    panel(upperEnd,s*1.833,upper+.414,.041,1.343,.859,.117,m.wood);
    panel(upperEnd,s*1.829,upper+.861,.061,1.337,.063,.152,m.rail);
  }
  doors(k,upperEnd,upper,1.831,2.354);
  cornice(k,upperEnd,4.939,8.356);
  box(axis,8.403,16.453,4.963,.092,11.699,m.plaster);
  chandelier(k,axis,12.716,8.336,.823,6);
  k.sources.push({x:axis,y:6.276,z:18.727,power:.193});
}
