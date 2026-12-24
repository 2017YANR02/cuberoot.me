import { ExtrudeGeometry, Vector3 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, removeCollinearCaps, type Face } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { welcomeOpening } from './space-bund-reception-finish';
import { faceOf, halls, level, pair, seq, type Front, type Hall, type Studio } from './space-bund-reception-kit';

// Set the sash behind the face of the retained masonry. Each segment of
// the brick arch includes its exposed soffit. The sill is a separate stone.
function arch(s:Studio,f:Face,u:number,bottom:number,w:number,h:number,large:boolean,crown=false,close=false) {
  const {strip,quad,relief,m}=s;
  const half=w/2, rise=crown?.451:large?.318:.218;
  const lining=crown?m.red:m.grey;
  const high=bottom+h-rise, inset=-.322;
  const left=u-half;
  strip(f,u,(bottom+high)/2,inset,w,high-bottom,m.glass);
  for(const side of pair) {
    const x=u+side*half;
    const a=side>0?inset:.006,b=side>0?.006:inset;
    quad(f(x,bottom,a),f(x,bottom,b),f(x,high,b),f(x,high,a),lining);
    relief(f,x-side*.04,(bottom+high)/2,inset+.047,.078,high-bottom,.054,m.iron);
  }
  const point=(k:number,dy:number,z:number)=>f(left+k*w,high+rise*4*k*(1-k)+dy,z);
  const n=large?9:7;
  for(const i of seq(n)) {
    const a=i/n,b=(i+1)/n;
    quad(f(left+a*w,high-.028,inset),f(left+b*w,high-.028,inset),point(b,0,inset),point(a,0,inset),m.glass);
    quad(point(a,0,inset),point(b,0,inset),point(b,0,.084),point(a,0,.084),m.arch);
    const back=.013, out=.112;
    quad(point(a,0,out),point(b,0,out),point(b,.37,out),point(a,.37,out),m.arch);
    if(close)for(const centre of [a,(a+b)/2]) {
      if(centre===0)continue;
      const joint=.004/w,key=out+.003;
      const header=centre+.037*(2*centre-1);
      quad(point(centre-joint,0,key),point(centre+joint,0,key),point(header+joint,.37,key),point(header-joint,.37,key),m.bronze);
    }
    quad(point(a,.37,out),point(b,.37,out),point(b,.37,back),point(a,.37,back),m.red);
    quad(point(a,.37,back),point(b,.37,back),f(left+b*w,high+rise+.554,back),f(left+a*w,high+rise+.554,back),lining);
  }
  const bar=large?high-.63:bottom+.472*h;
  for(const t of pair) {
    relief(f,u+t*(half+.103),high+.149,.113,.204,.362,.108,m.red);
    if(large) {
      strip(f,u+w*t*.284,(high+bottom)/2,inset+.071,.057,high-bottom,m.bronze);
      for(const k of seq(3))strip(f,u+t*.391*w,bottom+(k+1)*(bar-bottom)/4,inset+.074,.206*w,.043,m.iron);
    }
  }
  strip(f,u,bar,inset+.075,w,.097,m.iron);
  if(crown)strip(f,u,(high+bottom+rise)/2,inset+.089,.061,h,m.iron);
  relief(f,u,bottom-.036,.17,w+.31,.16,.594,m.bronze);
  relief(f,u,bottom-.149,.098,w+.529,.073,.495,m.red);
}

function galleryBay(s:Studio,f:Face,u:number,y:number,w:number,h:number,pieces:number) {
  const {strip,relief,m}=s;
  strip(f,u,y+h/2,-.265,w,h,m.cold);
  for(const j of seq(pieces+1))relief(f,u+w*(j/pieces-.5),y+h/2,-.037,.159,h-.031,.263,m.bronze);
  for(const level of [y+.369,y+h-.42])relief(f,u,level,-.104,w,.128,.194,m.rim);
  relief(f,u,y+h-.051,.044,w+.13,.181,.334,m.bronze);
}

// The warehouse pier heads have a small recessed roundel. Below each
// capital, dark iron anchor plates tie the brickwork across the floor.
function pierHead(s:Studio,f:Face,x:number) {
  const {quad,strip,relief,m}=s;
  relief(f,x,26.436,.211,.802,.644,.127,m.clay);
  const p=(a:number,r:number,v:number)=>f(x+r*Math.cos(a),26.452+r*Math.sin(a),v);
  const sectors=12,span=2*Math.PI/sectors;
  strip(f,x,26.453,.216,.309,.316,m.iron);
  for(const i of seq(sectors)) {
    const a=i*span,b=a+span;
    quad(p(a,.16,.239),p(a,.214,.25),p(b,.214,.25),p(b,.16,.239),m.bronze);
    quad(p(a,.018,.238),p(a,.167,.228),p(b,.167,.228),p(b,.018,.238),i%2?m.steel:m.iron);
  }
  strip(f,x,26.452,.241,.076,.078,m.rim);
  for(const h of [15.192,23.544]) {
    strip(f,x,h,.187,.697,.219,m.iron);
    for(const side of pair) {
      const mid=x+side*.192;
      for(const d of pair) {
        const y=h+d*.068,other=h-d*.068;
        quad(f(mid-.105,other-.014,.193),f(mid+.105,y-.014,.193),
          f(mid+.105,y+.014,.193),f(mid-.105,other+.014,.193),m.bronze);
      }
    }
  }
}

function warehouse(s:Studio,b:Hall) {
  const {relief,strip,m,rounded,gable,beam,rail}=s;
  const rad=1.22;
  rounded(b,level-.061,11.55,.486,rad-.486,m.shadow);
  rounded(b,11.474,27.855,.473,rad-.473,m.shadow);
  // Every projecting belt wraps the radiused corners. The warehouses
  // differ in width and window count but use the same storey datums.
  for(const [bottom,height,set,mat] of [
    [level,.271,-.046,m.plinth],[11.079,.46,-.084,m.sill],[11.527,.177,-.153,m.sill],
    [11.696,.112,-.113,m.clay],[15.402,.18,-.046,m.red],[15.612,.076,-.065,m.clay],
    [19.843,.169,-.058,m.red],[19.997,.078,-.068,m.clay],[23.913,.193,-.067,m.red],
    [24.132,.131,-.119,m.clay],[27.333,.247,-.172,m.clay],[27.611,.164,-.276,m.red],
    [27.775,.215,-.087,m.clay],[27.982,.15,-.181,m.red],
  ] as const) rounded(b,bottom,bottom+height,set,rad-set,mat);
  for(const i of seq(4)) {
    const front=faceOf(b,i);
    const {f,width,longitudinal,river,east,west}=front;
    const garden=east&&b===halls[2];
    const count=longitudinal?(b===halls[1]?11:9):garden?11:9;
    const span=width-2*rad,unit=span/(garden?12.6:count);
    const central=(count-1)/2;
    const visible=river||east&&b===halls[2]||west&&b===halls[1];
    // Vaulted warehouse windows are vertically aligned with the piers.
    // The river elevation has a different count on each of the old docks.
    for(const j of seq(count)) {
      const index=j-central,corner=Math.abs(index)===central;
      const inset=!longitudinal&&Math.abs(index)===central-1;
      // The two curtain-wall inserts on the east flank each occupy 1.8
      // brick bays. Reserve the end bay for the narrow corner window.
      const shift=garden?Math.sign(index)*(inset?.4:corner?.8:0):0;
      const u=(index+shift)*unit,pitch=garden&&inset?1.8*unit:unit;
      const centralOpening=!index&&b===halls[2];
      if(inset) {
        galleryBay(s,f,u,11.66,pitch,3.92,3);
        galleryBay(s,f,u,15.583,pitch,4.247,3);
        galleryBay(s,f,u,19.973,pitch,4.114,3);
        galleryBay(s,f,u,24.195,pitch,3.235,3);
      } else if (centralOpening) {
        const w=garden?1.943:pitch*.462;
        const wing=(pitch-w)/2;
        for(const [lo,hi] of [[11.749,15.461],[24.224,27.382]]) {
          const crown=lo>20,material=crown?m.red:m.grey;
          for(const side of pair)
            relief(f,u+side*(w+wing)/2,(hi+lo)/2,0,wing,hi-lo,.502,material);
          relief(f,u,lo+.157,0,w,.335,.502,material);
          arch(s,f,u,lo+.328,w,hi-lo-.909,true,crown,visible);
          if(crown)rail(f,u,lo+.24,.304,w+.347,.738,m.bronze,11);
        }
        relief(f,u,19.779,.015,pitch,8.93,.485,m.red);
        for (const [bottom,h] of [[16.11,3.332],[20.325,3.243]]) {
          const t=bottom+h/2;
          strip(f,u,t,.025,w,h,m.glass);
          for(const side of pair) {
            relief(f,u+side*.192*w,t,.097,.073,h,.091,m.iron);
            relief(f,u+side*.507*w,t,.169,.131,h,.16,m.bronze);
          }
          strip(f,u,bottom+.64*h,.114,w,.082,m.bronze);
          rail(f,u,bottom,.304,w+.376,.841,m.iron,13);
          relief(f,u,bottom-.067,.45,w+.394,.102,.539,m.bronze);
        }
      } else {
        for (const [k,[lo,hi]] of ([[11.749,15.461],[15.621,19.912],[20.042,23.985]]).entries()) {
          const low=lo+.328, h=hi-low-.581;
          const large=k===0&&Math.abs(index)<=1;
          const w=large?(garden?1.918:2.316):garden?1.219:1.54;
          const wing=(pitch-w)/2;
          for(const side of pair)
            relief(f,u+side*(w+wing)/2,(hi+lo)/2,0,wing,hi-lo,.502,m.grey);
          relief(f,u,lo+.157,0,w,.335,.502,m.grey);
          arch(s,f,u,low,w,h,large,false,visible);
        }
        // The top storey reads as groups of three small apertures.
        relief(f,u,25.814,-.017,pitch,3.326,.475,m.red);
        const apertures=corner?1:longitudinal?3:2;
        for(const k of seq(apertures)) {
          const t=u+(k-(apertures-1)/2)*1.118;
          strip(f,t,25.804,.002,.704,1.714,m.shadow);
          strip(f,t,25.804,.006,.564,1.521,m.glass);
          for(const e of pair)relief(f,t+e*.37,25.815,.117,.082,1.886,.143,m.clay);
          relief(f,t,26.69,.164,.888,.164,.206,m.clay);
          relief(f,t,24.944,.107,.877,.078,.137,m.red);
        }
      }
      if(visible&&!inset) {
        const count=Math.round((pitch-1.09)/.34);
        for (const k of seq(count))
          strip(f,u+(k+.5-count/2)*(pitch-1.11)/count,27.182,.008,.132,.152,m.bronze);
      }
      if(j>0) {
        const cx=u-pitch/2;
        for(const [low,hi] of [[11.776,15.579],[15.604,24.104],[24.207,27.371]]) {
          const h=hi-low;
          relief(f,cx,(low+hi)/2,.152,.831,h,.242,m.red);
          if(visible)for (const t of pair)
            relief(f,cx+t*.373,(low+hi)/2,.18,.063,h,.077,m.clay);
        }
        for(const [h,w,d,h1] of [[15.43,1.102,.252,.163],[15.654,1.164,.239,.135],
          [23.685,.965,.243,.195],[23.926,1.185,.332,.26],[24.183,1.266,.391,.112],
          [26.846,1.013,.217,.173],[27.094,1.176,.302,.246],[27.389,1.324,.394,.199]]) {
          relief(f,cx,h,d,w,h1,d+.093,m.clay);
        }
        if(visible) {
          for(const h of [11.79,15.694,24.293]) {
            relief(f,cx,h,.336,.439,.102,.292,m.iron);
            relief(f,cx,h+.069,.301,.387,.042,.263,m.light);
          }
          pierHead(s,f,cx);
        }
      }
    }
    for(const side of pair) {
      const cx=side*(span/2-.293);
      relief(f,cx,19.682,.117,.677,15.567,.662,m.red);
      for(const h of [15.486,23.99,27.453])relief(f,cx,h,.32,.927,.291,.384,m.clay);
      for(const u of [cx,cx-side*unit]) {
        relief(f,u,27.947,.212,.893,.621,.71,m.clay);
        relief(f,u,28.431,.192,.724,.466,.654,m.sill);
        strip(f,u,28.442,.21,.344,.341,m.bronze);
      }
    }
    for(const [height,out,width] of [[11.521,.157,.042],[15.659,.073,.029],
      [24.181,.134,.041],[27.657,.288,.036]])strip(f,0,height,out,span,width,m.light);
    // A stepped central pediment on the third warehouse and two smaller
    // pediments on the longer second warehouse.
    for(const u of (b===halls[1]&&longitudinal?[-unit,unit]:[0])) {
      const w=unit*(b===halls[1]?1.061:1.242);
      relief(f,u,27.7,.211,w,.931,.887,m.red);
      for(const side of pair) {
        relief(f,u+side*w*.454,28.359,.337,.604,1.616,.99,m.red);
        relief(f,u+side*w*.454,29.195,.384,.69,.169,1.074,m.sill);
        beam(f(u+side*w*.45,28.154,.414),f(u,29.541,.414),.155,m.clay,.285);
      }
      gable(f,u,28.096,.289,w*.934,1.48,.747,m.clay);
      gable(f,u,28.264,.31,w*.65,.948,.045,m.red);
    }
  }
  // Full curved brick returns close the four places where straight
  // facades stop. The string courses above determine the varying radius.
  for(const sx of pair) for(const sz of pair) {
    const x=b.u+sx*(b.width/2-rad),z=b.v+sz*(b.depth/2-rad);
    for (const [lo,hi,mat] of [[4.52,11.182,m.limestone],[11.69,15.426,m.grey],
      [15.647,19.876,m.grey],[20.043,23.93,m.grey],[24.253,27.364,m.red]] as const) {
      for(const k of seq(10)) {
        const p=(i:number,y:number)=>{
          const a=(k+i)*Math.PI/20;
          const f=faceOf(b,0).f;
          return f(x-b.u+sx*rad*Math.cos(a),y,z-b.v-b.depth/2+sz*rad*Math.sin(a));
        };
        if(sx===sz)s.quad(p(0,lo),p(0,hi),p(1,hi),p(1,lo),mat);
        else s.quad(p(1,lo),p(1,hi),p(0,hi),p(0,lo),mat);
      }
    }
  }
}

function pavilion(s:Studio,b:Hall) {
  const {cube,relief,strip,m,box}=s;
  // Stop the central opaque volume short of the full-height reception
  // lobby. Side blocks enclose the arrival vestibule on the river floor.
  cube(b.u,23.964,b.v,b.width-.884,15.517,b.depth-.847,m.shadow);
  cube(b.u,10.333,-26.862,b.width-.88,11.979,25.008,m.shadow);
  for(const t of pair)cube(b.u+t*24.295,10.334,-4.843,20.509,11.98,17.983,m.shadow);
  for(const i of seq(4)) {
    const fnt=faceOf(b,i);
    const {f,river,width,longitudinal}=fnt;
    const count=longitudinal?10:7;
    const pitch=(width-1.29)/count;
    for (const j of seq(count+1)) {
      const u=pitch*(j-count/2);
      if (river&&j===count/2) continue;
      const edge=!j||j===count;
      const w=edge?1.294:1.628;
      relief(f,u,21.56,.16,w,19.878,.637,m.face);
      for(const t of pair) relief(f,u+t*(w/2-.123),21.567,.267,.112,19.942,.214,m.face);
      for(const h of [11.596,31.371]) {
        relief(f,u,h,.352,w+.158,.236,.826,m.rim);
        relief(f,u,h+.015,.548,w*.756,.065,.313,m.light);
      }
      if(j===count) continue;
      const cx=u+pitch/2;
      // A single double-bay screen spans the entrance.
      if(river&&j===count/2-1) {
        galleryBay(s,f,0,11.647,2*pitch-1.648,13.77,4);
        strip(f,0,15.746,-.043,2*pitch-1.699,.135,m.bronze);
        strip(f,0,21.439,-.047,2*pitch-1.685,.161,m.bronze);
        galleryBay(s,f,0,25.676,2*pitch-1.579,5.798,4);
        continue;
      }
      const w0=pitch-1.04;
      if(!longitudinal) {
        relief(f,cx,21.49,.001,w0,19.839,.527,m.face);
        const span=j===count-1||j===0?3.671:1.431;
        for(const [a,h] of [[11.743,13.961],[26.871,4.151]]) {
          galleryBay(s,(u,y,d=0)=>f(u,y,d+.312),cx,a,span,h,span>2?2:1);
        }
      } else {
        // Full-height sheets change between the dark lower band, pale
        // interlayer on the meeting floor and the screened roof terrace.
        for(const [a,h] of [[11.647,5.543],[17.278,1.991],[19.314,5.917],[25.36,1.674],[27.22,4.011]]) {
          const grating=h<2;
          strip(f,cx,a+h/2,-.281,w0,h,grating?m.bronze:a>19&&a<24?m.sky:m.glass);
          if(!grating) {
            for(const t of pair)relief(f,cx+t*w0*.164,a+h/2,-.156,.101,h,.193,m.bronze);
            strip(f,cx,a+.553,-.118,w0,.067,m.iron);
          } else for (const k of seq(6))strip(f,cx,a+.124+k*h/6,-.221,w0,.079,m.shadow);
          relief(f,cx,a+h-.048,-.058,w0,.126,.261,m.rim);
        }
      }
    }
    box(f,0,11.458,-.034,width+.461,.358,1.089,m.limestone);
    box(f,0,31.642,.063,width+.522,.247,1.199,m.rim);
    box(f,0,31.839,.083,width+.648,.105,1.315,m.sill);
    box(f,0,31.514,.622,width+.69,.052,.121,m.light);
  }
}
// The west portico has an open pair of sliding leaves. Its side lights
// remain closed. Keep the path through the frame and across the mat clear.
function canopy(s:Studio,f:Face,w:number,open:boolean,large:boolean) {
  const {m,box,strip,relief,column}=s;
  const projection=large?4.749:3.024;
  const head=large?10.096:9.028;
  const belt=11.324;
  const width=w-.536, depth=-.365;
  const n=large?8:6;
  // The oblique approach from the portico viewpoint must clear both
  // stacks of sliding leaves, including their catches and handles.
  const leaf=open?welcomeOpening/2:width/n;
  const edge=(index:number)=>{
    const k=index-n/2;
    return Math.sign(k)*(leaf+(Math.abs(k)-1)*(width/2-leaf)/(n/2-1));
  };
  for(const side of pair) {
    const x=side*(w-.284)/2;
    box(f,x,(belt+level)/2,-.158,.411,belt-level,.895,m.bronze);
    box(f,x,(belt+level)/2,.294,.168,belt-level,.087,m.rim);
    box(f,x+side*.293,(belt+level)/2,.04,.301,belt-level,.271,m.limestone);
    // Bronze pull handles, escutcheons and closers. All hardware follows
    // the moving leaf edges on the permanently open central pair.
    const at=side*(open?leaf+.174:.157);
    column(f(at,5.698,depth+.207),.037,1.47,m.rim,.037,10);
    for(const h of [5.163,6.259])box(f,at,h,depth+.119,.059,.059,.191,m.rim);
  }
  if(open) {
    // Two stacked leaves park behind the sidelights.
    for(const side of pair)for(const j of [1,2]) {
      box(f,side*(1.53*leaf),level+.041,depth-.147*j,leaf,.072,.079,m.iron);
      box(f,side*(leaf+.125),.5*(level+8.391),depth-.123*j,.075,8.391-level,.069,m.bronze);
    }
  }
  const base=level+.067, top=8.361;
  for(const j of seq(n)) {
    const x=(edge(j)+edge(j+1))/2,step=edge(j+1)-edge(j);
    if(!open||Math.abs(x)>leaf) {
      strip(f,x,(top+base)/2,depth,step,top-base,open?m.clear:m.glass);
      box(f,x,base,depth+.022,step,.129,.173,m.bronze);
      if(j%2===0)box(f,x,top-.125,depth+.086,.523,.046,.089,m.rim);
    }
    strip(f,x,(top+head)*.5,depth,step,head-top,open?m.clear:m.cold);
  }
  for(const k of seq(n+1)) {
    const x=edge(k), low=k===n/2&&open?top:level;
    box(f,x,(head+low)/2,depth+.029,.084,head-low,.176,m.bronze);
    strip(f,x,(head+low)/2,depth+.121,.017,head-low,m.rim);
  }
  box(f,0,top,depth+.04,width,.147,.201,m.bronze);
  box(f,0,top+.144,depth+.121,width,.034,.054,m.light);
  relief(f,0,(belt+head)/2,.071,width,belt-head,.531,m.bronze);
  const ribs=Math.ceil(w/.224);
  for(const j of seq(ribs))
    relief(f,(j-(ribs-1)/2)*width/ribs,(belt+head)*.5,.141,.077,belt-head-.115,.081,m.rim);
  // Exposed soffit. The lower seam is deliberately behind the thin lip.
  const out=projection*.5;
  box(f,0,head,out,w+.186,.438,projection+.364,m.bronze);
  box(f,0,head+.183,out,w+.28,.12,projection+.454,m.rim);
  box(f,0,head-.202,out,w+.224,.062,projection+.422,m.rim);
  const cells=large?6:4;
  for(const j of seq(cells+1))
    box(f,w*(j/cells-.5),head-.257,out,.113,.057,projection+.169,m.rim);
  for(const j of seq(cells)) {
    const u=w*((j+.5)/cells-.5);
    for(const dy of [.28,.771]) {
      const spot=f(u,head-.239,dy*projection);
      column(spot,.145,.054,m.shadow);
      column([spot[0],spot[1]-.025,spot[2]],.094,.021,m.milk);
    }
  }
  box(f,0,head-.173,projection+.233,w+.024,.044,.041,m.light);
}

// Flush-cut lettering on the east jamb is only 4 cm high. A bevel at
// this size can collapse after rotation into the building's metre frame.
// Remove zero-area caps after applying that last transform.
function entranceMarker(s:Studio,f:Face,font:Font,x:number) {
  const at=(word:string,u:number,y:number,width:number,height:number)=>{
    const geo=new ExtrudeGeometry(font.generateShapes(word,1),{bevelEnabled:false,curveSegments:3,depth:.011});
    geo.computeBoundingBox();
    const bounds=geo.boundingBox!,size=bounds.getSize(new Vector3()),origin=bounds.getCenter(new Vector3());
    geo.translate(-origin.x,-origin.y,0).scale(width/size.x,height/size.y,1);
    const points=geo.getAttribute('position');
    for(let i=0;i<points.count;i++)
      points.setXYZ(i,...f(x+u+points.getX(i),y+points.getY(i),.023+points.getZ(i)));
    geo.computeVertexNormals();
    removeCollinearCaps(geo);
    s.g.add(geo,s.m.bronze);
  };
  at(labels.receptionThird+'-16',-.197,6.396,.361,.16);
  s.box(f,x+.029,6.399,.023,.014,.167,.021,s.m.bronze);
  at('入口',.221,6.446,.237,.097);
  at('ENTRANCE',.221,6.352,.246,.041);
}

function entranceFloor(s:Studio,b:Hall,side:Front,font:Font) {
  const {m,box,strip,relief}=s;
  const {f,width,river,longitudinal,east,street}=side;
  const accessible=river&&b.primary;
  const gate=river||street||east&&b===halls[2];
  const stoneTop=b.primary?11.387:11.119;
  const span=width-(b.primary?0:2.44);
  const portal=b.primary?13.795:b===halls[1]?13.465:12.249;
  const bays=longitudinal?(b===halls[2]?3:4):3;
  const gap=gate?portal/2:0;
  const pitch=(span*.5-gap)/bays;
  if(gate) {
    canopy(s,f,portal,accessible,b.primary);
    if ((river&&b.primary)||(east&&b===halls[2])) {
      const at=portal/2+.844;
      box(f,at,6.473,.06,1.038,.792,.093,m.rim);
      box(f,at,6.473,.119,.967,.724,.047,m.bronze);
      lettering(s.g,f,font,b.primary?'8':'10',[at,6.609,.148],b.primary?.259:.402,.279,m.sill,.018);
      lettering(s.g,f,font,labels.receptionAddress,[at,6.321,.148],.815,.164,m.sill,.015);
    }
    if(east&&b===halls[2]) {
      // The number on the complex is distinct from the identifier set
      // in metal on the left jamb of the east entrance.
      entranceMarker(s,f,font,-portal*.5-.814);
    }
    if(accessible) {
      const x=-portal*.5-1.213;
      box(f,x,6.61,.081,1.891,.815,.173,m.rim);
      box(f,x,6.61,.168,1.853,.773,.052,m.bronze);
      for(const p of pair)for(const q of pair)
        box(f,x+p*.848,6.61+q*.306,.207,.03,.03,.031,m.rim);
      lettering(s.g,f,font,labels.receptionHall,[x,6.702,.197],1.492,.275,m.sill,.026);
      lettering(s.g,f,font,'THE GRAND HALLS',[x,6.436,.197],1.429,.098,m.rim,.015);
    }
  }
  for(const sign of pair)for(const j of seq(bays)) {
    const u=sign*(gap+pitch*(j+.5));
    const eastReturn=east&&b===halls[2]&&j===0;
    const opening=pitch*(eastReturn?.411:.672), jamb=(pitch-opening)/2;
    const low=level+.328, high=stoneTop-.819;
    const height=high-low, transom=high-1.147;
    if(!b.primary) {
      for(const t of pair)relief(f,u+t*(opening+jamb)/2,(stoneTop+level)/2,.012,jamb,stoneTop-level,.572,m.limestone);
    } else {
      for(const t of pair)box(f,u+t*(opening+jamb)/2,(stoneTop+level)/2,-.259,jamb,stoneTop-level,.542,m.limestone);
    }
    relief(f,u,(stoneTop+high)/2,.012,opening,stoneTop-high,.603,m.limestone);
    relief(f,u,(level+low)/2,.048,opening,low-level,.682,m.plinth);
    strip(f,u,(transom+low)/2,-.218,opening,transom-low,m.glass);
    strip(f,u,(high+transom)/2,-.168,opening,high-transom,m.bronze);
    for(const t of pair) {
      const x=u+t*opening/2;
      relief(f,x,(high+low)/2,.082,.144,height,.447,m.rim);
      strip(f,x-t*.053,(high+low)/2,.085,.034,height,m.light);
      if(!eastReturn)relief(f,u+t*opening/6,(transom+low)/2,-.102,.067,transom-low,.148,m.bronze);
    }
    for(const h of [low,high,transom])relief(f,u,h,.059,opening,.123,.382,m.rim);
    for(const h of [low,high])strip(f,u,h,.085,opening,.032,m.light);
    if(!eastReturn) {
      strip(f,u,low+.877,-.128,opening,.067,m.iron);
      strip(f,u,transom-.892,-.119,opening,.052,m.iron);
    }
    if(river||east||street) {
      const count=Math.floor(opening/.173);
      for(const k of seq(count))strip(f,u+(k+.5-count*.5)*opening/count,(high+transom)/2,-.069,.059,high-transom,m.rim);
    }
  }
}

export function exterior(s:Studio,font:Font) {
  for(const b of halls) {
    if (b.primary)pavilion(s,b);
    else warehouse(s,b);
    for(const i of seq(4)) entranceFloor(s,b,faceOf(b,i),font);
  }
  // Glass links are narrower than the masonry wings. Set the junctions
  // back, preserving the silhouette of both rounded dock-end corners.
  for(const j of [0,1]) {
    const a=halls[j],b=halls[j+1];
    const left=a.u+a.width/2-.164, right=b.u-b.width/2+.164;
    const u=(left+right)/2,w=right-left;
    s.cube(u,14.784,-19.921,w,20.758,33.776,s.m.iron);
    for(const sign of pair) {
      const f:Face=(x,y,v=0)=>faceOf(a,0).f(u-a.u+x*sign,y,-19.921+sign*(16.903+v)-a.v-a.depth/2);
      for(let i=0;i<4;i++)galleryBay(s,(x,y,d=0)=>f(x,y,.383+d),0,4.439+i*5.173,w,5.173,4);
      for(const y of [11.287,25.127])s.box(f,0,y,.412,w+.122,.173,.627,s.m.rim);
    }
  }
}
