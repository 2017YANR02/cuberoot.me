import type { Font } from 'three/addons/loaders/FontLoader.js';
import { bicycle } from './space-shanghai-banks31-nanmatou-dongsan-cycle';
import { haiboAxis } from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { rect } from './space-shanghai-banks31-nanmatou-kit';
import { siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import {
  qiaonanAwning, qiaonanDepth, qiaonanDrains, qiaonanGardenKey, qiaonanGate, qiaonanLodge, qiaonanPavers,
} from './space-shanghai-banks31-nanmatou-qiaonan-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import { wordmark, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function gate(p: Plot,font: Font) {
  const {point,box,slab}=stations(p,haiboAxis);
  const xyz=(u: number,v: number,y: number): Vec3=>{
    const [x,z]=point(u,v);
    return [x,y,z];
  };
  // Use the simpler outlines for the two hand-sized plaques. At this
  // scale the full font produces very thin cap triangles on the digit 5.
  function plaque(material:string,text:string,u:number,v:number,y:number,w:number,h:number) {
    wordmark(p.g,(x,t,z=0)=>p.point(...xyz(u+x,v+z,t)),font,text,[0,y,0],w,h,
      p.finishMaterial(material),{depth:.011,weight:0,curveSegments:2});
  }
  const {left,right,end,street,pillar,gateHeight,fenceHeight}=qiaonanGate;
  const [a,b,c,d,high]=qiaonanLodge;
  const center=(a+c)/2, mid=(b+d)/2;
  slab('flags',rect(a,b,c,d),high-1.253);
  box('chalk',center,mid,high-1.104,c-a+.364,d-b+.371,.332);
  // Two arched cornices face the lane and the adjoining forecourt.
  for (const sign of [-1,1]) {
    const u=center+sign*(c-a)/2;
    box('ink',u,mid,1.163,.07,d-b-.448,1.816);
    box('pane',u+.049*sign,mid,1.172,.059,d-b-.567,1.68);
    for (let j=-2;j<=2;j++) box('chalk',u+.089*sign,mid+j*.807,1.19,.12,.061,1.742);
    box('chalk',u+.093*sign,mid,1.635,.118,d-b-.472,.072);
    box('curb',u+.112*sign,mid,.294,.289,d-b-.328,.115);
    for (let j=0;j<12;j++) {
      const crown=(i: number)=>high-1.005+.449*Math.sin(i*Math.PI/12);
      const s=mid+(j-6)*.261, t=s+.261, face=u+sign*.211;
      const l=xyz(face,s,crown(j)), r=xyz(face,t,crown(j+1));
      const i=xyz(face,s,high-1.04),k=xyz(face,t,high-1.04);
      if (sign>0) p.quad('flags',i,l,r,k);
      else p.quad('flags',k,r,l,i);
      p.beam('chalk',l,r,.126);
    }
  }

  for (const u of [left,right]) {
    const t=gateHeight-.65;
    slab('curb',rect(u-pillar/2,street-pillar/2,u+pillar/2,street+pillar/2),t-.472);
    box('flags',u,street,t-.489,.782,.758,.126);
    box('curb',u,street,t-.372,.684,.704,.144);
    const [x,z]=point(u,street);
    p.oval('beacon',x,t-.153,z,.147,.147,.147,10);
    const s=u===left?1:-1, axis=u+s*.441;
    for (const y of [-.436,1.297]) box('ink',axis,street-1.513,y,.079,2.254,.104);
    for (let j=0;j<=10;j++) {
      const v=street-.396-.222*j;
      box('ink',axis,v,.439,.043,.046,1.924);
      if (j===10) continue;
      for (const dv of [0,.222])
        p.beam('ink',xyz(axis,v-dv,-.396),xyz(axis,v-.222+dv,1.307),.027);
    }
    for (const dv of [.443,2.53]) p.oval('ink',...xyz(axis,street-dv,-.513),.109,.109,.109,6);
  }
  const plate=street+pillar/2+.047;
  box('jade',left,plate,1.525,.617,.094,.237);
  plaque('chalk','35弄',left,plate+.051,1.523,.453,.157);
  // The paired black and white speed bumps sit behind the flags.
  for (const x of [left+1.633,right-1.633]) for (let i=-2;i<=2;i++)
    box(i%2?'chalk':'ink',x+.416*i,street+.528,-.565,.411,.372,.095);
  const disc=(i: number,r: number)=>xyz(right+Math.sin(i*Math.PI/10)*r,plate,1.397+Math.cos(i*Math.PI/10)*r);
  for (let i=0;i<20;i++) {
    p.quad('signal',disc(i,.201),disc(i+1,.201),disc(i+1,.279),disc(i,.279));
    p.tri('chalk',disc(i,.201),disc(0,0),disc(i+1,.201));
  }
  plaque('ink','5',right,plate+.006,1.405,.185,.286);

  // A low brick plinth and narrow steel pickets between capped piers.
  const start=right+pillar/2, t=fenceHeight-.65;
  slab('curb',rect(start,street-.155,end,street+.155),-.041);
  const n=12, w=(end-start)/n;
  for (let j=1;j<=n;j++) {
    const x=start+w*j;
    box('curb',x,street,.424,.394,.416,2.237);
    box('flags',x,street,t+.06,.527,.539,.171);
    box('curb',x,street,t+.191,.441,.45,.098);
    for (const y of [.098,1.074,1.279]) box('ink',x-w/2,street,y,w,.073,.055);
    for (let k=1;k<=17;k++) {
      const u=x-w*k/18, h=k%2?1.457:1.351;
      box('ink',u,street,.5*(h-.05),.036,.046,h+.05);
      if (k%2) p.taper('ink',xyz(u,street,h),xyz(u,street,h+.119),.09,.015,4);
    }
  }
}

function shelter(p: Plot) {
  const {point,box}=stations(p,haiboAxis);
  const [a,b,c,d,t]=qiaonanAwning;
  const xyz=(u:number,v:number,y:number): Vec3=>{
    const [x,z]=point(u,v);
    return [x,y,z];
  };
  const ridge=(q:number,v:number,y=0)=>xyz(a+(c-a)*q,v,t-.898+.248*Math.sin(Math.PI*q)+y);
  p.patch('pane',8,1,(u,v)=>ridge(u,d-v*(d-b)));
  p.patch('ink',8,1,(u,v)=>ridge(u,b+v*(d-b),-.036));
  for (const r of [0,1]) {
    box('ink',a+r*(c-a),(b+d)/2,t-.918,.093,d-b+.134,.092);
    for (let j=0;j<=4;j++) {
      const u=a+r*(c-a),v=b+(d-b)*j/4;
      p.beam('ink',xyz(u,v,-.641),ridge(r,v),.068);
    }
    for (let j=0;j<8;j++) {
      const v=r?d:b;
      p.beam('chalk',ridge(j/8,v),ridge((j+1)/8,v),.096);
    }
  }
  box('curb',a,(b+d)/2,.273,.112,d-b,1.791);
  // Bicycles only occupy the covered strip beside the street gate.
  for (const [j,v] of [-25.431,-26.77,-29.71,-32.411,-33.261,-35.632].entries()) {
    bicycle(p,(a+c)/2,v,j);
  }
}

export const qiaonanGardenSite: ShanghaiSite={
  key:qiaonanGardenKey,ways:[],requires:xisanWays,
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(haiboAxis)(81,-43),'Qiaonan gate and court');
    const plants=park(p);
    const {point,box,slab}=stations(p,haiboAxis);
    p.paint('jade',0x185244,.207,.612,.057);
    gate(p,font);
    shelter(p);
    for (const {line,y,width} of qiaonanPavers)
      p.line('flags',line.map(a=>point(...a)),y,width,qiaonanDepth);
    function lawn(ring: Plan) {
      slab('turf',ring,-.499);
      p.line('curb',ring.map(a=>point(...a)),-.512,.148,.178,true);
    }
    function tuft(x: number,z: number,w: number,h: number) {
      const [u,v]=point(x,z);
      plants.tuft(p.random()>.104?leaf.privet:leaf.spiraea,u,-.493,v,w*(1+p.random()*.236),h,4,.283);
    }
    function tree(x: number,z: number,w: number,h: number) {
      avenue(p,plants,point(x,z),-.519,h+p.random()*.723,w,5);
    }
    for (const {x,z} of qiaonanDrains) {
      for (const s of [-1,1]) {
        box('ink',x+s*1.483,z,-.52,.317,.722,.056);
        for (let k=-3;k<=3;k++) box('curb',x+s*1.483,z+k*.087,-.497,.338,.042,.032);
      }
    }
    // Stagger the crowns away from both rows of projecting windows.
    lawn([[59.907,-51.198],[62.38,-55.678],[77.763,-55.306],[89.83,-53.319],
      [99.876,-52.317],[103.04,-50.361],[101.254,-47.526],[61.81,-47.526]]);
    for (const [u,v,w,h] of [[63.2,-52.27,3.31,9.73],[68.1,-50.166,2.952,10.33],
      [73.438,-52.71,3.281,9.714],[78.673,-50.564,3.399,11.34],[84.33,-51.235,3.306,10.741],
      [90.627,-49.81,2.918,9.836],[96.245,-50.67,2.811,10.43],[100.374,-49.81,2.46,7.832]]) tree(u,v,w,h);
    for (let j=0;j<24;j++) tuft(62.891+j*1.614,-48.239-p.random()*.557,1.83,.576+p.random()*.45);
    for (const [x,z] of [[60.218,-50.16],[71.289,-54.134],[83.39,-53.062],[89.79,-52.029],
      [93.632,-51.395],[101.641,-50.551]]) tuft(x,z,2.74,.979);
    lawn([[60.28,-21.774],[106.913,-21.774],[106.913,-18.398],[59.326,-18.398]]);
    for (let j=0;j<29;j++) {
      const x=60.561+1.591*j;
      tuft(x,-19.502-p.random()*.674,1.625,.874+p.random()*.92);
      if (j%7===0) tree(x,-20.295,1.481,4.913);
    }
    lawn([[57.613,-42.162],[60.137,-41.278],[60.137,-25.647],[57.613,-24.661]]);
    tree(58.66,-40.22,1.242,7.88);
    tree(58.421,-27.799,1.453,6.829);
    for (let j=0;j<9;j++) tuft(59.188,-26.217-j*1.778,1.872,1.314);
    plants.flush();
    return p.finish();
  },
};
