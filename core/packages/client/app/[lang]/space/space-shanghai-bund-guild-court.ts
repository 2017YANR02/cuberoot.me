import { court, sides, type Kit, type V } from './space-shanghai-bund-guild-kit';

function bamboo(k:Kit) {
  const {m,box}=k;
  const z=-7.254;
  box(m.pale,5.861,.196,z,18.56,.057,1.73);
  box(m.brick,5.913,.264,z-.751,18.611,.18,.147);
  box(m.dark,5.939,.247,z-.236,18.725,.046,.894);
  for(let i=0;i<41;i++){
    const x=-2.927+i*.437+.122*Math.sin(i*3.71);
    const seed=i*5.55, h=3.137+1.39*(.5+.5*Math.cos(seed)), lean=.411*Math.sin(i*3.45);
    const v=z-.229+.329*Math.cos(seed*.47);
    const top:V=[x+lean,h,v-.062];
    m.culm.strut([x,.241,v],top,.036,5);
    for(let j=0;j<3;j++){
      const t=.44+j*.22,dir=(i+j)%2?1:-1, length=.45+.176*Math.sin(seed+j);
      const a:V=[x+lean*t,.241+(h-.241)*t,v-.062*t];
      const b:V=[a[0]+dir*length,a[1]+.517,a[2]+.178*Math.sin(i-j)];
      m.culm.strut(a,b,.018,4);
      for(let n=0;n<8;n++){
        const s=.36+.091*n;
        const p:V=[a[0]+s*(b[0]-a[0]),a[1]+s*(b[1]-a[1]),a[2]+s*(b[2]-a[2])];
        const l=n%2?1:-1, a1=(n+seed)*2.161;
        const dx=l*(.328+.134*Math.cos(a1)), dz=.256*Math.sin(a1), dy=.235*Math.cos(a1+seed);
        const tip:V=[p[0]+dx,p[1]+dy-.042,p[2]+dz];
        const fold:V=[p[0]+dx*.481,p[1]+.096+dy*.582,p[2]+dz*.6];
        m.leaf.triangle(p,fold,tip);
        if(n%2) m.leaf.triangle(p,tip,[fold[0],fold[1]-.096,fold[2]-l*.104]);
      }
    }
  }
  box(m.culm,5.857,1.709,z+.214,18.292,.039,.042);
  for(let i=0;i<7;i++)box(m.stone,-2.832+i*2.67,.357,-6.823,1.317,.204,.289);
}

export function courtyard(k:Kit) {
  const {m,box,span}=k;
  span(m.roll,-1.145,12.55,-.35,court-.019,-7.171,7.233);
  for(const side of sides){
    span(m.paver,-3.367,-1.145,-.35,court,side*3.564,side*7.12);
    span(m.paver,12.55,15.34,-.35,court,side*4.348,side*7.12);
  }
  const bands=[-6.96,-2.063,-1.873,1.873,2.063,7.04];
  for(let j=1;j<bands.length;j++){
    const left=bands[j-1], right=bands[j];
    if(j===2||j===4) {
      span(m.roll,-1.145,12.55,court-.018,court,left,right);
      continue;
    }
    const count=Math.ceil((right-left)/.56),pitch=(right-left)/count;
    for(let i=0;i<count;i++){
      const a=left+i*pitch+.004,b=a+pitch-.008;
      for(let n=0;n<18;n++){
        const x=Math.max(-1.145,-1.145+(n-(i%2)*.39)*1.111);
        const u=Math.min(12.55,-1.145+(n+1-(i%2)*.39)*1.111);
        if(u<=x+.012)continue;
        const stone=(n*7+i*13+j*4)%11<2?m.stone:m.flag;
        stone.quad([x+.004,court,a],[x+.004,court,b],[u-.004,court,b],[u-.004,court,a]);
      }
    }
  }
  const piece=(x:number,r:number)=>{
    span(m.brick,x,r,.739,3.484,6.976,7.248);
    span(m.stone,x,r,.166,.764,6.939,7.281);
    span(m.pale,x,r,.731,.813,6.895,7.308);
  };
  piece(-3.388,2.569);
  piece(4.045,15.356);
  box(m.brick,3.307,2.931,7.112,1.477,1.106,.272);
  box(m.wood,3.307,1.326,7.147,1.476,2.239,.144);
  box(m.roll,5.972,3.528,7.119,18.863,.113,.411);
  for(const d of sides) {
    box(m.dark,3.307+d*.113,1.401,7.042,.103,.516,.085);
    box(m.gold,3.307+d*.108,1.418,6.982,.031,.341,.057);
  }
  for(const x of [-2.941,1.991,6.661,11.384,15.08])box(m.brick,x,2.086,6.978,.185,2.786,.119);
  box(m.lit,5.881,.297,6.916,18.482,.037,.054);
  box(m.plaster,5.983,2.189,-8.826,18.677,4.152,.258);
  box(m.roll,5.983,4.326,-8.826,18.773,.163,.354);
  for (const x of [-3.48,15.448]) {
    box(m.plaster,x,2.189,-7.821,.26,4.152,2.268);
    box(m.roll,x,4.326,-7.85,.351,.163,2.311);
  }
  bamboo(k);
}
