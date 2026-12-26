import { facade, type Facade, pathLight, slattedSeat, utilityCover } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { plaza as y, mix } from './space-xuhui-survey';
import { entrance } from './space-xuhui-square';
import { Plants, leaf } from './space-xuhui-botany';
import { bollard } from './space-xuhui-land';

// The old pump shed is square to the quay rather than the tanks. Refit
// the ten asymmetric folds to the oblique river frontage in the aerial.
const x0=176.53,z0=17.83,a=Math.atan2(46.1,11.4),pitch=4.741;
const pt=(u:number,v:number)=>offset(x0,z0,a,u,v);
const length=pitch*10,canopy=16.37,depth=9.184;
const valley=4.641,peak=6.83,crest=pitch*.364;
function height(u:number) {
  const s=(u%pitch+pitch)%pitch;
  return s<crest?mix(valley,peak,s/crest):mix(peak,valley,(s-crest)/(pitch-crest));
}
function folds(p:Plot,f:Facade) {
  const {at,beam,box}=f;
  const eave=-canopy;
  for(let i=0;i<10;i++){
    const b=i*pitch,m=b+crest,r=b+pitch;
    for(const [u0,u1,h0,h1] of [[b,m,valley,peak],[m,r,peak,valley]]){
      p.quad('panel',at(u0,h0,.071),at(u1,h1,.071),at(u1,h1,eave),at(u0,h0,eave));
      p.quad('sandstone',at(u0,h0-.18,eave),at(u1,h1-.18,eave),at(u1,h1-.18,-depth),at(u0,h0-.18,-depth));
      p.quad('zinc',at(u0,h0-.214,.071),at(u1,h1-.214,.071),at(u1,h1,.071),at(u0,h0,.071));
      beam('steel',[u0,h0-.037,.113],[u1,h1-.037,.113],.105);
      // Folded soffit closes onto the continuous front fascia. Keep a
      // narrow reveal between the lit panels and the metal return.
      p.quad('chalk',at(u1,h1-.186,eave),at(u0,h0-.186,eave),at(u0,peak+.123,eave),at(u1,peak+.123,eave));
      for(let j=1;j<6;j++){
        const u=mix(u0,u1,j/6),h=mix(h0,h1,j/6);
        box('zinc',u,h+.02,eave/2,.044,.05,canopy);
      }
    }
    box('liner',b,valley+.022,eave/2,.122,.12,canopy+.127);
    box('steel',m,peak+.026,eave/2,.079,.069,canopy+.082);
    box('light',b,valley-.219,(eave-depth)/2,.049,.038,canopy-depth-.748);
    // Diagonal graphite rainscreen on the lawn front. Clip individual
    // joints against the sawtooth rather than covering its apex.
    p.tri('charcoal',at(b,valley-.23,0),at(r,valley-.23,0),at(m,peak-.113,0));
    for(let j=0;j<12;j++){
      const u=b+pitch*(j+.5)/12,h=height(u);
      box('charcoal',u,(y+h-.186)/2,-.093,pitch/12-.016,h-y-.186,.179);
      box('graphite',u+pitch/24,(y+h-.223)/2,.018,.031,h-y-.348,.049);
    }
    for(let j=0;j<14;j++){
      const u0=b+(j+.19)*pitch/14,u1=Math.min(r-.076,u0+.739);
      const h1=height(u1)-.436;
      beam('ink',[u0,y+.267,.04],[u1,h1,.04],.023);
    }
    box('steel',b,(y+valley)/2,.07,.137,valley-y,.174);
    f.pole('ink',b+.071,.184,y+.188,valley+.014,.108);
    for(let j=0;j<4;j++)box('zinc',b+.061,y+.485+1.19*j,.196,.156,.057,.165);
    box('graphite',b+.072,y+.187,.189,.166,.421,.171);
  }
  box('graphite',length/2,peak+.148,eave+.168,length+.47,.161,.773);
  box('zinc',length/2,peak-.148,eave-.031,length+.396,.439,.173);
  box('ink',length/2,peak-.374,eave-.028,length+.432,.067,.194);
  for(let j=0;j<=10;j++){
    const u=pitch*j;
    // Paired angles with a fine shadow line, drain and stainless base.
    box('zinc',u,(y+peak)/2,eave+.26,.162,peak-y,.213);
    box('ink',u+.068,(y+peak)/2,eave+.141,.035,peak-y,.065);
    box('steel',u-.087,(y+peak)/2,eave+.25,.034,peak-y,.308);
    box('chalk',u,(y+peak)/2,eave+.127,.186,peak-y,.035);
    box('zinc',u,y+.112,eave+.26,.326,.238,.341);
    box('liner',u,peak-.427,eave+.215,.213,.169,.302);
  }
  for(const u of [0,length]){
    box('zinc',u,peak-.152,-canopy/2,.219,.433,canopy+.224);
    box('graphite',u,peak+.145,-canopy/2,.244,.139,canopy+.247);
    box('zinc',u,(y+valley)/2,-depth/2,.205,valley-y,depth);
    for(let j=0;j<18;j++)box('steel',u+(u===0?-.124:.124),(y+valley)/2,-(j+.5)*depth/18,.08,valley-y,.089);
    box('chalk',u,valley-.127,-(depth+canopy)*.5,.156,.223,canopy-depth+.126);
    box('zinc',u,(peak+valley)/2,-canopy+.222,.112,peak-valley,.185);
    // Fascia above the short end, a vented shadow gap under its lip.
    box('panel',u,(peak+valley)/2,-depth/2,.133,peak-valley,depth);
    for(let j=0;j<5;j++)box('graphite',u+(u===0?-.113:.113),valley+.17+j*.127,-depth/2,.069,.066,depth-.36);
  }
}
function front(p:Plot,f:Facade) {
  const {box,at,label}=f;
  box('liner',length/2,(y+valley-.113)/2,-depth/2,length-.134,valley-y-.113,depth-.307);
  for(let j=0;j<10;j++){
    const u=j*pitch;
    p.tri('sandstone',at(u+pitch,valley-.242,-depth+.037),at(u,valley-.242,-depth+.037),at(u+crest,peak-.124,-depth+.037));
    for(let i=0;i<5;i++){
      const s=u+(i+.5)*pitch/5,h=height(s)-.204;
      if(j===6||j===7){
        box('pane',s,y+1.957,-depth,pitch/5-.051,3.777,.176);
        box('zinc',s-pitch/10,y+1.958,-depth-.091,.051,3.794,.088);
        box('precast',s,(h+y+3.87)/2,-depth,pitch/5-.015,h-y-3.87,.16);
        box('ink',s,y+3.841,-depth-.08,pitch/5,.074,.151);
      }else{
        box('sandstone',s,(y+h)/2,-depth,pitch/5-.017,h-y,.178);
        box('seam',s-pitch/10,(y+h-.267)/2,-depth-.085,.02,h-y-.277,.047);
        box('zinc',s,y+2.822,-depth-.101,pitch/5-.012,.024,.023);
      }
    }
    box('zinc',u,y+2.261,-depth-.077,.078,4.496,.137);
  }
  const [x,z]=pt(length,-depth-.114);
  const door=facade(p,x,z,a+Math.PI);
  entrance(door,3.04*pitch,y,.081,pitch*.611);
  door.label('chalk','PROJECT SPACE',3.02*pitch,y+3.394,.152,4.673,.377);
  box('panel',1.48*pitch,y+1.329,-depth-.111,1.511,2.671,.088);
  box('steel',1.59*pitch,y+1.332,-depth-.19,.086,.386,.062);
  // One window near the south gable and narrow service leaf at the west.
  for(const [u,w,h] of [[length-2.51,2.036,2.983],[pitch*3.6,1.355,2.563]]){
    box('liner',u,y+1.826,.161,w+.211,h+.216,.304);
    box('pane',u,y+1.828,.331,w,h,.123);
    for(const s of [-1,1]){
      box('zinc',u+s*w/2,y+1.824,.417,.052,h+.106,.163);
      box('zinc',u,y+1.824+s*h/2,.421,w+.073,.054,.185);
    }
    box('honey',u,y+1.839+h/2,.451,w-.083,.037,.053);
  }
  box('ink',length-2.51,y+3.861,.18,3.944,.548,.226);
  label('chalk','TANK',length-2.51,y+3.867,.307,2.017,.345,.031);
}

export function pumpGallery(p:Plot) {
  p.surface('charcoal','aluminium',0x3d4447,.52,.513,.024);
  p.surface('sandstone','concrete',0xd7d7c6,.086,.64,.02);
  const f=facade(p,x0,z0,a);
  folds(p,f);front(p,f);
  const {at,box}=f;
  box('slate',length/2,y-.187,-8.03,length+.27,.327,16.773);
  box('granite-pavers',length/2,y-.091,-13.37,length+.56,.232,8.75);
  // A shallow black reflecting basin turns under the roof beyond the
  // columns. Dark slots and a perforated coping sit at the waterline.
  const extent=27.026,lip=-26.141;
  box('liner',extent/2,y-.003,(lip-depth)/2,extent+.459,.113,-lip-depth+.61);
  p.quad('pools',at(0,y+.083,-depth-.167),at(extent,y+.083,-depth-.167),at(extent,y+.083,lip),at(0,y+.083,lip));
  for(const u of [-.087,extent+.092])box('ink',u,y+.081,(lip-depth)/2,.182,.082,-lip-depth+.336);
  box('ink',extent/2,y+.089,lip-.09,extent+.337,.116,.168);
  box('honey',extent/2,y+.117,lip-.021,extent+.13,.027,.023);
  for(let j=0;j<57;j++)box('steel',.234+j*.474,y+.14,lip-.09,.377,.023,.038);
  for(const u of [-1.71,extent+1.331,45.3]){
    const [x,z]=pt(u,-16.88);
    bollard(p,x,y,z,a);
  }
}

export function lawnPlaza(p:Plot) {
  p.slab('granite-pavers',[[117.927,20.398],[140.847,15.51],pt(-9,5),pt(-8,-35),pt(56,-34),[142,85.16],[113,86.364],[107,84.4],[113.22,80],[142,80],[142,20.5],[118,20.5]],y-.61,y-.054);
  p.slab('turf',[[145.13,21.519],pt(-4,2.59),pt(8,2.59),[152.41,44.03],[145.36,40.78]],y-.16,y-.017);
  p.slab('turf',[[145.23,45.528],[177.1,33.6],pt(45.64,3.167),[148.51,74.563]],y-.17,y-.021);
  p.slab('turf',[pt(28.91,-17.95),pt(45.818,-17.95),pt(45.818,-31.74),pt(28.91,-31.74)],y-.17,y-.027);
  p.slab('turf',[pt(-1.39,-27.31),pt(26.413,-27.31),pt(26.413,-32.544),pt(-1.39,-32.544)],y-.16,y-.015);
  p.strip('sand-pavers',[[141.43,33.45],[145.812,33.951],[151.74,43.391],[177.506,33.46],[179.223,30.914]],y+.001,2.268);
  p.strip('sand-pavers',[[144.53,17.98],[144.09,36.954],[145,60.114],[146.284,75.074]],y+.009,2.734);
  p.strip('granite-pavers',[[104.71,87.712],[128.64,86.432],[146.71,81.098],pt(51.436,0),pt(51.436,-35)],y+.005,6.812);
  for(let j=0;j<3;j++){
    const [u,v]=pt(8.372+j*7.84,-28.75);
    slattedSeat(p,u,y,v,3.391,a+Math.PI);
    const [x,z]=pt(11.62+j*7.84,-28.93);
    pathLight(p,x,y,z,4.13,a);
  }
  for(const [u,v] of [[-2.1,3.838],[39.71,1.922],[46.39,-22.61]]){
    const [x,z]=pt(u,v);utilityCover(p,x,y-.046,z);
  }
  // Loose olive grove beside the low water table; soft margins are kept
  // away from the former pump hall doors and the main grass gathering area.
  const plants=new Plants(p);
  for(let i=0;i<7;i++)for(const j of [0,1]){
    const [x,z]=pt(1.22+i*3.79+.32*p.random(),-28.112-j*3.045+.467*p.random());
    plants.tree('willow',x,y-.019,z,4.49+p.random()*1.31,1.694+p.random()*.531,false,true);
    for(let q=0;q<4;q++)plants.tuft(leaf.silver,x+p.random()-.5,y,z+p.random()-.5,.697,.658,2);
  }
  for(const [u,v] of [[154.29,27.8],[163.515,23.69],[172.607,21.387],[180.291,62.74],[170.488,65.486],[161.67,69.639]]){
    plants.tree('camphor',u,y-.076,v,6.66+p.random()*1.23,2.176+p.random()*.33,true);
  }
  plants.flush();
}
