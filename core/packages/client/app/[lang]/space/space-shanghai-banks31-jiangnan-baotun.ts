import { front, length, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { baotunLots, baotunOrigin } from './space-shanghai-banks31-jiangnan-plan';

// Two taller buildings face Baotun Road, with a shorter pair turned
// towards the interior of the block. All four are visible in the aerial.
// https://www.biwuke.com/Public/Home/images/multimage/166451074353087.jpg
// https://www.biwuke.com/Public/Home/images/multimage/166451074389118.jpg
// https://img8.jiwu.com/newbuildpic/11/2/16675/16675617_m.jpg
// https://m.fang.com/xiaoqu/sh-1211098368.html
export const baotunResidences: ShanghaiSite = {
  key: 'bansongBaotunResidences',
  ways: baotunLots,
  build(lots, material) {
    const k = yard('Huangputan Mingyuan', baotunOrigin, lots, material);
    const { paint, box, foundation } = k;
    const stone = paint('Honed limestone', 0xd3bfa4, .078, .655, .128, 'cladding');
    const cream = paint('Cut cornices', 0xdecdb6, .063, .609, .139, 'ashlar');
    const base = paint('Flamed granite', 0x625a54, .101, .586, .101, 'promenade');
    const bronze = paint('Patinated copper', 0x73554a, .314, .388, .076, 'bronze');
    const rail = paint('Manganese rails', 0x362d2c, .527, .335, .072);
    const guard = paint('Balcony glazing', 0x8c9897, .357, .179, .013);
    architecturalGlass(guard.material);
    const glazing = paint('Bronze apartment frames', 0x51606b, .426, .208, .036);
    const cap = paint('Penthouse windows', 0x5a7181, .468, .192, .037);
    curtain(glazing.material, 'apartment');
    curtain(cap.material, 'bluecap');
    const entrance = paint('Foyer glazing', 0x334755, .392, .197, .061, 'glass');
    const brass = paint('Satin bronze', 0xb48a5c, .533, .329, .126, 'bronze');
    const light = paint('Porch lights', 0xffcf91, .146, .418, 1.894);
    const roof = paint('Screened roof', 0x8a837a, .162, .572, .079, 'terrace');

    function lobby(f: Face, span: number, door: boolean, high: number) {
      const bays = Math.max(4, Math.round(span/4.919));
      const bay = (span - 1.994)/bays;
      box(base,0,.471,.118,span,.969,.286,f);
      box(cream,0,high-.184,.211,span+.693,.488,.563,f);
      box(bronze,0,high-.489,.211,span+.693,.152,.571,f);
      const middle = Math.floor((bays-1)/2);
      for (let i=0;i<bays;i++) {
        const x=bay*(i+.5-bays/2);
        const w=bay-.786;
        if (door && i===middle) {
          box(rail,x,2.696,.162,w+.231,5.39,.331,f);
          for (const s of signs) {
            box(entrance,x+s*w*.243,2.285,.359,w*.458,4.032,.207,f);
            box(bronze,x+s*.195,1.716,.571,.086,1.486,.226,f);
            box(bronze,x+s*(w/2+.277),2.563,.418,.233,5.158,.888,f);
            box(brass,x+s*(w/2+.277),2.417,.876,.064,4.262,.086,f);
            box(brass,x+s*.195,1.716,.679,.065,1.278,.067,f);
          }
          sheet(entrance,f,4.518,5.172,x-w/2,x+w/2,.428,0,0,3,1);
          box(rail,x,4.568,1.251,w+1.618,.308,2.827,f);
          box(bronze,x,4.717,1.271,w+1.742,.167,2.948,f);
          box(light,x,4.376,1.909,w*.731,.084,.143,f);
          foundation(base,x,.302,.608,w+1.445,1.353,f);
          foundation(stone,x,.166,1.571,w+1.695,.626,f);
        } else {
          sheet(entrance,f,.954,high-.825,x-w/2,x+w/2,.107,0,0,3,1);
          for (const s of signs)
            box(bronze,x+s*w/6,(high+.111)/2,.184,.113,high-1.594,.186,f);
          box(bronze,x,4.161,.141,w+.028,.204,.221,f);
          box(cream,x,.921,.183,w+.412,.197,.325,f);
        }
      }
      for (let i=0;i<=bays;i++) {
        const x = bay * (i-bays/2);
        box(stone,x,high/2,.181,.564,high-.12,.421,f);
        if (i===0 || i===bays)
          box(cream,x,high-.769,.203,.891,.419,.503,f);
      }
    }

    // Apartment glass uses one UV unit per pane. Assign a separate
    // column index and storey even on narrow returns, so night windows
    // can light independently across the four buildings.
    function tower(id: number, floors: number, seed: number) {
      const raw = k.outline(id);
      if (raw.length !== 4) throw new Error('Recheck Baotun residential block ' + id);
      const tall = floors===31;
      const p: Plan = tall ? [raw[3],raw[0],raw[1],raw[2]] : raw;
      const w = Math.min(length(p[0],p[1]),length(p[2],p[3])) - 1.379;
      const d = Math.min(length(p[0],p[3]),length(p[1],p[2])) - 1.397;
      const edge = front(p[2],p[3]);
      const at: Face = (u,y,v=0) => edge(u,y,v - d/2 - .695);
      const broad = (s: number): Face => (x,y,z=0) => at(s*x,y,s*(d/2+z));
      const end = (s: number): Face => (x,y,z=0) => at(s*(w/2+z),y,-s*x);
      const podium = 6.682, rise = tall ? 3.087 : 3.074;
      const count = floors - 2;
      const shoulder = tall ? count-6 : count-4;
      const roofline = podium + count*rise;
      const level = (r: number) => podium + rise*r;
      const belt = level(shoulder);
      foundation(stone,0,roofline,0,w,d,at);
      foundation(base,0,.257,0,w+.781,d+.781,at);

      function windows(f: Face, x: number, width: number, panes: number, index: number,
        from = 0, to = count, offset = .089) {
        const l = x-width/2, r = x+width/2, u = seed + index;
        sheet(bronze,f,level(from)-.083,level(to),l-.082,r+.082,offset-.044);
        for (let j=from;j<to;j++) {
          const bottom = level(j);
          sheet(j>=shoulder ? cap : glazing,f,bottom+.333,bottom+rise-.41,l,r,offset,
            u,j+2,u+panes,j+3);
          if (width>1.127 && width<5.9) {
            sheet(rail,f,bottom+.591,bottom+.678,l,r,offset+.046);
            if (j<4 || j>=shoulder)
              sheet(brass,f,bottom+rise-.377,bottom+rise-.326,l,r,offset+.047);
          }
        }
      }
      function rib(f: Face, x: number, width: number, depth: number, low: number,
        top: number, copper = false) {
        box(copper ? bronze : cream,x,(low+top)/2,depth/2-.099,width,top-low,depth+.204,f);
      }
      function cornice(f: Face, span: number, y: number, projection: number) {
        box(cream,0,y,.282,span+1.223,.316,projection,f);
        box(bronze,0,y-.249,.276,span+1.107,.147,projection-.11,f);
      }

      // The deep terraces occupy only the centre strip. The upper six
      // levels divide around a copper and glass lantern. Keep the terrace
      // sides and soffits visible at the same oblique angles as the front.
      function terrace(f: Face,r: number,x: number,width: number) {
        const y=level(r), l=x-width/2, b=x+width/2;
        const depth = tall ? 1.263 : .954;
        box(stone,x,y+.012,depth/2,width,.318,depth+.207,f);
        box(bronze,x,y-.193,depth/2,width+.059,.121,depth+.298,f);
        const face = depth+.048;
        const top = y+1.205;
        sheet(guard,f,y+.13,top,l,b,face,0,0,Math.ceil(width/1.36),1);
        sheet(rail,f,top-.066,top+.023,l,b,face+.054);
        const n = Math.ceil(width/1.691);
        for (let i=1;i<n;i++) {
          const u = l+i*width/n;
          sheet(rail,f,y+.167,top,u-.032,u+.032,face+.048);
        }
        for (const s of signs) {
          const u = x+s*width/2;
          guard.quad(f(u,y+.141,face), f(u,top,face), f(u,top,.075), f(u,y+.141,.075));
          rail.strut(f(u,top,.023),f(u,top,face+.048),.073,3);
          rail.strut(f(u,y+.109,face),f(u,top+.016,face),.083,3);
        }
      }

      function frontWindows(f: Face, rear: boolean) {
        const mid = w*(tall ? .241 : .22);
        const outside = w/2 - 1.177;
        for (const s of signs) {
          const n = w > 36 ? 4 : 3;
          const step = (outside - mid - .418)/n;
          for (let i=0;i<n;i++) {
            const x=s*(mid+.273+(i+.5)*step);
            windows(f,x,step-.507,step>2.16 ? 2 : 1,(s < 0 ? 0 : 17)+3*i+(rear?57:0));
            if (i!==n-1)
              rib(f,x+s*step/2,.283,.231,podium,roofline-.147);
            if (tall) {
              box(bronze,x,roofline-2.758,.33,step-.372,.341,.807,f);
              box(cream,x,roofline-3.082,.257,step-.469,.297,.652,f);
              box(cream,x,roofline-7.692,.226,.21,9.688,.423,f);
              box(bronze,x,roofline-7.673,.481,.091,9.749,.092,f);
            }
          }
          rib(f,s*(w/2-.432),.663,.413,podium-.313,roofline+.437);
          rib(f,s*(mid+.075),.509,.521,podium-.218,roofline+.811);
        }
        if (rear) {
          const centre = w*(tall ? .084 : .064);
          for (const s of signs) {
            const x=s*(centre+mid)/2, width=mid-centre-.612;
            windows(f,x,width,3,s<0?80:85);
            for (let r=0; r<count; r++) {
              const y = level(r);
              sheet(rail,f,y+1.046,y+1.124,x-width/2,x+width/2,.239);
              sheet(stone,f,y-.183,y+.387,x-width/2-.065,x+width/2+.069,.277);
            }
            rib(f,s*(centre-.141),.488,.563,podium-.124,roofline+1.275);
          }
          rib(f,0,2*centre-.538,.41,podium,roofline+1.492);
          for (const s of signs) {
            const x=s*centre*.64;
            windows(f,x,.512,1,s<0?88:89,0,count,.514);
            rib(f,x+s*.336,.116,.602,podium,roofline+1.364,true);
          }
          rib(f,0,centre*1.177,.724,belt-.291,roofline+2.472,true);
          rib(f,0,.413,.911,belt-.158,roofline+3.048);
          for (const s of signs) {
            const x=centre*s*.368;
            box(brass,x,(belt+roofline)/2+.653,.763,.098,roofline-belt+1.396,.092,f);
          }
          return;
        }
        const spire = w*(tall ? .102 : .084);
        windows(f,0,2*mid-.473,Math.round(2*mid/1.41),36,0,shoulder);
        for (let r=0;r<shoulder;r++) terrace(f,r,0,2*mid-.473);
        for (const s of signs) {
          const x = s*(mid+spire)/2, width=mid-spire-.579;
          windows(f,x,width,3,s<0?48:54,shoulder);
          for (let r=shoulder;r<count;r++) terrace(f,r,x,width);
        }
        box(bronze,0,(belt+roofline+2.018)/2,.522,2*spire,roofline+2.817-belt,1.187,f);
        for (const s of signs) {
          const x=spire*s*.484;
          sheet(cap,f,belt+.274,roofline+.082,x-spire*.371,x+spire*.371,1.172,51,shoulder,53,count);
          rib(f,s*spire*.924,.274,1.294,belt-.446,roofline+1.678,true);
          rib(f,s*spire*.116,.233,1.351,belt-.628,roofline+2.736,true);
          box(brass,s*spire*.924,(belt+roofline)*.5+.671,1.347,.099,roofline-belt+1.414,.108,f);
          box(brass,s*spire*.116,(belt+roofline)*.5+.824,1.394,.087,roofline-belt+2.972,.089,f);
          box(rail,s*spire*.531,roofline+.719,1.188,.164,2.128,.344,f);
        }
        rib(f,0,.438,1.584,belt-1.316,roofline+3.371,true);
      }

      function flank(f: Face, side: number) {
        const middle = d*(tall ? .163 : .174);
        windows(f,0,2*middle,Math.round(middle*1.497),side<0?102:126);
        for (let r=0;r<count;r++) {
          const y = level(r);
          sheet(stone,f,y-.377,y+.489,-middle,middle,.231);
          sheet(bronze,f,y+.434,y+.529,-middle,middle,.259);
        }
        for (const s of signs) {
          rib(f,s*(middle+.263),.538,.557,podium-.446,roofline+.589);
          rib(f,s*(middle+.716),.171,.321,podium-.382,roofline+.292,true);
          const x = s*(d/2-1.297);
          windows(f,x,1.298,1,(side < 0 ? 110 : 132)+(s+1));
          rib(f,s*(d/2-.286),.516,.41,podium,roofline+.437);
          const upper = middle+1.251;
          const width = d/2 - 2.117 - upper;
          windows(f,s*(upper+width/2), width,2,(side<0?113:135)+(s+1),shoulder);
          rib(f,s*(upper+width/2),.117,.234,belt,roofline+.281,true);
          rib(f,s*middle*.472,.141,.188,podium,roofline-.45,true);
          if (tall) {
            const head = (belt+roofline)/2;
            box(bronze,s*middle*.663,head+.701,.387,.341,roofline-belt+1.816,.841,f);
            box(brass,s*middle*.663,head+.705,.829,.104,roofline-belt+1.608,.118,f);
            box(bronze,s*middle*.426,roofline-2.11,.346,.198,6.627,.719,f);
          }
        }
      }

      for (const s of signs) {
        const a = broad(s), b = end(s);
        lobby(a,w,s<0,podium);
        lobby(b,d,false,podium);
        frontWindows(a,s<0);
        flank(b,s);
        for (const [f,span] of [[a,w],[b,d]] as const) {
          cornice(f,span,belt-.131,1.064);
          cornice(f,span,belt-rise-.139,.943);
          cornice(f,span,roofline-.032,1.053);
        }
      }
      // Two stepped housings flank a central service lantern. Their
      // projecting blades are visible in the line of sight from the river.
      box(roof,0,roofline+.074,0,w-.315,.163,d-.37,at);
      box(bronze,0,roofline+.753,0,w*.487,1.528,d*.564,at);
      box(base,0,roofline+1.588,0,w*.501,.237,d*.579,at);
      box(bronze,0,roofline+1.876,0,w*.227,1.337,d*.609,at);
      box(roof,0,roofline+2.596,0,w*.241,.195,d*.624,at);
      for (const s of signs) {
        box(base,w*.354*s,roofline+.607,0,w*.172,1.103,d*.606,at);
        for (let i=-2;i<=2;i++)
          box(roof,w*.354*s,roofline+1.181,d*.101*i,w*.141,.164,d*.068,at);
        for (let i=-4;i<=4;i++) {
          const height = (tall ? 3.382 : 2.734)-Math.abs(i)*.438;
          box(bronze,i*.691,roofline+height/2+.091,s*d*.413,.302,height,d*.178,at);
        }
        if (tall) {
          box(base,s*w*.417,roofline+.363,0,w*.087,.618,d*.784,at);
          for (let i=-3;i<=3;i++) {
            const h=2.269-Math.abs(i)*.365;
            box(bronze,s*w*.466,roofline+.119+h/2,i*1.06,.479,h,.366,at);
          }
          box(bronze,s*w*.464,roofline+.964,0,.218,.099,6.744,at);
        }
      }
    }
    for (const [i,id] of baotunLots.entries()) tower(id,[31,31,19,20][i],i*161);
    return k.axes([0,0],[1,0]).build();
  },
};
