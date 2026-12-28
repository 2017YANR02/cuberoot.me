import { both, type Studio } from './space-bund-regent-interiors-kit';
import { surface, trim, type Finish } from './space-shanghai-swfc-deck-kit';
import { gate, grade, hatch, mid, mouth, pitch, start, underside, upper } from './space-shanghai-swfc-transfer-plan';
import { sheets } from './space-shanghai-swfc-transfer-sheets';

// A continuous enclosed incline. Its soffit is visible above 94F and its
// roof emerges through the service deck below the open 97F bridge.
export function tunnel(k:Studio) {
  const {m}=k;
  const x0=mouth.min, x1=mouth.max, wall=mouth.half;
  const c=Math.atan(pitch);
  const track=(mat:Finish,a:number,b:number,y:number,z:number,t:number,w:number)=>{
    const x=(a+b)/2;
    trim(k,mat,x,grade(x)+y,z,(b-a)/Math.cos(c),t,w,0,-c);
  };
  const tip=start-(upper-mid)/pitch;
  track(m.smoke,tip,start,-.476,0,.119,3.603);
  track(m.washed,tip,start,-.538,0,.025,3.637);
  trim(k,m.smoke,(tip+x0)/2,upper-.321,0,tip-x0,.394,3.597);
  trim(k,m.washed,(tip+x0)/2,upper-.532,0,tip-x0,.034,3.641);
  trim(k,m.smoke,(gate+start)/2,mid-.266,0,gate-start,.512,3.591);
  track(m.smoke,x1,gate,2.831,0,.171,hatch.half*2);
  track(m.satin,x1,gate,2.735,0,.027,3.338);
  const sides=sheets(k,m.washed), skins=sheets(k,m.plaster);
  for(const s of both) {
    for (let i=0;i<18;i++) {
      const a=x1+(gate-x1)*i/18, b=x1+(gate-x1)*(i+1)/18;
      const z=wall*s;
      // The inside skin faces the lane. The outer metal can be seen
      // above the service roof and through the existing 97F side glazing.
      skins.quad([a,grade(a)-.133,z],[b,grade(b)-.133,z],
        [b,grade(b)+2.752,z],[a,grade(a)+2.752,z],s>0);
      const v=hatch.half*s;
      sides.quad([a,grade(a)-.552,v],[b,grade(b)-.552,v],
        [b,grade(b)+2.893,v],[a,grade(a)+2.893,v],s<0);
      trim(k,m.silver,a,grade(a)+1.362,s*(wall-.019),.018,2.72,.035);
      if (i%3===1)
        trim(k,m.washed,a,grade(a)+2.708,s*.828,.061,.041,1.621,0,-c);
    }
    track(m.silver,x1,gate,2.051,s*1.598,.178,.09);
    track(m.glow,x1,gate,2.033,s*1.545,.113,.018);
    track(m.washed,x1,gate,2.685,s*1.548,.114,.215);
    track(m.glow,x1,gate,2.681,s*1.428,.036,.046);
    track(m.ink,x1,gate,.38,s*1.606,.104,.051);
    track(m.glow,x1,gate,.397,s*1.575,.028,.027);
    track(m.silver,tip,start,.044,s*1.61,.114,.053);
    // The inclined cladding turns into the near-vertical slot at 97F.
    const z=s*wall;
    skins.quad([tip,upper-.28,z],[x1,grade(x1)-.253,z],
      [x1,upper,z],[tip,upper,z],s>0);
    skins.quad([x0,upper-.49,z],[tip,upper-.49,z],[tip,upper,z],[x0,upper,z],s>0);
    const u=s*hatch.half;
    sides.quad([tip,upper-.543,u],[x1,grade(x1)-.544,u],
      [x1,underside,u],[tip,underside,u],s<0);
    trim(k,m.silver,(x0+x1)/2,upper-.022,s*wall,x1-x0,.106,.074);
    trim(k,m.glow,(x0+x1)/2,upper-.082,s*(wall-.031),x1-x0-.019,.023,.025);
  }
  skins.flush();
  sides.flush();
  // Close the two ends of the service-roof aperture against the incline.
  trim(k,m.washed,hatch.min+.051,10.61,0,.102,.491,3.648);
  trim(k,m.washed,hatch.max-.047,10.396,0,.094,.462,3.648);
  trim(k,m.washed,x1,underside-.111,0,.147,.326,hatch.half*2);
  trim(k,m.silver,x0+.017,upper-.264,0,.034,.512,3.221);
  // The visible ceiling below is bounded by the soffit. Do not let a
  // flat partition cross the incline or appear through its glazed guards.
  const top=mid+3.124, west=14.11, east=20.45;
  surface(k,m.plaster,west,east,-8.28,-1.815,top,false,.925);
  surface(k,m.plaster,west,east,1.815,8.28,top,false,.925);
  const join=start-(top+.557-mid)/pitch;
  surface(k,m.plaster,west,join,-1.815,1.815,top,false,.873);
  surface(k,m.smoke,east,gate,-8.28,-2.035,top,false,.914);
  surface(k,m.smoke,gate,31.98,-8.28,-5.2,top,false,.926);
  trim(k,m.washed,east+.044,(top+3.059)/2,5.028,.087,top-3.059,6.517);
  trim(k,m.washed,east+.044,(mid-.183+3.059)/2,-5.157,.087,mid-.183-3.059,6.248);
  trim(k,m.washed,east+.044,4.321,0,.088,2.553,4.083);
  for(const s of both) {
    // Follow the actual diagonal over the first flight. A horizontal
    // valance here would clip the last two 94F treads at head height.
    const cheek=sheets(k,m.washed), z=s*1.85;
    cheek.quad([join,top+.045,z],[east,top+.045,z],
      [east,grade(east)-.542,z],[join,top+.009,z],s>0);
    cheek.flush();
    trim(k,m.silver,17.277,top-.055,s*2.005,6.277,.11,.266);
    trim(k,m.glow,17.277,top-.121,s*2.009,6.229,.024,.087);
    for(const x of [15.15,17.279,19.387]) {
      trim(k,m.ink,x,top-.034,6.881*s,.345,.064,.176);
      for (const q of both) k.disc(m.glow,x+q*.081,top-.077,s*6.881,.054,.024,.054,1,10);
    }
  }
  for(const x of [21.42,24.67,27.92,31.17])
    trim(k,m.glow,x,top-.042,-6.723,1.81,.063,.058);
}
