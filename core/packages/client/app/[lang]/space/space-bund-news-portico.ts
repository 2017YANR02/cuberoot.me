import { ribbon, type Face, type Plan } from './space-shanghai-block';
import { both, arc, doric, shift, span, uplight, type NewsKit } from './space-bund-news-kit';
import { reliefPanels } from './space-bund-news-carvings';
import labels from './space-shanghai-inscriptions.json';

// A single, shallow stone band at each turn of the Greek key. The rectangular
// meander is drawn on the tablet before placing the number strip over it.
function meander(k:NewsKit, f:Face) {
  const key:Plan=[[0,0],[.91,0],[.91,.812],[.178,.812],[.178,.244],[.648,.244],[.648,.584],[.412,.584]];
  function run(x:number,y:number,dx:number,dy:number,n:number) {
    const pitch=Math.hypot(dx,dy)/n;
    const c=dx/(n*pitch),s=dy/(n*pitch);
    for(const j of span(n)) {
      for(let i=1;i<key.length;i++){
        const [u,v]=key[i-1], [a,b]=key[i];
        const w=pitch*Math.abs(a-u)+.012, h=pitch*Math.abs(b-v)+.012;
        const x0=j+(u+a)/2, y0=(v+b)/2;
        k.flat(f,x+pitch*(x0*c-y0*s),y+pitch*(x0*s+y0*c),-.138+i*.00061,
          c?w:h,c?h:w,k.m.sandstone);
      }
    }
  }
  run(-.832,3.253,1.664,0,10);
  run(.952,3.379,0,2.345,14);
  run(.832,5.854,-1.664,0,10);
  run(-.952,5.725,0,-2.345,14);
  for(const dir of both) for(const y of [3.329,5.785])
    k.oval(f,dir*.898,y,-.142,.062,.065,.011,k.m.sandstone,0,6,3);
}

function door(k:NewsKit, f:Face, left:boolean) {
  const {box,flat,type,cut,m,oval,rod,shape}=k;
  // The signed south portal is open for the walk. Keep the photograph's
  // closed north portal, the four stone steps and both bronze fanlights.
  cut(f,0,1.497,.009,2.112,3.047,1.519,m.sandstone);
  for(const i of span(4)){
    const y=(i+1)*.143;
    box(f,0,y-.10,.016-i*.272,2.121,.202,.314,m.sandstone);
    box(f,0,y-.022,.024-i*.272,2.127,.044,.311,m.trim);
  }
  box(f,0,.479,-1.052,2.116,.183,.503,m.sandstone);
  const frame=shift(f,0,-1.331);
  if(left) box(frame,0,2.786,0,2.141,.477,.094,m.recess);
  else box(frame,0,1.782,0,2.141,2.485,.094,m.recess);
  box(frame,0,2.613,.051,2.025,.067,.079,m.gold);
  box(frame,0,2.689,.031,2.061,.063,.066,m.copper);
  for(const sign of both){
    const x=sign*.484;
    const pin=sign*.956, turn=sign*78*Math.PI/180, c=Math.cos(turn), s=Math.sin(turn);
    const gate:Face=left ? (u,y,d=0)=>frame(pin+(u-pin)*c-d*s,y,(u-pin)*s+d*c) : frame;
    box(gate,x,1.569,.017,.944,1.942,.036,m.metal);
    flat(gate,x,1.693,.023,.693,1.409,m.recess);
    for(const d of both){
      box(gate,x+d*.382,1.621,.057,.079,1.722,.056,m.gold);
      box(gate,x+d*.382,1.621,.062,.039,1.364,.022,m.copper);
      for(const end of both) {
        box(gate,x+d*.276,1.617+end*.585,.081,.035,.316,.059,m.copper);
        box(gate,x+d*.204,1.617+end*.703,.082,.156,.025,.043,m.copper);
        box(gate,x+d*.144,1.617+end*.667,.084,.021,.091,.037,m.copper);
      }
      for(const y of [.833,2.447]) oval(gate,x+d*.382,y,.071,.043,.046,.019,m.gold,0,6,3);
      for(const u of [.193,.294]) flat(gate,x+d*u,1.636,.041,.018,1.322,m.copper);
      rod(gate,[x+d*.119,2.129,.062],[x+d*.119,1.878,.062],.032,m.gold);
      rod(gate,[x+d*.144,2.137,.061],[x+d*.15,1.904,.067],.019,m.gold);
      for(const y of [1.017,2.245]){
        box(gate,x+d*.248,y,.054,.151,.027,.028,m.iron);
        box(gate,x+d*.176,y,.056,.023,.155,.029,m.iron);
      }
    }
    for(const y of [.719,.945,2.321,2.375]) box(gate,x,y,.064,.811,.024,.04,m.copper);
    const swag:Plan=span(9).map(i=>[(i-4)*.032+x,1.921+i*(i-8)*.009+.167]);
    shape(gate,swag.concat(swag.slice().reverse().map(([a,b])=>[a,b-.041])),.04,.096,m.gold);
    oval(gate,x,2.104,.063,.066,.071,.041,m.gold);
    box(gate,x,1.683,.081,.033,.522,.044,m.gold);
    oval(gate,x,1.405,.075,.044,.076,.043,m.gold);
    shape(gate,[[x-.053,1.359],[x+.053,1.359],[x,1.207]],.026,.085,m.gold);
    const fan=arc(x,2.726,.389,.142,13);
    shape(frame,fan.concat(arc(x,2.725,.352,.113,13).reverse()),.027,.039,m.copper);
    for(const d of both) {
      const u=x+d*.219;
      const arc1=arc(u,2.796,.119,.125,9),arc2=arc(u,2.796,.093,.099,9);
      const leaf=arc1.concat(arc2.reverse());
      shape(frame,leaf,.032,.054,m.copper);
      oval(frame,u,2.773,.054,.046,.046,.027,m.gold,0,6,3);
    }
  }
  oval(frame,0,2.687,.049,.095,.062,.034,m.gold);
  box(f,0,4.499,-.152,2.108,2.978,.251,m.marble);
  box(f,0,3.026,-.091,2.128,.061,.293,m.trim);
  box(f,0,5.857,-.084,.721,.233,.146,m.trim);
  type(f,'17',0,3.149,-.146,.161,.131,m.metal,.013);
  meander(k,f);
  if(left) {
    for(const x of [-.408,.408]) {
      const a=shift(f,x,-.125);
      for(const s of both) {
        shape(a,[[s*.189,4.608],[s*.129,4.608],[-s*.016,5.046],[s*.021,5.046]],.039,-.001,m.metal);
        box(a,s*.152,4.614,.009,.137,.026,.048,m.metal);
      }
      box(a,0,4.779,.01,.162,.041,.048,m.metal);
    }
    box(f,0,4.828,-.11,.059,.43,.052,m.metal);
    for(const h of [4.617,5.028]) box(f,0,h,-.105,.151,.026,.053,m.metal);
    type(f,labels.bundAiaBuildingCarving,0,4.082,-.133,1.378,.318,m.metal,.037);
  }
  // The northern tablet is blank. The old tenant name and logo were removed.
  box(f,0,6.012,.064,2.131,.09,.318,m.trim);
  box(f,0,6.212,.086,2.124,.317,.366,m.block);
  box(f,0,6.403,.06,2.165,.101,.43,m.trim);
  const r=1.053,y=7.085;
  const arch=arc(0,y,r,r,24);
  shape(f,[[-r,6.386],...arch,[r,6.386]],.035,-.222,m.glazing[left?0:2]);
  ribbon(k.g,arch.map(([u,v])=>f(u,v,.032)),arch.map(([u,v])=>f(u,v,-.24)),m.cove);
  box(f,0,7.236,-.136,.035,1.748,.159,m.metal);
  box(f,0,7.53,-.125,1.923,.082,.143,m.metal);
  for(const s of both) box(f,s*.997,6.813,-.068,.093,.795,.211,m.cove);
  for(const side of both) box(f,side*.426,7.196,-.017,.148,1.616,.244,m.sandstone);
  // Alternate recessed joints and raised radial stones all the way around
  // the spring. The returns run horizontally into the corner courses.
  for(const side of both) for(let i=0;i<4;i++) {
    const segment=(j:number,dr:number):[number,number]=>{
      const a=(.441*Math.PI)*j/4;
      return [side*(r+dr)*Math.cos(a),y+(r+dr)*Math.sin(a)];
    };
    const body=[segment(i,0),segment(i,.914),segment(i+1,.914),segment(i+1,0)];
    const lifted=[segment(i+.078,.011),segment(i+.079,.888),segment(i+.881,.888),segment(i+.883,.011)];
    shape(f,body,.411,.102,m.sandstone);
    shape(f,lifted,.077,.199,m.block);
  }
  shape(f,[[-.22,8.085],[-.409,9.086],[.409,9.086],[.22,8.085]],.378,.221,m.sandstone);
  for(const side of both) {
    k.rod(f,[side*.17,8.197,.224],[side*.279,8.932,.332],.066,m.trim,.102);
    oval(f,side*.091,8.29,.225,.075,.226,.079,m.trim,.336*side,7,4);
  }
  box(f,0,8.98,.413,.739,.173,.707,m.trim);
  for(const d of both) {
    oval(f,d*.155,8.815,.298,.135,.257,.139,m.sandstone,.153*d,9,4);
    rod(f,[d*.039,8.274,.302],[d*.083,8.881,.421],.034,m.trim,.043);
  }
}

function rustication(k:NewsKit,f:Face,side:number) {
  const {m,box,shape}=k;
  const w=.5*(k.half-4.012)-1.05;
  const x=side*(1.05+w/2);
  box(f,x,.158,.042,w,.842,.622,m.sandstone);
  box(f,x,4.926,-.106,w,8.995,.472,m.sandstone);
  // Rounded, rock-faced granite with a narrower continuous dressed channel.
  for(let i=0;i<17;i++){
    const low=.569+i*.5;
    const pad=i<13?0:Math.max(0,(i-13)*.022);
    const cy=low+.248;
    box(f,x+side*pad*.5,cy,.052,w-pad,.498,.412,m.sandstone);
    const y=cy+.016;
    const half=(w-pad)/2;
    const column=(u:number,v:number,d:number)=>f(x+side*pad*.5+u,y+v,d);
    const octagon=(a:number,b:number):Plan=>[[-a+.051,-b],[a-.063,-b],[a,-b+.061],[a,b-.071],
      [a-.074,b],[-a+.074,b],[-a,b-.079],[-a,-b+.063]];
    const layer=(ring:Plan,d:number)=>[...ring,ring[0]].map(([u,v])=>column(u,v,d));
    const variation=.009*Math.sin(i*2.187+side);
    const base=octagon(half-.008,.196+variation);
    const bevel=octagon(half-.033,.172+variation);
    const top=octagon(half-.054,.137+variation);
    const inner=layer(base,.048), shoulder=layer(base,.117), eased=layer(bevel,.164);
    const front=layer(top,.187);
    ribbon(k.g,shoulder,inner,m.block);
    ribbon(k.g,eased,shoulder,m.block);
    ribbon(k.g,front,eased,m.block);
    shape(f,top.map(([u,v])=>[u+x+side*pad*.5,y+v]),0,.187,m.block);
  }
  box(f,x,9.23,.07,w,.345,.573,m.block);
  const post=shift(f,x);
  box(post,0,2.548,.246,.12,.115,.263,m.iron);
  k.rod(post,[0,2.497,.166],[-side*.154,2.412,.292],.099,m.sandstone,.091);
  box(post,-side*.154,2.417,.318,.074,.071,.036,m.metal);
}

function balcony(k:NewsKit,f:Face) {
  const {box,m,shape,rod}=k;
  box(f,0,9.495,.351,4.74,.392,.806,m.sandstone);
  box(f,0,9.713,.372,4.756,.109,.742,m.trim);
  box(f,0,9.453,.809,3.057,.419,1.134,m.sandstone);
  box(f,0,9.694,.853,3.186,.093,1.186,m.trim);
  box(f,0,9.779,.882,3.237,.094,1.19,m.edge);
  box(f,0,9.934,.658,2.706,.245,.437,m.sandstone);
  box(f,0,10.353,.376,2.648,.634,.567,m.cove);
  box(f,0,10.335,.643,.617,.526,.305,m.sandstone);
  box(f,0,10.329,.686,.496,.417,.089,m.trim);
  for(const sign of both) {
    box(f,sign*1.167,10.356,.671,.36,.66,.974,m.sandstone);
    box(f,sign*1.185,9.093,.602,.231,.408,.747,m.trim);
    box(f,sign*1.185,8.961,.493,.198,.225,.563,m.sandstone);
    const x=.655*sign;
    rod(f,[x-.229,10.084,.607],[x+.229,10.583,.607],.088,m.trim,.115);
    rod(f,[x+.229,10.084,.609],[x-.229,10.583,.609],.087,m.trim,.106);
    const edge=arc(x,10.317,.287,.282,11);
    const inner=arc(x,10.318,.232,.227,11);
    for(const d of both){
      const p:Plan=edge.concat(inner.slice().reverse()).map(([u,v])=>[u,10.33+d*(v-10.31)]);
      shape(f,p,.101,.629,m.trim);
    }
    uplight(k,f,sign*1.853,9.762,.39,.251);
  }
  box(f,0,10.635,.744,2.737,.116,1.046,m.trim);
  box(f,0,10.729,.778,2.817,.074,1.067,m.edge);
}

function bowedParapet(k:NewsKit) {
  const {g,east,box,m}=k;
  const ledge=(y:number,h:number,w:number,front:number,mat:typeof m.trim)=>{
    const step=span(21).map(i=>i/10-1);
    const ring=(v:number,out:number)=>step.map(j=>east(w*j*.5,v,out-.39*(w*j/8.16)**2));
    const lo=ring(y,front),hi=ring(y+h,front);
    ribbon(g,hi,lo,mat);
    ribbon(g,ring(y+h,-.442),hi,mat);
    const lower=ring(y,-.442), upper=ring(y+h,-.442);
    ribbon(g,lo,lower,m.cove);
    const last=hi.length-1;
    ribbon(g,[lower[0],upper[0]],[lo[0],hi[0]],mat);
    ribbon(g,[lo[last],hi[last]],[lower[last],upper[last]],mat);
  };
  box(east,0,8.777,-.214,8.071,1.408,.824,m.wall);
  box(east,0,8.333,.124,8.162,.31,1.124,m.sandstone);
  box(east,0,8.523,.186,8.21,.103,1.214,m.trim);
  box(east,0,8.648,.125,8.194,.156,1.184,m.sandstone);
  ledge(9.314,.288,8.173,.811,m.sandstone);
  ledge(9.602,.08,8.146,.887,m.trim);
  ledge(9.682,.049,8.192,.927,m.edge);
  ledge(9.731,.817,8.16,.765,m.wall);
  ledge(10.548,.449,4.98,.762,m.wall);
  for(const sign of both) for(const x of [1.596,1.982]){
    box(east,x*sign,9.271,.69,.204,.152,.961,m.trim);
    box(east,x*sign,8.779,.022,.163,.501,.257,m.sandstone);
  }
}

export function newsPortico(k:NewsKit) {
  const {m,east,box,flat,cut,profile,oval}=k;
  const axis=1.842;
  // Pierce the existing backing only at the south door and centre bay.
  const extent=k.half-.295, entry=-(4.012+k.half)/2, pane=2.369/2;
  const back=(a:number,b:number,lo=-.2215,hi=8.8035)=>
    box(east,(a+b)/2,(lo+hi)/2,-1.59,b-a,hi-lo,.325,m.recess);
  back(-extent,entry-1.056);
  back(entry-1.056,entry+1.056,-.2215,.54);
  back(entry-1.056,entry+1.056,2.5475);
  back(entry+1.056,-pane);
  back(-pane,pane,-.2215,1.42);
  back(-pane,pane,4.642);
  back(pane,extent);
  box(east,0,.361,.161,8.113,1.153,.882,m.wall);
  box(east,0,.963,.203,8.152,.098,.924,m.sandstone);
  box(east,0,1.526,.189,8.106,.094,.862,m.trim);
  for(const sign of both){
    const x=sign*axis;
    doric(k,east,x,-.263,1.771,8.212,.522,24);
    box(east,x,1.397,.282,1.122,.756,1.115,m.sandstone);
    box(east,x,1.284,.312,.541,.453,.077,m.iron);
    box(east,x,1.288,.333,.502,.399,.037,m.trim);
    if(sign===1) {
      for(const y of [1.163,1.21]) flat(east,x,y,.336,.362,.012,m.cove);
      oval(east,x,1.367,.339,.047,.055,.011,m.red);
      box(east,x+.414,1.299,.317,.212,.456,.055,m.copper);
      box(east,x+.414,1.302,.333,.184,.406,.041,m.edge);
      flat(east,x+.413,1.157,.336,.172,.074,m.copper);
    } else {
      for(const y of [1.152,1.189,1.236,1.263,1.315,1.357,1.422])
        flat(east,x,y,.336,y>1.409?.33:.411,y>1.409?.022:.009,m.cove);
    }
    box(east,sign*3.813,4.326,.087,.392,7.641,.931,m.trim);
    box(east,sign*3.775,1.458,.211,.428,.476,.921,m.sandstone);
    box(east,sign*3.763,7.98,.209,.419,.224,.989,m.sandstone);
    const portal=shift(east,sign*(4.012+k.half)/2);
    for(const side of both) rustication(k,portal,side);
    door(k,portal,sign<0);
    if(sign>0) {
      for(const side of both) {
        // Surviving bronze brackets beside the blank northern plaque.
        const u=side*1.741;
        box(portal,u,2.186,.316,.693,.036,.27,m.iron);
        k.rod(portal,[u,2.166,.239],[u+.062,2.355,.428],.043,m.copper);
        box(portal,u+.057,2.367,.467,.194,.126,.171,m.copper);
        box(portal,u+.057,2.361,.481,.147,.084,.026,m.edge);
      }
    }
    box(portal,0,8.701,-.254,3.497,1.361,.624,m.sandstone);
    balcony(k,portal);
    uplight(k,east,x,1.771,.17,.152);
  }
  const balusters=[...span(9).map(j=>(j-4)*.28),...both.flatMap(side=>[2.613,2.897,3.193,3.486].map(x=>side*x))];
  for(const x of balusters){
    profile(east,x,.039,[[.077,.988],[.078,1.112],[.057,1.146],[.089,1.199],[.052,1.392],
      [.074,1.427],[.072,1.502]],m.trim,6);
  }
  for (const sign of [-1,0,1]) {
    const x=sign*2.881, w=sign===0?2.369:.908, n=sign===0?3:1;
    const f=shift(east,x);
    if(sign) box(f,0,4.763,-1.254,w+.971,6.912,.22,m.sandstone);
    else {
      for(const side of both) box(f,side*(w/2+.24275),4.763,-1.254,.4855,6.912,.22,m.sandstone);
      box(f,0,1.3635,-1.254,w,.113,.22,m.sandstone);
      box(f,0,6.4305,-1.254,w,3.577,.22,m.sandstone);
    }
    cut(f,0,3.031,-.949,w,3.222,.225,m.sandstone);
    if(sign) flat(f,0,3.062,-1.168,w,3.247,m.curtain);
    for(const dir of both) {
      box(f,dir*(w/2+.067),3.027,-.922,.139,3.371,.347,m.trim);
      box(f,dir*(w/2-.035),3.027,-1.001,.088,3.306,.268,m.metal);
    }
    box(f,0,4.676,-.921,w+.293,.108,.346,m.trim);
    box(f,0,3.21,-1.019,w,.453,.177,m.iron);
    for(const y of [3.087,3.319]) box(f,0,y,-.991,w,.033,.094,m.copper);
    for(const j of span(n-1)){
      box(f,(j-.5)*w*.581,3.01,-1.015,.059,3.275,.189,m.metal);
    }
    if(!sign) oval(f,0,3.214,-.969,.122,.136,.042,m.copper);
    cut(f,0,7.252,-.923,w,1.613,.256,m.sandstone);
    flat(f,0,7.244,-1.132,w,1.631,m.glazing[sign===0?3:2]);
    box(f,0,7.555,-1.03,w,.117,.177,m.metal);
    for(const j of span(n+1)) box(f,(j/n-.5)*w,7.232,-1.001,.08,1.626,.161,m.metal);
    box(f,0,6.38,-.869,w+.485,.138,.403,m.trim);
  }
  reliefPanels(k);
  bowedParapet(k);
}
