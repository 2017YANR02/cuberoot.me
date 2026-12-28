import * as THREE from 'three';
import { armchair, lamp, sofa, tulips } from './space-shanghai-bund-ocean-hotel-furniture';
import { guest as f, hands, pi, suite as y, turn, type Hotel } from './space-shanghai-bund-ocean-hotel-kit';

// The south-west face of the north-west wing is the one looking towards
// the Oriental Pearl, about eleven degrees off normal. Keep both bays clear.
const width=7.8, bath=1.033;
function envelope(k: Hotel) {
  const {m,solid,grid,light}=k;
  solid(f,m.marble,0,y-.158,-4.641,width,.311,8.898);
  grid(f,m.wool,y,0,-3.459,width,6.512,.255);
  grid(f,m.claret,y+.002,0,-7.885,width,2.489,.318);
  solid(f,m.cream,0,y+2.806,-4.622,width,.203,8.902);
  solid(f,m.cream,0,y+.444,-.292,width,.891,.239);
  solid(f,m.marble,0,y+.891,-.376,width,.065,.499);
  solid(f,m.cream,0,y+2.534,-.282,width,.462,.221);
  for (let i=-2;i<=2;i++)
    solid(f,i===0 ? m.cream : m.brass,i*1.923,y+1.619,-.276,i===0?.14:.111,1.411,.137);
  for (const s of hands) {
    solid(f,m.cream,3.86*s,y+1.388,-4.674,.13,2.81,8.967);
    solid(f,m.walnut,3.778*s,y+.072,-3.625,.069,.144,6.21);
    solid(f,m.cream,s*2.217,y+1.356,-6.692,3.333,2.741,.153);
    solid(f,m.walnut,s*.565,y+1.109,-6.673,.093,2.225,.271);
    solid(f,m.oak,s*2.282,y+1.268,-8.975,2.033,2.596,.169);
    solid(f,m.brass,s*3.19,y+2.539,-3.444,.046,.042,5.221);
    solid(f,m.opal,s*3.367,y+2.605,-3.489,.076,.059,5.263);
    solid(f,m.cream,s*3.615,y+2.616,-3.487,.446,.268,5.443);
    for (const z of [-1.425,-4.163,-6.008]) {
      k.disc(f,m.opal,s*2.719,y+2.686,z,.067,.054,.067,10);
      light(f(s*2.719,y+2.542,z),.852);
    }
    // Deeply folded curtains flank the sill without closing off the
    // glass. The outside and inside use the same closed fabric mesh.
    const folds=new THREE.BoxGeometry(.666,2.666,.031,28,3,1);
    const pos=folds.getAttribute('position');
    for (let i=0;i<pos.count;i++) {
      const u=pos.getX(i),v=pos.getY(i);
      const a=2*pi*(7*u+.025*v);
      pos.setXYZ(i,u*(1-.048*v),v,pos.getZ(i)+.065*Math.sin(a)+.022*Math.cos(2*a+.31));
    }
    folds.computeVertexNormals();
    k.g.add(folds.rotateY(pi/12),m.wool,f(s*3.361,y+1.354,-.672));
  }
  solid(f,m.cream,0,y+2.432,-6.703,1.14,.513,.172);
  solid(f,m.walnut,0,y+2.21,-6.674,1.216,.09,.278);
  solid(f,m.walnut,0,y+1.384,-9.046,width,2.77,.113);
  solid(f,m.cream,0,y+2.579,-7.889,width,.296,2.268);
  for (let i=-2;i<=2;i++) {
    solid(f,m.brass,i*1.54,y+2.388,-7.884,.762,.047,.265);
    solid(f,m.opal,i*1.54,y+2.349,-7.884,.507,.037,.189);
    light(f(i*1.54,y+2.26,-7.884),.714);
  }
  const number=turn(f,0,-6.81,pi);
  solid(number,m.black,.819,y+1.538,.013,.342,.171,.078);
  k.sign(number,'22',[.819,y+1.545,.057],.201,.089,m.opal,.011);
  // Open door rests against the jamb on the room side.
  const door=turn(f,-.519,-6.591,pi/2-.061);
  solid(door,m.walnut,.492,y+1.054,0,1,2.108,.071);
  solid(door,m.oak,.492,y+1.221,.035,.792,1.276,.025);
  solid(door,m.brass,.867,y+.958,-.072,.144,.062,.146);
  solid(f,m.oak,0,y+2.539,-.629,width,.326,.684);
  solid(f,m.opal,0,y+2.512,-.992,width-.652,.05,.064);
}

function king(k: Hotel) {
  const {m,solid,light,contact}=k;
  const t=turn(f,3.73,-2.533,pi/2);
  solid(t,m.walnut,0,y+1.243,-.015,3.446,2.553,.122);
  solid(t,m.cream,0,y+1.582,.055,2.233,1.881,.077);
  solid(t,m.wool,0,y+.789,.099,2.225,.786,.089,.041);
  solid(t,m.walnut,0,y+1.197,.102,2.223,.053,.081);
  solid(t,m.opal,0,y+1.239,.116,2.217,.032,.037);
  solid(t,m.walnut,0,y+.212,1.135,1.905,.384,2.072,.039);
  solid(t,m.white,0,y+.435,1.146,1.938,.303,2.107,.079);
  solid(t,m.white,0,y+.613,1.28,1.978,.181,1.894,.087);
  solid(t,m.white,0,y+.702,.786,1.976,.084,.203,.04);
  solid(t,m.linen,0,y+.713,1.685,1.972,.034,.465);
  for (const s of hands) {
    solid(t,m.walnut,s*.986,y+.59,1.685,.03,.237,.466);
    solid(t,m.walnut,0,y+.735,1.685+s*.172,1.955,.007,.022);
    solid(t,m.white,s*.456,y+.835,.347,.908,.5,.187,.083,-.199,.017*s);
    solid(t,m.white,s*.449,y+.78,.449,.843,.391,.193,.092,-.364,.038*s);
    solid(t,m.brass,1.377*s,y+1.277,.073,.249,2.395,.079);
    solid(t,m.walnut,1.377*s,y+.29,.348,.644,.58,.578);
    solid(t,m.black,1.377*s,y+.59,.348,.664,.033,.591);
    solid(t,m.brass,1.377*s,y+.451,.654,.207,.024,.048);
    lamp(k,t,1.377*s,y+.606,.345,.859);
    solid(t,m.opal,1.063*s,y+.985,.198,.072,.078,.034);
    contact(t(.64*s,y,1.137),.82,1.156);
    light(t(s*.645,y+1.302,.321),.297);
  }
  // Framed river study above the headboard.
  solid(t,m.black,0,y+1.84,.112,1.403,.567,.061);
  solid(t,m.white,0,y+1.84,.146,1.345,.526,.024);
  solid(t,m.green,0,y+1.84,.172,1.147,.292,.014);
  for (let j=0;j<16;j++) {
    const h=.041+.167*Math.sin(.821*j)**4;
    solid(t,j%3 ? m.wool : m.brass,(j-7.5)*.061,y+1.763+h*.5,.189,.056,h,.023);
  }
  solid(t,m.black,0,y+.192,2.499,1.328,.281,.388);
  solid(t,m.green,0,y+.387,2.498,1.516,.222,.46,.072);
  for (const s of hands) solid(t,m.green,.768*s,y+.441,2.5,.119,.37,.467,.049);
  contact(t(0,y,2.516),.664,.511);
}

function salon(k: Hotel) {
  const {m,solid,disc,contact}=k;
  const lounge=turn(f,-3.19,-2.211,-pi/2);
  sofa(k,lounge,y,2.235,m.cream);
  disc(lounge,m.walnut,0,y+.238,1.089,.372,.447,.371,16);
  disc(lounge,m.brass,0,y+.474,1.089,.479,.045,.48,22);
  disc(lounge,m.black,0,y+.506,1.089,.469,.029,.469,22);
  tulips(k,lounge,-.126,y+.526,1.019,.757);
  contact(lounge(0,y,1.089),.531);
  solid(lounge,m.walnut,1.424,y+.252,0,.521,.488,.475);
  lamp(k,lounge,1.424,y+.496,0,1.325);
  const desk=turn(f,-3.532,-5.501,-pi/2);
  solid(desk,m.oak,0,y+.744,.317,1.859,.072,.69);
  for (const s of hands) solid(desk,m.walnut,s*.843,y+.366,.317,.09,.722,.683);
  solid(desk,m.black,0,y+1.456,.075,1.322,.781,.083,.029);
  solid(desk,m.dark,0,y+1.456,.123,1.274,.727,.027);
  solid(desk,m.black,-.39,y+.79,.425,.567,.029,.277);
  solid(desk,m.white,-.387,y+.81,.418,.282,.012,.199);
  lamp(k,desk,.626,y+.781,.34,.92);
  armchair(k,turn(desk,0,1.079,pi+.241),y,m.wool);
  for (const a of hands) {
    solid(lounge,m.black,.503*a,y+1.61,-.517,.527,.488,.078);
    solid(lounge,m.cream,.503*a,y+1.61,-.473,.48,.446,.018);
    solid(lounge,a===1 ? m.blue : m.cinnabar,.503*a,y+1.61,-.452,.296,.266,.032);
  }
  const wardrobe=turn(f,-1.117,-4.815,pi/2);
  solid(wardrobe,m.oak,0,y+1.315,0,1.697,2.63,.567);
  for (const a of hands) {
    solid(wardrobe,m.walnut,.419*a,y+1.294,.292,.814,2.575,.034);
    solid(wardrobe,m.brass,.104*a,y+1.026,.335,.026,.642,.066);
  }
}

function bathRoom(k: Hotel) {
  const {m,disc,solid,plane,light}=k;
  const wall=turn(f,0,-4.264);
  solid(wall,m.walnut,2.374,y+.319,0,2.868,.657,.128);
  solid(wall,m.walnut,2.374,y+2.491,0,2.868,.364,.128);
  for (const s of hands) solid(wall,m.walnut,2.374+1.347*s,y+1.479,0,.174,1.663,.128);
  plane(wall,m.clear,1.111,3.637,y+.639,y+2.324,-.016);
  for (let j=0;j<13;j++) solid(wall,m.green,2.374,y+.73+.124*j,.021,2.537,.069,.028,0,-.021);
  solid(f,m.marble,2.416,y+.018,-5.473,2.792,.036,2.367);
  solid(f,m.marble,bath,y+1.351,-6.258,.158,2.689,.736);
  solid(f,m.marble,bath,y+1.36,-4.557,.156,2.692,.611);
  solid(f,m.marble,bath,y+2.442,-5.391,.154,.537,1.286);
  const vanity=turn(f,1.787,-6.509);
  solid(vanity,m.oak,0,y+.456,.272,1.355,.861,.569);
  solid(vanity,m.marble,0,y+.893,.302,1.445,.086,.657,.039);
  disc(vanity,m.white,0,y+.946,.342,.208,.073,.248,26);
  disc(vanity,m.green,0,y+.983,.342,.202,.006,.202,24);
  disc(vanity,m.brass,0,y+1.061,.109,.022,.248,.022,9);
  solid(vanity,m.brass,0,y+1.184,.201,.033,.039,.224);
  solid(vanity,m.brass,0,y+1.713,.011,1.433,1.227,.12);
  solid(vanity,m.steel,0,y+1.72,.079,1.354,1.152,.021);
  solid(vanity,m.opal,0,y+2.333,.167,1.342,.082,.091);
  for (let j=0;j<2;j++) disc(vanity,m.white,-.53+j*.113,y+1.007,.282,.041,.143,.041,9);
  const shower=turn(f,2.653,-5.451,pi/2);
  plane(shower,m.clear,-1.06,.182,y+.061,y+2.311,.031);
  solid(shower,m.brass,.164,y+1.176,.055,.04,2.279,.043);
  solid(shower,m.brass,-.03,y+1.088,.081,.029,.289,.041);
  solid(f,m.brass,3.67,y+1.431,-5.859,.038,1.464,.041);
  solid(f,m.brass,3.497,y+2.136,-5.859,.382,.034,.038);
  disc(f,m.steel,3.289,y+2.116,-5.859,.179,.051,.179,16);
  k.disc(f,m.opal,2.54,y+2.631,-5.531,.078,.145,.078,12);
  light(f(2.373,y+2.405,-5.531),1.539);
}

export function room(k: Hotel) {
  envelope(k);
  king(k);
  salon(k);
  bathRoom(k);
}
