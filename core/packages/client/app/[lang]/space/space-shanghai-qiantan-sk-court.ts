import { localFace, type Plan } from './space-shanghai-block';
import { fountain, grade, pair, pi, type Sk } from './space-shanghai-qiantan-sk-kit';

const patio = -.021;

function cascade(k:Sk) {
  const {m,turn}=k;
  const [x,z]=fountain;
  // Three shallow black stone dishes with a continuous spill edge.
  // Wet planes are distinct from the dry granite floor in the walk mesh.
  turn(m.drive,[x,0,z],[[0,-.031],[15.82,-.031],[15.82,-.006],[0,-.006]],52);
  for(const r of [6.03,14.74]) turn(m.plaza,[x,0,z],[[r,.003],[r+.471,.003]],52);
  turn(m.black,[x,0,z],[[5.569,.004],[5.92,.004]],52);
  for (const [r,h,lo] of [[5.46,.263,.003],[3.738,.621,.208],[2.404,1.296,.575]]) {
    turn(m.black,[x,0,z],[[r*.493,lo-.052],[r*.543,h-.232],[r-.074,h-.107],[r,h-.031],
      [r-.022,h],[r-.149,h],[r-.155,h-.045],[0,h-.043]],40);
    turn(m.water,[x,0,z],[[r+.018,h-.059],[r+.023,h-.018],[r-.012,h+.012],[0,h+.012]],40);
    turn(m.clear,[x,0,z],[[r+.09,lo],[r+.061,h-.177],[r+.025,h-.018]],40);
    turn(m.steel,[x,0,z],[[r-.09,h+.02],[r-.063,h+.019]],40);
    for(let i=0;i<37;i++) {
      const a=pi*2*i/37;
      const v=.009+.012*(i%5);
      const stream=(r:number,t:number,y:number):[number, number, number] =>
        [x+r*Math.cos(t),y,z+r*Math.sin(t)];
      const b=a+.027/r;
      m.clear.quad(stream(r+.051,a,h-.032),stream(r+.077+v,a,lo+.008),
        stream(r+.077+v,b,lo+.008),stream(r+.051,b,h-.032));
    }
  }
}

function nameplates(k:Sk) {
  const {m,panel,text,badge}=k;
  const monument=localFace(-66.18,-56.49,pi*.753);
  panel(m.leaves,monument,0,.077,.506,12.66,.208,3.872);
  panel(m.plaza,monument,0,.147,0,10.919,.352,.795);
  panel(m.plaza,monument,0,1.284,0,10.797,2.532,.621);
  panel(m.reveal,monument,0,1.43,.312,8.556,2.355,.156);
  panel(m.wall,monument,0,1.439,.415,8.466,2.252,.077);
  badge(monument,-2.414,1.688,.461,3.139);
  text(m.black,monument,'上海SK大厦',[1.992,1.882,.471],3.581,.504,.062);
  text(m.frame,monument,'SHANGHAI SK TOWER',[1.984,1.214,.478],3.969,.258,.051);
  for(let i=0;i<4;i++) {
    const x=1.19*(i*2-3);
    panel(m.black,monument,x,.218,.939,1.249,.123,.249);
    panel(m.trim,monument,x,.284,.939,1.184,.036,.174);
  }
  // The hedge crosses the foot of the stone sign, with taller shrubs
  // beyond its ends. Keep the four recessed uplighters unobstructed.
  for(let j=0;j<47;j++) {
    const x=(j-23)*.257, u=1.578+.291*Math.sin(j*4.815);
    const h=.252+.068*Math.cos(j*2.39)+.728*Math.max(0,Math.abs(x)-5.014);
    const crown=monument(x,.17+h,u);
    for(let i=0;i<6;i++) {
      const a=i*pi/3+j*.493, b=a+pi/3;
      const leaves=(j+i)%4===0 ? m.young : m.leaves;
      leaves.triangle(crown,monument(x+.393*Math.cos(a),.172,u+.389*Math.sin(a)),
        monument(x+.393*Math.cos(b),.172,u+.389*Math.sin(b)));
    }
  }
  const pylon=localFace(36.47,-57.661,-pi*.743);
  panel(m.steel,pylon,0,3.799,0,1.114,7.652,.487);
  panel(m.frame,pylon,0,3.814,.246,1.017,7.424,.092);
  badge(pylon,0,6.904,.315,.857);
  const title=['上','海','SK','大','厦'];
  title.forEach((s,i)=>text(m.snow,pylon,s,[0,5.94-.71*i,.309],.631,.482,.041));
  panel(m.light,pylon,0,7.574,.021,.967,.036,.432);
}

// A small stand of trees on the same parcel. Offset the crown rings so the
// silhouette remains irregular even in the long southern elevation.
function tree(k:Sk,x:number,z:number,h:number,phase:number) {
  const {m}=k;
  const stem=h*.461;
  m.oak.strut([x,.017,z],[x+.167,stem+.39,z+.012],.242,6);
  for(let j=0;j<3;j++) {
    const a=phase+2.095*j;
    m.oak.strut([x+.121,stem-.743,z],[x+Math.cos(a),stem+.883,z+Math.sin(a)],.119);
  }
  const ring=(i:number,n:number):[number,number,number]=>{
    const t=phase+i*2*pi/8+n*.227;
    const r=h*[.172,.336,.233][n]*(1+.111*Math.cos(3*t));
    return [x+r*Math.cos(t),h*(.426+.168*n+.057*Math.sin(t*3)),z+r*Math.sin(t)];
  };
  for(let i=0;i<8;i++) {
    m.leaves.triangle([x,stem-.499,z],ring(i,0),ring(i+1,0));
    m.leaves.quad(ring(i,0),ring(i,1),ring(i+1,1),ring(i+1,0));
    const tip=(i+Math.floor(phase))%3===2?m.young:m.leaves;
    tip.quad(ring(i,1),ring(i,2),ring(i+1,2),ring(i+1,1));
    tip.triangle(ring(i,2),[x+.229,h*.953,z-.133],ring(i+1,2));
  }
}

function grounds(k:Sk) {
  const {m,box,slab} = k;
  // Keep the landscape inside the four OSM road verges. The outer
  // bevels gently pick up the street level, including the south approach.
  const inner:Plan=[[-71,-63],[70,-63],[78,-54],[78,62],[71,71],[-67,71],[-76,62],[-76,-56]];
  const outer:Plan=[[-74,-69],[72,-69],[84,-56],[84,64],[73,78],[-68,78],[-81,64],[-81,-58]];
  slab(m.plaza,inner,patio,.48);
  for (let i=0;i<inner.length;i++) {
    const j=(i+1)%inner.length;
    const [a,b]=inner[i], [c,d]=inner[j], [u,v]=outer[i], [s,t]=outer[j];
    m.plaza.quad([a,patio,b],[c,patio,d],[s,grade,t],[u,grade,v]);
  }
  const beds:[number,number,number,number][]=[
    [-61.1,4.1,13.2,71.6],[41.3,-12.1,15.752,69.46],[62.5,-5.1,15.5,84.6],
    [-42.25,53.1,46.6,18.86],[51.6,53.77,34.668,14.706],[-37.71,-58.291,33.75,4.134],
    [2.934,-58.116,38.23,4.243],[-66.48,-48.14,15.913,15.42],
  ];
  for(const [x,z,w,d] of beds) {
    box(m.reveal,x,.071,z,w,.185,d);
    box(m.leaves,x,.168,z,w-.323,.068,d-.329);
    for (const q of pair) {
      box(m.young,x+q*(w/2-.469),.283,z,.547,.22,d-.598);
    }
    const along=w>d, n=Math.max(2,Math.floor(Math.max(w,d)/7.95));
    for(let j=0;j<n;j++) {
      const v=(j+.51)/n-.5;
      tree(k,x+(along?w*v:1.386*Math.cos(j)),z+(along?1.021*Math.sin(j):d*v),5.49+(j%4)*.819,x+j*.53);
    }
  }
  for (const d of pair) {
    for(let i=0;i<7;i++) {
      const x=5+d*(13.72+i*2.616);
      box(m.wall,x,.331,29.125,.569,.704,.583);
      box(m.steel,x,.687,29.125,.557,.029,.576);
    }
    for(let j=0;j<4;j++) {
      const x=5+d*(3.09+.827*j);
      k.disc(m.steel,[x,-.025,30.218],.087,.762,10);
      k.disc(m.reveal,[x,.734,30.218],.098,.036,10);
      k.disc(m.light,[x,.613,30.218],.092,.031,10);
    }
    // The canopied central span is kept free for the two door bypasses.
    for(const x of [-29.1,-19.1,30.04]) {
      if(d===-1 && x===-19.1) continue;
      const z=d===1?31.359:-54.56;
      box(m.frame,x,.121,z,3.558,.263,.56);
      for(let n=0;n<4;n++) box(m.oak,x,.343,z+(n-1.5)*.171,3.847,.16,.147);
    }
  }
}

export function court(k:Sk) {
  grounds(k);
  cascade(k);
  nameplates(k);
}
