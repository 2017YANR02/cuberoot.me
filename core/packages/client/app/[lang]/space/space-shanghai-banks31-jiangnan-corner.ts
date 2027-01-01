import { ShapeGeometry } from 'three';
import { front, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { shanghaiShape } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { baotunLots, campusAngle, campusOrigin, cornerKey, cornerPoint, cornerPodium, cornerTowers }
  from './space-shanghai-banks31-jiangnan-plan';

// The school aerial resolves two different brick-red blocks. The long
// slab steps back towards Baotun Road. On the shorter block the curved
// plinth is low, not a continuation of all the upper storeys.
// https://www.biwuke.com/Public/Home/images/multimage/166451074353087.jpg
// https://www.biwuke.com/Public/Home/images/multimage/166451074389118.jpg
export const baotunCorner: ShanghaiSite = {
  key: cornerKey, ways: [], requires: baotunLots,
  build(lots,material) {
    const k=yard('Baotun Corner Apartments',campusOrigin,lots,material);
    const {box,paint,foundation,g}=k;
    const local=k.axes([0,0],[Math.cos(campusAngle),Math.sin(campusAngle)]);
    const clay=paint('Brick panels',0x985954,.086,.715,.108,'brick');
    const trim=paint('Pale balcony edges',0xe1d8c8,.077,.619,.127,'cladding');
    const concrete=paint('Window returns',0xbab4a9,.087,.712,.096,'ashlar');
    const dark=paint('Enamelled steel',0x414649,.445,.451,.084);
    const silver=paint('Aluminium frames',0xaeb6b9,.451,.391,.101,'aluminium');
    const glazing=paint('Apartment glass',0x4d616c,.411,.202,.049);
    const guard=paint('Smoke grey rails',0x667e82,.437,.159,.025);
    curtain(glazing.material,'apartment');
    architecturalGlass(guard.material);
    const soffit=paint('Ventilated screen',0x707c81,.368,.412,.084,'louvre');
    const roof=paint('Flat roofs',0x88827d,.073,.741,.061,'terrace');
    const shop=paint('Lobby glazing',0x364955,.423,.218,.044,'glass');
    const granite=paint('Grey plinth',0x6c6a67,.125,.634,.097,'promenade');
    const lamp=paint('Porch lights',0xffda91,.154,.376,1.869);

    function plinth(f: Face, span: number, h: number, entry: boolean) {
      box(granite,0,.253,.069,span+.028,.621,.168,f);
      box(trim,0,h-.263,.164,span+.374,.523,.406,f);
      box(silver,0,h-.614,.172,span+.284,.146,.458,f);
      if (span<1.776) return;
      const n=Math.max(1,Math.round(span/3.815)),pitch=(span-.316)/n;
      for (let i=0;i<n;i++) {
        const u=(i+.5-n/2)*pitch,w=pitch-.324;
        const door=entry && i===Math.floor((n-1)/2);
        if (door) {
          box(dark,u,1.858,.127,w+.103,3.716,.271,f);
          for (const s of signs) {
            box(shop,u+s*w*.238,1.765,.329,w*.448,3.056,.157,f);
            box(silver,u+s*.128,1.623,.478,.061,.813,.132,f);
            dark.strut(f(u+s*w*.353,3.648,.199),f(u+s*w*.353,3.323,1.358),.077);
          }
          box(dark,u,3.31,.827,w+.893,.193,1.747,f);
          box(silver,u,3.418,.837,w+.953,.118,1.817,f);
          box(lamp,u,3.171,1.305,w*.746,.086,.133,f);
          foundation(granite,u,.233,.627,w+.621,1.406,f);
          foundation(concrete,u,.101,1.556,w+.777,.459,f);
        } else {
          sheet(shop,f,.572,h-.836,u-w/2,u+w/2,.092,0,0,3,1);
          for (const s of signs)
            box(silver,u+s*w*.16,(h-.276)/2,.115,.074,h-1.454,.142,f);
          box(dark,u,2.889,.164,w,.083,.171,f);
          box(concrete,u,.584,.136,w+.173,.107,.287,f);
        }
      }
      for (let i=0;i<=n;i++) box(concrete,(i-n/2)*pitch,h/2,.138,.302,h+.036,.367,f);
    }

    // Project a shallow bow in front of the apartment windows. The slab
    // carries a sill, a metal rail and grey glass with independent normals.
    function balcony(f: Face, x: number, w: number, y: number) {
      const point=(i: number,h: number,extra=0): Vec3=>{
        const t=i*.5-1;
        return f(x+w*t/2,y+h,.344+.622*(1-t*t)+extra);
      };
      for (let i=0;i<4;i++) {
        trim.quad(point(i+1,-.111),point(i+1,.106),point(i,.106),point(i,-.111));
        const behind=(j: number,h: number)=>f(x+w*(j*.5-1)/2,y+h,.046);
        concrete.quad(behind(i,.107),point(i,.107),point(i+1,.107),behind(i+1,.107));
        concrete.quad(behind(i+1,-.111),point(i+1,-.111),point(i,-.111),behind(i,-.111));
        guard.quad(point(i+1,.174,-.077),point(i+1,.967,-.077),point(i,.967,-.077),point(i,.174,-.077));
        silver.quad(point(i+1,.956,-.06),point(i+1,1.034,-.06),point(i,1.034,-.06),point(i,.956,-.06));
      }
      for (const side of signs) {
        const u=x+side*w*.49;
        silver.strut(f(u,y+.111,.237),f(u,y+1.018,.237),.081);
      }
    }

    function windows(f: Face, span: number, low: number, high: number, seed: number,
      bow: boolean, service: boolean) {
      const n=Math.max(1,Math.round((span-.489)/3.792));
      const rise=(high-low)/16;
      box(trim,0,high-.259,.134,span+.31,.427,.324,f);
      box(trim,0,high-2*rise-.023,.123,span+.252,.202,.316,f);
      if (span<2.23) return;
      const pitch=(span-.516)/n;
      for (let j=0;j<n;j++) {
        const u=(j+.5-n/2)*pitch,w=pitch-(pitch>3.623 ? .834 : .558);
        const out=bow && (n<=2 || j===0 || j===n-1);
        const vent=service && j===0 && w>1.553;
        const side=vent ? w*.268 : 0;
        const l=u-w/2,r=u+w/2-side;
        if (out) sheet(concrete,f,low,high-.458,l-.127,r+.115,.022);
        const panes=Math.max(2,Math.round((r-l)/.794));
        const start=seed+6*j;
        for (let i=0;i<16;i++) {
          const bottom=low+i*rise;
          const y=bottom+(out ? .249 : .713),t=bottom+rise-.512;
          sheet(dark,f,y-.092,t+.08,l-.079,r+.081,.049);
          sheet(glazing,f,y,t,l,r,.093,start,i+2,start+panes,i+3);
          sheet(silver,f,y+.423,y+.478,l,r,.155);
          if (vent) {
            sheet(soffit,f,y-.086,t+.094,r+.154,u+w/2+.14,.085);
            sheet(dark,f,y-.115,y+.029,r+.139,u+w/2+.154,.158);
          }
          if (out) balcony(f,u,w+.301,bottom);
          else {
            sheet(trim,f,y-.207,y-.081,l-.13,u+w/2+.184,.178);
            if (i<4 || i===15)
              box(trim,u,y-.193,.219,w+.371,.117,.454,f);
          }
        }
      }
      for (let j=0;j<=n;j++) {
        const u=(j-n/2)*pitch;
        if (j===0 || j===n || (bow && j===1))
          box(trim,u,(low+high)/2,.156,.232,high-low,.349,f);
        else sheet(concrete,f,low,high-.113,u-.061,u+.062,.124);
      }
    }

    // End piers project above the roof slab. The two lift heads on the
    // long building and the smaller cross block have separate roof frames.
    function cap(f: Face, x: number, z: number, w: number, d: number, y: number) {
      box(concrete,x,y+1.553,z,w,3.114,d,f);
      box(roof,x,y+3.259,z,w+.497,.327,d+.387,f);
      for (const s of signs) {
        const at: Face=(u,h,v=0)=>f(x+s*u,h,z+s*(d/2+v));
        box(soffit,0,y+1.737,.092,w*.623,1.771,.197,at);
        for (const t of signs) {
          const u=t*(w/2-.388);
          box(trim,u,y+2.281,.124,.569,4.587,.734,at);
          box(trim,u,y+4.418,-d/4,.343,.331,d/2+.516,at);
        }
        box(trim,0,y+4.492,.133,w+.037,.333,.407,at);
      }
    }

    // Cap each shell with a single roof face behind its parapet. Stacking
    // two identical extrusions leaves coincident surfaces at the join.
    function shell(points: Plan, bottom: number, top: number) {
      g.extrude({points},bottom,top-bottom-.033,clay.material);
      g.add(new ShapeGeometry(shanghaiShape({points})).rotateX(-Math.PI/2),roof.material,[0,top,0]);
    }
    const base=cornerPodium;
    shell(base.points,footing,base.h+.176);
    sides(base.points,(a,b,i,span)=>{
      const f=front(a,b);
      if (i!==0 && i!==1 && i!==2) plinth(f,span,base.h,i===6 || i===10 || i===15);
      box(trim,0,base.h+.107,.088,span+.264,.291,.326,f);
      if (i<10 || i===17) return;
      const count=Math.ceil(span/1.846);
      for (let j=0;j<count;j++) {
        const x=span*(j/count-.5);
        box(silver,x,base.h+.738,.044,.093,1.182,.122,f);
      }
      box(dark,0,base.h+1.281,.043,span+.018,.082,.132,f);
      sheet(guard,f,base.h+.323,base.h+1.217,-span/2,span/2,.046);
    });
    for (const [index,{points,h}] of cornerTowers.entries()) {
      const bottom=index===0 ? footing : base.h+.115;
      const low=index===0 ? 4.216 : base.h+.221;
      shell(points,bottom,h+.156);
      sides(points,(a,b,i,span)=>{
        const f=front(a,b);
        if (index===0) plinth(f,span,low,i===2 || i===9 || i===18 || i===22);
        const bow=index===0 ? [2,6,12,18,20].includes(i) : [3,11].includes(i);
        const vent=index===0 ? [0,6,9,14,19,23].includes(i) : [4,17].includes(i);
        windows(f,span,low,h,27*index+i*3,bow,vent && !bow);
        box(trim,0,h+.357,.019,span+.178,.651,.214,f);
        box(roof,0,h+.71,.026,span+.212,.12,.294,f);
      });
      const axis: Face=(x,y,z=0)=>{
        const [a,b]=cornerPoint(index,x,z);
        return [a,y,b];
      };
      if (index===0) {
        cap(axis,-11.497,5.976,6.584,6.155,h+.13);
        cap(axis,10.124,-1.991,8.419,5.951,h+.13);
      } else cap(axis,.392,-2.383,6.63,5.63,h+.13);
      for (const [x,z] of index===0 ? [[-20,2.464],[-3.62,.508],[20.621,-4.992]] : [[.495,4.195]]) {
        box(soffit,x,h+.573,z,3.154,.821,1.717,axis);
        box(silver,x,h+1.025,z,3.341,.138,1.838,axis);
        for (const s of signs) box(dark,x+s*.716,h+1.122,z,.986,.092,.931,axis);
      }
    }
    return local.build();
  },
};
