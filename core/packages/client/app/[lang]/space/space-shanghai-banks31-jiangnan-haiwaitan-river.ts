import { front, localFace, sides, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { commercial, type Commercial } from './space-shanghai-banks31-jiangnan-haiwaitan-kit';
import { jiangbinKey, jiangbinPierFeet, jiangbinWay, officeA } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// 25 upper-ground levels. The guest wings have a continuous folded
// blue skin, edged by projecting silver mullions and brown end walls.
// https://www.easyjobmaterials.com/cases/detail/id/1971.html
// https://www.guandian.cn/m/show/412131
const lobby=5.216,datum=20.461,pitch=3.573,levels=21,crown=datum+pitch*levels;
const width=46.526,depth=18.297,angle=-.0513,x=12.296,z=8.748;
const frame=localFace(x,z,angle);

function tower(k:Commercial) {
  const {box,steel,ivory,dark,roof,brass,light,grilles}=k;
  const blue=k.windows('Pleated river glass',0x47657e,'guestbay');
  const mirror=k.windows('Angled return panels',0x34485b,'bluecap');
  const brown=k.paint('Ochre end walls',0x574034,.288,.467,.057,'cladding');
  box(dark,0,(datum+crown)/2,0,width-.081,crown-datum,depth-.071,frame);
  for(const s of signs) {
    const f=k.faceOf(x,z,angle,s,width,depth),end=k.faceOf(x,z,angle,s,width,depth,true);
    const n=22,w=(width-.816)/n;
    for(let i=0;i<n;i++) {
      const u=w*(i-n/2),v=u+w;
      const at=(x:number,y:number,t:number)=>f(u+x*w,y,.051+t*.329);
      const tag=i+31*(s+1);
      for(let j=0;j<levels;j++) {
        const a=datum+j*pitch,b=a+pitch;
        const left=at(0,a,0),tip=at(.763,a,1);
        blue.quad(tip,at(.763,b,1),at(0,b,0),left,tag+.751,j+4,tag,j+5);
        mirror.quad(at(1,a,0),at(1,b,0),at(.763,b,1),tip,tag+1,j+4,tag+.751,j+5);
        // At podium height and above, the fine transoms lie flat on
        // each facet. The projecting mullions remain solid extrusions.
        steel.quad(at(0,b-.095,.051),at(.763,b-.095,1.052),at(.763,b-.029,1.052),at(0,b-.029,.051));
        dark.quad(at(.763,b-.095,1.046),at(1,b-.095,.053),at(1,b-.029,.053),at(.763,b-.029,1.046));
      }
      box(steel,u+w*.763,(datum+crown)/2,.401,.092,crown-datum+.181,.121,f);
      box(ivory,u+w*.763,(datum+crown)/2,.477,.046,crown-datum+.504,.042,f);
      if(i%2===0)box(light,u+w*.763,datum+.364,.518,.054,.641,.057,f);
      box(steel,u,(datum+crown)/2,.047,.103,crown-datum,.113,f);
      sheet(mirror,f,crown+.114,crown+2.038,u,v,.014,tag,25,tag+1,26);
    }
    for(const t of signs) {
      box(steel,t*(width/2-.216),(datum+crown)/2,.094,.454,crown-datum+.408,.252,f);
      box(ivory,t*(width/2-.073),(datum+crown)/2,.261,.111,crown-datum+.768,.144,f);
    }
    // Keep the disused roof logo positions clear after the hotel sale.
    for(const y of [datum,crown,crown+1.941])box(steel,0,y,.159,width+.428,.201,.491,f);
    for(let i=0;i<=n;i++)box(steel,(i-n/2)*w,crown+1.158,.149,.095,2.348,.209,f);
    box(brown,0,(datum+crown)/2,.074,depth-.702,crown-datum,.272,end);
    box(dark,-1.341,(datum+crown)/2,.251,2.473,crown-datum,.137,end);
    for(const t of signs) {
      box(steel,t*(depth/2-.369),(datum+crown)/2,.206,.247,crown-datum+.299,.306,end);
      box(brass,t*(depth/2-.784),(datum+crown)/2,.249,.079,crown-datum,.117,end);
      for(let j=0;j<levels;j++) {
        const y=datum+(j+.65)*pitch,u=t<0?-5.629:4.421;
        sheet(mirror,end,y-.356,y+.362,u-1.667,u+1.667,.237,75,j+4,77,j+5);
        box(steel,u,y-.382,.271,3.467,.093,.147,end);
        if(j%5===0)box(light,u,y-.439,.288,.789,.037,.07,end);
      }
    }
    box(grilles,0,crown+.957,.071,depth,1.931,.171,end);
    for(const y of [crown,crown+2.028])box(steel,0,y,.174,depth+.591,.182,.317,end);
  }
  box(roof,0,crown,.041,width-.252,.192,depth-.309,frame);
  for(let i=0;i<5;i++)k.chiller(frame,-18.779+i*9.159,crown+.093,-2.047,7.682,7.634,1.593);
  box(grilles,0,crown+1.471,4.617,25.971,3.018,4.012,frame);
  box(steel,0,crown+2.986,4.617,26.107,.152,4.067,frame);
  for(const s of signs)steel.strut(frame(s*21.872,crown,-5.831),frame(s*21.872,crown+4.613,-5.831),.074,6);
}

function foyer(k:Commercial,p:Plan) {
  const {box,glass,grilles,roof,steel,light,ivory,dark,stone,brass}=k;
  k.slab(stone,p,datum);
  sides(p,(a,b,i,w)=>{
    const f=front(a,b),street=i===3,returnWing=i===5;
    const count=Math.max(1,Math.round(w/3.991));
    const module=(w-.58)/count;
    const flank=i===8||i===1;
    for(const y of [lobby,lobby+4.918,lobby+9.744,datum-.115])
      box(steel,0,y,.144,w+.1,.263,.457,f);
    for(let j=0;j<count;j++) {
      const u=module*(j-(count-1)/2);
      const entry=(street&&(j===3||j===7||j===9))||(returnWing&&j===Math.floor(count/2));
      if(entry)k.entry(f,u,module-.438,.063,4.232);
      else if(flank) {
        box(grilles,u,2.751,.182,module-.357,4.192,.287,f);
        box(dark,u,.47,.214,module-.227,.254,.346,f);
      } else {
        sheet(glass,f,.369,4.973,u-module*.482,u+module*.482,.107,j,0,j+2,1);
        box(brass,u,2.626,.144,.083,4.662,.137,f);
        box(steel,u,3.768,.191,module,.127,.167,f);
      }
      for(let l=0;l<3;l++) {
        const y=lobby+4.917*l;
        const screen=flank&&l===1;
        sheet(screen?grilles:glass,f,y+.419,y+4.613,u-module*.47,u+module*.47,.087,j,l+1,j+3,l+2);
        for(const t of signs)box(screen?steel:dark,u+t*module/6,y+2.456,.162,.068,4.273,.109,f);
        box(ivory,u,y+.285,.118,module-.014,.171,.248,f);
      }
    }
    for(let j=0;j<=count;j++) {
      const u=module*(j-count/2);
      box(steel,u,2.481,.116,.298,5.164,.412,f);
      box(steel,u,(datum+lobby)/2,.159,.156,datum-lobby,.289,f);
      if(!flank)box(brass,u,(datum+lobby)/2,.343,.062,datum-lobby-.066,.143,f);
    }
    if(w>9.665) {
      box(dark,0,datum-.481,.241,w,.389,.347,f);
      if(!flank)box(light,0,datum-.642,.428,w-.812,.071,.063,f);
    }
    if(street||returnWing) {
      const span=street?46.818:w-.813,d=street?3.269:2.176,u=street?4.375:0;
      box(roof,u,4.749,d/2,span,.326,d,f);
      box(steel,u,4.793,d,span+.095,.478,.196,f);
      box(brass,u,4.555,d+.012,span,.122,.268,f);
      for(const s of signs)box(light,u,4.546,d/2+s*.721,span-.841,.068,.117,f);
      const n=Math.ceil(span/2.732);
      for(let i=0;i<n;i++)box(dark,u+span*((i+.5)/n-.5),4.513,d/2,.143,.179,d-.276,f);
    }
  });
  for(const {x,z,w,h} of jiangbinPierFeet) {
    k.post(steel,x,z,-.411,h,w/2,w/2,12);
    k.post(dark,x,z,-.023,.457,w*.641,w*.641,12);
    k.post(light,x,z,h-.417,h-.336,w*.527,w*.527,10);
  }
}

export const jiangbin99:ShanghaiSite={
  key:jiangbinKey,ways:[jiangbinWay],requires:[officeA],
  build(lots,material) {
    const k=commercial('Jiangbin Road 99',[10,10],lots,material);
    const p=k.plan(jiangbinWay);
    if(p.length!==9||p[4][0]>=-18||p[3][0]<40)throw Error('Recheck Jiangbin Road 99 podium');
    foyer(k,p);
    tower(k);
    return k.build();
  },
};
