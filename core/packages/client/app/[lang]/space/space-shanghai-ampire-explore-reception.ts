import { localFace, type Face } from './space-shanghai-block';
import { entrance, pi, sides, type AmpireRoom } from './space-shanghai-ampire-explore-kit';
import { bench, plaque, readingLamp } from './space-shanghai-ampire-explore-joinery';
import { campaign, cover, openBook, orchid } from './space-shanghai-ampire-explore-furnishings';
import { wingEnd } from './space-shanghai-ampire-explore-hall';

function settee(k:AmpireRoom,f:Face,y:number) {
  const {m,part,cushion}=k;
  for(const s of sides) {
    for(const t of sides)part(f,m.dark,s*.834,y+.087,t*.327,.073,.174,.064);
    cushion(f,m.hide,s*.861,y+.414,0,.162,.553,.859,.038);
    cushion(f,m.hide,s*.388,y+.413,.096,.752,.167,.647,.046);
    cushion(f,m.hide,s*.391,y+.623,-.266,.746,.461,.178,.058);
  }
  part(f,m.dark,0,y+.166,0,1.784,.074,.771);
  part(f,m.hide,0,y+.244,0,1.623,.199,.805);
  cushion(f,m.hide,0,y+.548,-.377,1.732,.586,.137,.036);
}

function windowGroup(k:AmpireRoom,y:number) {
  const {m,box,part}=k;
  const z=-2.371,x=6.681;
  const tv=localFace(x,-.967,pi);
  for (const s of sides) {
    settee(k,localFace(x+s*1.562,z,s*pi/2),y);
    part(tv,m.dark,.858*s,y+.329,0,.064,.657,.367);
    part(tv,m.dark,s*.439,y+.501,.016,.813,.171,.299);
    part(tv,m.brass,s*.439,y+.498,.172,.15,.012,.021);
    box(m.dark,x+s*.552,y+.181,z,.061,.361,.772);
  }
  part(tv,m.dark,0,y+.641,0,1.862,.062,.391);
  part(tv,m.ink,0,y+.698,0,.39,.056,.227);
  part(tv,m.ink,0,y+.772,0,.061,.155,.058);
  part(tv,m.ink,0,y+1.06,0,.931,.556,.071);
  k.flat(tv,m.blue,0,y+1.067,.037,.892,.493);
  box(m.dark,x,y+.352,z,1.351,.081,.913);
  box(m.brass,x,y+.399,z,1.332,.013,.896);
  box(m.dark,x,y+.418,z,1.354,.026,.912);
  box(m.claret,x+.265,y+.463,z-.087,.424,.064,.257);
  box(m.paper,x+.265,y+.462,z-.092,.417,.047,.261);
  box(m.blue,x+.291,y+.511,z-.101,.337,.032,.231);
  orchid(k,[x-.263,y+.431,z+.033],.891);
}

// Two turned-up ends, corner spandrels, rattan-coloured field, and narrow
// brass feet distinguish the console opposite the street windows.
function consoleTable(k:AmpireRoom,f:Face,y:number) {
  const {m,part,rod,skin,flat}=k;
  for (const s of sides) {
    for(const t of sides) {
      part(f,m.dark,s*1.228,y+.422,.186*t,.054,.843,.044);
      part(f,m.brass,s*1.228,y+.028,.186*t,.056,.055,.046);
      part(f,m.dark,s*1.228,y+.129+.06*t,0,.034,.035,.395);
    }
    part(f,m.dark,s*1.45,y+.91,0,.071,.109,.523);
    rod(m.dark,f(s*1.269,y+.886,.201),f(s*1.451,y+.928,.201),.049);
    skin(f,m.dark,[[s*1.217,y+.583],[s*1.172,y+.676],[s*1.067,y+.752],
      [s*.944,y+.791],[s*1.217,y+.798]],.159,.053);
    readingLamp(k,f(s*1.069,y+.89,0),.16);
  }
  part(f,m.dark,0,y+.836,0,2.896,.108,.511);
  part(f,m.dark,0,y+.339,.018,2.407,.049,.041);
  flat(f,m.brass,0,y+.822,.257,2.303,.011);
}

function inkStudy(k:AmpireRoom,f:Face,y:number) {
  const {m,part,flat,skin,frame}=k;
  part(f,m.dark,0,y,0,1.782,1.232,.051);
  flat(f,m.paper,0,y,.027,1.681,1.146);
  frame(f,m.brass,0,y,.032,1.624,1.088,.01,.012);
  flat(f,m.linen,0,y,.028,1.438,.921);
  for (const s of sides) {
    const x=.454*s;
    skin(f,m.grit,[[x-.182,y-.351],[x-.125,y+.148],[x-.01,y+.403],
      [x+.105,y+.181],[x+.143,y-.057],[x+.184,y-.269]],.031);
    for(let i=0;i<6;i++) {
      const b=-.162+i*.059,r=.17+.04*(i%3);
      skin(f,i%2?m.ink:m.blue,[[x+b,y-r],[x+b+.043,y+r],[x+b-.023,y+r*.37]],.033+i*.0008);
    }
  }
  skin(f,m.dark,[[-.39,y-.217],[.136,y+.314],[.297,y+.206],[.008,y+.169]],.041);
  flat(f,m.red,.615,y-.336,.042,.067,.074);
}

function attendant(k:AmpireRoom) {
  const {m,part,flat,rod}=k,y=entrance;
  const writing=localFace(10.01,-5.728,pi/2);
  const wall=localFace(wingEnd-.042,-5.728,pi/2);
  plaque(k,wall,"CHRISTIE'S",0,y+2.094,.006,1.576,m.red);
  part(writing,m.maple,0,y+.473,0,2.481,.853,.703);
  part(writing,m.dark,0,y+.057,0,2.431,.111,.651);
  part(writing,m.dark,0,y+.918,0,2.534,.056,.773);
  for(const s of sides) {
    part(writing,m.ink,s*.717,y+.697,.384,.027,.43,.068);
    readingLamp(k,writing(s*.893,y+.946,0),.122);
  }
  part(writing,m.ink,0,y+.498,.386,1.463,.041,.093);
  part(writing,m.ink,0,y+.898,.386,1.464,.029,.082);
  for(let i=-2;i<=2;i++)cover(k,writing,i*.267,y+.521,.383,.215,[m.jade,m.dark,m.blue,m.red,m.claret][i+2],i+2);
  orchid(k,writing(.042,y+.946,-.105),1.138);
  part(writing,m.paper,-.479,y+.969,.079,.319,.041,.239);

  const shelf=localFace(11.329,-1.509,pi/2);
  part(shelf,m.maple,0,y+1.233,-.152,1.014,2.465,.051);
  for(const s of sides)part(shelf,m.maple,s*.486,y+1.23,.012,.053,2.46,.37);
  for(let j=0;j<5;j++) {
    const base=y+.13+j*.475;
    part(shelf,m.maple,0,base,.017,.929,.051,.376);
    rod(m.maple,shelf(j%2?.169:-.169,base,.137),shelf(j%2?-.142:.142,base+.475,.137),.034,false,.115);
    cover(k,shelf,j%2?-.256:.256,base+.027,.077,.251,j%2?m.blue:m.red,j);
    flat(shelf,m.brass,0,base,.206,.821,.012);
  }
  part(shelf,m.maple,0,y+2.465,.01,1.056,.043,.408);
}

// The 2015 description places offices downstairs. Furniture positions in
// this southern bay are interpretive. The broad centre lane stays open.
function consultation(k:AmpireRoom) {
  const {m,box}=k,y=entrance;
  const x=-6.687,z=-2.493;
  bench(k,localFace(-3.59,-1.406,pi),y,1.655);
  for (const s of sides) {
    for(const t of sides)box(m.dark,x+s*.934,y+.359,z+t*.401,.068,.717,.066);
    campaign(k,localFace(x+s*.488,z-.862,0),y);
  }
  campaign(k,localFace(x+.137,z+.864,pi),y);
  box(m.dark,x,y+.737,z,2.147,.067,1.013);
  openBook(k,localFace(x-.402,z-.137,0),y+.771);
  readingLamp(k,[x+.743,y+.771,z+.168]);
  const wall=localFace(-7.448,-7.503,0);
  for (let i=-1;i<=1;i++) {
    k.part(wall,m.maple,1.198*i,y+.463,0,1.18,.839,.454);
    for (const s of sides) {
      k.part(wall,m.oak,1.198*i+s*.29,y+.466,.241,.569,.806,.031);
      k.part(wall,m.ink,1.198*i+s*.053,y+.517,.267,.021,.097,.022);
    }
  }
  k.part(wall,m.dark,0,y+.9,0,3.64,.062,.507);
  for(const s of sides) {
    const [u,,v]=wall(s*1.082,0,.036);
    k.turn(m.jade,u,y+.931,v,[[.072,0],[.139,.087],[.146,.206],[.058,.312],[.079,.344],[.057,.337]],11);
  }
}

export function reception(k:AmpireRoom) {
  windowGroup(k,entrance);
  consoleTable(k,localFace(6.07,-7.45,0),entrance);
  inkStudy(k,localFace(6.07,-7.719,0),entrance+2.097);
  attendant(k);
  consultation(k);
}
