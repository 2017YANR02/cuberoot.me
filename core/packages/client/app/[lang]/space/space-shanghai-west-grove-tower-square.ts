import { between, length, type Plan, type Point } from './space-shanghai-block';
import { leaf } from './space-xuhui-botany';
import { arc, offset, tau } from './space-xuhui-kit';
import { heading } from './space-xuhui-survey';
import { avenue, bridgeEdge, bridgeStart, grade, moorings, plazaEnd, river, split, up } from './space-shanghai-west-grove-tower-plan';
import { magnolia } from './space-shanghai-west-grove-tower-magnolia';
import type { Maritime } from './space-shanghai-west-grove-tower-kit';

function riverWall(p:Maritime) {
  const rim=[...river.slice(0,6),plazaEnd,bridgeEdge[1],bridgeEdge[0]];
  p.top('plaza',rim,grade);
  for(let j=0;j<rim.length;j++) {
    if(j===5||j===7)continue;
    const a=rim[j],b=rim[(j+1)%rim.length];
    const bottom=j<5?-1.582:-.27;
    p.quad('concrete',up(a,bottom),up(a,grade),up(b,grade),up(b,bottom));
    if(j>=5)continue;
    const pos=(f:number)=>between(a,b,f);
    const n=Math.ceil(length(a,b)/11);
    for(let k=0;k<n;k++) {
      p.stick('ink',pos(k/n),pos((k+1)/n),-.098,.368,.271);
      p.stick('amber',pos((k+.013)/n),pos((k+.987)/n),.115,.042,.111);
    }
    const crossing=j===2?moorings[0]:j===3?moorings[1]:undefined;
    if(!crossing)p.fence(a,b);
    else {
      const t=heading(a,b);
      p.fence(a,offset(...crossing,t,-1.22,0));
      p.fence(offset(...crossing,t,1.22,0),b);
      // A narrow secure gate at the service pontoon, independent of the
      // wider public path through the paired white canopies to the south.
      for(const sign of [-1,1]) {
        const corner=offset(...crossing,t,1.158*sign,.33);
        p.beam('ink',up(corner,grade),up(corner,1.569),.124);
      }
      for(const y of [.578,.958,1.337]) p.beam('silver',
        up(offset(...crossing,t,-1.164,.338),y),up(offset(...crossing,t,1.164,.338),y),.054);
    }
  }
  p.walk([bridgeStart(0),avenue[0],avenue[1],split(0)],bridgeStart,split);
}

function garden(p:Maritime) {
  // Planters in the northern and eastern arcs are distinct from the
  // mapped tree plots 299035403/4/6 at the head of the pier.
  const beds:Plan[]=[
    [[-31,-22.9],[-8.21,-22.91],[-6.8,-18.19],[-20.2,-16.54],[-32.15,-15.27]],
    [[-4.5,-23.21],[10.48,-23.43],[12.61,-20.12],[5.84,-14.27],[-3.14,-18.57]],
    [[12.04,-14.83],[16.273,-17.81],[18.16,-9.26],[18.39,-5.78],
      [16.83,4.38],[12.15,8.25],[7.65,6.34],[10.34,-2.57]],
    [[-1.84,6.312],[5.2,6.2],[9.49,9.69],[4.13,13.73],[-5.64,12.76],[-7.67,8.01]],
    [[-11.17,-4.344],[-21.76,3.18],[-26.92,-4.41],[-25.26,-9.31],[-13.43,-12.97],[-4.92,-11.09]],
    [[-33.42,-6.304],[-28.7,-5.73],[-26.86,1.357],[-35.96,1.917]],
  ];
  const anchors:Plan[]=[
    [[-28.91,-18.65],[-20.18,-19.61],[-12.15,-20.41]],
    [[-1.58,-20.63],[7.21,-19.13]],
    [[15.43,-12.07],[14.66,-3.41]],
    [[-.91,9.612]],
    [[-19.85,-8.22]],
    [[-31.23,-2.157]],
  ];
  for(let i=0;i<beds.length;i++) {
    const bed=beds[i],h=i===4 ? .361 : .427;
    p.edge('concrete',bed,grade-.023,h);
    p.top('lawn',bed,h);
    p.line('granite',bed,h+.01,.256,.077,true);
    for(let j=0;j<anchors[i].length;j++) {
      const [x,z]=anchors[i][j];
      if(i===3||(i===0&&j===2))magnolia(p,x,z,h,i+.13,i===3?1.113:.931);
      else {
        p.plants.tree(i===2?'plane':'camphor',x,h,z,5.374+2.372*p.random(),2.356+.829*p.random());
        p.glow.shade([x,h,z],2.532,2.03,i,.75);
      }
    }
    for(let j=0;j<bed.length;j++) {
      const a=bed[j],b=bed[(j+1)%bed.length],n=Math.ceil(length(a,b)/.923);
      const t=heading(a,b);
      for(let k=0;k<n;k++) {
        const c=between(a,b,(k+.51)/n);
        const [x,z]=offset(...c,t,0,.68+p.random()*.211);
        if((i+k+j)%5===0)p.plants.bush(x,h,z,.6,.51,false);
        else p.plants.tuft(k%3===2?leaf.verbena:leaf.pink,x,h,z,1.338,.598+.185*p.random(),3);
      }
    }
  }
  // Three low curved paving bands around the foot are broken by the
  // western service entrance and the magnolia beds.
  for(const r of [4.996,5.143,5.304])
    p.line('concrete',arc(0,0,r,-1.127,3.741,40),grade+.011,.043,.016);
  for(const [x,z,t,w] of [[-17.3,1.668,-.611,3.75],[-22.14,-15.976,-.134,3.61],
    [10.32,9.752,-.747,3.86],[-30,2.977,-.089,2.923],[10.61,-12.881,-.436,2.618]]) {
    p.seat([x,z],t,w);
  }
  const seat=arc(-14.853,-6.682,3.381,-1.37,.596,16);
  for(let i=1;i<seat.length;i++) {
    const a=seat[i-1],b=seat[i];
    p.stick('concrete',a,b,.504,.388,.391);
    p.stick('timber',a,b,.724,.096,.631);
  }
}

function lights(p:Maritime) {
  for(const [x,z] of [[-29.52,-12.926],[-7.21,-15.822],[8.37,-15.613],
    [12.88,10.211],[-8.316,6.265],[16.94,-19.174],[-23.63,7.242],[-32.77,5.557]]) {
    p.bollard(x,z);
  }
  // A spherical diffuser on a dark stem can be seen through the flowers.
  for(const [x,z] of [[-9.028,9.258],[-12.22,-14.374],[10.525,-3.29],[-33.112,-10.76]]) {
    p.pole('ink',x,z,grade-.056,3.135,.085,7);
    p.pole('silver',x,z,2.972,3.112,.197,8);
    p.oval('opal',x,3.326,z,.264,.248,.264,10);
    p.glow.lamp([x,3.326,z],5.45,.929);
  }
  for(let j=0;j<16;j++) {
    const t=tau*j/16;
    const at:Point=[4.635*Math.cos(t),4.635*Math.sin(t)];
    p.box('ink',at[0],grade+.016,at[1],.188,.038,.396,t);
    p.box('honey',at[0],grade+.043,at[1],.139,.026,.318,t);
  }
}

export function square(p:Maritime) {
  riverWall(p);
  garden(p);
  lights(p);
}
