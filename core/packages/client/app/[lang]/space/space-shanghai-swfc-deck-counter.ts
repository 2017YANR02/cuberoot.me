import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { trim } from './space-shanghai-swfc-deck-kit';

// The owner shows the lit curved cabinet in front of the bottle rack.
// Contents and equipment are representative, with no guessed branding.
function pastryCase(k: Studio) {
  const {m}=k;
  const shape=(u:number): [number,number] => {
    const a=pi/2*Math.min(1,u*12/9);
    return [.847+.444*Math.sin(a),2.25-.461*(1-Math.cos(a))-Math.max(0,u-.75)*1.13];
  };
  trim(k,m.piano,0,.276,1.866,1.759,.517,.789);
  trim(k,m.smoke,0,.511,1.875,1.775,.073,.763);
  k.pane(0,.69,2.25,1.693,.317);
  const positions: number[]=[],uv:number[]=[],indices:number[]=[];
  for(let i=0;i<=12;i++) {
    const [y,z]=shape(i/12);
    positions.push(-.846,y,z,.846,y,z);
    uv.push(0,i/12,1,i/12);
    if(i)indices.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1);
  }
  const pane=new THREE.BufferGeometry();
  pane.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  pane.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  pane.setIndex(indices);
  pane.computeVertexNormals();
  k.add(m.glass,pane);
  for (const x of [-.853,0,.853]) {
    trim(k,m.silver,x,.697,2.252,.024,.331,.031);
    trim(k,m.smoke,x,.92,1.494,.028,.751,.031);
    let [y0,z0]=shape(0);
    for (let i=1;i<=12;i++) {
      const [y,z]=shape(i/12);
      k.rod(m.silver,[x,y0,z0],[x,y,z],.025,.027,false);
      y0=y;z0=z;
    }
  }
  for(const s of both) {
    const side=new THREE.Shape();
    side.moveTo(.54,-1.514);
    side.lineTo(.54,-2.25);
    for(let i=0;i<=12;i++) {
      const [y,z]=shape(i/12);
      side.lineTo(y,-z);
    }
    side.closePath();
    k.add(m.glass,new THREE.ShapeGeometry(side).rotateZ(pi/2).rotateY(-pi/2),s*.852,0,0);
  }
  trim(k,m.glow,0,1.255,1.701,1.686,.018,.031);
  trim(k,m.silver,0,1.282,1.67,1.73,.041,.314);
  for(let j=0;j<3;j++) {
    const y=.57+j*.229;
    trim(k,m.silver,0,y,1.822,1.724,.023,.589);
    trim(k,m.glow,0,y+.003,2.109,1.701,.011,.022);
    for (let i=-2;i<=2;i++) {
      const x=i*.311;
      trim(k,m.satin,x,y+.025,1.884,.261,.021,.294);
      if(j===1) {
        trim(k,m.walnut,x,y+.074,1.896,.122,.078,.142);
        trim(k,m.satin,x,y+.119,1.896,.123,.012,.143);
        k.ball(m.petal,x,y+.141,1.891,.021,.021,.022,6);
      } else {
        k.disc(j===2?m.gold:m.walnut,x,y+.062,1.892,.079,.05,.079,.95,10);
        k.disc(m.satin,x,y+.105,1.891,.064,.037,.064,.72,10);
        k.ball(j===2?m.petal:m.walnut,x+.005,y+.131,1.891,.021,.017,.019,6);
      }
      const cardY=y+.064;
      trim(k,m.smoke,x,cardY,2.036,.107,.052,.009,-.32);
      trim(k,m.washed,x,cardY+.004,2.041,.099,.041,.005,-.32);
    }
  }
}

function bar(k:Studio) {
  const {m}=k;
  trim(k,m.smoke,0,1.453,.071,6.303,2.875,.135);
  trim(k,m.piano,0,2.88,1.18,6.513,.177,2.448);
  for(let i=-3;i<=3;i++) {
    const x=i*.893;
    for(const z of [.441,1.841]) {
      k.disc(m.silver,x,2.79,z,.073,.019,.073,1,8);
      k.disc(m.wick,x,2.775,z,.057,.013,.057,1,8);
    }
    trim(k,m.ink,x,1.448,.146,.016,2.862,.021);
  }
  trim(k,m.piano,0,.467,.414,6.294,.899,.541);
  trim(k,m.smoke,0,.932,.419,6.314,.064,.552);
  for(let j=0;j<2;j++) {
    const x0=-1.757,y=1.154+j*.394;
    trim(k,m.silver,x0,y,.298,2.517,.031,.258);
    trim(k,m.glow,x0,y-.019,.297,2.388,.012,.106);
    for(let i=0;i<13;i++) {
      const x=x0+(i-6)*.176,s=.952+.132*Math.sin(i*2.236+j);
      k.turn(i%3===0?m.tea:m.walnut,x,y+.015,.314,
        [[.046,.001],[.046,.181*s],[.037,.209*s],[.018,.225*s],[.018,.291*s]],1,7);
      k.disc(m.gold,x,y+.015+.287*s,.314,.021,.035,.021,1,7);
      k.disc(i%4===0?m.cabernet:m.washed,x,y+.112,.314,.047,.08,.047,1,7);
    }
  }
  // Espresso machine and stacked porcelain cups.
  trim(k,m.piano,1.072,1.01,.421,1.078,.091,.505);
  trim(k,m.silver,1.072,1.184,.304,1.023,.392,.213);
  trim(k,m.silver,1.072,1.376,.426,1.051,.166,.502);
  for(const s of both) {
    const x=1.072+s*.214;
    k.disc(m.smoke,x,1.271,.549,.072,.051,.072,.966,8);
    k.rod(m.piano,[x,1.259,.566],[x+.074*s,1.244,.794],.029);
    for(let n=0;n<3;n++) k.disc(m.glow,x+(n-1)*.064,1.378,.68,.016,.016,.016,1,6);
  }
  for(let i=0;i<6;i++)
    k.disc(m.satin,.741+.131*i,1.5,.485,.048,.081,.048,.742,8);
  trim(k,m.piano,-1.172,.517,1.846,3.411,1,.721);
  trim(k,m.smoke,-1.171,1.056,1.846,3.444,.079,.809);
  trim(k,m.piano,2.708,.516,1.846,.829,.999,.727);
  trim(k,m.smoke,2.707,1.05,1.846,.854,.071,.796);
  for (let i=0;i<24;i++)trim(k,m.smoke,-2.814+.14*i,.523,2.21,.021,.918,.014);
  for(let i=0;i<7;++i)
    trim(k,m.smoke,-1.172,.104+.134*i,2.216,3.347,.009,.014);
  trim(k,m.glow,-1.172,.966,2.214,3.343,.021,.026);
  trim(k,m.silver,2.738,1.162,1.814,.518,.138,.372);
  trim(k,m.ink,2.738,1.359,1.884,.421,.264,.042,-.278);
  trim(k,m.smoke,2.738,1.361,1.916,.369,.217,.021,-.278);
  k.place(1.412,0,0,0,()=>pastryCase(k));
}

export function serve(k:Studio) {
  k.place(-13.289,0,8.528,-pi/2,()=>bar(k));
}
