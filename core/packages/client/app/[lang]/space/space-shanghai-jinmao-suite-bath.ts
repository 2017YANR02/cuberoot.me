import * as THREE from 'three';
import { both, oval, pi, type Studio } from './space-bund-regent-interiors-kit';
import { cloth, mould, overhead } from './space-shanghai-jinmao-suite-detail';
import type { Plan } from './space-shanghai-block';

function tap(k: Studio, x: number, y: number, z: number, size = 1) {
  const { m, disc, tube, rod } = k, a = size;
  k.place(x,y,z,0,()=>{
    disc(m.silver,0,.009,0,.039*a,.018);
    tube(m.silver,[[0,.009,0],[0,.147*a,.022*a],[0,.207*a,.113*a],
      [0,.178*a,.178*a]],.016*a,10);
    for(const s of both){
      disc(m.silver,s*.116*a,.028*a,0,.023*a,.056*a);
      disc(m.silver,s*.116*a,.059*a,0,.026*a,.01*a);
      rod(m.silver,[s*.116*a,.064*a,0],[s*.156*a,.067*a,.002*a],.011*a);
    }
  });
}

function toiletries(k: Studio, x: number, y: number, z: number) {
  const { m, disc } = k;
  mould(k,m.bronze,x,y+.011,z,.252,.022,.114);
  mould(k,m.satin,x,y+.025,z,.237,.009,.103);
  for(const [dx,h] of [[-.079,.116],[-.006,.131],[.071,.092]]) {
    const c=x+dx;
    disc(dx<0?m.silk:m.ochre,c,y+.03+h*.5,z,.025,h,.023,.94);
    disc(m.satin,c,y+.031+h*.58,z,.0251,.042,.0232);
    disc(m.gold,c,y+.033+h,z,.017,.023);
    mould(k,m.bronze,c,y+.039+h,z,.044,.008,.009);
  }
}

function vanity(k: Studio) {
  const { m, disc, turn, tube, box, place } = k;
  place(7.027,0,6.714,pi/2,()=>{
    // The mirror carries just the actual silvering plane. Its perimeter is
    // independent trim, so one planar pass covers both raised glass bowls.
    k.add(m.spa,new THREE.PlaneGeometry(2.361,1.809),0,1.464,.022);
    for (const s of both) {
      mould(k,m.walnut,s*1.219,1.384,.048,.083,2.217,.157);
      mould(k,m.gold,s*1.176,1.427,.081,.009,2.06,.022);
      mould(k,m.glow,s*1.157,1.716,.057,.021,1.122,.022);
    }
    mould(k,m.walnut,0,2.424,.16,2.501,.133,.337);
    for(const x of [-.884,-.292,.292,.884])overhead(k,x,2.357,.219,.033);
    mould(k,m.shell,0,.36,.312,2.326,.324,.518);
    mould(k,m.shell,0,.546,.319,2.364,.058,.566);
    mould(k,m.wenge,0,.182,.329,2.281,.027,.397);
    mould(k,m.glow,0,.158,.482,2.09,.014,.019);
    const slab: Plan=[[-1.12,.05],[1.12,.05],[1.12,.61],[-1.12,.61]];
    k.slab(m.glass,slab,.825,.015,both.map(s=>oval(.22,.195,24,s*.543,.367)));
    for(const s of both) {
      const x = s*.543;
      // An open bowl exhibits both the outside bell and the inside lip.
      turn(m.glass,x,.616,.367,[[.051,0],[.094,.037],[.179,.116],[.224,.19],
        [.236,.229],[.222,.229],[.209,.196],[.165,.126],[.087,.047],[.048,.013]],.882,22);
      k.ring(m.leaf,x,.846,.367,.231,.005,.205,false,24);
      disc(m.silver,x,.612,.367,.044,.086);
      disc(m.silver,x,.638,.367,.056,.009);
      disc(m.silver,x+s*.277,.711,.153,.024,.274);
      tap(k,x,.85,.104,.821);
      // Wall towel rod with a hanging folded hand towel and a stitched border.
      const tx=s*1.003;
      tube(m.silver,[[tx-.092,1.491,.032],[tx-.096,1.491,.119],
        [tx+.096,1.491,.119],[tx+.092,1.491,.032]],.009,6);
      box(m.duvet,tx,1.322,.125,.148,.369,.048,.022);
      mould(k,m.silk,tx,1.179,.151,.146,.019,.004);
      mould(k,m.silver,s*.32,.701,.114,.026,.254,.024);
    }
    toiletries(k,0,.851,.308);
    box(m.silver,1.002,.156,.641,.217,.317,.169,.024);
    mould(k,m.piano,1.002,.316,.638,.189,.014,.138);
  });
  box(m.silk,6.043,.011,6.812,.6,.02,1.673,.007);
  for(const x of [5.797,6.289]) mould(k,m.grey,x,.022,6.818,.007,.003,1.661);
}

function tub(k: Studio) {
  const { m, box, place, disc, tube } = k;
  place(5.918,0,8.831,pi,()=>{
    // A deep rectangular inset bath with a radiused inner return. Four
    // side panels leave the well genuinely hollow under the marble apron.
    const outer: Plan=[[-1.13,-.519],[1.13,-.519],[1.13,.528],[-1.13,.528]];
    const ring = (w: number,d: number): Plan=>Array.from({length:40},(_,i)=>{
      const a=i*pi/20;
      const power=(x: number)=>Math.sign(x)*Math.pow(Math.abs(x),.43);
      return [w*power(Math.cos(a)),d*power(Math.sin(a))];
    });
    const aperture = ring(.875,.364);
    k.slab(m.shell,outer,.571,.045,[aperture]);
    for (const s of both) {
      mould(k,m.shell,s*1.078,.312,0,.068,.521,1.004);
      box(m.shell,0,.323,s*.494,2.154,.492,.045);
      mould(k,m.bronze,0,.066,s*.457,2.134,.131,.045);
      mould(k,m.silver,0,.504,s*.516,2.156,.008,.006);
    }
    const inset = ring(.726,.285);
    const pieces: [Plan,number][]=[
      [aperture,.569],[ring(.875,.364),.618],[ring(.836,.329),.617],
      [ring(.799,.313),.564],[ring(.754,.297),.262],[inset,.203],
    ];
    for(let j=1;j<pieces.length;j++){
      const [a,ay]=pieces[j-1],[b,by]=pieces[j];
      k.strip(m.satin,40,(u,high)=>{
        const [x,z]=(high?b:a)[Math.round((1-u)*40)%40];
        return [x,high?by:ay,z];
      });
    }
    k.slab(m.satin,inset,.186,.017);

    disc(m.silver,-.511,.209,0,.051,.01);
    place(-.983,.616,-.013,-pi/2,()=>tap(k,0,0,0,1.021));
    disc(m.silver,-.957,.682,-.219,.034,.123,.023,1);
    k.rod(m.silver,[-.958,.743,-.218],[-.847,.842,-.211],.034);
    k.ball(m.silver,-.831,.847,-.207,.048,.024,.044,8,.004,.29);
    for(const s of both)tube(m.silver,[[-.173,.526,s*.316],[-.139,.526,s*.276],
      [.142,.526,s*.276],[.177,.526,s*.316]],.012,6);
    toiletries(k,.867,.617,-.424);
    // Drape from inside the rim, over the lip, and down the marble face.
    const edge=[[.215,.377],[.317,.604],[.369,.642],[.514,.645],[.546,.602],[.566,.158]];
    cloth(k,m.duvet,16,15,(u,v)=>{
      const t=v*4.999, i=Math.floor(t),a=edge[i],b=edge[i+1];
      return [.446+(u-.5)*.474,a[1]+(b[1]-a[1])*(t-i)+.007*Math.cos(10*u),
        a[0]+(b[0]-a[0])*(t-i)+.009*Math.cos(19*u)*v];
    });
    // The television and the small porcelain jar share a dark inset between
    // two panels as shown in Kiwi Collection's Grand Suite bath photograph.
    box(m.walnut,0,1.559,-.486,.738,1.874,.083);
    box(m.ruby,0,1.615,-.437,.641,1.588,.025);
    mould(k,m.glass,0,1.427,-.347,.609,.016,.189);
    mould(k,m.piano,0,1.105,-.391,.512,.372,.061);
    mould(k,m.smoke,0,1.116,-.353,.451,.27,.018);
    mould(k,m.silver,0,.944,-.339,.057,.009,.006);
    k.turn(m.satin,0,1.438,-.335,[[.044,0],[.066,.053],[.08,.17],[.076,.247],
      [.052,.29],[.061,.301],[.019,.328],[.01,.339]],1,18);
    for (const i of [0,1,2]) {
      const s = i-1;
      k.ball(m.inkWash,.037*s,1.572+s*.038,-.267-.009*s*s,.022,.052,.009,7,.03,-.55);
    }
    for (const s of both) {
      box(m.mirror,s*.74,1.549,-.507,.692,1.854,.017);
      mould(k,m.bronze,s*.39,1.552,-.499,.018,1.871,.03);
      mould(k,m.glow,s*1.087,1.566,-.484,.016,1.827,.019);
      overhead(k,s*.671,2.568,-.07,.044);
    }
    overhead(k,0,2.568,-.239,.037);
  });
}

function shower(k: Studio) {
  const {m,box,rod,tube,disc,place,pane}=k;
  // Back up the glass wall with a ledge and keep a 0.75 m opening at the
  // right. A hand spray and six side jets share the same riser.
  box(m.shell,4.094,.03,8.608,1.189,.058,1.533);
  mould(k,m.shell,4.095,.084,7.861,1.183,.052,.066);
  mould(k,m.silver,4.099,.062,9.209,.813,.009,.091);
  for (let j=0;j<13;j++)mould(k,m.smoke,3.764+j*.056,.068,9.209,.024,.004,.055);
  pane(3.742,1.211,7.861,.488,2.202);
  place(4.714,0,8.62,pi/2,()=>{
    pane(0,1.206,0,1.517,2.227);
    tube(m.silver,[[-.401,1.263,.001],[-.401,1.263,-.083],[.333,1.263,-.083],
      [.333,1.263,.001]],.014,6);
    box(m.silk,-.048,1.043,-.081,.381,.463,.047,.019);
    mould(k,m.grey,-.048,.874,-.108,.368,.024,.005);
  });
  rod(m.silver,[4.707,.067,7.861],[4.707,2.319,7.861],.027);
  mould(k,m.silver,4.096,2.313,7.861,1.237,.019,.029);
  mould(k,m.silver,4.712,2.313,8.617,.017,.028,1.528);
  mould(k,m.silver,3.539,1.354,8.611,.093,1.63,.37);
  mould(k,m.bronze,3.585,1.299,8.611,.012,1.482,.299);
  for (const s of both)for(const y of [.834,1.147,1.469]) {
    rod(m.silver,[3.576,y,8.611+s*.095],[3.613,y,8.611+s*.095],.064);
    rod(m.smoke,[3.61,y,8.611+s*.095],[3.619,y,8.611+s*.095],.038);
  }
  for (const y of [1.033,1.218]) {
    rod(m.silver,[3.582,y,8.606],[3.663,y,8.606],.072);
    rod(m.silver,[3.661,y,8.606],[3.661,y-.078,8.629],.014);
  }
  rod(m.silver,[3.599,2.136,8.611],[4.078,2.136,8.611],.027);
  disc(m.silver,4.051,2.111,8.611,.153,.036,.153,1,24);
  disc(m.smoke,4.051,2.089,8.611,.139,.011,.139,1,24);
  for (let j=0;j<12;j++){
    const t=j*pi/6;
    disc(m.silver,4.051+.107*Math.cos(t),2.081,8.611+.107*Math.sin(t),.008,.007);
  }
  tube(m.silver,[[3.596,.812,8.566],[3.622,.432,8.402],[3.813,.325,8.201],
    [3.746,.902,8.184],[3.673,1.518,8.175]],.009,18);
  rod(m.silver,[3.5,1.559,8.174],[3.662,1.559,8.174],.026);
  rod(m.silver,[3.657,1.532,8.174],[3.657,1.577,8.174],.041);
  rod(m.silver,[3.673,1.512,8.174],[3.624,1.724,8.174],.034);
  rod(m.silver,[3.623,1.731,8.174],[3.664,1.722,8.174],.081);
  overhead(k,4.156,2.568,8.842,.044);
}

function wc(k: Studio) {
  const { m, box, disc, turn } = k;
  box(m.shell,4.712,1.273,5.799,.072,2.547,1.486);
  mould(k,m.walnut,3.647,1.262,6.516,.361,2.524,.064);
  mould(k,m.walnut,4.667,1.262,6.516,.143,2.524,.064);
  mould(k,m.walnut,4.192,2.339,6.516,.854,.421,.064);
  // Partially retracted opaque glass door and a narrow stainless pull.
  mould(k,m.washed,3.862,1.053,6.477,.222,2.097,.024);
  mould(k,m.silver,3.938,1.04,6.508,.012,.181,.037);
  for(const y of [.584,1.719])mould(k,m.silver,3.862,y,6.491,.212,.008,.007);
  box(m.satin,4.106,.489,5.219,.429,.51,.196,.039);
  turn(m.satin,4.106,0,5.536,[[.114,0],[.114,.015],[.117,.167],[.159,.201],[.197,.314],[.195,.363],
    [.142,.364],[.126,.214],[.074,.172]],1.423,18);
  disc(m.satin,4.106,.401,5.531,.206,.037,.289);
  disc(m.silver,4.166,.754,5.212,.032,.012);
  mould(k,m.piano,4.663,1.067,5.735,.033,.207,.139);
  box(m.satin,4.634,1.067,5.744,.052,.22,.057,.024);
  overhead(k,4.133,2.568,5.68);
}

export function bathroom(k: Studio) {
  const { m,box }=k;
  // Full-height grey veining, flush stone inlays and a dropped ceiling.
  for(const x of [3.487,7.054]) {
    if(x<4) {
      box(m.shell,x,1.297,5.642,.029,2.594,1.18);
      box(m.shell,x,1.297,8.396,.029,2.594,1.874);
    } else box(m.shell,x,1.297,7.219,.041,2.594,4.334);
  }
  box(m.shell,5.273,1.303,9.378,3.551,2.606,.051);
  box(m.plaster,5.265,2.627,7.216,3.581,.118,4.342);
  for (const z of [5.253,6.132,7.011,7.89,8.769]) {
    for (const x of [3.711,4.62,5.529,6.438])mould(k,m.maple,x,.0015,z,.27,.003,.037);
  }
  for(const z of [5.434,6.78,7.829]) overhead(k,5.298,2.568,z,.046);
  vanity(k);
  tub(k);
  shower(k);
  wc(k);
}
