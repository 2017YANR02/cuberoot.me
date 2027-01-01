import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { lattice, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { baotunLots, campusAngle, campusBlocks, campusKey, campusOrigin } from './space-shanghai-banks31-jiangnan-plan';

// The garden campus behind the Baotun towers. The district survey gives
// 4.2 m on the first floor, then three storeys at 3.6 m. In the aerial
// the tile roofs frame two separate courts with a tall pavilion between.
// https://www.biwuke.com/Public/Home/images/multimage/166451074353087.jpg
// https://n.sinaimg.cn/sinakd20210901s/488/w1253h835/20210901/1660-f605bf58bb8ca2c43732e72271f66b52.jpg
export const gardenCampus: ShanghaiSite = {
  key: campusKey, ways: [], requires: baotunLots,
  build(lots, material) {
    const k = yard('Bansongyuan Garden Campus', campusOrigin, lots, material);
    const { box, paint, foundation, post } = k;
    const finish = k.axes([0,0],[Math.cos(campusAngle),Math.sin(campusAngle)]);
    const stone = paint('Sandstone piers', 0xd4c5aa, .088, .641, .127, 'cladding');
    const cornice = paint('Limestone mouldings', 0xe6d7b9, .083, .619, .146, 'ashlar');
    const base = paint('Grey base', 0x696563, .076, .641, .096, 'promenade');
    const terracotta = paint('Burnt tile', 0x995f4e, .103, .686, .081, 'terrace');
    const tile = paint('Tile ridges', 0x794438, .092, .724, .071);
    const brick = paint('Recessed brickwork', 0x78483b, .067, .693, .084, 'brick');
    const rail = paint('Patinated bronze', 0x453a36, .437, .457, .076, 'bronze');
    const cap = paint('Louvred vents', 0x515554, .314, .508, .073, 'louvre');
    const glass = paint('Classroom panes', 0x415762, .379, .192, .045, 'glass');
    const lead = paint('Roof flashings', 0x9c978e, .412, .473, .081, 'aluminium');
    const light = paint('Porch fixtures', 0xffdc9f, .127, .392, 1.827);

    function portico(f: Face, u: number, w: number) {
      box(rail,u,1.859,.111,w,3.79,.227,f);
      const pitch = (w-.216)/4;
      for (let j=0;j<4;j++) {
        const x=u+(j-1.5)*pitch;
        sheet(glass,f,.289,3.141,x-pitch*.454,x+pitch*.454,.269);
      }
      sheet(glass,f,3.226,3.613,u-w/2+.146,u+w/2-.146,.26,0,0,4,1);
      box(rail,u,3.623,.876,w+1.482,.215,2.16,f);
      box(lead,u,3.748,.887,w+1.563,.092,2.263,f);
      for (const s of signs) {
        const x=u+s*(w/2+.391);
        foundation(stone,x,3.661,1.619,.427,.451,f);
        foundation(base,x,.577,1.619,.589,.578,f);
        box(cornice,x,3.467,1.619,.668,.226,.639,f);
        box(lead,u+s*.134,1.562,.37,.048,1.039,.144,f);
        box(light,u+s*.692,3.474,1.113,.381,.092,.191,f);
      }
      foundation(base,u,.275,.713,w+.283,1.539,f);
      foundation(stone,u,.135,1.711,w+.354,.495,f);
    }

    function elevation(f: Face, span: number, floors: number, h: number, end: boolean, entry = false) {
      const count = Math.max(2, Math.round((span-1.7)/(end ? 4.289 : 4.798)));
      const bay = (span-1.227)/count;
      const opening = Math.min(bay-(end ? 1.334 : 1.118), 4.318);
      const top = floors===4 ? 14.141 : h-.673;
      box(base,0,.304,.127,span+.537,.863,.33,f);
      box(stone,0,4.039,.159,span+.641,.307,.375,f);
      box(cornice,0,h-.458,.217,span+.852,.397,.474,f);
      box(cornice,0,h-.151,.277,span+1.117,.329,.627,f);
      for (let i=0;i<count;i++) {
        const u=(i+.5-count/2)*bay;
        const l=u-opening/2, b=u+opening/2;
        sheet(brick,f,.812,top,l-.11,b+.11,.052);
        for (let row=0;row<floors;row++) {
          if (entry && !row && i===Math.floor((count-1)/2)) {
            portico(f,u,Math.min(3.897,bay-.691));
            continue;
          }
          const y=row===0 ? .956 : 4.969+(row-1)*3.6;
          const hi=y+(row===0 ? 2.649 : 1.946);
          sheet(rail,f,y-.121,hi+.123,l-.089,b+.088,.099);
          const panes=opening>3.1 ? 4 : 3;
          sheet(glass,f,y,hi,l,b,.141,0,row,panes,row+1);
          for (let j=1;j<panes;j++) {
            const x=l+j*opening/panes;
            sheet(rail,f,y,hi,x-.044,x+.044,.219);
          }
          sheet(rail,f,hi-.633,hi-.551,l,b,.251);
          box(cornice,u,y-.101,.18,opening+.318,.133,.312,f);
        }
      }
      for (let i=0;i<=count;i++) {
        const u=bay*(i-count/2);
        box(stone,u,h/2,.154,.583,h,.37,f);
        box(cornice,u,top-.164,.216,.874,.33,.499,f);
        if (end || i===0 || i===count)
          box(cornice,u,h/2,.31,.163,h-.71,.146,f);
      }
    }

    // The two rake edges return into the eaves. Both triangular gables
    // continue down to the masonry, with a recessed vent just below the ridge.
    function roof(at: Face, w: number, d: number, h: number, pitch: number) {
      const a = w/2+.473, b = d/2+.493;
      const top = h+pitch, eave=h+.101;
      for (const s of signs) {
        const side = d/2*s;
        const gable: Face = (u,y,v=0) => at(s*(w/2+v),y,-s*u);
        stone.triangle(gable(-d/2,h),gable(d/2,h),gable(0,top));
        const a0=at(-s*a,eave,s*b),a1=at(s*a,eave,s*b);
        const a2=at(s*a,top,0),a3=at(-s*a,top,0);
        terracotta.quad(a0,a1,a2,a3,0,0,d/2,w);
        tile.strut(a0,a1,.174,4,.144);
        for (let i=1;i<Math.round(w/.61);i++) {
          const x=-a+i*2*a/Math.round(w/.61);
          lattice(tile,at(x,top+.033,0),at(x,eave+.033,s*b),.048,[0,1,0]);
        }
        for (let i=1;i<9;i++) {
          const v=b*s*i/9, y=top+(eave-top)*i/9+.017;
          lattice(tile,at(-a,y,v),at(a,y,v),.039,[0,1,0]);
        }
        for (const sign of signs) {
          const left=gable(sign*b,eave,.258),right=gable(0,top,.258);
          cornice.strut(left,right,.393,4,.336);
          tile.strut(gable(sign*b,eave+.065,.403),gable(0,top+.088,.403),.205);
        }
        if (pitch>2.29) {
          box(cornice,0,h+1.012,.086,1.413,1.621,.212,gable);
          box(cap,0,h+.97,.204,.957,1.294,.145,gable);
          for (let i=0;i<6;i++)
            sheet(rail,gable,h+.387+i*.207,h+.438+i*.207,-.482,.482,.31);
        }
        for (const sign of signs)
          lead.strut(at(sign*(w/2-.417),.23,side+s*.443),
            at(sign*(w/2-.417),h+.109,side+s*.443),.157,6);
      }
      box(tile,0,top+.073,0,2*a+.178,.205,.406,at);
    }

    for (const [i, block] of campusBlocks.slice(0,4).entries()) {
      const {x,z,w,d,h,angle}=block, at=localFace(x,z,angle);
      foundation(stone,0,h,0,w,d,at);
      for (const s of signs) {
        const f: Face = (u,y,v=0) => at(s*u,y,s*(d/2+v));
        const end: Face = (u,y,v=0) => at(s*(w/2+v),y,-s*u);
        if (i!==2 || s<0) elevation(f,w,4,h,false,(i===0 || i===1) && s>0);
        if (i===2 || i===3 || (i===0 && s<0))
          elevation(end,d,4,h,true,s>0);
      }
      roof(at,w,d,h,i===0 ? 3.794 : 3.017);
    }

    const gallery=campusBlocks[4], tower=campusBlocks[5], link=campusBlocks[6];
    const spine=localFace(gallery.x,gallery.z,0);
    foundation(stone,0,gallery.h,0,gallery.w,gallery.d,spine);
    box(lead,0,gallery.h+.083,0,gallery.w-.694,.17,gallery.d-.338,spine);
    for (const s of signs) {
      const f: Face = (u,y,v=0) => spine(s*(gallery.w/2+v),y,-s*u);
      elevation(f,gallery.d-.283,4,gallery.h,false);
      box(stone,s*(gallery.w/2-.114),gallery.h+.343,0,.275,.771,gallery.d,spine);
    }
    box(lead,0,gallery.h+.413,-.862,5.647,.554,18.288,spine);
    box(glass,0,gallery.h+.723,-.864,5.273,.148,17.932,spine);
    for (let i=-6;i<=6;i++) box(lead,0,gallery.h+.812,i*1.436-.862,5.343,.078,.114,spine);
    foundation(stone,link.x,link.h,link.z,link.w,link.d);
    box(base,link.x,link.h+.197,link.z,link.w+.23,.418,link.d+.381);
    for (const s of signs) elevation((u,y,v=0)=>[link.x+s*u,y,link.z+s*(link.d/2+v)],
      link.w-.246,3,link.h,false);

    // Square belvedere with four sloping roof facets and a metal finial.
    // This is a solid exterior shell in the model.
    const {x,z,w,d,h}=tower;
    foundation(stone,x,h,z,w,d);
    for (const s of signs) for (const sign of signs)
      foundation(cornice,x+s*w*.433,h-.448,z+sign*d*.433,1.427,1.374);
    const apex: Vec3=[x,h+7.096,z];
    const corner=(n:number):Vec3=>[x+[-1,1,1,-1][n%4]*(w/2+.527),h+.207,
      z+[-1,-1,1,1][n%4]*(d/2+.527)];
    for (let i=0;i<4;i++) {
      const f=localFace(x,z,i*Math.PI/2);
      const opening: Face=(u,y,v=0)=>f(u,y,d/2+v);
      box(rail,0,h-2.581,.147,2.427,3.066,.324,opening);
      for (let j=0;j<7;j++)
        box(stone,0,h-3.867+j*.425,.413,2.621,.151,.363,opening);
      box(cornice,0,h-4.238,.219,3.073,.262,.542,opening);
      for (const s of signs) box(cornice,s*1.468,h-2.594,.236,.278,3.492,.564,opening);
      terracotta.triangle(corner(i),apex,corner(i+1));
      lead.strut(corner(i),apex,.137,5);
      for (let j=1;j<8;j++) {
        const t=j/8;
        const onEdge=(a:Vec3):Vec3=>[x+(a[0]-x)*t,apex[1]+(a[1]-apex[1])*t+.031,z+(a[2]-z)*t];
        tile.strut(onEdge(corner(i)),onEdge(corner(i+1)),.071,3);
      }
    }
    box(stone,x,h-.368,z,w+.591,.596,d+.592);
    box(cornice,x,h+.042,z,w+1.062,.332,d+1.073);
    post(rail,x,z,apex[1]-.389,apex[1]+1.437,.184,.038,9);
    post(lead,x,z,apex[1]-.136,apex[1]+.232,.246,.196,9);
    return finish.build();
  },
};
