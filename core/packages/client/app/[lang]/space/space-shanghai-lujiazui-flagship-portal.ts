import * as THREE from 'three';
import {
  type Face, type Point, type Plan, type block, between, front, length, offsetPoint, onFace, panel, ribbon,
} from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { member, spanDeck } from './space-shanghai-walkway';
import clock from './space-shanghai-clock-plan.json';

function finishes({finish}:ReturnType<typeof block>) {
  return {
    pane:architecturalGlass(finish('Entrance glass',0xccdfed,.21,.19,.002)),
    bronze:finish('Anodised bronze',0x56402e,.54,.33,.11),
    steel:finish('Brushed aluminium',0xc2c2be,.62,.31,.15),
    ash:exteriorFinish(finish('Thermowood ash',0x895037,.07,.61,.13),'timber'),
    light:exteriorFinish(finish('Pale ash',0x986447,.06,.6,.116),'timber'),
    weathered:exteriorFinish(finish('Weathered ash',0x786054,.06,.64,.115),'timber'),
    warm:finish('Recessed canopy lights',0xffda9e,.15,.34,1.76),
    mat:finish('Scraper grille',0x423831,.23,.62,.14),
    seams:finish('Standing seams',0x858583,.37,.53,.13),
    frit:finish('Glass markings',0xd2d7d8,.07,.41,.17),
  };
}
type Portal={g:ReturnType<typeof block>['g']; m:ReturnType<typeof finishes>};
const outline=(slab:number):Plan=>{
  const raw=clock.slabs[slab][3] as number[];
  return Array.from({length:raw.length/2},(_,j):Point=>[raw[2*j],raw[2*j+1]]);
};

// The three doors use the actual chords of the existing bent frontage,
// including its two stainless intermediate posts. Open leaves stack in the
// pockets behind the sidelights. The clear lane stays free of threshold bars.
function slidingBay({g,m}:Portal,f:Face,width:number) {
  const w=width-.23;
  const pane=(x:number,y:number,z:number,span:number,height:number)=>
    onFace(g,f,new THREE.PlaneGeometry(span,height).translate(x,y,z),m.pane);
  pane(0,4.536,-.032,width,1.966);
  for (const s of [-1,1]) {
    panel(g,f,[.042,1.994,.14],[s*w*.25,4.531,-.043],m.steel);
    panel(g,f,[.095,3.4,.218],[s*(w/2+.012),1.817,-.123],m.bronze);
    const half=w*.25-.024;
    for(const layer of [0,1]) {
      const x=s*(w*.375-.018-layer*.052),z=-.066-layer*.131;
      pane(x,1.819,z,half,3.259);
      for(const side of [-1,1])panel(g,f,[.033,3.31,.063],[x+side*(half/2-.011),1.785,z],m.steel);
      panel(g,f,[half,.114,.063],[x,.174,z],m.steel);
      panel(g,f,[half,.084,.076],[x,3.396,z],m.bronze);
      if(layer) {
        panel(g,f,[.017,3.263,.023],[x-s*half*.517,1.829,z+.021],m.mat);
        continue;
      }
      for(let j=0;j<4;j++)panel(g,f,[half*.195,.043,.009],[x+half*(j-1.5)*.237,1.367,z+.009],m.frit);
      for(const y of [.429,3.106])panel(g,f,[.047,.089,.074],[x+s*(half*.48),y,z],m.bronze);
    }
  }
  // Fold the door operator cover around the existing track. The top bead
  // catches the transom, the lower return stops short of the moving leaf.
  const cover=new THREE.Shape([
    [.294,3.428],[.294,3.606],[.007,3.606],[-.042,3.578],
    [-.062,3.554],[-.062,3.471],[-.039,3.444],[-.013,3.428],
  ].map(([x,y])=>new THREE.Vector2(x,y)));
  const run=w+.191;
  onFace(g,f,new THREE.ExtrudeGeometry(cover,{depth:run,bevelEnabled:false})
    .rotateY(Math.PI/2).translate(-run/2,0,0),m.steel);
  panel(g,f,[run-.034,.031,.058],[0,3.609,-.004],m.bronze);
  panel(g,f,[w+.024,.032,.211],[0,3.419,-.13],m.mat);
  panel(g,f,[.365,.087,.152],[0,3.503,.066],m.mat);
  panel(g,f,[.045,.009,.013],[0,3.489,.144],m.warm);
  panel(g,f,[width-.05,.072,.193],[0,5.433,.036],m.steel);
  const rail=(u:number)=>[f(u,.024,.944),f(u,.102,.007),f(u,.102,-.206)];
  spanDeck(g,m.steel,rail(-w*.498),rail(w*.498),.04);
  panel(g,f,[w-.023,.012,1.328],[0,.104,-.981],m.mat);
  for(let j=0;j<15;j++)panel(g,f,[w-.06,.004,.024],[0,.111,-.373-.086*j],m.seams);
  for(const s of [-1,1])panel(g,f,[.02,.014,1.348],[s*(w*.5-.019),.106,-.981],m.steel);
}

// Targetti specifies recessed gimbals with narrow optics for the facade
// and flood optics at the canopy.
function well({g,m}:Portal,f:Face,u:number,d:number) {
  const at=(y:number)=>f(u,y,d);
  g.add(new THREE.CylinderGeometry(.128,.127,.032,16),m.steel,at(.018));
  g.add(new THREE.CylinderGeometry(.103,.11,.008,16),m.mat,at(.037));
  g.add(new THREE.CylinderGeometry(.075,.075,.007,12),m.warm,at(.0425));
  for(const s of [-1,1])panel(g,f,[.172,.005,.009],[u,.047,d+s*.029],m.seams);
}

// The clockPlaza beams already reach 70 mm past the edge of the glass.
// Fold the cap over those beams and return the lower lip under the glass.
// The mitres share their vertices, including at the two tighter end bends.
function canopyEdge({g,m}:Portal,edge:Plan) {
  const profile:Point[]=[[-.054,4.26]];
  const course=(out:number,y:number)=>edge.map((_,i)=>{
    const [x,z]=offsetPoint(edge,i,out);
    return [x,y,z] as [number,number,number];
  });
  let last=course(...profile[0]);
  const fold=(out:number,y:number,finish=m.steel)=>{
    profile.push([out,y]);
    const next=course(out,y);
    ribbon(g,last,next,finish);
    last=next;
  };
  fold(-.054,4.276);
  fold(.086,4.276);
  fold(.112,4.253);
  fold(.112,4.211);
  fold(.078,4.193,m.seams);
  fold(.078,4.077,m.bronze);
  fold(.117,4.056);
  fold(.117,4.014);
  fold(.099,3.996);
  fold(.081,3.996);
  fold(.072,4.004,m.seams);
  fold(.019,4.004,m.warm);
  fold(.011,3.996,m.seams);
  fold(-.054,3.996);
  fold(-.054,4.024);
  for(const s of [1,-1]) {
    const i=s===1?0:edge.length-2;
    const a=edge[i],b=edge[i+1];
    const cap=new THREE.Shape(profile.map(([d,y])=>new THREE.Vector2(d*s,y)));
    onFace(g,front(a,b),new THREE.ShapeGeometry(cap)
      .rotateY(s*Math.PI/2).translate(s*(length(a,b)/2+.002),0,0),m.steel);
  }
}

// Seat each tie on the steelwork above and below the existing glass.
// The clevis and ferrule sizes are estimated from the model's 39 mm tie.
function canopyTie({g,m}:Portal,a:Point,b:Point) {
  const tie=front(a,b),span=length(a,b);
  const head=span*.5-.306,foot=span*(.5-.845);
  const along=(t:number)=>tie(head+(foot-head)*t,5.456-1.16*t);
  const pin=(u:number,y:number)=>member(g,m.bronze,tie(u,y,-.093),tie(u,y,.093),.069,.069,true);
  panel(g,tie,[.119,.204,.174],[head+.061,5.456,0],m.steel);
  g.add(new THREE.CylinderGeometry(.108,.119,.072,12),m.bronze,tie(foot,4.227));
  for(const s of [-1,1]) {
    panel(g,tie,[.139,.094,.028],[head,5.456,s*.045],m.seams);
    panel(g,tie,[.113,.107,.028],[foot,4.287,s*.045],m.steel);
  }
  pin(head,5.456);
  pin(foot,4.296);
  member(g,m.steel,along(.10),along(.90),.039,.039,true);
  for(const t of [0,.89])member(g,m.seams,along(t),along(t+.11),.071,.071,true);
}

function canopy(k:Portal) {
  const {g,m}=k;
  const p=outline(2);
  canopyEdge(k,p.slice(7));
  for (let i=0;i<7;i++) {
    const a=p[i],b=p[13-i];
    member(g,m.steel,[a[0],3.986,a[1]],[b[0],3.986,b[1]],.105,.109);
    member(g,m.seams,[a[0],4.195,a[1]],[b[0],4.195,b[1]],.053,.026);
    canopyTie(k,a,b);
    if(i===6)continue;
    const c=p[12-i],d=p[i+1];
    for(const q of [.28,.72]) {
      const [x,z]=between(between(a,b,.639),between(d,c,.639),q);
      g.add(new THREE.CylinderGeometry(.134,.099,.064,14),m.bronze,[x,3.991,z]);
      g.add(new THREE.CylinderGeometry(.078,.078,.014,14),m.warm,[x,3.954,z]);
    }
  }
}

// The aluminium folds are carried into the two timber reveals, outside the
// sliding leaves. This leaves both the old script and the lower sign in place.
function reveal({g,m}:Portal,f:Face,s:number,w:number) {
  // Two crossbars tie the folds back to the steel edge of the window.
  for(const y of [3.367,5.317]) {
    panel(g,f,[1.069,.053,.058],[s*(w*.5-.529),y,.208],m.bronze);
    panel(g,f,[.071,.072,.202],[s*(w*.5-.053),y,.099],m.bronze);
  }
  for(let j=0;j<7;j++) {
    const x=s*(w*.5-.06-j*.157);
    const d=.109+.029*j,top=5.388;
    const bottom=.259+3.132*(j/7)**2.9;
    panel(g,f,[.091,top-bottom,d],[x,(top+bottom)/2,d/2+.217],m.steel);
    panel(g,f,[.022,top-bottom-.041,.034],[x-.032*s,(top+bottom)/2,d+.22],m.seams);
    panel(g,f,[.086,.018,d*.78],[x,bottom-.008,d/2+.218],m.warm);
  }
}

// Thermory reference book pp. 46-47 specifies 20 x 150 mm C7J ash.
// The old wall remains visible in the board joints. The step in its
// front face at the top of the glass is already in the original group.
function cladding({g,m}:Portal,f:Face,width:number,index:number) {
  const n=Math.max(1,Math.round(width/.155)), pitch=width/n;
  const face=Math.min(.15,pitch-.005);
  const curved=index>=10&&index<=25, window=index>=13&&index<=22;
  for(let j=0;j<n;j++) {
    const seed=(index*11+j*17+(j*j)%9)%19;
    const colour=seed>15?m.weathered:seed<5?m.light:m.ash;
    const x=pitch*(j+.5)-width*.5;
    const plank=(low:number,high:number,depth:number)=>
      panel(g,f,[face,high-low,.02],[x,(high+low)/2,depth+.009],colour);
    if(curved) {
      if(!window)plank(.231,5.545,0);
      plank(5.556,9.326,.06);
    } else plank(.153,9.284,0);
  }
}

export function storefront(site:ReturnType<typeof block>) {
  const k={g:site.g,m:finishes(site)}, {g,m}=k;
  const p=outline(0);
  canopy(k);
  for(let i=0;i<p.length;i++) {
    const a=p[i],b=p[(i+1)%p.length],f=front(a,b),w=length(a,b);
    if(i>=16&&i<=18)slidingBay(k,f,w);
    const back=i<=2 || i===33;
    // A folded coping follows the existing 9.49 m zinc roof. Horizontal
    // members remain in the old group. Place new seams between them.
    panel(g,f,[w-.018,.066,.277],[0,9.512,-.06],m.seams);
    panel(g,f,[w-.03,.039,.061],[0,9.483,.066],m.steel);
    if(back) {
      const n=Math.round(w/1.58);
      for(let j=1;j<n;j++) {
        const u=w*(j/n-.5);
        panel(g,f,[.022,9.084,.031],[u,4.689,.009],m.mat);
        panel(g,f,[.038,9.073,.049],[u+.03,4.689,.016],m.bronze);
      }
    } else {
      cladding(k,f,w,i);
      if(i<10||i>25)continue;
      const glazing=i>=13&&i<=22;
      if(i===13||i===22)reveal(k,f,i===13?1:-1,w);
      if(!glazing)for(const q of [-.242,.242])well(k,f,q*w,.861);
      else if(i<16||i>18) {
        panel(g,f,[w-.242,.082,.17],[0,.266,.085],m.bronze);
        for(const y of [1.23,1.294])panel(g,f,[w-.298,.017,.006],[0,y,.015],m.frit);
      }
    }
  }
}
