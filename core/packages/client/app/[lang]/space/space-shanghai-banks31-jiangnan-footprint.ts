import { printSign } from './space-bund-chen-square-inscriptions';
import { localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { footing, lattice, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { footprintFrame } from './space-shanghai-banks31-jiangnan-footprint-frame';
import { footprintAngle, footprintOrigin, footprintWay } from './space-shanghai-banks31-jiangnan-workshops-plan';

// Western welding hall. The street entrance is at the unroofed end,
// towards Mengzi Road. The west and east truss sheds of Jiangnan are
// different buildings. The Ship Pavilion belongs to the latter.
// https://www.thepaper.cn/newsDetail_forward_9344292
// https://www.shanghaimuseum.net/mu/asset1/20150521/1e031b1d-8f28-4191-8b77-472692ebaf2d.pdf#page=91
// https://n.sinaimg.cn/front/381/w1268h713/20190314/h05X-hufnxfn3831454.jpg
export const cityFootprint: ShanghaiSite = {
  key:'jiangnanFootprint', ways:[footprintWay],
  build(lots,material,font) {
    const k=yard('Jiangnan Pavilion of Footprint',footprintOrigin,lots,material);
    const {g,box,foundation,paint}=k;
    const survey=k.axes([0,0],[Math.cos(footprintAngle),Math.sin(footprintAngle)]);
    const points=survey.plan(footprintWay);
    if(points.length!==4 || points[2][0]<125 || points[0][1]<62)
      throw new Error('Check the west welding hall footprint and roof grid');
    const length=points[2][0],d=points[0][1],half=d/2;
    const steel=paint('Painted steelwork',0x53676d,.446,.513,.067);
    const zinc=paint('Exposed zinc',0x929c9c,.553,.39,.086,'aluminium');
    const pale=paint('Corrugated cladding',0xb4b7b0,.431,.463,.08,'cladding');
    const seam=paint('Folded ribs',0x7c8583,.472,.421,.074);
    const slate=paint('Blue grey siding',0x4a555b,.246,.588,.069,'cladding');
    const dark=paint('Recessed joints',0x242b31,.344,.509,.054);
    const glass=paint('Smoked glazing',0x30434c,.496,.177,.046,'glass');
    const bronze=paint('Louvre blades',0x938d7f,.384,.497,.074,'louvre');
    const deck=paint('Welding floor',0x88857d,.072,.863,.086,'promenade');
    const roof=paint('Roof sheets',0xb7ae9e,.239,.652,.069,'terrace');
    const letters=paint('Raised aluminium type',0xe6e3d7,.338,.352,.334);
    const lamps=paint('Portal lights',0xffdfae,.071,.463,2.05);
    g.extrude({points},footing,.17-footing,deck.material);

    // The original plan includes the west apron and two open crane
    // aisles. Close the ground at its existing perimeter. Step the upper
    // walls back to match the visible strips either side of the roof.
    const front=20.415,back=122.877,wall=10.738;
    const eave=27.802,ridge=29.734;
    foundation(slate,(front+back)/2,eave,half,back-front,d-2*wall);
    const west: Face=localFace(0,0,Math.PI/2);
    function flutes(face:Face,lo:number,hi:number,a:number,b:number,out:number,
      spacing=.367,profile=seam) {
      const n=Math.floor((b-a)/spacing);
      for(let j=1;j<n;j++) {
        const u=a+j*(b-a)/n;
        sheet(profile,face,lo,hi,u-.032,u+.032,out);
      }
    }
    function grilles(face:Face,u:number,w:number,y:number,h:number,out:number,n:number) {
      const a=u-w/2,b=u+w/2;
      sheet(dark,face,y,y+h,a,b,out+.011);
      for(let j=0;j<n;j++) {
        const lo=y+j*h/n;
        sheet(bronze,face,lo,lo+h*.787/n,a,b,out+.078);
      }
      for(const x of [a,b])box(seam,x,y+h/2,out+.083,.158,h+.087,.178,face);
      for(const v of [y,y+h])box(zinc,u,v,out+.084,w+.151,.137,.179,face);
    }
    function doors(face:Face,a:number,b:number,out:number,h:number,n:number) {
      const span=(b-a)/n;
      sheet(glass,face,.245,h,a,b,out);
      for(let i=0;i<=n;i++) {
        const u=a+i*span;
        box(dark,u,(h+.204)/2,out+.064,.115,h-.162,.229,face);
        if(i===n)continue;
        const v=u+span/2;
        box(zinc,v,1.849,out+.093,.085,3.242,.15,face);
        for(const s of signs)box(zinc,v+s*.165,1.751,out+.168,.052,.941,.056,face);
        box(lamps,v,3.24,out+.16,.458,.134,.05,face);
      }
      for(const y of [.253,3.421,h])box(zinc,(a+b)/2,y,out+.092,b-a+.155,.144,.181,face);
    }

    // The sign sits on the upper silver fascia. The left half of the
    // ground vestibule is opaque, with the doors recessed on the right.
    box(dark,15.249,12.92,half,10.573,11.989,d-15.324);
    box(pale,14.814,22.433,half,11.778,10.738,d-5.012);
    box(zinc,8.864,17.048,half,.253,.242,d-4.811);
    box(zinc,8.853,27.81,half,.253,.229,d-4.801);
    flutes(west,17.141,27.736,2.561,d-2.561,-8.878,.304);
    sheet(glass,west,7.632,16.787,11.637,49.363,-9.934);
    for(let i=0;i<15;i++) {
      const z=11.632+2.696*i;
      box(dark,9.868,12.281,z,.204,9.261,.137);
    }
    for(const y of [7.88,13.816,16.813])box(dark,9.851,y,30.434,.223,.206,37.826);
    for(const [a,b] of [[2.32,11.527],[49.647,d-1.874]]) {
      const u=(a+b)/2;
      box(bronze,13.206,13.681,u,10.428,11.684,b-a);
      grilles(west,u,b-a,7.897,11.579,-7.961,40);
      const face=localFace(13.206,a,Math.PI);
      grilles(face,0,10.368,7.918,11.492,0,40);
      for(const t of [a+.718,b-.763]) {
        foundation(steel,10.056,8.127,t,.551,.603);
        foundation(zinc,10.056,.952,t,.739,.788);
      }
    }
    foundation(slate,15.669,8.131,half,10.824,d-11.977);
    foundation(pale,8.752,8.953,15.038,9.927,17.92);
    box(pale,8.752,8.209,35.157,9.927,1.476,22.371);
    foundation(pale,8.752,8.944,46.794,9.927,1.617);
    flutes(west,.207,8.86,6.142,23.937,-3.743,.303);
    flutes(west,7.543,8.887,24,45.927,-3.742,.303);
    flutes(west,.214,8.872,45.971,47.579,-3.743,.303);
    for(const y of [8.944,.232])box(zinc,3.737,y,26.845,.316,.15,41.683);
    for(const z of [24.149,45.895])box(zinc,4.21,3.894,z,1.239,7.426,.292);
    box(dark,6.375,7.363,35.023,5.211,.273,21.691);
    for(let i=0;i<7;i++)box(lamps,4.785,7.206,25.724+3.108*i,.386,.083,1.147);
    doors(west,24.236,45.826,-6.308,7.225,7);
    for(const z of [4.927,50.811,60.59]) {
      box(deck,4.147,.366,z,1.286,.412,1.353);
      box(steel,4.147,4.952,z,.476,9.044,.489);
      box(zinc,4.147,8.592,z,.814,1.078,.817);
      box(lamps,4.147,8.031,z,.853,.138,.849);
    }
    for(let i=0;i<2;i++) {
      foundation(deck,-.35-i*.673,.124-i*.108,half,.715,d-1.342);
      box(zinc,-.691-i*.673,.109-i*.108,half,.058,.078,d-1.338);
    }

    const label=(u:number,y:number,w:number,h:number,text:string)=>{
      printSign(g,west,font,text,[u+.064,y-.081,-8.735],w,h,dark.material);
      printSign(g,west,font,text,[u,y,-8.656],w,h,letters.material);
    };
    const centre=29.688;
    label(centre-8.784,23.793,2.426,2.635,'城');
    label(centre-4.392,23.793,2.411,2.635,'市');
    label(centre+8.784,23.793,2.417,2.635,'馆');
    // The local city font lacks 足 and 迹. Work on a ten-unit grid
    // so the two hand-drawn characters have the same cap height.
    const glyph=(u:number,paths:number[][])=>{
      for(const chain of paths) {
        const outline=(dx:number,dy:number,out:number)=>Array.from({length:chain.length/2},
          (_,i)=>west(u+(chain[i*2]-5)*.268+dx,23.793+(5-chain[i*2+1])*.285+dy,out));
        const shadow=outline(.066,-.086,-8.772);
        for(let i=1;i<shadow.length;i++) lattice(dark,shadow[i-1],shadow[i],.154,[-1,0,0]);
        letters.chain(outline(0,0,-8.674),.157);
      }
    };
    glyph(centre,[[1.758,.63,8.357,.63,8.357,4.157,1.758,4.157,1.758,.63],
      [5.14,4.152,5.14,8.397],[5.15,6.14,8.717,6.14],[2.427,5.61,1.858,7.962,.68,9.475],
      [2.061,7.055,3.85,8.572,6.157,9.14,9.647,9.14]]);
    glyph(centre+4.392,[[.846,.517,2.294,2.083],[.296,4.118,1.897,4.118,1.897,7.979],
      [.293,9.173,1.847,7.979,4.588,9.05,9.66,9.05],[5.261,.332,6.483,1.565],
      [2.705,2.33,9.727,2.33],[5.048,2.369,5.048,4.893,4.682,6.656,3.446,7.906],
      [6.928,2.331,6.928,7.72,5.667,7.72],[3.959,3.959,2.925,6.236],[8.355,3.95,9.516,6.398]]);
    label(centre-6.528,20.922,6.476,1.511,'Pavilion');
    label(centre-.628,20.922,1.637,1.494,'of');
    label(centre+5.572,20.787,8.464,1.753,'Footprint');

    // Main folded sheet roof, with the two side aisles open between
    // the entrance, central stair tower and the pale east services wing.
    for(const s of signs) {
      const a=half+s*(half-wall),outer=s<0 ? .317 : d-.317;
      const left=s<0 ? back : front;
      const right=s<0 ? front : back;
      roof.quad([left,eave,a],[right,eave,a],[right,ridge,half],[left,ridge,half],0,0,back-front,half-wall);
      for(let i=1;i<96;i++) {
        const x=front+(back-front)*i/96;
        lattice(seam,[x,eave+.046,a],[x,ridge+.046,half],.063,[0,1,0]);
      }
      box(zinc,(front+back)/2,eave,a,back-front+.321,.274,.374);
      box(pale,54.161,14.069,(a+outer)/2,13.071,27.973,Math.abs(a-outer)+.112);
      box(zinc,54.162,28.083,(a+outer)/2,13.319,.296,Math.abs(a-outer)+.308);
      const tower=localFace(54.16,outer,s<0 ? Math.PI : 0);
      flutes(tower,1.064,27.872,-6.423,6.423,.096);
      const rear=localFace((back+length)/2,s<0 ? .105 : d-.105, s<0 ? Math.PI : 0);
      flutes(rear,.257,26.873,-5.281,5.281,.048);
      grilles(rear,0,6.481,14.119,4.053,.144,14);
      box(slate,0,3.898,.123,10.63,7.47,.238,rear);
      doors(rear,1.716,4.318,.308,4.411,2);
      box(steel,2.976,4.711,.701,3.287,.177,1.286,rear);
      box(slate,0,4.334,.131,11.635,8.319,.289,tower);
      doors(tower,-2.625,2.625,.362,5.607,2);
      grilles(tower,0,7.689,12.071,3.367,.121,14);
      const face=localFace(0,a,s<0 ? Math.PI : 0);
      for(const [x0,x1,n] of [[front,47.586,4],[60.773,back,9]]) {
        const b=(x1-x0)/n;
        const u=s*(x1+x0)/2;
        box(pale,u,24.881,.298,x1-x0,5.778,.84,face);
        flutes(face,22.091,27.732,u-(x1-x0)/2,u+(x1-x0)/2,.753);
        box(dark,u,19.702,.128,x1-x0,4.931,.36,face);
        box(pale,u,12.326,.167,x1-x0,9.767,.418,face);
        flutes(face,7.647,17.048,u-(x1-x0)/2,u+(x1-x0)/2,.396,.483);
        for(let j=0;j<n;j++) {
          const q=s*(x0+b*(j+.5));
          sheet(glass,face,17.435,21.809,q-b/2+.146,q+b/2-.146,.339);
          box(dark,q,19.527,.395,.098,4.327,.124,face);
          box(zinc,q-b/2+.05,8.829,.449,.286,17.145,.511,face);
          if(j%4===0)doors(face,q-1.623,q+1.623,.276,4.835,2);
          else grilles(face,q,b-1.373,.646,4.189,.083,15);
          box(steel,q,5.618,.754,b-.783,.177,1.419,face);
          box(lamps,q,5.49,.942,.714,.076,.239,face);
        }
      }
      // The projecting edge of the fascia needs a continuous return.
      box(pale,14.704,22.449,s<0 ? 2.474 : d-2.474,11.733,10.756,.157);
      const end=(x:number,reverse:boolean,m:Members)=>{
        const middle=[x,ridge,half] as const;
        const z0=s<0 ? a : half,z1=s<0 ? half : a;
        if(reverse)m.triangle([x,eave,z1],[x,eave,z0],[...middle]);
        else m.triangle([x,eave,z0],[x,eave,z1],[...middle]);
      };
      end(front,false,pale);
      end(back,true,pale);
    }
    zinc.strut([front-.138,ridge,half],[back+.171,ridge,half],.248,4,.256);

    const east=localFace(length,half,-Math.PI/2);
    foundation(pale,(length+back)/2,26.918,half,length-back+.164,d-.211);
    box(zinc,(length+back)/2,27.066,half,length-back+.325,.364,d-.067);
    flutes(east,.283,26.911,-half+.151,half-.151,.127,.437);
    box(slate,0,4.056,.167,d-.379,7.85,.247,east);
    for(const u of [-24.934,-15.923,15.923,24.934]) {
      grilles(east,u,7.216,.233,6.186,.302,21);
      box(steel,u,6.638,.843,7.687,.368,1.537,east);
      box(lamps,u,6.415,.894,1.307,.112,.303,east);
    }
    doors(east,-3.78,3.78,.37,5.573,3);
    grilles(east,0,19.641,10.327,11.478,.248,27);
    for(const s of signs) {
      box(seam,s*9.816,13.655,.413,.438,26.672,.486,east);
      grilles(east,s*21.438,16.486,17.471,3.751,.167,14);
    }
    for(let j=0;j<5;j++) {
      const z=half+(j-2)*4.322;
      box(dark,130.327,27.274,z,5.293,.297,3.929);
      box(seam,130.327,27.887,z,3.139,1.021,2.678);
      for(let n=-4;n<=4;n++)box(zinc,130.327,28.447,z+n*.248,3.284,.123,.128);
    }

    footprintFrame(k,d,steel,zinc,dark);
    return survey.build();
  },
};
