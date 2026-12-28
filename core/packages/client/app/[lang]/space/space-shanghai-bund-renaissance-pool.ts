import { localFace } from './space-shanghai-block';
import { east, pi, pool as y, signs, south, spaOpening, waterOpening, west, type Hotel }
  from './space-shanghai-bund-renaissance-kit';
import { print } from './space-shanghai-bund-renaissance-signs';

// The deck and water never share floor triangles. The visible floor and
// steps below the meniscus remain inside each corresponding slab opening.
function basins(k:Hotel) {
  const {m,box,span,mat}=k;
  m.water.material.transparent=true;
  m.water.material.opacity=.566;
  m.water.material.depthWrite=false;
  for(const outline of [waterOpening,spaOpening]) {
    const spa=outline===spaOpening;
    const [[a,b],,[c,d]]=outline;
    const bottom=y-(spa?.874:1.24), h=y-.043;
    span(m.jade,a,c,bottom-.071,bottom,b,d);
    mat(m.water,a,c,b,d,h);
    for(const s of signs) {
      const x=s===1?c:a, z=s===1?d:b;
      box(m.jade,x+.041*s,(bottom+h)/2,(b+d)/2,.082,h-bottom,d-b);
      box(m.jade,(a+c)/2,(bottom+h)/2,z+.041*s,c-a,h-bottom,.082);
      box(m.marble,x+.106*s,y-.022,(b+d)/2,.212,.081,d-b+.428);
      box(m.marble,(a+c)/2,y-.02,z+.106*s,c-a,.077,.212);
      box(m.steel,(a+c)/2,y+.005,z+.254*s,c-a+.52,.014,.027);
      box(m.steel,x+.254*s,y+.005,(b+d)/2,.027,.015,d-b+.483);
      for(let i=0;i<(spa?2:9);i++) {
        const u=a+(c-a)*(i+.5)/(spa?2:9);
        box(m.mint,u,y-.287,z-.016*s,.169,.06,.032);
      }
    }
    if(spa) {
      for(const z of [b+.243,d-.243]) box(m.jade,(a+c)/2,bottom+.221,z,c-a-.018,.438,.47);
      for(const x of [a+.238,c-.238]) {
        box(m.jade,x,bottom+.222,(b+d)/2,.467,.44,d-b-.957);
        for(const z of [b+.46,d-.46]) k.bead(m.mint,[x,bottom+.443,z],.07,.029,.07);
      }
    } else {
      // Nested right-angle mosaic bands visible through the pool water.
      for(let j=0;j<3;j++) {
        const t=.449+j*.844, s=.377;
        const left=a+t,right=c-t,front=b+t,back=d-t;
        const color=j===1?m.blue:m.black;
        mat(color,left,right,front,front+s,bottom+.006);
        mat(color,left,right,back-s,back,bottom+.006);
        mat(color,left,left+s,front+s,back-s,bottom+.006);
        mat(color,right-s,right,front+s,back-s,bottom+.006);
      }
      for(let i=0;i<=24;i++) {
        const x=a+.56*i;
        mat(m.jade,x+.002,x+.009,b+.002,d-.001,bottom+.01);
      }
      for(let i=1;i<12;i++) {
        const z=b+6.5*i/12;
        mat(m.jade,a+.004,c-.012,z,z+.008,bottom+.011);
      }
      for(let j=0;j<5;j++) {
        const ht=bottom+.194*(5-j);
        span(m.jade,c-1.95,c-.054,bottom,ht,b+.282*j,b+.282*(j+1));
        mat(m.mint,c-1.944,c-.066,b+.282*j+.249,b+.282*j+.265,ht+.001);
      }
    }
  }
  // Tubular ladder with a continuous crook on both sides at the near
  // end. A separate pair of rails follows the inset steps at the far end.
  for (const x of [6.62,7.245]) {
    m.steel.chain([[x,y+.007,6.894],[x,y+.375,6.894],[x,y+.484,6.935],[x,y+.572,7.044],
      [x,y+.61,7.177],[x,y+.568,7.313],[x,y+.448,7.406],[x,y+.336,7.449],[x,y-1.059,7.449]],.048,8);
  }
  for(let i=0;i<4;i++) box(m.steel,6.932,y-.222-i*.254,7.444,.654,.044,.103);
  for(const x of [17.919,19.656]) {
    m.steel.chain([[x,y,6.918],[x,y+.68,6.918],[x,y+.787,6.997],[x,y+.787,7.263],
      [x,y+.257,8.541],[x,y+.191,8.576],[x,y-1.046,8.576]],.044,6);
  }
  for(const x of [21.279,22.037]) m.steel.chain([[x,y,10.326],[x,y+.516,10.326],[x,y+.593,10.413],
    [x,y+.589,10.691],[x,y+.492,10.794],[x,y-.431,10.794]],.041,6);
}

function beds(k:Hotel) {
  const {m,part,soft,bead}=k;
  for(let i=0;i<8;i++) {
    const f=i<6?localFace(6.744+i*1.596,4.342,0):localFace(22.631,4.09+(i-6)*1.764,pi/2);
    const shade=[m.orange,m.orange,m.oak,m.oak,m.cyan,m.cyan,m.orange,m.orange][i];
    for (const s of signs) {
      const u=s*.337;
      m.oak.strut(f(u,y+.334,-.312),f(u,y+.359,1.1),.084);
      m.oak.strut(f(u,y+.323,-.282),f(u,y+1.084,-.918),.077);
      m.oak.strut(f(u,y+.429,-.278),f(u,y+.023,-.531),.073);
      m.oak.strut(f(u,y+.348,.853),f(u,y+.021,.983),.073);
      m.steel.strut(f(u,y+.077,-.476),f(u,y+.812,-.694),.038);
    }
    part(shade,f,[.793,.158,1.418],[0,y+.447,.408]);
    soft(shade,f,[.795,.948,.145],[0,y+.805,-.559],.06,-.692);
    if(i>=6) continue;
    const from=f(-.28,y+.591,.559),to=f(.28,y+.591,.559);
    m.linen.strut(from,to,.137,9);
    for (const p of [from,to]) bead(m.linen,p,.024,.077,.078);
  }
}

function cardio(k:Hotel) {
  const {m,box,span,mat,soft,downlight}=k;
  mat(m.blue,-16.487,1.271,4.394,13.066,y+.02);
  span(m.steel,-16.59,-.08,y+.019,y+3.624,4.185,4.394);
  span(m.wall,-16.685,-16.485,y,y+3.77,4.214,13.119);
  for (let i=0;i<5;i++) {
    const z=5.119+i*1.764;
    box(i%2===0?m.cyan:m.steel,-16.465,y+1.807,z,.047,3.483,1.729);
    if(i%2===0) box(m.jade,-16.433,y+1.806,z,.025,3.476,.108);
  }
  span(m.cyan,1.225,1.421,y,y+3.67,6.492,13.101);
  box(m.cyan,1.323,y+3.207,5.424,.195,.935,2.179);
  span(m.wall,-16.519,1.476,y+3.554,y+3.706,4.252,13.141);
  span(m.wall,-16.559,1.497,y+3.599,y+4.779,12.907,13.074);
  for(let j=0;j<5;j++) {
    const x=-13.763+j*2.597, z=10.557;
    box(m.bronze,x,y+.133,z,.878,.234,2.183);
    box(m.black,x,y+.269,z-.117,.644,.061,1.862);
    box(m.steel,x,y+.328,z+.897,.931,.237,.413);
    for(const s of signs) {
      const u=x+s*.417;
      box(m.steel,u,y+.207,z-.094,.107,.195,2.05);
      box(m.wine,u+s*.058,y+.22,z-.851,.018,.087,.384);
      m.steel.chain([[u,y+.268,z+.813],[u,y+.739,z+.71],[u,y+1.133,z+.526],[u,y+1.244,z+.324],
        [u,y+1.201,z+.061],[u,y+1.149,z-.037]],.064,6);
      m.bronze.strut([u,y+1.158,z+.048],[u,y+1.116,z-.313],.078,6);
    }
    box(m.steel,x,y+1.2,z+.376,.881,.087,.101);
    soft(m.bronze,south,[.546,.371,.095],[x,y+1.338,z+.402],.043,.381);
    box(m.steel,x,y+1.497,z+.524,.081,.462,.067);
    soft(m.black,south,[.422,.282,.074],[x,y+1.764,z+.541],.033,.074);
    box(m.blue,x,y+1.754,z+.495,.373,.204,.018);
    for(let i=0;i<3;i++) box([m.wine,m.opal,m.leaf][i],x+(i-1)*.087,y+1.243,z+.311,.072,.046,.022);
    box(m.opal,x,y+3.537,8.23,.411,.032,.698);
    downlight(x,y+3.541,11.693,.081);
  }
  for(let j=0;j<4;j++) {
    const x=-14.161+3.742*j;
    box([m.jade,m.wine,m.rose,m.cyan][j],x,y+1.823,4.612,.732,3.603,.458);
    box([m.orange,m.cyan,m.jade,m.orange][j],x+.539,y+1.805,12.844,.278,3.568,.308);
    // Slim bench, weight stack and curved chrome handles.
    box(m.bronze,x,y+.642,5.181,.56,1.251,.429);
    soft(m.blue,south,[.453,.539,.116],[x,y+.941,5.457],.05,-.141);
    box(m.steel,x,y+.219,5.783,.114,.391,1.294);
    soft(m.black,south,[.516,.115,.803],[x,y+.443,5.992],.046);
    for (const s of signs) {
      m.steel.chain([[x+s*.193,y+1.231,5.233],[x+s*.437,y+1.395,5.492],
        [x+s*.454,y+.853,5.951],[x+s*.337,y+.671,5.965]],.049,5);
    }
  }
}

export function wellness(k:Hotel) {
  const {m,span,box,mat,downlight}=k;
  basins(k);
  beds(k);
  cardio(k);
  mat(m.paving,5.729,17.636,2.047,6.631,y+.014);
  for(const x of [6.155,9.883,13.611,17.339]) {
    box(m.jade,x,y+1.701,2.075,.042,3.411,.038);
  }
  box(m.mint,12.791,y+.01,13.924,13.989,.032,.037);
  box(m.jade,25.149,y+1.892,13.692,.524,3.809,.174);
  // Pink rim and luminous white inset over the water return at the blue
  // partition separating the chaises from the east-facing sitting area.
  span(m.cyan,5.316,22.076,y,y+3.913,1.791,2.055);
  span(m.cyan,16.768,17.818,y,y+3.921,2.042,5.021);
  span(m.rose,4.879,17.871,y+3.422,y+3.765,1.913,6.401);
  span(m.rose,1.436,25.439,y+3.738,y+3.92,1.895,14.761);
  span(m.rose,1.391,25.444,y+3.775,y+4.786,14.483,14.724);
  span(m.wall,4.879,25.442,y+3.775,y+4.784,1.843,2.053);
  span(m.opal,4.954,24.851,y+3.704,y+3.748,6.41,14.176);
  span(m.opal,17.863,24.843,y+3.706,y+3.75,2.756,6.413);
  for(const x of [5.5,12.364,19.28,24.813]) {
    k.lights.push([x,y+3.212,10.448],[x,y+3.21,13.144]);
    downlight(x,y+(x<17.871?3.421:3.697),5.372,.081);
  }
  for(const z of [-12.61,-6.97,-1.35,1.937,14.168])
    box(m.jade,25.167,y+1.912,z,.483,3.838,.438);
  span(m.wall,21.966,22.188,y,y+4.791,-14.369,2.045);
  span(m.wall,22.076,25.442,y+3.748,y+4.789,1.881,2.044);
  span(m.wall,22.157,25.44,y+3.764,y+3.911,-14.36,1.949);
  for (const z of [-11.881,-8.347,-4.813,-1.279]) {
    box(m.oak,22.262,y+1.145,z,.154,2.302,1.24);
    box(m.gold,22.413,y+1.056,z+.434,.193,.055,.218);
    downlight(23.831,y+3.756,z);
  }
  // Entry, changing corridor and straight glass stair to the model roof.
  span(m.wall,-1.59,-1.429,y,y+3.689,-4.664,-3.411);
  span(m.wall,-1.587,-1.429,y,y+3.652,3.421,4.283);
  span(m.wall,-1.559,5.271,y,y+3.643,-4.686,-4.472);
  span(m.wall,-1.547,4.931,y+3.541,y+3.714,-4.569,4.31);
  span(m.wall,4.909,5.329,y,y+4.795,-1.329,1.941);
  span(m.wall,4.902,5.274,y,y+4.781,-4.569,-3.263);
  span(m.wall,1.436,4.952,y+3.56,y+3.766,4.29,13.126);
  span(m.wall,1.424,4.698,y+3.633,y+4.81,12.908,13.09);
  print(k,west,m.gold,'POOL',[.391,y+1.71,-4.9],1.206,.27);
  print(k,east,m.steel,'GYM',[-5.512,y+3.164,1.429],1.108,.255);
  print(k,south,m.steel,'21',[1.263,y+1.732,-4.446],.725,.571);
  for (const z of [-3.02,.22,3.46,6.89,10.32]) downlight(3.018,y+3.527,z,.111);
}
