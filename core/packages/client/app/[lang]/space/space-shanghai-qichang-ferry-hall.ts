import {TorusGeometry, type Material} from 'three';
import {street as y,sides,type Terminal} from './space-shanghai-qichang-ferry-kit';
import {word} from './space-shanghai-qichang-ferry-signs';
import type {Vec3} from './space-state';

function ticketDesk(k:Terminal){
  const {box,m,solid,bar,batch,drum}=k;
  const x=-8.033,z=23.115;
  solid(m.render,-10.586,-6.711,y,4.008,18.772,19.071);
  solid(m.render,-10.622,-9.031,y,3.414,19.033,23.251);
  solid(m.render,-6.991,-6.665,y,3.421,19.013,23.23);
  box(m.render,x,.786,z,2.173,1.033,.268);
  box(m.enamel,x,2.963,z,2.172,.834,.258);
  box(m.steel,x,1.304,z+.072,2.326,.089,.617);
  box(m.iron,x,1.922,z+.046,.058,1.224,.104);
  for(const s of sides){
    const u=x+s*.537;
    batch(m.glass).quad([u-.477,1.398,z],[u+.477,1.398,z],[u+.477,2.534,z],[u-.477,2.534,z]);
    box(m.iron,x+s*1.001,1.926,z,.061,1.241,.141);
    box(m.dark,u,1.381,z+.192,.292,.043,.201);
    box(m.steel,u,1.401,z+.212,.214,.029,.138);
    box(m.iron,u,1.512,z+.242,.151,.173,.091);
    for(let i=-1;i<=1;i++)box(m.dark,u+i*.032,1.522,z+.288,.012,.103,.018);
    box(m.stone,u,1.136,z-.857,.957,.084,1.618);
    box(m.dark,u,1.368,z-.711,.059,.386,.044);
    box(m.iron,u,1.661,z-.707,.465,.301,.054);
    drum(m.iron,u,.67,z-1.964,.046,.771);
    drum(m.teal,u,1.091,z-1.964,.229,.092);
    box(m.teal,u,1.436,z-2.147,.441,.422,.065);
  }
  box(m.cool,x,3.076,z-2.16,1.133,.061,.312);
  box(m.blue,x,2.984,z+.229,2.327,.614,.311);
  box(m.red,x,2.697,z+.386,2.318,.073,.035);
  word(k,m.enamel,'售票处',x,3.092,z+.391,1.154,.232);
  word(k,m.enamel,'TICKETS',x,2.866,z+.395,.941,.094);
  const arc=(i:number,u:number):Vec3=>{
    const a=i*Math.PI/18;
    return [x+u,2.036+.615*Math.cos(a),z+.192+.959*Math.sin(a)];
  };
  for(let i=0;i<9;i++){
    const p=arc(i,-1.219),q=arc(i,1.219),r=arc(i+1,1.219),s=arc(i+1,-1.219);
    batch(m.blue).quad(p,s,r,q);
    if(i%3===0)bar(m.zinc,p,q,.032);
    for(const u of [-1.218,1.218]){
      const c:Vec3=[x+u,2.036,z+.192];
      const a=arc(i,u),b=arc(i+1,u);
      if(u>0)batch(m.navy).triangle(c,a,b);else batch(m.navy).triangle(c,b,a);
    }
  }
  box(m.navy,x,2.009,z+1.148,2.441,.156,.033);
  box(m.enamel,-9.934,1.571,23.269,1.018,1.522,.051);
  box(m.navy,-9.934,2.235,23.305,.986,.171,.029);
  for(let j=0;j<7;j++)box(j===0?m.red:m.zinc,-9.916,2.043-.139*j,23.313,.811,.021,.017);
  for(const s of sides)box(m.blue,-9.939+.173*s,1.023,23.314,.244,.238,.021);
}

function turnstile(k:Terminal,x:number,index:number){
  const {box,m,bar,batch}=k;
  const z=20.372;
  box(m.iron,x,y+.054,z,.331,.108,1.232);
  box(m.steel,x,y+.514,z,.269,.83,1.184);
  box(m.iron,x,y+.928,z,.289,.085,1.172);
  box(m.dark,x,y+.983,z-.082,.247,.041,.933);
  box(m.zinc,x,y+.977,z+.496,.261,.05,.163);
  box(m.blue,x,y+1.008,z+.332,.191,.014,.225);
  box(m.green,x,y+1.018,z+.354,.118,.009,.031);
  box(m.dark,x,y+.458,z+.602,.153,.648,.033);
  for(let i=0;i<4;i++)box(i===3&&index===3?m.green:m.led,x,y+.23+i*.142,z+.631,.043,.061,.027);
  bar(m.iron,[x,y+.993,z+.019],[x,y+1.217,z-.149],.091);
  box(m.dark,x,y+1.237,z-.155,.209,.203,.081);
  box(m.blue,x,y+1.253,z-.109,.179,.119,.022);
  box(m.green,x,y+1.169,z-.101,.123,.021,.021);
  // The swing leaves are folded against their cabinets, clear of the
  // wheeling lanes. The illuminated edge remains visible at a grazing angle.
  if(index<6){
    const u=x+.157;
    batch(m.glass).quad([u,y+.185,z+.397],[u,y+.185,z-.129],[u,y+.86,z-.129],[u,y+.86,z+.397]);
    box(m.zinc,u,y+.539,z+.392,.035,.716,.032);
    box(m.blue,u,y+.608,z+.099,.026,.092,.479);
  }
}

function signs(k:Terminal){
  const {box,m,bar,drum}=k;
  const x=-.777,z=21.691;
  box(m.render,x,3.073,z,10.224,.637,.452);
  box(m.dark,x,3.033,z+.24,6.492,.519,.098);
  word(k,m.led,'上海轮渡欢迎您',x-.167,3.143,z+.299,3.073,.205);
  word(k,m.led,'SHANGHAI FERRY',x-.167,2.924,z+.299,2.708,.115);
  // Dial, arrows and indicator bars are static. Do not present an inferred
  // current timetable, fare or service status on the route boards.
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    box(m.green,x-2.946+.182*Math.cos(a),3.031+.182*Math.sin(a),z+.299,.025,.025,.016);
  }
  bar(m.green,[x-2.948,3.033,z+.302],[x-3.062,3.149,z+.302],.023);
  bar(m.led,[x-2.948,3.033,z+.307],[x-2.927,2.934,z+.307],.021);
  for(let j=0;j<3;j++){
    box(m.ochre,x+2.49,3.159-.123*j,z+.304,.819,.029,.021);
    box(m.green,x+1.956,3.162-.123*j,z+.304,.113,.033,.019);
  }
  for(const a of [-2.956,2.818]){
    box(m.iron,a,3.019,4.648,.046,.87,.078);
    drum(m.steel,a,3.48,4.648,.098,.113);
  }
  box(m.dark,-.067,2.996,4.655,6.052,.67,.172);
  box(m.iron,-.067,3.001,4.742,6.144,.058,.037);
  word(k,m.led,'上海轮渡',-.099,3.17,4.754,2.017,.231);
  word(k,m.led,'QI CHANG ZHAN',-.092,2.834,4.758,3.426,.183);
  for(const a of [-5.419,4.129]){
    box(m.iron,a,2.096,23.785,.31,.688,.074);
    box(m.ochre,a,2.331,23.835,.267,.141,.032);
    box(m.blue,a,1.943,23.831,.261,.292,.014);
  }
  word(k,m.enamel,'入口',4.128,1.952,23.844,.23,.095);
  k.fence([[2.835,y,20.64],[3.993,y,20.64],[3.993,y,22.723]],m.enamel,1.062,1.43,4);
  // Pedestrian reader and vertical wayfinding display.
  box(m.iron,3.232,.464,21.37,.498,.371,.452);
  box(m.navy,3.232,1.237,21.37,.432,1.173,.337);
  box(m.blue,3.232,1.896,21.355,.684,.63,.189);
  box(m.cool,3.232,2.114,21.466,.574,.061,.024);
  box(m.enamel,3.232,1.847,21.462,.521,.371,.019);
  for(let j=0;j<3;j++)box(m.zinc,3.22,1.774+j*.078,21.478,.316,.019,.014);
}

function lighting(k:Terminal){
  const {box,m,drum,bar}=k;
  // Lower ceiling panels sit beneath the actual upper floor, including
  // shallow cassettes with opposed fins and the security camera drops.
  const ceiling=(x:number,w:number,z0:number,z1:number,h:number,cols:number,rows:number)=>{
    box(m.enamel,x,h+.054,(z0+z1)/2,w,.108,z1-z0);
    for(let i=0;i<cols;i++){
      const a=x+w*((i+.5)/cols-.5);
      for(let j=0;j<rows;j++){
        const b=z0+(j+.5)*(z1-z0)/rows;
        drum(m.zinc,a,h-.021,b,.12,.044,.123,8);
        drum(m.cool,a,h-.049,b,.096,.023,.094,8);
      }
      if(i>0)box(m.steel,a-w*.5/cols,h-.009,(z0+z1)/2,.013,.019,z1-z0-.053);
    }
    for(let i=1;i<rows*2;i++)box(m.steel,x,h-.007,z0+i*(z1-z0)/(rows*2),w-.029,.017,.01);
  };
  ceiling(-.716,14.015,2.271,13.35,3.431,5,4);
  ceiling(-.722,10.182,13.343,21.46,3.304,4,3);
  for(const [x,z,h] of [[-4.613,7.693,3.43],[3.774,7.693,3.43],[-.821,16.981,3.304]]){
    box(m.zinc,x,h-.022,z,1.1,.052,1.138);
    box(m.enamel,x,h-.067,z,1.049,.049,1.067);
    box(m.dark,x,h-.091,z,.908,.02,.933);
    box(m.render,x,h-.109,z,.693,.024,.699);
    for(let i=0;i<7;i++)box(m.steel,x,h-.126,z-.241+i*.081,.611,.011,.032);
    for(const s of sides){
      box(m.steel,x+s*.4,h-.107,z,.033,.026,.734);
      box(m.steel,x,h-.107,z+s*.399,.795,.024,.032);
    }
    const a=x-.756,b=z-.584;
    drum(m.enamel,a,h-.063,b,.138,.132,.149);
    drum(m.iron,a,h-.153,b,.073,.071,.132);
    bar(m.rubber,[a,h-.152,b],[a+.038,h-.21,b+.07],.084,.084,8);
  }
  for(const s of sides){
    for(let j=0;j<3;j++){
      const z=7.817+j*3.06;
      box(m.render,s<0?-7.487:6.092,3.484,z,.311,.745,.264);
    }
  }
}

function bench(k:Terminal,x:number,z:number,s:number){
  const {m,box,bar}=k;
  const r=x+.118*s;
  for(const a of sides){
    const v=z+.966*a;
    for(const u of sides)box(m.iron,x+.233*u,y+.229,v,.039,.454,.043);
    box(m.iron,x,y+.035,v,.528,.059,.053);
    bar(m.iron,[x-.205*s,y+.42,v],[x-.205*s,y+.636,v],.033);
    bar(m.iron,[x-.205*s,y+.636,v],[x+.297*s,y+.636,v],.038);
  }
  for(const a of [-1,0,1]){
    const v=z+a*.636,mat=a<0?m.orange:m.teal;
    box(mat,x,y+.439,v,.496,.052,.626);
    bar(mat,[x+.231*s,y+.461,v],[x+.391*s,y+.914,v],.624,.046);
    box(m.iron,r,y+.382,v,.714,.063,.047);
  }
  for(const u of [-.214,.212])box(m.iron,x+u,y+.386,z,.057,.067,1.953);
  box(m.iron,x+.355*s,y+.864,z,.059,.062,1.931);
}

function pictures(k:Terminal){
  const {box,m,bar}=k;
  // Framed schematic ferry profiles echo the small photographs in the hall.
  // No image texture or reproduction of a poster is needed.
  for(const s of sides){
    const x=s>0?6.264:-7.639;
    for(let i=0;i<3;i++){
      const z=6.494+1.427*i,px=x-s*.079;
      box(m.iron,x,2.091,z,.074,.799,1.152);
      box(m.enamel,px,2.091,z,.023,.739,1.087);
      box(m.zinc,px-s*.016,2.082,z,.013,.501,.91);
      box(m.navy,px-s*.029,1.944,z,.017,.032,.711);
      box(m.enamel,px-s*.037,2.071,z,.012,.2,.561);
      for(let j=0;j<6;j++)box(m.iron,px-s*.047,2.072,z-.221+j*.087,.011,.043,.061);
      box(m.iron,px-s*.051,2.183,z,.013,.027,.599);
      bar(m.iron,[px-s*.058,2.169,z+.161],[px-s*.058,2.287,z+.161],.018);
    }
    const z=10.955,display=x-s*.166;
    box(m.rubber,x-s*.064,2.178,z,.203,1.028,1.685);
    box(m.iron,display,2.18,z,.039,.93,1.608);
    box(m.blue,display-s*.026,2.405,z,.012,.412,1.482);
    for(let i=0;i<8;i++)box(m.zinc,display-s*.04,2.285+(i%3)*.045,z-.601+i*.173,.011,.199+(i%3)*.09,.129);
    for(let i=0;i<4;i++)box(i===0?m.orange:m.steel,display-s*.041,2.039-.07*i,z,.01,.017,1.133);
    bar(m.rubber,[x-s*.143,1.675,z-.571],[x-s*.137,1.419,z-.592],.016);
    bar(m.rubber,[x-s*.137,1.419,z-.592],[x,1.451,z-.286],.016);
  }
}

function scooter(k:Terminal,x:number,z:number,colour:Material){
  const {m,bar,box,g,batch}=k;
  const a=(v:number,h:number,d=0):Vec3=>[x+d,y+h,z+v];
  // Transverse sections of the curved battery case, saddle and fairing.
  // The shell arches above the tyre instead of cutting through the rim.
  type Section=[v:number,bottom:number,top:number,halfWidth:number];
  const cowl=(mat:Material,rows:Section[])=>{
    const shell=batch(mat);
    const ring=(i:number,j:number)=>{
      const [v,lo,hi,w]=rows[i],angle=j*Math.PI/6;
      const profile=(u:number)=>Math.sign(u)*Math.pow(Math.abs(u),.56);
      return a(v,.5*(hi+lo+(hi-lo)*profile(Math.sin(angle))),w*profile(Math.cos(angle)));
    };
    const last=rows.length-1;
    for(let j=0;j<12;j++){
      for(let i=0;i<last;i++)shell.quad(ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j));
      if(j>0&&j<11){
        shell.triangle(ring(0,0),ring(0,j+1),ring(0,j));
        shell.triangle(ring(last,0),ring(last,j),ring(last,j+1));
      }
    }
  };
  for(const s of sides){
    const hub=a(.598*s,.242);
    g.add(new TorusGeometry(.207,.035,5,20).rotateY(Math.PI/2),m.rubber,hub);
    g.add(new TorusGeometry(.173,.014,4,18).rotateY(Math.PI/2),m.steel,hub);
    bar(m.iron,a(.598*s,.242,-.083),a(.598*s,.242,.083),.126,.126,9);
    for(let i=0;i<6;i++){
      const t=i*Math.PI/3;
      bar(m.zinc,hub,a(.598*s+.171*Math.cos(t),.242+.171*Math.sin(t)),.013);
    }
    bar(m.iron,a(-.598,.242,s*.062),a(-.47,.641,s*.062),.039);
    bar(colour,a(.6,.242,s*.065),a(.327,.354,s*.065),.063);
    bar(m.iron,a(.083,.251,s*.095),a(.115,.003,s*.153),.024);
    bar(m.zinc,a(-.453,1.006,s*.227),a(-.642,1.181,s*.302),.019);
    bar(m.rubber,a(-.648,1.219,s*.312),a(-.608,1.219,s*.312),.123,.094,10);
    bar(m.silver,a(-.61,1.219,s*.312),a(-.602,1.219,s*.312),.109,.084,10);
    k.lens(m.rubber,a(-.648,1.219,s*.312),.123,.094,10,-1);
    k.lens(m.silver,a(-.602,1.219,s*.312),.109,.084,10);
    bar(m.steel,a(.3,.442,s*.102),a(.615,.251,s*.081),.031);
    for(let j=0;j<5;j++)bar(m.iron,a(.349+j*.036,.413-j*.022,s*.101),a(.365+j*.036,.402-j*.022,s*.101),.062,.062,6);
    bar(m.steel,a(.698,.578,s*.153),a(.772,.72,s*.2),.026);
    bar(m.steel,a(.773,.719,s*.204),a(.527,.687,s*.171),.024);
    box(m.ochre,x+s*.135,y+.548,z+.761,.044,.048,.023);
    // The edges of the mudguard have a folded lip.
    const p=(i:number,w:number,r:number)=>a(-.598+r*Math.sin((i-6)*.176),.242+r*Math.cos((i-6)*.176),w);
    for(let i=0;i<13;i++){
      if(s>0)batch(colour).quad(p(i,-.061,.265),p(i+1,-.061,.265),p(i+1,.061,.265),p(i,.061,.265));
      const l=s>0?i:i+1,r=s>0?i+1:i;
      batch(colour).quad(p(l,.061*s,.247),p(l,.061*s,.265),p(r,.061*s,.265),p(r,.061*s,.247));
    }
  }
  cowl(m.rubber,[[-.415,.249,.286,.093],[-.291,.192,.272,.184],[.147,.192,.276,.173],[.259,.201,.254,.109]]);
  for(let j=0;j<4;j++)box(m.iron,x,y+.275,z-.199+j*.061,.31,.011,.018);
  cowl(colour,[[.074,.276,.429,.105],[.151,.209,.565,.146],[.293,.209,.59,.161],[.369,.368,.612,.173],
    [.49,.497,.63,.178],[.628,.504,.644,.174],[.737,.477,.613,.157],[.784,.524,.589,.117]]);
  cowl(m.rubber,[[.091,.585,.626,.049],[.165,.555,.681,.118],[.349,.584,.697,.154],[.564,.619,.731,.172],
    [.677,.635,.733,.159],[.734,.648,.702,.103]]);
  bar(m.steel,a(.773,.72,-.201),a(.773,.72,.201),.028);
  box(m.red,x,y+.547,z+.781,.211,.073,.037);
  box(m.led,x,y+.55,z+.802,.169,.034,.016);
  bar(m.rubber,a(.706,.495),a(.84,.342),.145,.04);
  box(m.teal,x,y+.393,z+.831,.18,.094,.017);
  box(m.enamel,x,y+.396,z+.844,.125,.01,.008);
  cowl(colour,[[-.526,.664,.779,.091],[-.478,.537,.804,.166],[-.426,.441,.725,.191],
    [-.332,.233,.493,.184],[-.272,.222,.329,.153],[-.236,.231,.277,.101]]);
  bar(m.zinc,a(-.449,.691),a(-.444,1.01),.055,.055,8);
  bar(m.rubber,a(-.43,.988,-.334),a(-.43,.988,.334),.047,.047,8);
  cowl(colour,[[-.556,.91,.998,.107],[-.477,.878,1.028,.158],[-.405,.88,1.023,.131],[-.377,.937,.99,.08]]);
  bar(m.enamel,a(-.552,.958),a(-.57,.958),.201,.073,10);
  k.lens(m.enamel,a(-.57,.958),.201,.073,10,-1);
  box(m.dark,x,y+.974,z-.385,.137,.064,.043);
  box(m.sheen,x,y+.982,z-.362,.119,.052,.014);
  // Open wire shopping basket above the front wheel.
  const basket=(i:number,t:number)=>a(-.685+(.122+t*.033)*Math.sin(i*Math.PI/8),.603+.211*t,(.14+.056*t)*Math.cos(i*Math.PI/8));
  for(let j=0;j<16;j++){
    bar(m.dark,basket(j,0),basket(j,1),.008);
    for(const t of [0,.49,1])bar(m.dark,basket(j,t),basket(j+1,t),t===1?.014:.008);
    batch(m.dark).triangle(a(-.685,.603),basket(j+1,0),basket(j,0));
  }
  bar(m.iron,a(-.566,.622),a(-.477,.635),.124,.038);
}

export function waitingHall(k:Terminal){
  ticketDesk(k);
  for(let i=0;i<7;i++)turnstile(k,-5.318+i*1.331,i);
  signs(k);
  lighting(k);
  for(const [x,z,s] of [[5.691,8.446,1],[-7.104,9.112,-1]])bench(k,x,z,s);
  pictures(k);
  scooter(k,-4.644,5.868,k.m.teal);
  scooter(k,-3.509,5.723,k.m.enamel);
}
