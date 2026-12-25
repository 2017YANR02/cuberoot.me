import { Plants, leaf, type Species } from './space-xuhui-botany';
import { bloomPalette, flowers } from './space-xuhui-wildflowers';
import { centre } from './space-xuhui-dome-shell';
import { facade } from './space-xuhui-elements';
import { offset, ring } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import type { Plan, Point } from './space-shanghai-block';
import { between, deg, heading, mix, polar } from './space-xuhui-survey';

function edge(p:Plot,y:number,plan:Plan,k='turf'){
  p.slab(k,plan,y-.043,y+.086);
  for(let i=0;i<plan.length;i++)p.stick('edging',plan[i],plan[(i+1)%plan.length],y+.046,.125,.095);
}

function uplight(p:Plot,x:number,y:number,z:number) {
  p.pole('ink',x,z,y-.042,y+.041,.26,10);
  p.pole('honey',x,z,y+.037,y+.051,.211,10);
  for(const v of [-.057,.057])p.box('liner',x,y+.062,z+v,.204,.018,.022);
}

// Replace the old continuous canopy north of the dome with the two rows
// of square grates and the long, planted bank seen in SHL's theatre photos.
function avenue(p:Plot,plants:Plants,y:number){
  const a=-.144;
  const grate=(x:number,z:number,h:number,r:number,species:Species)=>{
    const f=facade(p,x,z,a);
    f.box('edging',0,y+.044,0,1.939,.063,1.923);
    f.box('duff',0,y+.08,0,1.808,.045,1.807);
    for(let j=-6;j<=6;j++){
      const u=j*.132;
      if(Math.abs(j)>2)f.box('grate',u,y+.104,0,.083,.039,1.823);
      else for(const side of [-1,1])f.box('grate',u,y+.111,side*.629,.083,.044,.528);
    }
    for(const side of [-1,1]){
      f.box('grate',side*.337,y+.109,0,.071,.05,.679);
      f.box('grate',0,y+.108,side*.339,.726,.052,.056);
    }
    plants.tree(species,x,y+.089,z,h,r,true);
    const [u,v]=offset(x,z,a,.767,.732);
    uplight(p,u,y+.117,v);
  };
  for(let row=0;row<2;row++)for(let j=0;j<6;j++){
    const [x,z]=offset(88.633,116.364,a,j*8.054,row*7.046);
    const h=6.345+p.random()*1.985;
    grate(x,z,h,h*(.217+p.random()*.046),j%4===2?'lime':'plane');
  }
  for(const [x,z] of [[44.949,170.974],[40.231,176.81],[37.215,187.541],[36.619,194.733]]){
    grate(x,z,7.151+1.879*p.random(),2.179+1.085*p.random(),'plane');
  }
}

// The path at the upper end of the oil tank steps remains clear. The
// border mixes arching grasses and clipped shrubs at different depths.
function ribbonGarden(p:Plot,plants:Plants,y:number) {
  const patches:Plan[]=[
    [[56.68,94.89],[60.29,92.174],[78.364,88.834],[108.941,86.848],[108.991,103.781],[73.105,108.883],[64.353,105.52]],
    [[115.134,87.896],[133.484,86.698],[139.213,88.312],[135.874,99.861],[115.128,102.84]],
  ];
  for(const plan of patches)edge(p,y,plan);
  for(const [x,z] of [[66.452,100.112],[81.728,95.217],[102.124,93.49],[124.137,93.712],[133.815,91.046]]){
    plants.tree('camphor',x,y+.085,z,6.99+p.random()*2.06,2.177+p.random()*1.024,false,true);
    p.slab('duff',ring(x,z,.624,16),y+.042,y+.119);
    uplight(p,x-.266,y+.096,z+1.011);
  }
  bloomPalette(p);
  for(const plan of patches){
    const xs=plan.map(([x])=>x);
    for(let x=Math.min(...xs)+.431;x<Math.max(...xs)-.463;x+=.47+p.random()*.106){
      // Clip each row to the skew edges to keep the grasses out of the
      // steps and path. Layer drifts of tufts and shrubs across the bank.
      const hits:number[]=[];
      for(let j=0;j<plan.length;j++){
        const [a,b]=plan[j],[c,d]=plan[(j+1)%plan.length];
        if((a<=x)!==(c<=x)) hits.push(mix(b,d,(x-a)/(c-a)));
      }
      const lo=Math.min(...hits),hi=Math.max(...hits);
      if(hi-lo<1.074)continue;
      const bySteps=x>107.1&&x<116.944;
      for(let z=lo+.492+p.random()*.23;z<hi-.449;z+=.411+p.random()*.207){
        const u=x+(p.random()-.5)*.296,v=z+(p.random()-.5)*.194;
        const depth=Math.min(hi-z,z-lo),wave=Math.sin(x*.527+z*.121)+Math.sin(z*.992-x*.204);
        const flank=depth<1.324||bySteps;
        const w=.634+p.random()*.421;
        if(!flank&&wave>1.05){
          if(p.random()<.212)plants.bush(u,y+.08,v,w,.499+p.random()*.27,wave<1.247);
          else plants.tuft(leaf.privet,u,y+.08,v,.836,.473,2);
        }else if(!flank&&wave<-.68){
          const h=.927+p.random()*.341;
          plants.tuft(wave< -1.553?leaf.panicle:leaf.silver,u,y+.076,v,w,h,2,.209);
        }else{
          const tint=Math.cos(x*.438+z*.206)+Math.sin(z*.447);
          const tile=tint< -1.148?leaf.nemophila:tint>.967?leaf.poppies:
            wave>.718?leaf.spiraea:leaf.blade;
          const h=(tile===leaf.blade?.221:.361)+p.random()*.188;
          plants.tuft(tile,u,y+.082,v,w,h,2,.243);
          if((bySteps||depth<.954)&&p.random()<.29&&(tile===leaf.nemophila||tile===leaf.poppies)){
            flowers(p,u,y+.084,v,tile,h);
          }
        }
      }
    }
  }
}

function longtengTrees(p:Plot,plants:Plants,y:number) {
  const near=(z:number):Point=>[10.52+(z-172.48)*.40255+1.483,z];
  const far=(z:number):Point=>[near(z)[0]+4.143,z];
  for(const [a,b,count] of [[171.56,211.44,6],[214.33,259.63,7]]){
    edge(p,y,[near(a),near(b),far(b-1.493),far(a-1.493)],'verge');
    for(let j=0;j<count;j++){
      const [x,z]=between(near(a+2.824),near(b-4.37),j/(count-1));
      const h=6.579+p.random()*1.873;
      plants.tree('plane',x+2.013,y+.086,z,h,1.879+p.random()*.543,true);
      uplight(p,x+2.943,y+.089,z);
    }
    for(let k=0;k<Math.round((b-a)*3.3);k++){
      const [x,z]=near(a+(b-a-1.78)*p.random());
      plants.tuft(leaf.blade,x+.823+p.random()*2.896,y+.079,z,.492,.266,2);
    }
  }
}

function crescent(p:Plot,plants:Plants,y:number){
  const [x,z]=centre;
  for(const [a,b] of [[50.812,59.77],[65.121,73.816],[94.077,108.308],[112.114,122.88]]){
    const lo=a*deg,hi=b*deg;
    const r=54.88;
    const outline:Plan=[];
    const n=14;
    for(let i=0;i<=n;i++)outline.push(polar(x,z,r+1.239,mix(lo,hi,i/n)));
    for(let i=n;i>=0;i--)outline.push(polar(x,z,r-1.239,mix(lo,hi,i/n)));
    edge(p,y,outline,'verge');
    for(const d of [-1.25,1.25])p.band('edging',x,z,r+d+.078,y+.187,.134,.423,n,lo,hi);
    for(let i=0;i<28;i++){
      const angle=mix(lo,hi,(i+.5)/28);
      const [u,v]=polar(x,z,r+.437*Math.sin(i*2.161),angle);
      plants.bush(u,y+.087,v,.681,.759+p.random()*.176,i%8===0);
    }
    for(const t of [.199,.817]){
      const [u,v]=polar(x,z,r,mix(lo,hi,t));
      plants.tree('lime',u,y+.088,v,5.124+p.random()*1.694,1.592+p.random()*.545,false);
      uplight(p,u-.39,y+.147,v);
    }
  }
}

function southLawn(p:Plot,plants:Plants,y:number) {
  const lawn:Plan=[[99.864,259.416],[122.78,256.387],[161.6,270.141],[162.125,295.671],[103.181,299.614],[100.144,298.82]];
  edge(p,y,lawn);
  const trees=(a:Point,b:Point,n:number)=>{
    const angle=heading(a,b);
    for(let j=0;j<n;j++){
      const [x,z]=between(a,b,j/(n-1));
      const [u,v]=offset(x,z,angle,0,.656);
      plants.tree('plane',x,y+.086,z,6.347+p.random()*1.331,1.994+p.random()*.58,true);
      uplight(p,u,y+.094,v);
    }
  };
  trees([102.184,261.226],[102.363,294.17],6);
  trees([108.745,260.747],[124.467,259.038],4);
  // Keep the view from Gate M's outdoor stair open across the lawn.
  trees([121.561,296.163],[128.321,295.722],2);
  trees([148.602,294.4],[155.362,293.959],2);
  for(let i=0;i<222;i++){
    const x=104.229+p.random()*53.171;
    const z=289.671+p.random()*5.818-.063*(x-110);
    plants.tuft(leaf.blade,x,y+.083,z,.24,.146,2);
  }
}

export function domePlanting(p:Plot,y:number){
  const plants=new Plants(p);
  p.paint('edging',0x64676a,.173,.632,.016);
  p.paint('grate',0x45494c,.38,.491,.005);
  p.paint('duff',0x665441,.014,.949,.002);
  avenue(p,plants,y);
  ribbonGarden(p,plants,y);
  longtengTrees(p,plants,y);
  crescent(p,plants,y);
  southLawn(p,plants,y);
  plants.flush();
}
