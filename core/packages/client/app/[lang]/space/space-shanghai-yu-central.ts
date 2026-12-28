import inscriptions from './space-shanghai-inscriptions.json';
import { rightToLeft, frame, offset, type Finish, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { rock, shrub, tree } from './space-shanghai-yu-flora';
import { roof } from './space-shanghai-yu-roof';
import { jadeCourt } from './space-shanghai-yu-central-stones';
import { waterGallery } from './space-shanghai-yu-central-gallery';

const sides = [-1,1];
const pi = Math.PI;

function steps(k:YuKit,f:YFrame,w:number,n:number,dy:number,run=.3) {
  for(let i=1;i<=n;i++) k.panel(i%2?'paving':'stone',f,[0,(i*dy-.055)/2,(n-i+.5)*run],[w,i*dy+.055,run]);
  for(const s of sides) k.beam('stone',f(s*w/2,n*dy+.04,0),f(s*w/2,.066,n*run),.145,4,.134);
}

function column(k:YuKit,f:YFrame,x:number,z:number,h:number,wood:Finish) {
  k.post('stone',f(x,0,z),.177,.13,8,.158);
  k.post(wood,f(x,.11,z),.129,h-.13,10,.108);
  k.panel('ebony',f,[x,h-.238,z],[.293,.23,.315]);
  for(const s of sides) k.beam(wood,f(x,h-.327,z),f(x+s*.347,h-.114,z),.094,4,.124);
}

function lamp(k:YuKit,f:YFrame,x:number,y:number,z:number) {
  k.beam('ebony',f(x,y,z),f(x,y-.26,z),.034);
  k.lantern(f(x,y-.47,z),.185,.45,'silk');
  for(const s of sides) k.post('red',f(x+.14*s,y-.86,z),.014,.5,5);
}

// Square returning fretwork repeated between actual timber posts. The same
// pattern appears above the casements and below the sill of the gallery.
function fret(k:YuKit,f:YFrame,w:number,h:number,wood:Finish) {
  const n=Math.max(1,Math.round(w/(h*1.62))), d=w/n;
  for(const t of [0,h]) k.beam(wood,f(-w/2,t,0),f(w/2,t,0),.042);
  for(let i=0;i<n;i++) {
    const x=(i+.5)*d-w/2;
    k.line(wood,[f(x-d*.25,0,0),f(x-d*.25,h*.67,0),f(x+d*.25,h*.67,0),f(x+d*.25,0,0)],.038);
    k.beam(wood,f(x,h*.36,0),f(x,h,0),.037);
  }
}

function doors(k:YuKit,f:YFrame,w:number,h:number,n:number,wood:Finish,open=0,pane:Finish|null='paper') {
  const d=w/n;
  for(let i=0;i<n;i++) {
    const x=(i+.5)*d-w/2;
    if(Math.abs(x)<d*open/2) continue;
    k.panel(wood,f,[x,.475,0],[d-.005,.95,.098]);
    k.panel('ebony',f,[x,.509,.048],[d-.128,.646,.027]);
    k.panel(wood,f,[x,.509,.065],[d-.185,.587,.022]);
    k.lattice(f,[x,(h+.95)/2,0],d,h-.95,'grid',wood,pane);
  }
  k.panel(wood,f,[0,h+.104,0],[w,.218,.152]);
  k.panel('ebony',f,[0,.054,0],[w,.117,.155]);
}

function front(k:YuKit,f:YFrame,w:number,h:number,wood:Finish,lamps:boolean) {
  const b=w*.18;
  k.panel('ebony',f,[0,h-.125,0],[w+.26,.254,.252]);
  for(const x of [-w/2,-b,b,w/2]) {
    column(k,f,x,0,h,wood);
    k.panel('wood',f,[x,h-.228,.109],[.394,.117,.328]);
    k.panel('ebony',f,[x,h-.103,.184],[.641,.131,.323]);
    for(const s of sides) {
      k.line(wood,[f(x,h-.823,.023),f(x+s*.182,h-.696,.039),f(x+s*.226,h-.501,.08)],.067);
      k.beam('wood',f(x,h-.219,.18),f(x+.218*s,h-.117,.257),.095);
    }
  }
  for(const y of [h-.287,h-.041]) k.beam('wood',f(-w/2,y,.142),f(w/2,y,.142),.048);
  for(const [x,d] of [[0,2*b],[-w*.34,w*.32],[w*.34,w*.32]]) {
    fret(k,offset(f,x,h-.541,0),d-.118,.3,wood);
    if (lamps) lamp(k,f,x,h-.07,-.448);
  }
}

function balustrade(k:YuKit,f:YFrame,w:number,wood:Finish) {
  k.panel(wood,f,[0,.087,0],[w,.145,.12]);
  k.panel(wood,f,[0,.758,0],[w,.107,.149]);
  fret(k,offset(f,0,.192,0),w,.483,wood);
}

function upperFloor(k:YuKit,f:YFrame,w:number,d:number,h:number,m:Finish,style:'grid'|'bar'='grid') {
  k.panel('ebony',f,[0,.29,0],[w,.58,d]);
  for(const s of sides) {
    for(const [face,width,n] of [
      [offset(f,0,0,s*d/2,s>0?0:pi),w,5],
      [offset(f,s*w/2,0,0,-s*pi/2),d,3],
    ] as const) {
      for(let j=0;j<n;j++) {
        const x=width*((j+.5)/n-.5);
        k.lattice(face,[x,(h+.445)/2,0],width/n,h-.695,style,m,j===0 || j===n-1?'glass':'paper');
        k.panel(m,face,[x+width/(2*n),h/2,0],[.117,h,.173]);
        k.panel(m,face,[x,(h+.445)/2,.057],[.076,h-.695,.082]);
        k.panel('ebony',face,[x,.327,.031],[width/n-.101,.327,.057]);
        k.panel(m,face,[x,.327,.071],[width/n-.187,.246,.05]);
      }
      k.panel(m,face,[0,h-.103,0],[width,.21,.197]);
      k.panel(m,face,[0,.637,.03],[width,.139,.139]);
      k.panel('ebony',face,[0,h-.252,.033],[width,.079,.121]);
    }
  }
}

function armchair(k:YuKit,f:YFrame) {
  for(const s of sides) {
    for(const z of [-.26,.26]) k.panel('ebony',f,[s*.274,z<0?.475:.321,z],[.044,z<0?.95:.641,.052]);
    k.beam('wood',f(.273*s,.673,-.256),f(.273*s,.661,.285),.063);
  }
  k.panel('wood',f,[0,.41,0],[.614,.063,.582]);
  k.panel('wine',f,[0,.471,0],[.547,.073,.516]);
  k.panel('wood',f,[0,.948,-.26],[.647,.077,.066]);
  k.panel('ebony',f,[0,.683,-.258],[.139,.472,.051]);
}

function writingTable(k:YuKit,f:YFrame,w:number) {
  k.panel('ebony',f,[0,.784,0],[w,.089,.786]);
  k.panel('wood',f,[0,.722,0],[w-.16,.081,.674]);
  for(const s of sides) for(const t of sides) k.panel('ebony',f,[s*(w/2-.145),.366,t*.278],[.084,.72,.082]);
  k.post('blue',f(-.31,.826,0),.094,.142,9,.138);
  k.post('blue',f(-.31,.966,0),.137,.136,9,.068);
  k.post('glass',f(-.31,1.097,0),.069,.08,9,.078);
  k.panel('plaster',f,[.273,.841,.022],[.568,.025,.381]);
}

function jiushi(k:YuKit) {
  // 428179903. The stone moon terrace is wider than the three-bay pavilion.
  const g=frame(-1093.2,2678,-.195), f=offset(g,0,.56,0);
  k.panel('stone',g,[0,.225,-.71],[10.36,.65,5.94]);
  k.panel('granite',g,[0,.362,4.16],[12.45,.201,3.836]);
  k.panel('stone',g,[0,.502,4.155],[12.59,.116,3.86]);
  for(const x of [-5.93,-3.59,-1.19,1.19,3.59,5.93]) {
    k.post('granite',g(x,-.58,5.75),.171,.92,8);
    k.panel('paving',g,[x,.247,5.75],[.428,.16,.42]);
    k.post('paving',g(x,.046,5.75),.223,.159,8,.254);
  }
  const stoneBars=(q:YFrame,w:number,n:number)=>{
    for(let i=0;i<=n;i++) {
      const x=w*(i/n-.5);
      k.panel('stone',q,[x,.481,0],[.18,.951,.181]);
      k.panel('marble',q,[x,.967,0],[.237,.108,.232]);
      k.panel('paving',q,[x,.874,0],[.206,.033,.21]);
      k.panel('stone',q,[x,1.029,0],[.184,.029,.181]);
      k.panel('paving',q,[x,.085,0],[.264,.168,.258]);
      if(i<n) k.panel('stone',q,[x+.5*w/n,.431,0],[.125,.483,.124]);
    }
    for(const y of [.212,.683]) k.panel('stone',q,[0,y,0],[w,.182,.153]);
  };
  stoneBars(offset(f,0,0,5.906),12.12,8);
  front(k,offset(f,0,0,3.26),9.688,3.145,'wood',true);
  k.panel('plaster',f,[0,1.516,-3.218],[8.32,3.032,.204]);
  k.lattice(offset(f,0,0,-3.349,pi),[0,1.624,0],4.417,2.018,'ice','wood','glass');
  k.panel('ebony',f,[0,1.511,-3.083],[3.967,3.013,.093]);
  k.lattice(f,[0,1.841,-3.011],2.492,1.953,'ice','wood','glass');
  for(const s of sides) k.panel('wood',f,[s*1.362,1.534,-2.986],[.156,3.061,.157]);
  doors(k,offset(f,0,0,1.442),3.488,2.888,4,'wood',2,null);
  for(const s of sides) {
    steps(k,offset(g,5.18*s,0,-.52,-s*pi/2),2.04,4,.14,.25);
    stoneBars(offset(f,s*6.061,0,4.176,pi/2),3.26,2);
    const side=offset(f,s*3.925,0,-.955,-s*pi/2);
    k.panel('plaster',side,[0,.531,0],[4.72,1.06,.199]);
    k.lattice(side,[0,1.979,0],4.72,1.879,'grid','ebony','glass');
    k.panel('wood',side,[0,3.027,0],[4.75,.254,.185]);
    k.panel('plaster',f,[s*2.84,.525,1.433],[2.207,1.05,.214]);
    k.lattice(f,[s*2.84,1.967,1.476],2.207,1.887,'bar','wood','paper');
    k.panel('wood',f,[s*2.84,3.014,1.46],[2.227,.213,.143]);
    k.rail(f,[s*1.739,3.24],[s*4.86,3.24],0,.831,'wood','beauty');
    k.rail(f,[s*4.83,1.427],[s*4.83,3.204],0,.831,'wood','beauty');
    column(k,f,4.845*s,-2.964,3.145,'wood');
    k.panel('ebony',f,[4.847*s,2.989,.133],[.173,.192,6.359]);
    fret(k,offset(f,s*4.847,2.559,.129,-s*pi/2),6.047,.334,'wood');
    k.post('jade',g(5.542*s,.556,3.018),.238,.362,8,.341);
    shrub(k,g(5.542*s,.869,3.018),.874,.991,828+s);
    armchair(k,offset(f,1.46*s,0,-.49,-s*.52));
  }
  writingTable(k,offset(f,0,0,-.618),1.582);
  roof(k,f,11.7,8.34,3.155,2.148,{style:'roundXie',kick:.697,detail:1});
}

function huijing(k:YuKit) {
  // 228035331, three waterside elevations and an eastern side entrance.
  const g=frame(-1072.2,2691.6,-.282), f=offset(g,0,.295,0);
  k.panel('stone',g,[0,.116,0],[13.34,.358,8.43]);
  steps(k,offset(g,0,0,4.215),4.6,2,.1475);
  steps(k,offset(g,6.67,0,2.202,-pi/2),1.8,2,.1475);
  front(k,offset(f,0,0,3.871),12.581,3.477,'wine',true);
  doors(k,offset(f,0,0,2.72),4.62,3.201,6,'wood',2,null);
  k.panel('plaster',f,[0,1.72,-2.863],[4.63,3.43,.198]);
  k.panel('ebony',f,[0,1.939,-2.742],[2.827,1.227,.063]);
  k.panel('lime',f,[0,1.939,-2.704],[2.723,1.139,.043]);
  for(const s of sides) {
    doors(k,offset(f,s*3.82,0,2.72),3.023,3.201,4,'wood',0,'glass');
    balustrade(k,offset(f,s*4.287,0,3.888),3.916,'wine');
    for(const z of [-3.848,.283]) column(k,f,s*6.292,z,3.46,'wine');
    const side=offset(f,s*5.258,0,-.057,-s*pi/2);
    doors(k,side,5.637,3.2,6,'wood',s===1?2:0,s===1?'glass':'paper');
    doors(k,offset(f,s*3.822,0,-2.841,pi),3.025,3.2,4,'wood',0,'paper');
    k.rail(f,[s*6.293,-3.826],[s*6.293,s>0?1.21:3.868],0,.794,'wine','beauty');
    k.panel('wood',f,[s*6.292,3.331,0],[.2,.226,7.942]);
    fret(k,offset(f,s*6.292,2.849,0,-s*pi/2),7.841,.367,'ebony');
    armchair(k,offset(f,s*1.281,0,-1.42,-s*.314));
    k.post('jade',g(s*3.3,0,5.438),.286,.568,10,.477);
    k.post('ebony',g(s*3.3,.518,5.438),.497,.066,10);
    tree(k,g(s*3.3,.466,5.438),2.01,1.74,'pine',535+s);
  }
  writingTable(k,offset(f,0,0,-1.259),1.806);
  k.panel('wood',f,[0,3.317,-3.848],[12.7,.246,.217]);
  roof(k,f,15.067,9.849,3.491,1.851,{style:'hip',kick:.796});
  upperFloor(k,offset(f,0,3.933,0),10.15,6.112,2.992,'wine');
  roof(k,f,12.65,8.368,6.929,2.642,{style:'xie',kick:1.056});
}

// The pair of white magnolias outside the study are shown in early spring.
// Short upright flower spurs fork off the older, crooked leaf-bearing boughs.
function magnolia(k:YuKit,f:YFrame,hand:number) {
  const trunk=[f(0,0,0),f(.11,1.53,-.043),f(-.12,2.385,.132),f(.022,3.33,.193),
    f(-.225,4.214,.115),f(-.157,5.241,.294),f(-.381,5.702,.418)];
  const widths=[.275,.208,.148,.117,.08,.05];
  for(let i=0;i<6;i++) k.beam('bark',trunk[i],trunk[i+1],widths[i],7);
  const offsetTip=([x,y,z]:V,a:number,r:number,h:number):V=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r];
  const blossom=(p:V,phase:number)=>{
    for(let i=0;i<5;i++) {
      const a=phase+2*pi*i/5;
      const tip=offsetTip(p,a,.092,.113+.042*Math.sin(phase+i));
      k.quad(i===2?'lime':'flower',p,offsetTip(p,a-.558,.084,.074),tip,offsetTip(p,a+.558,.084,.074));
    }
  };
  for(let i=0;i<11;i++) {
    const a=hand*(i*2.4+.57), origin=trunk[1+Math.floor(i/2.4)];
    const reach=(1.427+.37*Math.cos(4*i))*(1-.023*i), h=1.2+.36*Math.cos(i*4.64);
    const bend=offsetTip(origin,a+.247,.56*reach,h*.63);
    const end=offsetTip(bend,a-.263,.53*reach,h*.454);
    k.beam('bark',origin,bend,.102-.005*i,5);
    k.beam('bark',bend,end,.064-.003*i,5);
    for(let j=0;j<4;j++) {
      const b=a+1.074*j-1.7, start=j===0?bend:end;
      const wrist=offsetTip(start,b,.234+.127*Math.cos(i*2+j),.226+.121*Math.sin(i+j*2));
      const bud=offsetTip(wrist,b+.43,.14,.244+.097*Math.sin(i+j));
      k.beam('bark',start,wrist,.037);
      k.beam('bark',wrist,bud,.018);
      blossom(bud,b);
      for(let n=0;n<6;n++) {
        const t=b+2.4*n, p=n%2?start:wrist, r=.169+.066*Math.sin(i-2*n);
        const q=offsetTip(p,t,r*1.63,.052+.114*Math.sin(j+n));
        k.quad(n%2?'leaf':'bamboo',p,offsetTip(p,t-.52,r,.104),q,offsetTip(p,t+.52,r,.123));
      }
    }
  }
}

function study(k:YuKit) {
  // 228035335. Leave the middle leaves apart for the sightline from
  // Yuhua Hall over the terrace towards the three north-facing peaks.
  const g=frame(-1058.8,2730.95,-.19), f=offset(g,0,.713,0);
  k.panel('paving',g,[0,.304,-.019],[12.264,.741,6.734]);
  k.panel('stone',g,[0,.632,0],[12.299,.162,6.739]);
  steps(k,offset(g,0,0,3.37),4.49,5,.1426,.322);
  const rear=offset(f,-.19,0,-4.264);
  k.panel('plaster',rear,[0,1.316,0],[6.63,4.142,2.806]);
  k.lattice(offset(rear,0,0,-1.451,pi),[0,1.92,0],4.173,1.906,'ice','wood','glass');
  roof(k,rear,7.738,4.813,3.361,1.353,{style:'gable',kick:.205,detail:0});
  const frontPlane=offset(f,0,0,3.002);
  doors(k,frontPlane,4.577,3.099,6,'wine',2,null);
  k.panel('ebony',frontPlane,[0,3.381,0],[11.9,.249,.216]);
  k.panel('wood',f,[0,1.682,-3.176],[11.676,3.366,.18]);
  for(const s of sides) {
    column(k,f,5.726*s,3.053,3.496,'wine');
    column(k,f,2.281*s,3.053,3.496,'wine');
    const side=offset(f,s*5.731,0,-.017,-s*pi/2);
    doors(k,side,6.173,3.164,6,'wood',0,'glass');
    const wing=offset(frontPlane,4.009*s,0,0);
    doors(k,wing,3.426,3.11,4,'wine',0,null);
    balustrade(k,offset(wing,0,0,.226),3.18,'wine');
    k.lattice(f,[s*3.913,1.956,-3.277],2.935,1.982,'bar','wood','glass');
    armchair(k,offset(f,s*.976,0,-.557,-s*.144));
    armchair(k,offset(f,s*2.349,0,.411,-s*1.037));
    k.post('blue',g(s*2.698,.716,3.096),.172,.312,9,.227);
    k.ball('leaf',g(s*2.698,1.086,3.096),[.354,.238,.326],7,4);
    const treeFrame=offset(g,s*4.644,0,6.018,s*.721);
    magnolia(k,treeFrame,s);
    for(let i=0;i<9;i++) {
      const angle=2*pi*i/9;
      rock(k,treeFrame(.83*Math.cos(angle),.115,.81*Math.sin(angle)),[.413,.177+.042*Math.sin(i),.437],511+s*19+i,0);
    }
    shrub(k,g(s*5.48,.06,6.081),.874,1.261,458+s);
  }
  k.panel('paving',g,[1.701,.047,10.493],[9.592,.159,2.36]);
  k.rail(g,[-3.03,11.456],[6.411,11.456],.125,.544,'stone','stone');
  k.sign(f,rightToLeft(inscriptions.yuJade),[0,2.923,-1.848],1.431,.598);
  k.panel('wood',f,[0,3.177,-1.978],[11.486,.413,.189]);
  for(const s of sides) {
    k.panel('wood',f,[s*1.783,1.575,-1.976],[.164,3.152,.216]);
    fret(k,offset(f,2.988*s,2.598,-1.976),2.273,.319,'ebony');
    lamp(k,f,s*1.619,3.483,-.368);
  }
  // A folding blue screen with pale blossom sprays visible through the doors.
  for(let i=-3;i<=3;i++) {
    const q=offset(f,i*.47,0,-2.103,i%2?.152:-.152);
    k.panel('blue',q,[0,1.191,0],[.481,2.37,.072]);
    k.panel('wood',q,[.232,1.191,0],[.029,2.396,.104]);
    const y=1.341+.296*Math.sin(i*2.1);
    k.line('cedar',[q(-.228,y-.169,.051),q(.029,y,.056),q(.215,y+.364,.057)],.023);
    for(let j=0;j<4;j++) k.ball('lime',q(.163*Math.sin(j*2),y+.264*Math.cos(j),.069),[.052,.056,.025],5,3);
  }
  writingTable(k,offset(f,0,0,.029),1.19);
  roof(k,f,13.389,8.328,3.521,2.39,{style:'xie',kick:.874,detail:1});
}

function ridgeOrnaments(k:YuKit,f:YFrame,y:number,x:number) {
  k.panel('tileEdge',f,[0,y+.217,0],[1.93,.398,.224]);
  k.panel('tile',f,[0,y+.252,.121],[1.77,.258,.068]);
  for(let i=-3;i<=3;i++) k.post('tileLight',f(i*.212,y+.161,.132),.068,.17,5);
  for(const s of sides) {
    // Slim paired clay beasts with bifurcated tails above the main ridge.
    const p=(u:number,h:number,z=0)=>f((x+u)*s,y+h,z);
    k.line('tileEdge',[p(-.55,.024),p(-.24,.248),p(-.106,.526),p(-.224,.712)],.134,6);
    k.ball('tileEdge',p(-.199,.421),[.16,.193,.134],7,4);
    k.ball('tileLight',p(-.243,.679),[.139,.094,.109],6,4);
    k.line('tileEdge',[p(-.106,.522),p(.049,.724),p(.084,.848)],.063);
    k.line('tileEdge',[p(-.226,.608),p(-.312,.788),p(-.429,.832)],.056);
    k.line('tileEdge',[p(-.296,.261),p(-.728,.372),p(-.911,.326)],.063);
  }
}

function hanbi(k:YuKit) {
  // 428179905. Set the side aisles back from the projecting central hall.
  const g=frame(-1036.6,2765.3,-.246), f=offset(g,0,.388,0);
  k.panel('stone',g,[0,.154,0],[6.938,.468,6.616]);
  steps(k,offset(g,0,0,3.308),2.523,3,.388/3);
  for(const s of sides) {
    const wing=offset(f,s*4.536,0,-.361);
    k.panel('stone',wing,[0,-.26,0],[2.236,.509,3.884]);
    for(const z of [-1.816,1.792]) column(k,wing,s*.934,z,3.289,'wood');
    k.rail(wing,[s*.984,-1.794],[s*.984,1.794],0,.869,'wood','beauty');
    if(s===1) balustrade(k,offset(wing,0,0,1.727),1.892,'wood');
    else steps(k,offset(g,-4.645,0,1.566),1.91,3,.388/3);
    roof(k,wing,3.563,5.908,3.282,1.351,{style:'hip',kick:.899,detail:0});
    doors(k,offset(f,3.266*s,0,0,-s*pi/2),5.273,3.066,6,'wood',s<0?2:0,'glass');
    for(const z of [-1.562,1.113]) lamp(k,wing,s*.58,3.232,z);
    k.post('jade',g(s*2.4,.012,4.579),.216,.493,10,.328);
    tree(k,g(s*2.4,.44,4.579),2.009,1.237,'pine',741+s);
  }
  for(const s of sides) {
    const q=offset(f,0,0,3.058*s,s<0?pi:0);
    front(k,q,6.591,3.372,'wood',false);
    doors(k,offset(q,0,0,-.551),6.605,3.113,8,'ebony',s>0?2:0,'paper');
    for(const t of sides) balustrade(k,offset(q,t*2.196,0,.014),2.113,'wood');
    for(let i=-2;i<=2;i++) lamp(k,q,i*1.433,6.579,-.092);
  }
  roof(k,f,9.317,8.698,3.38,1.427,{style:'hip',kick:1.035});
  upperFloor(k,offset(f,0,3.991,0),6.786,5.041,2.614,'wood','bar');
  roof(k,f,8.827,7.481,6.62,2.047,{style:'xie',kick:1.184});
  ridgeOrnaments(k,f,8.674,2.85);
}

function crane(k:YuKit,f:YFrame) {
  // One planted leg, a raised hock and a long S-shaped neck in profile.
  k.line('tile',[f(.062,0,0),f(.036,.22,0),f(.029,.407,0)],.038,5);
  k.line('tile',[f(.108,.391,.054),f(.195,.286,.072),f(.144,.182,.07)],.032,5);
  k.ball('tileEdge',f(.053,.493,0),[.264,.169,.149],9,5);
  k.ball('tile',f(.152,.503,.089),[.239,.117,.082],8,4);
  k.beam('tile',f(.183,.469,0),f(.414,.356,.019),.119,5);
  k.line('tileEdge',[f(-.061,.508,0),f(-.233,.587,0),f(-.326,.748,.018),f(-.288,.906,.048),f(-.321,1.039,.072)],.078,6);
  k.ball('tileEdge',f(-.344,1.012,.078),[.083,.072,.068],7,4);
  k.beam('tile',f(-.386,1.024,.091),f(-.483,.976,.186),.035,5);
}

function tingtaoBay(k:YuKit,f:YFrame) {
  const v=(i:number,r:number):P=>[r*Math.cos(i*pi/3),r*Math.sin(i*pi/3)];
  const corners=Array.from({length:6},(_,i)=>v(i,2.467));
  const footprint=corners.map(([x,z]):P=>{
    const [u,,w]=f(x,0,z);
    return [u,w];
  });
  const y=f(0,0,0)[1];
  k.slab('stone',footprint,y-.312,.311);
  k.slab('wood',footprint,y+3.428,.219);
  for(let i=0;i<3;i++) {
    const [x,z]=corners[i], [u,w]=corners[i+1];
    const face=offset(f,(x+u)/2,0,(z+w)/2,Math.atan2(z-w,x-u));
    column(k,f,x,z,3.296,'wine');
    k.panel('plaster',face,[0,.164,0],[2.476,.341,.144]);
    balustrade(k,offset(face,0,.336,0),2.361,'wine');
    fret(k,offset(face,0,2.737,0),2.394,.385,'wood');
    k.panel('wood',face,[0,3.209,0],[2.465,.201,.19]);
    k.panel('plaster',face,[0,4.034,-.092],[2.489,.883,.145]);
    for(const s of sides) {
      k.panel('wine',face,[s*.618,5.361,-.103],[1.239,1.881,.098]);
      k.panel(i===1?'paper':'glass',face,[s*.618,5.308,-.043],[1.047,1.328,.04]);
      k.lattice(face,[s*.618,6.149,-.013],1.104,.358,'bar','wine','glass');
    }
    k.panel('ebony',face,[0,4.521,.016],[2.455,.106,.149]);
    balustrade(k,offset(face,0,3.686,.023),2.4,'wine');
    k.panel('wine',face,[0,6.445,-.071],[2.477,.289,.188]);
    k.post('granite',f(x,-1.197,z),.204,.916,8);
  }
  column(k,f,-2.467,0,3.296,'wine');
  k.post('granite',f(-2.467,-1.197,0),.204,.916,8);
  for(const s of sides) {
    const flank=offset(f,s*2.413,0,-.639,-s*pi/2);
    k.panel('plaster',flank,[0,.164,0],[1.33,.341,.144]);
    balustrade(k,offset(flank,0,.336,0),1.31,'wine');
    k.panel('wine',flank,[0,4.034,-.092],[1.33,.883,.145]);
    k.lattice(flank,[0,5.399,-.071],1.32,2.084,'grid','wine','glass');
  }
  lamp(k,f,0,3.181,.837);
  // The folded lower cap encircles the projecting window, while the
  // upper tiled roof converges beneath the bronze crane.
  for(const upper of [false,true]) {
    const profile=upper?[[3.35,6.492,.868],[2.328,6.783,.222],[1.159,7.37,.056],[.47,8.181,0],[.105,8.956,0]]:
      [[3.166,3.249,.598],[2.684,3.504,.169],[2.056,3.844,0]];
    for(let i=0;i<6;i++) {
      const point=(j:number,t:number,roll=0)=>{
        const [r,h,lift]=profile[j], [x,z]=v(i,r), [u,w]=v(i+1,r);
        return f(x+(u-x)*t,h+lift*(2*t-1)**4+roll,z+(w-z)*t);
      };
      for(let j=1;j<profile.length;j++) {
        for(let t=0;t<22;t++) {
          const a=t/22, b=(t+1)/22, p=t%2?.039:0, q=.039-p;
          k.quad('tile',point(j-1,a,p),point(j-1,b,q),point(j,b,q),point(j,a,p));
          if(j===1) k.quad('tileEdge',point(0,a,p),point(0,b,q),point(0,b,-.154),point(0,a,-.154));
        }
        k.beam('tileEdge',point(j-1,0,.031),point(j,0,.031),.137,6);
      }
      k.beam('tileEdge',point(0,0,.025),point(0,0,.328),.117,6);
      const ceiling=upper?6.458:3.197;
      for(let t=0;t<8;t++) k.tri('ebony',f(0,ceiling,0),point(0,t/8,-.154),point(0,(t+1)/8,-.154));
    }
  }
  k.post('tileEdge',f(0,8.828,0),.174,.466,8,.126);
  k.post('tile',f(0,9.159,0),.151,.083,8,.213);
  crane(k,offset(f,0,9.258,0,.108));
}

function tingtao(k:YuKit) {
  // 428179920 is a sequence of galleries with a full-height exhibition
  // hall to the north. The crane marks the much narrower southern bay.
  const g=frame(-1032,2730.5,-.19), f=offset(g,0,.977,0);
  const exhibition=offset(g,1.232,0,-25.924);
  k.panel('plaster',exhibition,[0,3.217,0],[7.268,6.564,10.421]);
  for(const s of sides) for(const h of [1.746,4.897]) {
    const q=offset(exhibition,s*3.66,0,0,-s*pi/2);
    for(const x of [-3.311,0,3.311]) k.lattice(q,[x,h,0],2.226,1.696,'bar','wood','glass');
    k.lattice(offset(exhibition,0,0,-5.256,pi),[s*1.716,h,0],2.586,1.66,'grid','ebony','glass');
  }
  roof(k,exhibition,9.392,12.128,6.462,2.135,{style:'xie',kick:.819,detail:0});
  const gallery=offset(g,.275,0,-12.752);
  k.panel('plaster',gallery,[0,2.811,0],[7.172,5.789,16.137]);
  for(const s of sides) {
    const q=offset(gallery,s*3.616,0,0,-s*pi/2);
    k.panel('wood',q,[0,3.084,0],[16.123,.218,.179]);
    for(let i=0;i<6;i++) {
      const x=(i-2.5)*2.578;
      k.lattice(q,[x,4.315,0],2.273,1.726,'bar','wood','glass');
      if(i%2!==0) k.lattice(q,[x,1.803,0],1.638,1.377,'diamond','ebony','paper');
      k.panel('wood',q,[x+1.288,2.805,0],[.134,5.659,.176]);
    }
  }
  roof(k,offset(gallery,0,0,0,pi/2),17.127,8.724,5.709,1.818,{style:'gable',kick:.196,detail:0});
  const hall=offset(f,-.057,0,-.618);
  k.panel('plaster',hall,[0,-.544,0],[9.091,1.088,7.983]);
  for(const s of sides) {
    const side=offset(hall,s*4.374,0,0,-s*pi/2);
    if(s<0) {
      doors(k,offset(side,-1.866,0,0),3.991,3.134,4,'wine',0,'glass');
      doors(k,offset(side,3.006,0,0),1.742,3.134,2,'wine',0,'glass');
      k.panel('wood',side,[1.116,3.171,0],[2.091,.296,.197]);
    } else doors(k,side,7.753,3.134,8,'wine',0,'glass');
    doors(k,offset(hall,3.328*s,0,3.866),2.178,3.159,3,'wine',0,'glass');
    column(k,hall,4.338*s,3.898,3.344,'wine');
  }
  doors(k,offset(hall,0,0,-3.864,pi),8.803,3.161,8,'wood',0,'glass');
  roof(k,hall,10.765,9.384,3.358,1.251,{style:'hip',kick:.872});
  upperFloor(k,offset(hall,0,3.673,0),8.337,7.018,2.928,'wine','grid');
  roof(k,hall,10.238,8.927,6.61,2.135,{style:'xie',kick:1.12});
  ridgeOrnaments(k,hall,8.746,3.27);
  tingtaoBay(k,offset(f,0,0,4.45));
  // The gallery walk is 0.388 m high. Five shallow steps cross the gap
  // above the rocks, leaving the pool open on both sides of the entrance.
  const access=offset(g,-4.525,.388,.432,pi/2);
  steps(k,access,1.88,5,.1178,.356);
  for(const s of sides) rock(k,g(-5.658,.055,.449+1.222*s),[.662,.599,.681],636+s,0);
  for(const x of [-3.4,-1.773,.14,2.261,3.895]) rock(k,g(x,.051,6.037+.244*Math.sin(2*x)),[.966,.427,.664],288+x,0);
  tree(k,g(4.434,0,5.578),7.344,5.674,'willow',716);
}

export function central(k:YuKit):void {
  jiushi(k);
  huijing(k);
  study(k);
  jadeCourt(k);
  waterGallery(k);
  hanbi(k);
  tingtao(k);
}
