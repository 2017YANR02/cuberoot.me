import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { whiteBloom } from './space-shanghai-swfc-lobby-art';
import { bounce, carpet, trim } from './space-shanghai-swfc-lobby-kit';

function teaCup(k: Studio, x: number, z: number, heading: number) {
  const { m, place, turn, disc, add } = k;
  place(x,0,z,heading,() => {
    disc(m.satin,0,.009,0,.063,.018,.063,1.24,20);
    turn(m.gold,0,0,0,[[.042,.075],[.042,.079],[.037,.079]],1,20);
    turn(m.satin,0,.018,0,[[.023,0],[.03,.007],[.04,.036],[.042,.058],[.037,.058],[.035,.037]],1,20);
    disc(m.walnut,0,.069,0,.037,.003,.037,1,12);
    add(m.satin,new THREE.TorusGeometry(.019,.0045,4,10).scale(1.076,1,1),.05,.056,0);
  });
}

function pot(k: Studio) {
  const { m, turn, tube, ball, disc, add } = k;
  const t = m.satin;
  turn(t,0,0,0,[[.049,0],[.069,.015],[.083,.053],[.079,.089],[.065,.118],[.05,.136]],1,16);
  disc(m.gold,0,.137,0,.052,.005,.052,1,14);
  turn(t,0,.139,0,[[.05,0],[.044,.009],[.015,.02]],1,14);
  ball(m.bronze,0,.165,0,.014,.015,.014,8);
  tube(t,[[-.07,.044,0],[-.113,.059,0],[-.116,.117,0],[-.067,.113,0]],.009,10);
  add(t,new THREE.CylinderGeometry(.011,.028,.122,9).rotateZ(-.762),.104,.098,0);
  add(m.bronze,new THREE.CircleGeometry(.0077,9).rotateX(-pi/2).rotateZ(-.762),.1467,.143,0);
}

function tart(k: Studio, x: number, y: number, z: number, r: number, icing: THREE.Material) {
  const { m, disc, ball } = k;
  disc(m.ochre,x,y+.012,z,r,.024,r,1.1,10);
  disc(icing,x,y+.031,z,r,.015,r,1,10);
  ball(m.petal,x+.003,y+.048,z,r*.339,r*.361,r*.34,5);
}

export function teaService(k: Studio, index: number, full: boolean) {
  const { m, turn, disc, place, rod } = k;
  place(0,.707,0,(index-3.6)*.11,() => {
    // Dark lidded tea caddies and a silver votive at each window table.
    turn(m.walnut,-.094,0,-.186,[[.032,0],[.056,.024],[.064,.092],[.052,.133],[.052,.143],[.01,.154]],1,11);
    disc(m.gold,-.094,.13,-.186,.055,.005,.055,1,10);
    turn(m.silver,.046,0,-.143,[[.026,0],[.041,.029],[.036,.061],[.031,.062]],1,10);
    disc(m.glow,.046,.054,-.143,.032,.012,.032,1,10);
    if (full) {
      place(.103,0,.035,.31,()=>pot(k));
      teaCup(k,-.216,-.007,-2.559);
      teaCup(k,.201,.181,.192);
      disc(m.satin,-.068,.011,.187,.127,.022,.079,1.053,24);
      trim(k,m.linen,-.217,.003,.169,.103,.006,.213,0);
      trim(k,m.gold,-.181,.008,.167,.003,.003,.197);
      for (const s of both) tart(k,-.066+s*.054,.022,.187,.04,s<0 ? m.satin : m.wenge);
      for (const s of both) rod(m.silver,[-.238+s*.011,.013,.088],[-.211+s*.011,.013,.247],.005,.007,false);
    } else if (index%2) {
      teaCup(k,-.145,.079,pi);
      trim(k,m.walnut,.132,.008,.094,.159,.016,.2);
      trim(k,m.linen,.132,.021,.094,.144,.009,.179);
      trim(k,m.bronze,.201,.028,.094,.011,.009,.168);
    } else {
      trim(k,m.wenge,0,.012,.1,.269,.024,.207);
      trim(k,m.ochre,.001,.027,.115,.252,.005,.006);
    }
  });
}

function cakeStand(k: Studio, x: number, r: number, berries: boolean) {
  const { m, place, turn, disc, ball } = k;
  place(x,0,0,0,() => {
    turn(m.silver,0,0,0,[[.096,0],[.093,.012],[.024,.035],[.016,.113],[.075,.131]],1,15);
    disc(m.satin,0,.143,0,r,.024,r,1.022,20);
    const size=r-.039;
    disc(m.ochre,0,.193,0,size,.076,size,1,22);
    disc(berries?m.petal:m.walnut,0,.238,0,size+.003,.022,size+.003,1,22);
    for(let i=0;i<10;i++) {
      const t=i*pi/5;
      ball(berries ? m.petal : m.satin,size*.79*Math.sin(t),.259,size*.79*Math.cos(t),.021,.019,.02,5);
    }
    turn(m.glass,0,.153,0,[[r-.012,0],[r-.011,.134],[r-.027,.173],[r-.061,.198],[.02,.208]],1,22);
    disc(m.silver,0,.359,0,.028,.013,.028,1,12);
    k.ring(m.silver,0,.159,0,r-.011,.004,r-.011,false,22);
    k.ring(m.silver,0,.289,0,r-.011,.002,r-.011,false,22);
    ball(m.silver,0,.38,0,.022,.026,.022,9);
  });
}

// View from the lifts: two low lacquer stools tucked under the open
// console, white flowers, menus on a tray and cakes under glass domes.
export function hostTable(k: Studio) {
  const { m, place, turn, rod, disc } = k;
  place(0,carpet,4.716,0,() => {
    for (const s of both) {
      for (const t of both) trim(k,m.piano,s*1.245,.49,t*.291,.038,.98,.038);
      trim(k,m.piano,0,.905,.29*s,2.515,.033,.033);
      trim(k,m.wenge,s*1.241,.161,0,.042,.032,.599);
      trim(k,m.bronze,s*.347,.224,0,.434,.448,.398);
      trim(k,m.piano,s*.347,.405,0,.451,.122,.428);
      trim(k,m.wenge,s*.347,.241,.203,.365,.187,.011);
    }
    trim(k,m.piano,0,.958,0,2.647,.062,.742);
    trim(k,m.bronze,0,.972,.372,2.631,.006,.006);
    place(0,.989,0,0,() => {
      // The guest approaches along +Z and looks across the menu case.
      trim(k,m.walnut,0,.037,0,.614,.074,.376);
      trim(k,m.wenge,0,.163,-.197,.609,.286,.026,-.257);
      for (const s of both) {
        trim(k,m.satin,s*.147,.151,.015,.242,.176,.014,-.48);
        for (let i=0;i<4;i++) {
          const dy=.019-i*.018;
          trim(k,i===0?m.bronze:m.grey,s*.147,.151+dy*.887,.025-dy*.462,
            [.071,.123,.097,.112][i],i===0?.005:.002,.004,-.48);
        }
      }
      cakeStand(k,.571,.196,true);
      cakeStand(k,.998,.156,false);
      for (let i=0;i<4;i++) {
        place(-1.027,i*.048,0,.068*(i%3),() => {
          trim(k,m.linen,0,.024,0,.369,.046,.254);
          trim(k,i===1?m.ochre:m.wenge,0,.045,0,.384,.007,.269);
          trim(k,m.walnut,0,.02,.13,.381,.04,.01);
        });
      }
      turn(m.satin,-.558,0,-.011,[[.055,0],[.096,.06],[.123,.169],[.099,.241],[.08,.251]],1,16);
      for (let j=0;j<17;j++) {
        const t=2.39996*j, radius=.155*Math.sqrt((j+.2)/17);
        const x=-.558+radius*Math.sin(t), y=.42-.058*(j/17)+.021*Math.sin(t), z=radius*Math.cos(t);
        rod(m.leaf,[-.558,.151,0],[x,y,z],.005,.005,false);
        whiteBloom(k,x,y,z,.068,t);
      }
      disc(m.wenge,1.182,.016,.18,.081,.032,.065,1,11);
    });
  });
  bounce(k,0,2.19,5.143,.594);
}

// Narrow tea stations on the inner edge of the aisle. They stand clear
// of the 87F arrival stair and leave a continuous passage to the bays.
export function pantry(k: Studio) {
  const { m, place, disc, turn, rod, add } = k;
  for (const s of both) {
    place(5.548*s,carpet,4.901,pi,() => {
      trim(k,m.wenge,0,.054,0,1.174,.108,.467);
      trim(k,m.piano,0,.49,0,1.233,.818,.512);
      trim(k,m.bronze,0,.912,0,1.271,.028,.549);
      trim(k,m.wenge,0,.944,0,1.273,.043,.554);
      for (const t of both) {
        trim(k,m.wenge,.298*t,.476,.262,.561,.737,.027);
        trim(k,m.bronze,.076*t,.66,.282,.025,.14,.014);
      }
      place(0,.966,0,0,()=>{
        for(let i=0;i<3;i++) {
          const x=-.459+.152*i;
          const h=.234+.046*(i%2);
          turn(i===0?m.silver:m.satin,x,0,-.041,[[.061,0],[.065,.009],[.058,h*.764],[.029,h*.842],
            [.029,h*.931],[.054,h*.941],[.055,h],[.012,h]],1,12);
          disc(m.bronze,x,h+.006,-.041,.017,.023,.017,1,10);
        }
        trim(k,m.bronze,.267,.009,0,.475,.018,.3);
        trim(k,m.ochre,.267,.019,0,.453,.005,.283);
        for(const t of both) {
          place(.27+t*.113,.021,0,t*.133,()=>{
            if(s===1) {
              for(let i=0;i<4;i++) {
                trim(k,i%2?m.linen:m.silk,0,.009+i*.017,0,.176,.016,.233,-.001);
              }
            } else teaCup(k,0,0,t>0?0:pi);
          });
        }
      });
    });
    // Reading light at the quiet end of each curved settee. The folded
    // silk shade is open above and below its metal frame.
    place(10.128*s,carpet,4.737,0,()=>{
      disc(m.wenge,0,.028,0,.196,.056,.196,1,16);
      disc(m.bronze,0,.313,0,.031,.551,.031,1,10);
      disc(m.piano,0,.587,0,.339,.044,.339,1,24);
      disc(m.bronze,0,.616,0,.108,.02,.108,1,18);
      turn(m.silver,0,.621,0,[[.042,0],[.077,.076],[.071,.134],[.047,.173],[.017,.258],[.012,.416]],1,16);
      rod(m.bronze,[0,.791,0],[0,1.239,0],.02);
      const shade = new THREE.CylinderGeometry(.168,.203,.314,40,1,true);
      const vertices=shade.attributes.position;
      for(let i=0;i<vertices.count;i++) {
        const r=(i%41)%2===0?.965:1.031;
        vertices.setXYZ(i,vertices.getX(i)*r,vertices.getY(i),vertices.getZ(i)*r);
      }
      shade.computeVertexNormals();
      add(m.glow,shade,0,1.085,0);
      for (const [h,r] of [[.928,.202],[1.242,.17]]) k.ring(m.bronze,0,h,0,r,.0045,r,false,18);
      disc(m.gold,0,1.256,0,.018,.04,.018,1,10);
      for (let i=0;i<3;i++) {
        const t=i*2*pi/3;
        rod(m.bronze,[0,1.233,0],[.168*Math.cos(t),1.242,.168*Math.sin(t)],.006,.006,false);
      }
    });
  }
}
