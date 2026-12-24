import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { front, length, panel, planPoint, wall, type Face, type Plan } from './space-shanghai-block';
import { arc, arrival, drum, clubFloor, move, offset, pool, tau, type Paint } from './space-bund-regent-kit';
import { boxwood } from './space-bund-regent-garden';
import { candle, lowSeat, table } from './space-bund-regent-seating';

const deck=clubFloor;
const head=16.43;

// Western and eastern glazed returns frame the open river-facing lounge.
// Only the two side arcs receive glass. The central walk stays open.
function returnWall(g:CityGeometry,f:Face,m:Paint) {
  for(const hand of [-1,1]) {
    const edge:Plan=[planPoint(f,hand*9.568,-.334),...arc(6.965,10.61,2.603,0,tau/4)
      .map(([x,z])=>planPoint(f,hand*x,z)),planPoint(f,hand*3.827,13.213)];
    if(hand<0) edge.reverse();
    wall(g,edge,deck,head,m.windows,undefined,false);
    for(let i=1;i<edge.length;i++) {
      const p=edge[i-1],q=edge[i],face=front(p,q),span=length(p,q);
      const n=Math.ceil(span/1.763);
      if(span>1 || i%2===0) {
        for(let k=0;k<n;k++) {
          panel(g,face,[.097,head-deck,.126],[span*(k/n-.5),(head+deck)/2,0],m.frame);
        }
      }
      for(const y of [deck+.083,head-.328]) {
        panel(g,face,[span+.007,.163,.144],[0,y,0],m.brass);
      }
      panel(g,face,[span+.007,.127,.731],[0,head-.091,-.324],m.wood);
    }
    for(const [x,z] of [[8.869,10.388],[3.919,13.108],[9.239,3.273]]) {
      drum(g,f(x*hand,(head+deck)/2,z),.224,head-deck,m.frame,.224,18);
      for(const y of [deck+.166,head-.156]) drum(g,f(x*hand,y,z),.243,.167,m.gold,.243,18);
    }
    for(let i=0;i<4;i++) {
      const loc=f(hand*5.716,head-.045,2.575+i*3.023);
      const light=new THREE.CylinderGeometry(.534,.541,.066,32).scale(2.177,1,1);
      g.add(light,m.panel,loc);
      pool(m,f(hand*5.716,head-.362,2.575+i*3.023),1.229);
    }
  }
}

function island(g:CityGeometry,f:Face,m:Paint) {
  const form=[...arc(2.787,3.55,.771,-tau/4,tau/4),...arc(-2.787,3.55,.771,tau/4,3*tau/4)]
    .map(([x,z])=>planPoint(f,x,z));
  g.extrude({points:form},deck,1.162,m.wood);
  g.extrude({points:offset(form,.079)},deck+1.154,.095,m.marble);
  wall(g,offset(form,.023),deck+1.074,deck+1.143,m.warm);
  wall(g,offset(form,.016),deck+.062,deck+.151,m.gold);
  panel(g,f,[7.84,4.04,.168],[0,deck+2.024,.168],m.dark);
  for(const side of [-1,1]) {
    const wall=move(f,side*5.926,.171);
    panel(g,wall,[4.029,4.046,.159],[0,deck+2.029,-.034],m.wood);
    panel(g,wall,[3.831,2.318,.103],[0,deck+2.192,.078],m.black);
    panel(g,wall,[3.756,2.262,.078],[0,deck+2.192,.153],m.windows);
    for(const h of [1.082,1.745,2.414,3.121,3.321]) {
      panel(g,wall,[3.804,.039,.391],[0,deck+h,.274],m.brass);
      panel(g,wall,[3.711,.017,.221],[0,deck+h-.026,.324],m.warm);
    }
    for(let i=0;i<9;i++) {
      const x=(i-4)*.411;
      panel(g,wall,[.033,2.284,.274],[x,deck+2.196,.247],m.nickel);
      for(let j=0;j<3;j++) {
        const y=deck+1.118+j*.664;
        const mat=[m.rose,m.glow,m.green,m.saffron][(i+3*j)%4];
        const h=.16+.107*(.5+.5*Math.sin(i*34.43+.49*j));
        drum(g,wall(x+.141,y+.5*h,.295),.072,h,mat,.067,7);
        drum(g,wall(x+.141,y+h+.075,.295),.033,.152,mat,.028,7);
      }
    }
    for(const i of [-1,1]) {
      const x=i*1.852;
      panel(g,wall,[.11,4.02,.119],[x,deck+2.014,.249],m.brass);
      panel(g,wall,[.024,3.895,.031],[x,deck+2.05,.312],m.gold);
    }
    panel(g,wall,[3.875,.867,.472],[0,deck+.496,.382],m.frame);
    panel(g,wall,[3.894,.071,.601],[0,deck+.963,.403],m.marble);
  }
  for(let j=0;j<3;j++) {
    const y=deck+1.293+j*.662;
    panel(g,f,[6.78,.087,.473],[0,y,.453],m.brass);
    panel(g,f,[6.51,.041,.381],[0,y+.066,.473],m.warm);
    for(let k=0;k<15;k++) {
      const x=(k-7)*.401,h=.184+.063*((j+k)%3);
      const mat=[m.rose,m.green,m.brass,m.dark,m.enamel][(j*3+k)%5];
      drum(g,f(x,y+.078+h/2,.488),.068,h,mat,.058,7);
      drum(g,f(x,y+.132+h,.488),.028,.133,mat,.026,7);
      drum(g,f(x,y+.209+h,.488),.03,.023,m.gold,.029,7);
    }
  }
  for(let k=-2;k<=2;k++) panel(g,f,[.042,2.334,.472],[k*1.671,deck+2.29,.456],m.brass);
  const canopy=move(f,0,3.5);
  const header=(a:number,b:number,dy:number,h:number,mat:THREE.Material)=>{
    const body=new THREE.CylinderGeometry(a,b,h,36).scale(2.342,1,1);
    const start=canopy(-.1,0),end=canopy(.1,0);
    body.rotateY(-Math.atan2(end[2]-start[2],end[0]-start[0]));
    g.add(body,mat,canopy(0,deck+dy,0));
  };
  header(2.981,2.981,3.981,.173,m.frame);
  header(2.914,2.914,3.908,.088,m.wood);
  header(2.773,2.773,3.867,.051,m.brass);
  header(2.736,2.736,3.854,.044,m.wood);
  header(.627,.666,3.753,.29,m.frame);
  header(.585,.585,3.743,.66,m.frame);
  header(.588,1.248,3.092,.852,m.brass);
  header(1.254,1.254,2.671,.07,m.gold);
  header(1.189,1.189,2.624,.062,m.light);
  for(let i=-2;i<=2;i++) {
    const x=i*1.081;
    drum(g,canopy(x,deck+2.321,0),.013,.564,m.brass,.013,8);
    drum(g,canopy(x,deck+2.014,0),.121,.186,m.panel,.076,12);
    pool(m,canopy(x,deck+2.032,.262),1.349);
  }
  for(const hand of [-1,1]) {
    for(let j=0;j<8;j++) {
      const x=hand*(2.813+.068*j);
      drum(g,canopy(x,deck+1.941,.141),.012,1.386,m.nickel,.012,6);
      for(let k=0;k<3;k++) {
        g.add(new THREE.OctahedronGeometry(.043).scale(.75,1.83,.75),k===1?m.light:m.clear,
          canopy(x,deck+1.54+.39*k+.098*(j%2),.141));
      }
    }
    candle(g,move(f,hand*1.813,3.986),deck+1.253,m);
  }
}

function brazier(g:CityGeometry,f:Face,m:Paint) {
  panel(g,f,[.55,.879,.55],[0,deck+.441,0],m.frame);
  panel(g,f,[.585,.043,.585],[0,deck+.896,0],m.gold);
  panel(g,f,[.481,.041,.481],[0,deck+.926,0],m.black);
  const shell:Plan=[[.239,-.239],[.239,.239],[-.239,.239],[-.239,-.239]].map(([x,z])=>planPoint(f,x,z));
  wall(g,shell,deck+.951,deck+1.439,m.clear);
  for(const hand of [-1,1]) for(const side of [-1,1]) {
    panel(g,f,[.018,.483,.018],[.239*hand,deck+1.193,.239*side],m.brass);
  }
  panel(g,f,[.566,.042,.568],[0,deck+.091,0],m.brass);
  const phase=f(0,0)[0];
  for(let j=0;j<16;j++) {
    const a=j*2.399963,r=.163*Math.sqrt((j+.35)/16);
    const x=r*Math.cos(a),z=r*Math.sin(a);
    const h=(.321-r*.61)*(.92+.355*Math.sin(3.127*j+phase));
    const flame=new THREE.CylinderGeometry(.002,.032,h,6,5,true);
    const points=flame.getAttribute('position');
    for(let i=0;i<points.count;i++) {
      const t=points.getY(i)/h+.5;
      const radius=1+.608*Math.sin(t*tau-.231);
      const tip=.051*t*Math.sin(t*5.072+phase+4.13*j);
      points.setXYZ(i,points.getX(i)*radius+tip,points.getY(i),points.getZ(i)*radius+.034*t*t);
    }
    flame.computeVertexNormals();
    g.add(flame,j%4===0?m.saffron:m.warm,f(x,deck+.945+h/2,z));
    const coal=new THREE.IcosahedronGeometry(.054,0).scale(1,.433,1);
    g.add(coal,j%3?m.black:m.light,f(.963*x,deck+.964,.957*z));
  }
  pool(m,f(0,deck+1.206,0),1.29,2.7);
}

export function bar(g:CityGeometry,m:Paint,angle:number) {
  const centre=move(arrival,-18.866,-14.21);
  const f: Face=(x,y,z=0)=>centre(-x,y,-z);
  returnWall(g,f,m);
  island(g,f,m);
  for(let i=0;i<4;i++) {
    const x=4.168*(i-1.5);
    table(g,planPoint(f,x,9.849),deck,m,'dinner',i%2?1:-1,angle+Math.PI);
    if(i!==2) boxwood(g,move(f,x,15.714),3.014,deck,.697,m,i,.525);
    brazier(g,move(f,x-1.863,15.714),m);
    table(g,planPoint(f,x,19.327),deck,m,'dinner',i%2?-1:1,angle+Math.PI);
    const divan=move(f,x,20.389);
    lowSeat(g,(u,y,z=0)=>divan(-u,y,-z),deck,1.836,m,true);
  }
  const right=move(f,7.828,15.714);
  brazier(g,right,m);
}
