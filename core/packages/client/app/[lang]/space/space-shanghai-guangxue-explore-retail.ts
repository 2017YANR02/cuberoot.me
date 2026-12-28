import type { Font } from 'three/addons/loaders/FontLoader.js';
import { wordmark } from './space-shanghai-block';
import { facing, signs, type TeaRoom } from './space-shanghai-guangxue-explore-kit';
import { vessels, type Ware } from './space-shanghai-guangxue-explore-ware';

export function retail(room: TeaRoom, font: Font) {
  const ware = vessels(room);
  huqiuWindow(room,ware);
  displayWall(room,ware);
  service(room,ware);
  islands(room,ware);
  const { m, g, box, rect, shop: f, cushion } = room;
  // A built-in oxblood seat faces inward under the corner window.
  box(f,2.544,.277,-.768,3.515,.298,.618,m.clay);
  box(f,2.547,.439,-.771,3.509,.042,.651,m.wood);
  box(f,2.547,.658,-.472,3.511,.451,.082,m.wood);
  for (const s of signs) box(f,2.549+s*1.732,.652,-.774,.046,.454,.648,m.wood);
  for (let i=0; i<3; i++) {
    const x=1.416+i*1.137;
    cushion(f,x,.517,-.798,1.129,.114,.549,.031,m.tea);
    cushion(f,x,.695,-.602,1.122,.275,.144,.041,m.wood);
  }
  // Narrow built-in case on the Hong Kong Road side. The wordmark
  // sits inside, on the plaster surround visible through the third pane.
  const x=8.688;
  box(f,x,1.55,-.897,1.173,2.89,.116,m.clay);
  for (const s of signs) box(f,x+s*.454,1.526,-.686,.273,2.882,.389,m.clay);
  box(f,x,2.477,-.691,.683,1.014,.415,m.clay);
  box(f,x,.435,-.675,.682,.538,.433,m.clay);
  rect(f,x-.316,x+.316,.695,1.982,-.824,m.walnut);
  wordmark(g,f,font,'BASAO',[x,2.225,-.465],.493,.091,m.dark,
    {depth:.009,weight:0,curveSegments:2,spacing:.041});
  wordmark(g,f,font,'tea',[x,2.109,-.467],.217,.066,m.dark,
    {depth:.009,weight:0,curveSegments:2,slant:.091});
  for (let i=0; i<2; i++) {
    box(f,x,1.066+i*.419,-.658,.641,.015,.297,m.bronze);
    ware.bowl(f,x-.11,1.074+i*.419,-.65,1.146,i ? m.tin : m.celadon);
  }
  const back=facing(f,x,-.951,Math.PI);
  rect(back,-.331,.331,.754,2.027,.007,m.walnut);
  for (let i=0; i<3; i++) box(back,0,.752+.433*i,.058,.666,.012,.107,m.bronze);
}

function huqiuWindow({ m, huqiu: f, flank, box, post, lathe }: TeaRoom, ware: Ware) {
  // Three narrow bronze levels hang in two parts at the west window.
  const centre=(flank*.378+flank-.731)/2;
  for (const side of signs) {
    const u=centre+side*1.127;
    for (const end of signs) {
      for (const d of [-.366,-.579]) post(f,u+end*1.02,1.815,d,.009,2.293,m.dark,7);
    }
    for (let i=0; i<3; i++) {
      const y=.733+i*.46;
      box(f,u,y,-.475,2.14,.012,.265,m.bronze);
      if (!i) {
        for (let j=0; j<4; j++) ware.bowl(f,u-.687+j*.198,y+.006,-.477,1.311,j%2 ? m.celadon : m.ivory);
      } else if (i===1) {
        ware.pot(f,u+.592,y+.006,-.485,.932,side<0 ? m.dark : m.ivory);
        for (const s of signs) ware.bowl(f,u-.393+s*.115,y+.006,-.469,.763,side<0 ? m.ivory : m.celadon);
      } else {
        lathe(f,u+.601,y+.006,-.484,[[.039,0],[.058,.114],[.029,.205],[.015,.347],[.012,.349]],m.tin,12);
        ware.jar(f,u-.64,y+.006,-.477,.161,m.bronze);
        ware.bowl(f,u-.471,y+.006,-.478,.852,m.ivory);
      }
    }
  }
}

function displayWall({ m, shop: f, box, rect }: TeaRoom, ware: Ware) {
  // The large inset extends around the Huqiu end of the retail area.
  // A central group of dark recesses breaks the shallow bronze shelves.
  const z=-5.478;
  box(f,5.197,1.327,-5.907,8.681,2.457,.859,m.clay);
  box(f,5.14,.378,-5.246,8.513,.494,.487,m.clay);
  box(f,5.14,2.321,-5.271,8.559,.581,.434,m.clay);
  for (const [u,w] of [[1.022,.353],[5.557,.463],[8.312,.617],[9.375,.195]]) {
    box(f,u,1.323,-5.245,w,1.436,.495,m.clay);
  }
  rect(f,2.677,3.931,.61,2.077,z+.022,m.dark);
  for (let i=0; i<3; i++) {
    const y=.666+.449*i;
    const u=2.891+(i%2)*.607;
    box(f,u,y+.221,-5.389,.466,.427,.179,m.bronze);
    rect(f,u-.063,u+.091,y+.114,y+.305,-5.294,m.walnut);
    for (const [l,r] of [[1.207,5.333],[5.766,8.023]]) {
      box(f,(l+r)/2,y,-5.272,r-l,.016,.391,m.dark);
      box(f,(l+r)/2,y+.034,-5.451,r-l-.011,.012,.014,m.cove);
      const count=l<2 ? 10 : 5;
      for (let j=0; j<count; j++) {
        const px=l+(j+.5)*(r-l)/count;
        if (Math.abs(px-u)<.227) continue;
        if (j===1 && i===1) ware.bowl(f,px,y+.008,-5.181,.923,m.tin);
        else ware.jar(f,px,y+.008,-5.192,.164-(j%3)*.012);
      }
    }
  }
  for (const [u,w] of [[1.93,1.454],[3.293,1.237],[4.634,1.368],[6.314,1.039],[7.438,1.083],[8.941,.632]]) {
    rect(f,u-w/2,u+w/2,.267,.581,-4.996,m.warm);
    box(f,u,.574,-4.991,.166,.012,.02,m.bronze);
  }
  // One tall framed shadowbox and a blank inset alongside the service point.
  box(f,9.546,1.33,-5.526,.226,2.411,1.084,m.clay);
  box(f,8.941,1.329,-5.213,.991,2.401,.454,m.clay);
  box(f,8.927,1.463,-4.968,.762,1.294,.047,m.walnut);
  rect(f,8.581,9.274,.854,2.069,-4.941,m.dark);
  rect(f,8.604,9.251,.878,2.048,-4.936,m.steel);
  // The narrow recess at the return carries a flowering stem.
  const side=facing(f,8.389,-4.945,Math.PI/2);
  box(side,.147,1.323,-.046,.631,2.398,.125,m.clay);
  for (let i=0; i<3; i++) {
    box(side,.149,.718+i*.433,.152,.613,.016,.271,m.dark);
    if (i===2) ware.sprig(side,.156,1.592,.146,.844);
    else ware.bowl(side,.12,.726+i*.433,.162,.86,i ? m.tin : m.ivory);
  }
}

function service({ m, shop: f, box, rect }: TeaRoom, ware: Ware) {
  // Beyond the double doors is a small illuminated niche, with curtains
  // at either side and a freestanding fluted sales desk in front.
  const x=11.02;
  box(f,x,1.341,-6.209,2.729,2.481,.318,m.clay);
  for (const s of signs) {
    box(f,x+s*1.176,1.329,-5.764,.467,2.434,.906,m.clay);
    for (let i=0; i<9; i++) {
      box(f,x+s*(1.176+.027*Math.cos(i*2.464)),1.491,-5.309+i*.066,.071,1.924,.067,
        i%3 ? m.linen : m.joint);
    }
  }
  for (let i=0; i<4; i++) {
    const y=.898+i*.408;
    box(f,x,y,-5.842,1.915,.016,.401,m.dark);
    box(f,x,y+.029,-6.029,1.902,.019,.022,m.cove);
  }
  ware.bowl(f,x+.391,1.318,-5.737,1.11,m.walnut);
  ware.bowl(f,x+.613,1.318,-5.739,.879,m.wood);
  ware.jar(f,x-.523,1.725,-5.819,.121,m.ivory);
  box(f,x-.694,1.797,-5.826,.23,.162,.136,m.warm);
  box(f,x,.591,-4.717,1.35,.918,.688,m.walnut);
  for (let i=0; i<37; i++) {
    const u=x-.647+i*.0359;
    rect(f,u-.015,u+.015,.145,1.056,-4.369,m.wood);
  }
  box(f,x,1.06,-4.716,1.367,.032,.707,m.wood);
  ware.sprig(f,x-.411,1.076,-4.601,.776);
}

function islands({ m, g, shop: f, box, rect }: TeaRoom, ware: Ware) {
  // Smoked bronze plinth, timber top and tea accessories in the west.
  const west=facing(f,3.139,-2.744,Math.PI/2);
  box(west,0,.188,0,2.233,.114,1.387,m.walnut);
  box(west,0,.582,0,2.363,.72,1.446,m.wood);
  for (const s of signs) {
    const front=facing(west,0,s*.721,s===1 ? 0 : Math.PI);
    for (let i=0; i<4; i++) {
      const x=(i-1.5)*.59;
      rect(front,x-.291,x+.291,.237,.701,.006,m.dark);
      rect(front,x-.291,x+.291,.718,.915,.006,m.dark);
    }
  }
  box(west,0,.938,0,2.423,.062,1.533,m.oak);
  for (let i=0; i<6; i++) ware.bowl(west,-.768+i*.193,.969,.485,1.022,m.ivory);
  ware.pot(west,.591,.969,.281,1.118,m.tin);
  ware.sprig(west,-.311,.969,-.008,.962);
  for (let i=0; i<4; i++) ware.jar(west,.216+i*.175,.969,-.156,.143,i%2 ? m.ivory : m.bronze);
  ware.tray(west,-.677,.969,-.378,.619,.318,m.dark);
  ware.bowl(west,-.728,.991,-.349,1.161,m.celadon,true);
  ware.bowl(west,-.567,.991,-.349,.776,m.ivory);

  // The second, lower display has the opposite material arrangement.
  const east=facing(f,7.544,-2.469,0);
  box(east,0,.241,0,2.383,.221,1.073,m.wood);
  box(east,0,.599,0,2.941,.512,1.378,m.oak);
  for (const s of signs) {
    const side=facing(east,0,s*.689,s===1 ? 0 : Math.PI);
    const end=facing(east,s*1.471,0,-s*Math.PI/2);
    for (let i=0; i<53; i++) {
      const u=(i-26)*.0545;
      rect(side,u-.0019,u+.0019,.347,.847,.001,m.wood);
    }
    for (let i=0; i<25; i++) {
      const u=(i-12)*.0545;
      rect(end,u-.0019,u+.0019,.347,.846,.001,m.wood);
    }
  }
  box(east,0,.853,0,2.984,.024,1.405,m.dark);
  ware.tray(east,.653,.865,-.353,1.076,.34,m.wood);
  for (let i=0; i<4; i++) {
    const x=.286+i*.236;
    ware.bowl(east,x,.887,-.409,1.143,m.ivory,true);
    g.beam(east(x-.017,.917,-.407),east(x+.079,.982,-.429),.011,m.ivory,.008);
    ware.bowl(east,x,.887,-.281,.812,m.ivory);
    for (let j=-1; j<=1; j++)
      box(east,x+.015*j,.914,-.283+j*.004,.013,.014,.027,m.wood);
  }
  ware.setting(east,-.745,.865,.241);
  ware.setting(east,.182,.865,.224,m.wood);
}
