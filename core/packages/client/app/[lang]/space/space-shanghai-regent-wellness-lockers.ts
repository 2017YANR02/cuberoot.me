import * as THREE from 'three';
import { amenities } from './space-bund-regent-interiors-amenities';
import { both, pi } from './space-bund-regent-interiors-kit';
import { lobby, type Wellness } from './space-shanghai-regent-wellness-kit';

function shower(k: Wellness,open: boolean) {
  const {m,board,disc,pane,rod,tube,place,box} = k;
  board(m.ruby,0,1.357,-.718,1.977,2.692,.07);
  board(m.shell,0,.036,0,1.933,.057,1.438);
  for(const s of both) {
    board(m.ruby,.98*s,1.354,0,.071,2.687,1.482);
    board(m.bronze,.978*s,1.307,.727,.042,2.572,.063);
  }
  board(m.walnut,0,2.662,0,1.96,.123,1.45);
  board(m.gold,0,2.603,.705,1.969,.049,.074);
  board(m.glow,0,2.57,-.589,1.777,.021,.037);
  board(m.silver,0,.068,-.519,1.506,.012,.116);
  for(let j=0;j<17;j++)board(m.smoke,(j-8)*.083,.075,-.519,.009,.007,.072);
  pane(.485,1.321,.739,.908,2.469);
  if(open) {
    place(-.872,1.313,.267,-pi/2,()=>pane(0,0,0,.892,2.468));
    rod(m.bronze,[-.797,1.029,-.094],[-.797,1.472,-.094],.023);
    for(const y of [1.076,1.438])board(m.bronze,-.845,y,-.094,.101,.026,.026);
  } else {
    pane(-.479,1.321,.739,.921,2.469);
    rod(m.bronze,[-.153,1.046,.819],[-.153,1.488,.819],.023);
    for(const y of [1.078,1.454])board(m.bronze,-.153,y,.775,.028,.023,.099);
  }
  disc(m.silver,0,2.511,-.173,.022,.184);
  disc(m.silver,0,2.393,-.173,.188,.061,.188,.857,18);
  disc(m.smoke,0,2.356,-.173,.173,.014,.173,1,18);
  for(let j=0;j<18;j++) {
    const a=j*pi/9;
    disc(m.silver,.132*Math.cos(a),2.345,-.173+.132*Math.sin(a),.005,.012,.005,1,5);
  }
  box(m.silver,.226,1.103,-.608,.494,.134,.112,.021);
  for(let j=0;j<3;j++) k.add(m.smoke,new THREE.CylinderGeometry(.03,.03,.026,9).rotateX(pi/2),.079+j*.131,1.103,-.541);
  tube(m.silver,[[.406,1.09,-.567],[.48,.647,-.47],[.61,.485,-.369],[.717,.918,-.456],[.681,1.58,-.536]],.013,23);
  rod(m.silver,[.681,1.565,-.535],[.619,1.832,-.511],.029);
  board(m.silver,.66,1.64,-.613,.041,.042,.154);
  k.add(m.silver,new THREE.CylinderGeometry(.089,.089,.026,12).rotateX(pi/2+.345),.619,1.857,-.511);
  board(m.shell,-.578,1.031,-.571,.503,.034,.18);
  for(let i=0;i<3;i++){
    const u=-.721+i*.137;
    amenities(k).pump(u,1.048,-.56,.259,i===2?m.wet:m.shale);
  }
}
function vanity(k: Wellness) {
  const {m,board,box,disc,rod,tube} = k;
  board(m.walnut,0,.373,0,2.51,.658,.478);
  board(m.maple,0,.557,.253,2.47,.266,.044);
  board(m.ruby,0,.766,0,2.584,.127,.572);
  board(m.ruby,0,1.025,-.224,2.596,.388,.092);
  board(m.walnut,0,1.674,-.29,2.622,1.961,.119);
  for(const side of both) {
    const x=side*.647;
    board(m.mirror,x,1.858,-.192,1.185,1.483,.056);
    board(m.glow,x,2.603,-.139,1.241,.027,.062);
    for(const hand of both)board(m.gold,x+.588*hand,1.806,-.16,.019,1.562,.03);
    // A turned elliptical rim encloses a recessed bowl, with a separate drain.
    k.turn(m.shell,x,.826,.026,[[.243,.013],[.301,.042],[.334,.137],[.326,.158],
      [.305,.158],[.297,.121],[.239,.061],[.067,.026],[.022,.024]],.633,22);
    disc(m.silver,x,.853,.027,.032,.011);
    disc(m.silver,x,.934,-.169,.021,.194);
    tube(m.silver,[[x,1.004,-.169],[x,1.133,-.146],[x,1.141,-.064],[x,1.086,-.024]],.016,10);
    rod(m.silver,[x+.072,.842,-.154],[x+.072,.92,-.154],.027);
    box(m.silk,x-.438,.874,.103,.146,.091,.302,.027);
    amenities(k).pump(x+.411,.833,-.034,.197,m.wet);
    for(const s of both) {
      board(m.gold,x+s*.534,.473,.286,.019,.576,.021);
      board(m.walnut,x+s*.269,.474,.281,.49,.464,.054);
    }
    rod(m.bronze,[x-.376,.61,.349],[x+.376,.61,.349],.023);
    for(const n of both)rod(m.bronze,[x+.348*n,.61,.29],[x+.348*n,.61,.351],.024);
  }
  board(m.bronze,0,1.788,-.121,.074,1.572,.061);
  disc(m.glow,0,1.851,-.067,.046,.848);
}
function wardrobe(k: Wellness) {
  const {m,board,box,rod,disc,ball} = k;
  for(let j=0;j<5;j++) {
    const x=(j-2)*.594,z=0;
    board(m.walnut,x,1.432,z,.587,2.477,.567);
    board(m.bronze,x,.241,z+.286,.591,.108,.049);
    board(m.gold,x,2.671,z+.17,.588,.022,.237);
    if(j!==2) {
      board(m.maple,x,1.471,z+.305,.56,2.329,.057);
      board(m.walnut,x,1.462,z+.339,.504,2.271,.014);
      board(m.smoke,x+.192,1.273,z+.364,.086,.156,.046);
      board(m.gold,x+.192,1.316,z+.389,.055,.021,.018);
      rod(m.bronze,[x+.131,.99,z+.401],[x+.131,1.226,z+.401],.024);
      for(const h of [1.014,1.194])board(m.bronze,x+.131,h,z+.37,.018,.018,.077);
    } else {
      // Towel rolls and slippers on the lower display ledge.
      board(m.shale,x,1.465,z+.302,.542,2.286,.039);
      board(m.walnut,x-.252,1.471,z+.516,.047,2.309,.478);
      board(m.bronze,x-.216,1.158,z+.613,.023,.234,.041);
      for(const h of [.377,.693,2.159])board(m.maple,x,h,z+.477,.546,.038,.307);
      for(const s of both) {
        const u=x+s*.122;
        amenities(k).towelRoll(u,.804,z+.471,.092,.276);
        ball(m.silk,u,.443,z+.495,.062,.023,.134,8);
        box(m.silk,u,.474,z+.448,.109,.048,.105,.016);
      }
      rod(m.gold,[x-.235,2.034,z+.514],[x+.239,2.034,z+.514],.019);
      for(let j=0;j<2;j++) {
        const v=z+.452+j*.073;
        k.tube(m.walnut,[[x-.198,1.811,v],[x,1.914,v],[x+.199,1.811,v],[x-.198,1.811,v]],.012,10);
        rod(m.bronze,[x,1.909,v],[x,2.031,v],.011);
      }
      disc(m.glow,x,2.135,z+.456,.056,.021);
    }
  }
}
export function lockers(k: Wellness) {
  const {m,board,place,box,rod}=k;
  board(m.tile,2.758,lobby+.006,-10.093,4.126,.012,4.762);
  place(.983,0,-9.367,-pi/2,()=>wardrobe(k));
  place(4.484,lobby+.016,-9.348,pi/2,()=>vanity(k));
  place(1.727,lobby+.014,-11.704,0,()=>shower(k,true));
  place(3.768,lobby+.014,-11.704,0,()=>shower(k,false));
  // An open louvred partition shields the bench from the mosaic entrance.
  place(2.798,0,-9.115,pi/2,()=>{
    for(let j=0;j<15;j++)place((j-7)*.097,0,-.332,.609,()=>board(m.maple,0,1.479,0,.037,2.559,.148));
    for(const y of [.235,2.744])board(m.walnut,0,y,-.332,1.546,.078,.174);
    for(const s of both) {
      board(m.bronze,s*.714,1.472,-.33,.021,2.454,.198);
      for(const t of both)rod(m.bronze,[s*.635,.196,t*.194],[s*.586,.571,t*.194],.036);
    }
    box(m.piano,0,.594,0,1.508,.156,.564,.063);
    for(let j=0;j<7;j++)board(m.shale,(j-3)*.203,.673,0,.009,.009,.467);
    box(m.silk,.489,.728,-.04,.427,.106,.303,.028);
  });
  // A shallow slotted drain runs across the shower thresholds.
  board(m.silver,2.754,.199,-10.842,3.792,.014,.098);
  for(let i=0;i<37;i++)board(m.shale,2.754+(i-18)*.099,.208,-10.842,.057,.007,.031);
  for(const side of both) {
    const x=2.748+1.021*side;
    board(m.glow,x,2.984,-12.292,1.979,.027,.041);
    board(m.bronze,x,3.014,-12.322,1.983,.019,.182);
  }
}
