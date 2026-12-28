import { flight } from './space-shanghai-qiantan-taikoo-flight';
import { bookOpening } from './space-shanghai-qiantan-taikoo-books';
import {
  between, front, length, planPoint, ribbon, sides, wall, type Face, type Plan,
} from './space-shanghai-block';
import {
  apronRuns, closed, edge, expand, face, fillet, lantern, pitch, plot, point, rect, roof, shift, signs, stretch, xyz,
  type Site,
} from './space-shanghai-qiantan-taikoo-kit';

// Portals use a clear transom, fixed sidelights and a real open centre.
export function portal(k:Site,f:Face,w:number,h:number,level:number,leaf=2.4) {
  const {m,beam}=k;
  const post=(x:number)=>beam(f,x,level+h/2,0,.094,h,.176,m.bronze);
  for(const s of signs){
    post(s*w/2);post(s*leaf/2);
    const u=s*(w+leaf)/4;
    beam(f,u,level+h*.5,0,(w-leaf)/2-.08,h,.06,m.low);
    beam(f,u,level+.178,0,(w-leaf)/2-.05,.36,.148,m.bronze);
    beam(f,s*(leaf/2+.173),level+1.19,.11,.06,1.47,.08,m.teak);
  }
  beam(f,0,level+h+.09,0,w+.18,.21,.24,m.bronze);
  beam(f,0,level+h-.05,.105,w-.14,.051,.076,m.night);
}

// Glazed shop islands leave the cross passages, arrival spaces and void
// connected. The bands are measured in facade metres for the shop shader.
export function store(k:Site,points:Plan,low:number,top:number,tone:number,round=1.6) {
  const {m,band,beam}=k;
  const plan=fillet(points,round,3);
  const mat=[m.bay,m.shop,m.blue][tone%3];
  band(plan,low-.018,top,mat);
  band(plan,low,low+.29,m.bronze,.041);
  band(plan,top-.77,top-.16,k.wood?m.wood:m.ink,.053);
  band(plan,top-.82,top-.765,m.night,.066);
  sides(plan,(a,b,i,w)=>{
    if(w<3.6)return;
    const f=front(a,b);
    const n=Math.max(1,Math.round(w/3.34));
    for(let t=1;t<n;t++){
      const u=w*(t/n-.5);
      k.inlay(f,u,(low+top-.7)/2,.124,.064,top-low-.72,m.bronze);
    }
    if(w>8.5){
      const u=(i%2?.34:-.34)*w;
      beam(f,u,(low+top)/2,.077,w*.232,top-low-.03,.171,k.wood?m.teak:m.stone);
      k.inlay(f,u,top-.36,.193,w*.233,.114,m.bronze);
      if(tone!==0){
        const entry=shift(f,-u*.4,.076);
        for(const sign of signs){
          beam(entry,1.19*sign,low+1.72,.04,.117,3.44,.193,m.grey);
          beam(entry,.201*sign,low+1.31,.13,.049,1.44,.088,m.teak);
        }
        beam(entry,0,low+3.44,.054,2.46,.121,.168,m.grey);
      }
    }
  });
  return plan;
}

const atrium=face(604,548,.428);
const oblong=(a:number,b:number)=>fillet(rect(atrium,0,0,a,b),Math.min(b*.485,6.9),8);
const hall:Plan=[[513,472],[537,476],[560,444],[762,532],[703,646],[527,648],[470,604]];
const externalLower=point(504,552),externalUpper=point(516,531);
const uphill=stretch(externalLower,externalUpper);
const access=rect(uphill,0,0,length(externalLower,externalUpper),3.26);
const escalatorHalf=6.36;

// The stone arcade has a long glass clerestory. Keep the aperture open on
// both gallery floors and set narrow landings on opposing sides of the void.
function atriumFloors(k:Site) {
  const {m,g,plate,trim,beam,band}=k;
  const landing=(s:number,h:number)=>{
    const x=12.48*s;
    beam(atrium,x,h-.199,0,12.28,.427,6.43,m.stone);
    for(const side of signs){
      const a=planPoint(atrium,s*escalatorHalf,side*3.18);
      const b=planPoint(atrium,18.23*s,side*3.18);
      k.rail([a,b],h+.016,1.15,m.bronze);
    }
  };
  for(let j=1;j<=3;j++){
    const y=pitch[j],rim=expand(fillet(plot(hall),3.46,5),j===3?1.26:1.74);
    const aperture=oblong(36.22,12.86);
    plate(rim,y,.761,m.stone,j===3?[aperture,access,bookOpening]:[aperture]);
    band(rim,y-.664,y-.582,m.night,.032);
    band(rim,y-.389,y-.343,m.grey,.024);
    band(rim,y-.109,y+.059,m.pearl,.022);
    const oval=expand(aperture,.148);
    trim(oval,y-.65,.092,.208,m.night);
    trim(oval,y-.114,.202,.33,m.pearl);
    trim(expand(oval,1.25),y-.746,.074,1.14,m.ink);
    trim(expand(oval,2.57),y-.75,.063,.154,m.night);
    if(j<3){
      // No rails across the combs, side entries or escalator transfers.
      for(let i=0;i<aperture.length;i++){
        const a=aperture[i],b=aperture[(i+1)%aperture.length];
        const [x,z]=between(a,b,.5);
        const [o,p]=planPoint(atrium,0);
        const v=-(x-o)*Math.sin(.428)+(z-p)*Math.cos(.428);
        const u=(x-o)*Math.cos(.428)+(z-p)*Math.sin(.428);
        if(Math.abs(v)<3.41 && (j===1||u<0))continue;
        const piece=[a,b],N=Math.ceil(length(a,b)/.47);
        wall(g,piece,y+.034,y+1.105,m.glass,piece,false);
        k.stroke(piece,y+1.16,.074,.094,m.bronze);
        for(let t=0;t<N;t++){
          const q=between(a,b,(t+.5)/N);
          k.picket(xyz(q,y),xyz(q,y+1.15),.036,m.bronze);
        }
      }
      landing(j===1?1:-1,y);
      if(j===1)k.rail([planPoint(atrium,6.39,-.19),planPoint(atrium,6.39,.19)],y+.016);
    }
    if(j===3) {
      lantern(k,atrium,roof,18.87,7.14,3.66);
      const len=length(externalLower,externalUpper);
      k.rail([access[3],access[0],access[1]],roof);
      k.rail([access[3],access[2]],roof);
      flight(k,externalLower,externalUpper,pitch[2],roof,2.72);
      beam(uphill,len/2+.16,roof+.015,0,.339,.03,3.17,m.grey);
    }
  }
  flight(k,planPoint(atrium,-escalatorHalf,-1.43),planPoint(atrium,escalatorHalf,-1.43),0,pitch[1],2.02);
  flight(k,planPoint(atrium,escalatorHalf,1.43),planPoint(atrium,-escalatorHalf,1.43),pitch[1]+.014,pitch[2]+.014,2.02);
  // Open areas along unused sides of the landing are still protected.
  k.rail([planPoint(atrium,-6.39,-3.16),planPoint(atrium,-6.39,.19)],pitch[2]+.016);
  // Continuous pilasters fit within the shop lines away from the bridges.
  for(const side of signs)for(const u of [-29,-18,-7.5,7.5,18,29]){
    const q=planPoint(atrium,u,side*10.15);
    k.pillar(q,0,roof-.75,.386,m.stone);
    for(const y of pitch.slice(0,3)){
      k.pillar(q,y,.24,.438,m.bronze);
      k.pillar(q,y+4.83,.114,.43,m.night);
    }
  }
}

export function stoneArcade(k:Site) {
  const {m,plate,band,letters,tree}=k;
  const aisles:Plan[]=[
    [[486,599],[520,538],[541,543],[528,598],[501,613]],
    [[533,621],[563,559],[649,598],[628,642],[541,642]],
    [[649,638],[667,592],[710,610],[697,640],[652,642]],
    [[537,490],[565,451],[622,479],[602,520]],
    [[620,527],[638,488],[754,541],[736,582],[682,566]],
  ];
  atriumFloors(k);
  for(let j=0;j<3;j++){
    const y=pitch[j];
    aisles.forEach((p,i)=>store(k,plot(p),y,pitch[j+1]-.722,(j+i)%3));
    for(const side of signs){
      const a=planPoint(atrium,side*25,0);
      const ring=fillet(rect(atrium,side*25,0,1.91,4.52),.94,5);
      plate(ring,y+.41,.42,m.teak);
      band(ring,y+.21,y+.26,m.night,.024);
      if(j===0){
        tree(a,y+.4,3.15,side*.93);
        plate(expand(ring,-.22),y+.452,.068,m.bush);
      }
    }
    // The actual first-floor passage is open at the two ends of the atrium.
    if(j===0) {
      const f=face(593.5,465,-2.66);
      const fp=face(510,520,1.99);
      portal(k,fp,13.25,3.53,y,4.13);
      letters('STONE HOUSE',fp,4.226,8.9,.572,.085);
      k.beam(fp,0,4.483,0,13.65,1.661,.15,m.ink);
      k.beam(f,0,4.071,.21,11.8,1.53,.48,m.ink);
      letters('TAIKOO LI',f,4.071,8.27,.785,.48);
    }
  }
  // Continuous soffit reveals away from the atrium. The escalator lands
  // outside the upper shops, so it does not pass through the clerestory.
  const rim=expand(fillet(plot(hall),3.46,5),1.26);
  for(const outside of apronRuns(k,rim,roof))for(let i=1;i<outside.length;i++){
    const a=outside[i-1],b=outside[i],q=between(a,b,.5);
    if(q[1]<point(0,525)[1])continue;
    if(q[0]>point(703,0)[0])continue;
    k.rail([a,b],roof);
  }
  // Trim the street-facing edge at both gallery levels without a glass
  // screen across the two bridge thresholds to the central park.
  for(const y of [pitch[1],pitch[2]]) {
    const line=closed(expand(rim,.44));
    const plinth=edge(line,y+.071),top=edge(line,y+.13);
    ribbon(k.g,plinth,top,m.bronze);
  }
}
