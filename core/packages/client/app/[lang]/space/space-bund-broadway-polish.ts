// Local metres are also used in the reception hall. Views across the
// polished runner reflect the pendant positions on the ceiling plane.
export const polishedFinishes = /* glsl */ `
  vec3 eye=normalize(bmEye);
  float fres=pow(1.-clamp(abs(dot(eye,bmN)),0.,1.),3.);
  bool indoors=bmY<5.14 && bmP.z<15.644 && bmP.z>-5.6 && bmLocal.x<11.4;
  vec2 inBay=vec2(bmP.x,mod(bmP.z+4.615,5.01)-2.505);
  float centreLight=bmPool(length(inBay),1.978);
  float sideLight=bmPool(length(vec2(abs(bmP.x)-7.34,bmP.z-5.465)),2.479);
  float bounced=.64+.551*centreLight+.378*sideLight+.185*exp(-.34*abs(bmP.x));
  float postU=abs(abs(bmP.x)-3.166)-.538;
  float postV=min(abs(bmP.z-3.742),min(abs(bmP.z-9.579),abs(bmP.z+1.905)))-.46;
  float nearestPost=length(max(vec2(postU,postV),vec2(0.)));
  if (bmRole<3.5) {
    vec2 p=bmP.xz;
    vec2 tile=vec2(p.x-p.y,p.x+p.y)*.853;
    float dark=mod(floor(tile.x)+floor(tile.y),2.);
    float grain=bmNoise(7.3*p)+.35*bmNoise(32.*p)+.17*bmNoise(p*65.);
    float vein=bmNoise(p*2.65+grain*.29);
    float cloud=.589+grain*.372+.182*vein;
    cloud-=.12*(1.-smoothstep(.003,.036,abs(vein-.47)));
    vec3 checkers=mix(vec3(.995,.914,.863),vec3(.055,.039,.034),dark);
    vec2 edge=vec2(abs(p.x)-2.44,max(p.y-9.612,-p.y-3.95));
    if (max(edge.x,edge.y)<0.) {
      // Book-matched marble, long wavy seams meeting at a mitred joint.
      vec2 block=p/1.214;
      vec2 st=abs(fract(block)-.5);
      float u=st.x+st.y+.017*grain+.046*vein;
      float cut=.087+.058*bmNoise(vec2(47.*u,.493*p.y));
      cut+=.044*bmNoise(vec2(132.*u,1.+st.y*2.))+.017*bmNoise(9.*st);
      checkers=vec3(.802,.604,.495)*cut;
      checkers*=1.-.34*bmLine(block.y,.008,fwidth(p.y)/1.214);
    } else if (min(abs(abs(p.x)-2.59),abs(p.y-9.731))<.14 && p.y<9.87 && abs(p.x)<2.73) {
      checkers=vec3(.104,.058,.042);
      if(abs(abs(p.x)-2.59)<.087 && fract(p.y*1.253)<.67) checkers=vec3(.69,.403,.193);
    } else if (min(abs(abs(p.x)-2.69),abs(p.y-10.42))<.467 && p.y<10.83) {
      checkers=vec3(.942,.947,.94);
    }
    diffuseColor.rgb*=cloud*checkers;
    vec3 ray=reflect(-eye,bmN);
    vec2 reflected=p+ray.xz*((3.931-bmY)/max(.104,ray.y));
    float nearest=clamp(floor((reflected.y+4.615)/5.01),0.,2.);
    vec2 light=vec2(reflected.x,reflected.y+2.11-nearest*5.01);
    float spec=bmPool(length(light),.424);
    float cove=bmPool(abs(reflected.x)-2.056,.151)*smoothstep(-5.,-3.7,reflected.y);
    float shimmer=bmPool(length(vec2(abs(reflected.x)-7.34,reflected.y-5.456)),.482);
    float reflection=max(spec,shimmer);
    bmPolish+=vec3(1.,.794,.517)*(reflection*.87+cove*.154+fres*.192)*smoothstep(.043,.219,ray.y);
    vec2 column=abs(vec2(abs(p.x+ray.x*1.89)-3.166,min(abs(p.y+ray.z*1.89-3.741),
      min(abs(p.y+ray.z*1.89-9.579),abs(p.y+ray.z*1.89+1.905)))));
    bmPolish+=vec3(.164,.126,.104)*(1.-smoothstep(.423,.581,max(column.x,column.y)))*fres;
    float corner=exp(-5.4*nearestPost);
    float piano=bmPool(length(vec2((p.x-7.23)*.83,p.y-5.134)),1.141);
    bmShade*=1.-.51*max(corner,piano);
  } else if (bmRole<4.5 || (bmRole>9.5 && bmRole<10.5)) {
    bool paving=bmRole>9.5;
    vec2 m=paving ? vec2(.91,.572) : vec2(1.23,.685);
    float seam=max(bmLine(bmUV.x/m.x,.004,bmPixel.x/m.x),bmLine(bmUV.y/m.y,.007,bmPixel.y/m.y));
    float vein=bmNoise(bmUV*1.93)+.117*bmNoise(19.3*bmUV);
    bmShade=1.-seam*.346+.077*(bmHash(floor(bmUV/m))-.5);
    bmShade-=.077*(1.-smoothstep(.011,.041,abs(vein-.455)));
    if (paving && bmY>35.) {
      // Protective roof tiles at the setbacks, standing seams on the
      // equipment deck. The low-level pavers stay independent of both.
      float roof=step(75.6,bmY);
      bmShade*=mix(.642,.33,roof)+.084*(bmNoise(bmUV*.862)-.5);
      bmShade*=1.-.48*roof*bmLine(bmUV.x/.507,.043,bmPixel.x/.507);
      float drip=min(abs(abs(bmP.z)-8.74),abs(abs(bmP.x)-12.95));
      bmShade*=1.-.39*exp(-3.63*drip);
    }
  } else if (bmRole<5.5) {
    float grain=bmNoise(bmUV*vec2(2.,31.));
    bmShade=.72+.47*grain+.13*bmRes*sin(bmUV.y*174.+6.*grain);
  } else if (bmRole<6.5) {
    vec3 reflected=reflect(-eye,bmN);
    float stripe=bmPool(abs(reflected.x+.16),.029)+bmPool(abs(reflected.y-.33),.041);
    float sky=indoors ? .021 : .004;
    bmPolish=vec3(.32,.237,.19)*(sky+.36*fres+.104*stripe)*bmPool(bmY-1.901,.675);
    // Approximate the near reflection of the two trays and the staggered
    // lacquer boxes below the clear tabletop, in the table's own axes.
    if (abs(bmY-57.5295)<.003 && bmN.y>.99 && bmP.x>23. && bmP.x<25.) {
      mat2 axis=mat2(.35209,.935966,-.935966,.35209);
      vec2 st=axis*(bmP.xz-vec2(24.184,5.818));
      vec2 slope=axis*reflected.xz/max(.153,reflected.y);
      vec3 skyColor=mix(vec3(.083,.143,.205),vec3(.019,.029,.041),cityNight);
      float tray=0.,china=0.,liquid=0.;
      for (int i=0;i<2;i++) {
        float signU=i==0 ? -1. : 1.;
        vec2 q=st-vec2(signU*.184,-.231+signU*.055);
        vec2 rim=abs(q+.036*slope)-vec2(.158,.087);
        tray=max(tray,1.-smoothstep(.0,.018,max(rim.x,rim.y)));
        // Trace the reflected ray against the cup from foot to lip.
        // At a grazing angle the foot must still meet its saucer.
        for (int cup=0;cup<2;cup++) {
          vec2 foot=q+vec2(cup==0 ? -.069 : .076,0.);
          float h=clamp(-dot(foot,slope)/max(dot(slope,slope),.0001),.045,.132);
          float radius=.021+.261*h;
          float vessel=1.-smoothstep(radius-.004,radius+.012,length(foot+h*slope));
          float plate=1.-smoothstep(.047,.066,length(foot+.041*slope));
          china=max(china,plate*.68);
          if (cup==0) china=max(china,vessel);
          else liquid=max(liquid,vessel);
        }
      }
      for (int i=0;i<3;i++) {
        vec2 rim=abs(st+(.079+.118*float(i))*slope-vec2(-.187,.277))-vec2(.164,.154);
        tray=max(tray,1.-smoothstep(.0,.049,max(rim.x,rim.y)));
      }
      skyColor*=1.-.847*tray;
      bmPolish=skyColor+.114*china*vec3(1.,.926,.798)+.098*liquid*vec3(1.,.48,.195);
    }
  } else if (bmRole<7.5) {
    bmPolish=vec3(1.,.757,.431)*(indoors ? 1.61 : .189);
    if (bmY>3.88 && bmY<3.98 && bmP.z>15.69 && bmLocal.x<4.5) {
      float u=mod(bmP.x+.8505,1.701)-.8505;
      float depth=abs(bmP.z-16.984)-.6765;
      float opal=.463+.47*bmPool(u,.486)*bmPool(depth,.282);
      bmShade*=opal;
      bmPolish*=opal;
    }
  } else if (bmRole<9.5) {
    vec2 thread=bmUV*(bmRole<8.5 ? 83. : 281.);
    float lod=1.-smoothstep(.38,1.1,max(fwidth(thread.x),fwidth(thread.y)));
    float over=mod(floor(thread.x)+floor(thread.y),2.);
    float warp=cos(6.283185*mix(thread.x,thread.y,over));
    float weft=cos(3.141592*mix(thread.y,thread.x,over));
    bmShade=1.-lod*(bmRole<8.5 ? .35 : .09)*(warp+.52*weft);
    bmPolish+=diffuseColor.rgb*fres*.304;
  } else if (bmRole<11.5) {
    float vein=.5+.5*cos(97.*bmUV.x+2.31*sin(bmUV.y*11.));
    bmShade=.95+.207*bmN.y+.166*vein;
    bmPolish+=diffuseColor.rgb*(indoors ? .578 : .063)*bmShade;
  } else if (bmRole<12.5) {
    vec3 r=reflect(-eye,bmN);
    float reflection=bmPool(r.x-.15,.047)+.74*bmPool(r.y-.48,.189);
    float bounce=indoors ? .227 : .031;
    bmPolish+=diffuseColor.rgb*(bounce+(.023+bounce)*reflection);
  } else {
    bmPolish+=diffuseColor.rgb*vec3(.387,.315,.27)*(1.+.277*fres);
  }
  if (bmY>56.85 && bmY<58.563 && bmP.x>20.3 && bmP.z>0.) {
    float soft=bmPool(length(bmP.xz-vec2(24.184,5.818)),2.062);
    float door=bmPool(length(bmP.xz-vec2(20.3,5.87)),2.143);
    bmPolish+=diffuseColor.rgb*vec3(1.,.707,.39)*(.558*soft+.661*door)*cityNight;
  }
  if (bmRole>9.5 && bmRole<10.5 && bmY<.26 && bmP.z>15.67) {
    float pools=bmPool(bmP.z-17.727,1.64)*bmPool(bmP.x,4.427);
    bmPolish+=cityNight*vec3(.127,.085,.034)*pools;
  }
  if (bmY<3.56 && bmP.z>11.94 && bmP.z<15.469 && bmLocal.x>5.472 && bmLocal.x<25.787) {
    float x=min(abs(bmLocal.x-8.42),min(abs(bmLocal.x-15.68),abs(bmLocal.x-22.856)));
    float table=bmPool(length(vec3(x-1.603,bmY-1.759,bmP.z-13.878)),.793);
    float cove=bmPool(bmY-3.328,.392)*bmPool(bmP.z-12.21,.645);
    float strip=bmPool(abs(x-1.073),.479)*bmPool(bmY-2.27,.773)*bmPool(bmP.z-12.37,.533);
    bmPolish+=vec3(1.,.687,.339)*(.157*table+.093*cove+.077*strip)*(.573+.427*cityNight);
  }
  if (indoors && bmRole<7.5) {
    float ao=.63+.37*smoothstep(0.,.476,abs(bmY-1.035));
    if (bmRole<3.5) ao=.91;
    float sconce=.55*bmPool(bmY-4.63,.173);
    if (bmRole>3.5 && bmRole<4.5) {
      float aperture=abs(bmN.y);
      float trimLight=bmPool(abs(bmP.x)-2.063,.436)+bmPool(abs(bmP.x)-4.39,.32);
      sconce+=.76*trimLight*aperture*smoothstep(4.5,4.918,bmY);
      float edge=.35*bmPool(bmY-1.146,.133)+.187*bmPool(bmY-4.423,.147);
      ao*=1.-edge*(1.-aperture);
    }
    bmPolish+=vec3(1.,.847,.68)*diffuseColor.rgb*(bounced*.699+sconce)*bmShade*ao;
  }
`;
