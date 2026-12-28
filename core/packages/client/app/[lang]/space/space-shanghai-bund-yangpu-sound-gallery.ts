import { both, gallery, south, type Lounge } from './space-shanghai-bund-yangpu-sound-kit';

export function services(k:Lounge) {
  const {m,bar,box,drum}=k;
  // Exposed trays, beams and cassettes. The roof stair opening interrupts
  // every northern tray; no beam or supply duct crosses that stair.
  for(const [ceiling,left,right] of [[3.331,-4.38,9.01],[7.55,-13.42,9.4]]) {
    const high=ceiling>4;
    const span=right-left,cx=(left+right)/2;
    for(let i=0;i<(high?14:9);i++) {
      const x=left+.6+1.567*i;
      const a=(high&&x> -6.8&&x<0)?-2.149:-4.056;
      const b=high?4.172:2.805;
      box(m.dark,x,ceiling-.109,(a+b)/2,.082,.201,b-a);
      for(const s of both)box(m.gun,x,ceiling-.109+s*.093,(a+b)/2,.151,.028,b-a+.003);
    }
    for(const z of high?[-1.801,.24,3.182]:[-2.129,1.671]){
      box(m.dark,cx,ceiling-.214,z,span,.067,.067);
      for(let i=1;i<span/1.9;i++){
        const x=left+i*1.9;
        drum(m.dark,x,ceiling-.302,z,.057,.157,.057,8);
        drum(i%3?m.warm:m.opal,x,ceiling-.381,z,.045,.009,.05,8);
      }
    }
    for(const z of high?[-1.912,-.298,2.863]:[-2.817,.971]) {
      bar(m.gun,[left,ceiling-.081,z],[right,ceiling-.081,z],.049,6);
    }
    const machines=high?[[-10.461,-.692],[1.234,.918],[7.018,.927]]:[[-2.11,-.06],[5.411,.263]];
    for(const [x,z] of machines){
      box(m.chalk,x,ceiling-.221,z,.816,.126,.836);
      box(m.dark,x,ceiling-.29,z,.563,.03,.549);
      for(const s of both) {
        box(m.gun,x+s*.334,ceiling-.294,z,.043,.013,.512);
        box(m.gun,x,ceiling-.294,z+s*.329,.51,.013,.054);
      }
      for(let i=0;i<8;i++)box(m.silver,x,ceiling-.313,z-.249+i*.071,.55,.018,.017);
      bar(m.chalk,[x+.194,ceiling-.14,z],[x+.194,ceiling-.14,high?-1.931:-2.824],.062,6);
    }
  }
  // Linear lights on the original concrete piers face the inside of the
  // gallery. The western one corresponds to the projecting bench.
  for(const x of [-9.038,-4.512,.022,4.58,9.084]){
    box(m.silver,x,5.654,2.693,.102,1.188,.071);
    box(m.warm,x,5.647,2.656,.054,1.076,.032);
  }
}

export function galleryRoom(k:Lounge) {
  const {m,box,bar,drum,pot,plate}=k;
  // The long maple box is hung from two rods and fixed to the column. Do
  // not enclose the southwest corner or paint a skyline onto either pane.
  box(m.ash,-10.332,gallery+.421,2.548,5.412,.305,.839);
  box(m.umber,-10.33,gallery+.58,2.548,5.438,.027,.857);
  for(const x of [-12.508,-10.317]){
    bar(m.silver,[x,gallery+.571,2.864],[x,7.544,2.864],.023,6);
    drum(m.dark,x,gallery+.596,2.864,.034,.013,.033,8);
  }
  for(const x of [-12.047,-11.254,-10.462,-9.676,-8.251]) {
    drum(m.tile,x,gallery+.621,2.392,.207,.059,.195,16);
    drum(m.chalk,x,gallery+.654,2.391,.19,.015,.191,16);
  }
  // Backless stools stand on three splayed feet in the social space.
  function stool(x:number,z:number) {
    const y=gallery+.423;
    for(let i=0;i<3;i++){
      const angle=i*Math.PI*2/3+x*.691;
      const c=Math.cos(angle),s=Math.sin(angle);
      bar(m.umber,[x+c*.197,gallery+.007,z+s*.197],[x+c*.116,y,z+s*.116],.031,6);
    }
    drum(m.ash,x,y,z,.214,.049,.207,12);
  }
  function chair(x:number,z:number,d:number){
    for(const s of both){
      const u=x+s*.185;
      bar(m.silver,[u,gallery+.014,z+.188],[u,gallery+.439,z+.165],.026,6);
      bar(m.silver,[u,gallery+.014,z-.188],[u,gallery+.439,z-.165],.026,6);
      bar(m.gun,[u,gallery+.418,z+d*.164],[u,gallery+.812,z+d*.199],.024,6);
    }
    box(m.ash,x,gallery+.446,z,.444,.052,.432);
    box(m.ash,x,gallery+.773,z+d*.193,.436,.183,.042);
  }
  const tableZ=1.718;
  for(const x of [2.291,6.856]){
    box(m.ash,x,gallery+.733,tableZ,2.977,.073,.817);
    for(const s of both){
      const xx=x+s*1.23;
      for(const d of both)bar(m.silver,[xx,gallery+.032,tableZ+d*.321],[xx,gallery+.719,tableZ+d*.255],.041);
      box(m.umber,xx,gallery+.081,tableZ,.074,.034,.669);
      for(let i=-1;i<=1;i++)chair(x+i*.917,tableZ+s*.791,s);
    }
    for(const [u,v] of [[-.688,.11],[.888,-.149]]){
      drum(m.chalk,x+u,gallery+.786,tableZ+v,.081,.026,.084);
      drum(m.chalk,x+u,gallery+.849,tableZ+v,.041,.105,.054,10);
      drum(m.umber,x+u,gallery+.904,tableZ+v,.049,.006,.049,10);
    }
    pot(x-.04,gallery+.77,tableZ,.104);
  }
  for(const x of [-5.497,-1.786]){
    drum(m.chalk,x,gallery+.052,.972,.278,.089,.248,16);
    drum(m.gun,x,gallery+.37,.972,.037,.621,.037,8);
    drum(m.tile,x,gallery+.719,.972,.459,.069,.459,24);
    for(const s of both)stool(x+s*.658,.829);
  }
  // Public meeting and exhibition space. A narrow hanging rail and a
  // restrained set of two-colour panels leave most of the riverfront clear.
  box(m.dark,5.127,7.319,-3.302,5.372,.074,.069);
  for(let i=0;i<3;i++) {
    const x=3.707+i*1.432;
    for(const s of both)bar(m.silver,[x+s*.315,6.676,-3.32],[x+s*.315,7.313,-3.32],.012,6);
    box(i===1?m.blue:m.sky,x,5.979,-3.326,1.289,1.46,.039);
    for(let j=0;j<7;j++){
      const h=.437+.461*Math.cos(j*3.03+i*.117)**2;
      plate(i===1?m.red:m.crimson,south,x-.483+j*.159,5.964,-3.297,.127,h,.023);
    }
    box(m.chalk,x-.302,6.573,-3.295,.393,.026,.009);
    box(m.chalk,x+.276,5.352,-3.295,.413,.026,.009);
  }
  // Low rear credenza, a stack of books and freestanding potted foliage.
  box(m.ash,5.131,4.105,-3.719,5.291,.617,.659);
  for(let i=0;i<7;i++){
    const x=2.894+i*.744;
    box(m.deck,x,4.106,-3.377,.729,.547,.021);
    box(m.dark,x,4.277,-3.363,.112,.019,.019);
  }
  for(let i=0;i<5;i++)box([m.blue,m.chalk,m.sky][i%3],4.218,4.427+i*.032,-3.629,.343,.033,.242);
  for(const [x,z] of [[-12.653,-3.361],[-12.693,-.98],[8.562,-3.496]])pot(x,gallery,z,.467);
}
