import { front, length, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { cranes } from './space-shanghai-banks31-jiangnan-industry-cranes';
import { industryWorksKey, vent, worksPlan } from './space-shanghai-banks31-jiangnan-industry-plan';
import { worksite, type Worksite } from './space-shanghai-banks31-jiangnan-industry-kit';
import { footing, signs } from './space-shanghai-banks31-jiangnan-kit';

// Vertical timber fence topped by grey hoardings. The cabins can be
// seen above the screen, facing the tree-lined public path. Do not
// reproduce contact names, phone numbers or contractor signs.
// https://www.shobserver.com/wx/detail.do?id=934622
function fence(k:Worksite,timber:Members,light:Members) {
  const {g,box,shade,flange,silver,black,concrete}=k;
  g.extrude({points:worksPlan},footing,-.034-footing,concrete.material);
  sides(worksPlan,(a,b,i,w)=>{
    const f=front(a,b),n=Math.ceil(w/5.518),pitch=w/n;
    box(shade,0,.136,-.109,w,.468,.468,f);
    box(flange,0,1.867,-.129,w,3.287,.172,f);
    box(timber,0,1.249,-.03,w,1.858,.098,f);
    box(black,0,3.491,-.096,w+.064,.116,.229,f);
    box(black,0,2.164,-.031,w+.023,.094,.174,f);
    for(let j=0;j<n;j++) {
      const u=w/2-j*pitch;
      box(black,u,1.801,-.057,.156,3.787,.386,f);
      box(flange,u,3.721,-.057,.257,.091,.489,f);
      if((j===0||j%4===1) && (i<1||i>4)) {
        box(black,u,3.827,.067,.174,.25,.312,f);
        box(light,u,3.875,.143,.121,.053,.311,f);
      }
    }
    if(i===0||i===9||i===13) {
      const x=i===13 ? -2.65 : 3.241;
      box(black,x,1.718,.101,8.848,3.513,.103,f);
      for(const s of signs) {
        box(shade,x+s*2.152,1.752,.194,4.224,3.348,.083,f);
        for(let j=-1;j<=1;j++) box(flange,x+s*2.152,1.747+j*1.408,.254,4.111,.092,.074,f);
        box(black,x+s*4.548,1.944,.15,.486,3.949,.678,f);
        box(silver,x+s*4.548,3.91,.157,.567,.168,.796,f);
        box(light,x+s*4.548,4.073,.177,.321,.174,.442,f);
      }
    }
  });
}

function offices(k:Worksite,glass:Members) {
  const {box,concrete,flange,silver,beam}=k;
  // Offset inward from the face of the actual temporary fence. Each
  // stand of cabins follows its own straight portion of the perimeter.
  for (const [i,count,storeys] of [[7,5,2],[8,5,2],[9,7,2],[10,5,1]]) {
    const a=worksPlan[i],b=worksPlan[i+1];
    const f=front(a,b),span=length(a,b);
    const pitch=Math.min(5.885,(span-3.524)/count),w=pitch*count,h=2.97;
    const v=-5.176;
    k.foundation(beam,0,.263,v,w+.471,7.251,f);
    for(let j=0;j<storeys;j++) {
      const y=.252+h*j;
      box(silver,0,y+h/2,v,w,h,6.754,f);
      box(flange,0,y+h-.081,v,w+.325,.228,6.983,f);
      for(const s of signs) {
        const face:Face=(u,y,t=0)=>f(u*s,y,v+s*(3.377+t));
        for(let l=0;l<count;l++) {
          const u=pitch*(l+.5-count/2);
          box(beam,u,y+1.685,.051,2.552,1.534,.097,face);
          box(glass,u,y+1.687,.121,2.367,1.411,.063,face);
          box(flange,u,y+1.723,.16,.083,1.453,.055,face);
          box(concrete,u,y+.863,.132,2.641,.113,.163,face);
          box(flange,u-pitch/2,y+1.412,.058,.138,2.829,.24,face);
        }
      }
    }
  }
}

function shaft(k:Worksite) {
  // Existing fluted tunnel vent and its low rectangular equipment room.
  // https://mt1.google.com/vt/lyrs=s&x=439071&y=214281&z=19
  const {post,beam,flange,black,silver,box}=k;
  const {x,z,h,r}=vent;
  post(beam,x,z,footing,h,r,r,32);
  post(silver,x,z,-.223,1.17,r+.48,r+.48,32);
  post(flange,x,z,h-.384,h+.082,r+.115,r+.115,32);
  post(black,x,z,h+.081,h+.149,r-.326,r-.326,32);
  for(let j=0;j<40;j++) {
    const t=2*Math.PI*j/40;
    const u=x+r*Math.cos(t),v=z+r*Math.sin(t);
    flange.strut([u,.275,v],[u,h-.204,v],.187);
  }
  k.foundation(beam,x+2.619,4.846,z+10.629,11.983,9.883);
  box(flange,x+2.619,4.811,z+10.629,12.31,.244,10.074);
  for(const u of [-.813,5.382]) {
    box(black,x+u,5.172,z+11.34,3.568,.631,3.191);
    box(silver,x+u,5.594,z+11.34,3.972,.224,3.571);
  }
}

export const industryWorks:ShanghaiSite={
  key:industryWorksKey,ways:[],requires:[307448822,307448821],
  build(lots,material) {
    const k=worksite('Industrial Museum Construction Yard',lots,material);
    const timber=k.paint('Timber fence',0x63574b,.041,.795,.093,'timber');
    const glass=k.paint('Cab glazing',0x31404a,.321,.257,.112,'glass');
    const light=k.paint('Yard lights',0xffdb98,.109,.532,1.484);
    fence(k,timber,light);
    offices(k,glass);
    shaft(k);
    cranes(k,glass,light);
    return k.build();
  },
};
