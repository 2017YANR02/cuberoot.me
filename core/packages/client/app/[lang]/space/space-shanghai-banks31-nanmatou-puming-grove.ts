import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { avenue } from './space-shanghai-banks31-nanmatou-gardens';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import {
  eastGrove, edgeWalk, groveBeacons, groveKey, groveLamps, groveSoil,
  groveStemKey, groveStems, groveY, pavingStems, treeGrateY,
} from './space-shanghai-banks31-nanmatou-puming-grove-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

type Garden=ReturnType<typeof parkEdge>;

function paving({slab,line,box}:Garden) {
  slab('turf',eastGrove,groveSoil);
  slab('flags',edgeWalk,groveY);
  line('curb',edgeWalk.slice(3),groveSoil-.024,.167,.159);
  line('lip',[[-58.593,11.493],[-2.584,10.308]],groveY-.026,.149,.082);
  // Coursing follows the narrow verge between the service lane and
  // the line of tree grates, then turns around the corner to No. 6.
  for (let j=0;j<26;j++) {
    const u=-57.285+2.091*j;
    const v=10.22-u*.021,w=u< -50?26.859:18.624-u*.013;
    line('lip',[[u,v],[u+.024*(w-v),w]],groveY-.021,.041,.062);
  }
  for(const v of [11.885,15.682,17.382]) {
    line('lip',[[-58.441,v+1.122],[-2.856,v]],groveY-.025,.038,.067);
  }
  for(let j=0;j<3;j++)
    box('lip',-53.876,20.073+2.177*j,groveY-.023,8.697,.048,.064);
  for(const [u,v] of pavingStems) {
    box('ink',u,v,treeGrateY-.053,1.447,1.447,.094);
    for(let i=0;i<12;i++) {
      const du=.112*(i-5.5);
      if(Math.abs(du)<.28) {
        for(const s of [-1,1]) box('zinc',u+du,v+.479*s,treeGrateY,.076,.361,.021);
      } else box('zinc',u+du,v,treeGrateY,.076,1.323,.021);
    }
  }
}

export const grovePaving:ShanghaiSite={
  key:groveKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(-31.614,45.168),'Puming garden verge');
    const f=parkEdge(p,nanzhanAxis);
    paving(f);
    for (const [u,v,a] of groveLamps) f.lamp(u,v,a,4.583);
    for (const [u,v] of groveBeacons) {
      const [x,z]=f.point(u,v),y=groveSoil;
      p.taper('ink',[x,y-.07,z],[x,y+.52,z],.091,.089,8);
      p.taper('beacon',[x,y+.52,z],[x,y+.714,z],.083,.092,8);
      p.taper('ink',[x,y+.714,z],[x,y+.787,z],.109,.09,8);
      p.taper('curb',[x,y-.052,z],[x,y+.032,z],.167,.163,8);
    }
    return p.finish();
  },
};

function windbreaks(p:Plot,{plants,point}:Garden) {
  // The north-west and inland edges are dark continuous crowns in
  // the survey. Preserve clear views of the leaf steps on the east.
  for(const [u,v,h,r] of groveStems) {
    avenue(p,plants,point(u,v),groveSoil,h,r,8);
    for(let j=0;j<10;j++) {
      const theta=2.416*j+v,d=.638+.978*p.random();
      const [x,z]=point(u+Math.cos(theta)*d,v+Math.sin(theta)*d);
      const tile=j%4===0?leaf.spiraea:j%3===0?leaf.blade:leaf.privet;
      plants.tuft(tile,x,groveSoil-.047,z,1.076+.648*p.random(),.447+.484*p.random(),4,.164);
    }
  }
  for(const [u,v,h,r] of pavingStems) avenue(p,plants,point(u,v),treeGrateY,h,r,7);
  // Two clearings under the trees. A possible old roof and a current
  // public amenity are over 25 m apart and cannot safely be identified.
  // Neither receives a new trunk or a continuous boundary hedge.
  const runs:Plan[]=[
    [[-48.452,20.161],[-44.337,20.235]],
    [[-34.587,20.035],[-21.137,19.807]],
    [[-8.243,19.751],[-4.122,19.634]],
    [[-56.307,32.484],[-55.527,49.492],[-54.675,72.952]],
    [[-49.714,74.442],[-41.142,74.939],[-34.135,72.895]],
    [[-32.859,39.254],[-24.987,38.471],[-18.921,41.26]],
  ];
  for (const [i,run] of runs.entries()) {
    for(let j=1;j<run.length;j++) {
      const [a,b]=run[j-1],[c,d]=run[j],n=Math.ceil(Math.hypot(c-a,d-b)/.927);
      for(let k=0;k<n;k++) {
        const t=(k+.5)/n,w=.712+p.random()*.37;
        const [x,z]=point(a+t*(c-a),b+t*(d-b));
        plants.bush(x,groveSoil-.067,z,w,.623+.584*p.random(),k%3===0);
        const [dx,dz]=point(a+t*(c-a)+(i===3?.91:.232),b+t*(d-b)+.733);
        plants.tuft(k%4?leaf.silver:leaf.pink,dx,groveSoil-.022,dz,w,.516+p.random()*.307,3,.147);
      }
    }
  }
}

export const groveTrees:ShanghaiSite={
  key:groveStemKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(-31.614,45.168),'Puming park grove');
    const f=parkEdge(p,nanzhanAxis);
    windbreaks(p,f);
    f.plants.flush();
    return p.finish();
  },
};
