import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { roofHeight, shedRoof, type Shed } from './space-shanghai-banks31-jiangnan-shed';
import { terracottaAngle, terracottaLot, terracottaOrigin } from './space-shanghai-banks31-jiangnan-ubpa-plan';

// Mario Occhiuto's B2 retains one single and one double shed. The white
// suspended lobby sits in the alley between them. The published outer
// screen uses 1.2 m recomposed terracotta panels.
// https://www.area-arch.it/en/ubpa-b2-and-c1-pavilion/
// https://www.21hu.cn/wp-content/uploads/2020/04/1586245812-1585237911-1585237817-1585236459-1585236314-746.jpg.thumb_.460x305.jpg
export const jointTwo: ShanghaiSite = {
  key:'bansongJointTwo', ways:[terracottaLot],
  build(lots,material) {
    const k=yard('UBPA B2 Terracotta Hall',terracottaOrigin,lots,material);
    const {box,paint,foundation,g}=k;
    const survey=k.axes([0,0],[Math.cos(terracottaAngle),Math.sin(terracottaAngle)]);
    const points=survey.plan(terracottaLot);
    if(points.length!==8) throw new Error('Recheck the two B2 halls');
    const red=paint('Rosso cotto',0xb36c51,.083,.689,.096,'cladding');
    const sienna=paint('Fired earthenware',0x9f5744,.068,.724,.074);
    const buff=paint('Pale terracotta',0xc58468,.076,.694,.092);
    const shade=paint('Screen recesses',0x572f2b,.086,.742,.067);
    const white=paint('Ivory plaster',0xe6ded0,.071,.654,.096,'cladding');
    const charcoal=paint('Entrance frames',0x323334,.438,.438,.065);
    const glass=paint('Foyer glazing',0x3d515c,.412,.187,.052,'glass');
    const slate=paint('Paving stone',0x797673,.112,.649,.089,'promenade');
    const roof=paint('Red roof fields',0xbb7a61,.097,.704,.098,'terrace');
    const zinc=paint('Pale rooflights',0xdccfc1,.331,.429,.125,'aluminium');
    const seam=paint('Copper flashings',0x895c4d,.357,.502,.104,'bronze');
    const glow=paint('Filtered amber lights',0xffce9b,.099,.389,1.035);

    const w=points[0][0], z1=points[5][1], z2=points[0][1], rear=points[2][1];
    const left=26.048, right=42.793, mid=(w+right)/2;
    const bays: Shed[]=[
      {left:.093,right:left,eave:15.681,peak:21.359},
      {left:right,right:mid,eave:16.008,peak:20.413},
      {left:mid,right:w-.049,eave:16.008,peak:20.413},
    ];
    const {eave}=bays[0], cap=bays[1].eave;
    // The shared base stays on the historic polygon. The upper volume
    // narrows above its recessed shopfronts as in the published section.
    g.extrude({points},footing,3.174-footing,white.material);
    box(red,(left+.094)/2,(3.09+eave)/2,z1/2,left-.094,eave-3.09,z1);
    box(red,mid,(3.082+cap)/2,(rear+z2)/2,w-.054-right,cap-3.082,z2-rear);

    function opening(f:Face,lo:number,hi:number,base:number,top:number,depth:number,n:number) {
      const c=(lo+hi)/2;
      box(charcoal,c,(top+base)/2,depth/2,hi-lo,top-base,depth+.057,f);
      sheet(glass,f,base+.116,top-.117,lo+.106,hi-.105,depth+.071,0,0,n,1);
      for(let i=1;i<n;i++) box(charcoal,lo+(hi-lo)*i/n,(base+top)/2,depth+.117,.077,top-base,.172,f);
      box(charcoal,c,top-.863,depth+.119,hi-lo,.081,.143,f);
    }
    function storefront(f:Face,a:number,b:number,count:number,centre=false,corner=false) {
      const pitch=(b-a)/count;
      for(let i=0;i<count;i++) {
        const u=a+pitch*(i+.5), w=pitch*.679;
        // The start of the old footpath touches the north-west corner.
        // Set that window flush and place the first door one bay farther in.
        if (corner && !i) {
          sheet(glass,f,.127,2.961,u-w/2,u+w/2,.067,0,0,3,1);
          continue;
        }
        opening(f,u-w/2,u+w/2,-.052,3.034,.115,3);
        const door=i===Math.floor(count*.45) || centre;
        if(door) {
          for(const s of signs) {
            box(glass,u+s*.567,1.194,.276,1.046,2.374,.124,f);
            box(charcoal,u+s*.093,1.181,.379,.057,.728,.141,f);
          }
          foundation(slate,u,.078,.193,2.837,.487,f);
          box(glow,u,2.902,.313,2.172,.086,.165,f);
        }
        foundation(white,u+pitch*.397,3.171,.057,pitch*.136,.168,f);
      }
      box(seam,(a+b)/2,3.098,.173,b-a,.179,.396,f);
    }

    // Groups of diamond openings and selective warm pin lights follow the
    // square panel grid. The wall stays solid behind this thin outer screen.
    function spot(m:Members,f:Face,x:number,y:number,r:number,d:number) {
      m.quad(f(x-r,y,d),f(x,y-r,d),f(x+r,y,d),f(x,y+r,d));
    }
    function perforated(f:Face,a:number,b:number,base:number,high:number,seed:number,
      profile?:Shed,reverse=false) {
      const cols=Math.round((b-a)/1.2), pitch=(b-a)/cols;
      const rows=Math.ceil((high-base)/1.2);
      const limit=(x:number)=>profile ? roofHeight(profile,reverse ? w-x : x) : high;
      const inset=(y:number)=>.211+(y-base)*.014;
      const screen:Face=(x,y,d=0)=>f(x,y,inset(y)+d);
      const edgeH=profile ? profile.eave : high;
      sheet(red,screen,base-.067,edgeH,a-.077,b+.077,-.043);
      if (profile) {
        const x=(a+b)/2;
        red.triangle(screen(a-.077,edgeH,-.043),screen(b+.077,edgeH,-.043),screen(x,high,-.043));
      }
      for(let j=0;j<cols;j++) {
        const l=a+j*pitch,r=l+pitch,x=(l+r)/2;
        const e=Math.min(limit(l),limit(r));
        for(let i=0;i<rows;i++) {
          const bottom=base+1.2*i,t=Math.min(bottom+1.154,e-.055);
          if(t-bottom<.51) continue;
          const sample=(j*317+i*223+j*i*41+seed)%149;
          if (sample%7<=1 || (i+j)%9===2)
            sheet(sample%3===0 ? buff:sienna,screen,bottom,t,l+.026,r-.026,-.019);
          if(t-bottom<1.1 || sample%13<4 || (i+j*3+seed)%7===1) continue;
          const m=sample%9===0 ? glow:shade;
          const y=bottom+.578;
          if (sample%3===1) {
            for(const s of signs) {
              spot(m,screen,x+.232*s,y,.162,.024);
              spot(m,screen,x,y+.232*s,.162,.024);
            }
          } else {
            for(const s of signs) for(const k of signs)
              spot(m,screen,x+s*.216,y+k*.221,.158,.024);
            if(sample%4===0) spot(shade,screen,x,y,.131,.024);
          }
        }
      }
      const e=Math.min(limit(a),limit(b));
      for(let i=1;i<rows;i++) {
        const y=base+1.2*i;
        if (y>=e-.031) break;
        sheet(seam,screen,y-.023,y+.023,a,b,.012);
      }
      for(let i=1;i<cols;i++) {
        const x=a+pitch*i;
        sheet(seam,screen,base,limit(x)-.073,x-.02,x+.02,.012);
      }
    }

    // The screen projects out above the ground floor. Match its splay
    // on both the end and return faces so no panel hangs in open air.
    const aFront:Face=(x,y,v=0)=>[x,y,z1+v];
    const bFront:Face=(x,y,v=0)=>[x,y,z2+v];
    const aBack:Face=(u,y,v=0)=>[w-u,y,-v];
    const bBack:Face=(u,y,v=0)=>[w-u,y,rear-v];
    function screenFace(f:Face,bay:Shed,centre:number,half:number):Face {
      return (x,y,v=0)=>{
        const amount=Math.min(1,Math.max(0,(y-3.111)/(bay.eave-3.111)));
        return f(x+(x-centre)*amount*1.464/half,y,v);
      };
    }
    for(const [i,bay] of bays.entries()) {
      const single=i===0, f=single?aFront:bFront, back=single?aBack:bBack;
      const a=bay.left,b=bay.right;
      const z0=single?-.087:rear-.081, end=(single?z1:z2)+.103;
      const m={end:red,roof,seam,flashing:seam};
      shedRoof(bay,m,z0,end,a,b,i!==1);
      const centre=(a+b)/2;
      const axis=single ? centre : mid, half=single ? (b-a)/2 : (w-right)/2;
      const outer=screenFace(f,bay,axis,half);
      const rearScreen=screenFace(back,bay,w-axis,half);
      perforated(outer,a+.088,b-.088,3.126,bay.peak,i*27+61,bay);
      perforated(rearScreen,w-b+.084,w-a-.084,3.166,bay.peak,i*19+32,bay,true);
      storefront(f,a+(single?4.524:.047),b-.098,single?4:3,false,single);
      storefront(back,w-b+.319,w-a-.352,single?4:3);
      for(const p of [outer,rearScreen]) {
        const flip=p===rearScreen, A=flip?w-b:a,B=flip?w-a:b;
        for(const s of signs) {
          const x=s<0?A:B, t=(A+B)/2;
          seam.strut(p(x,bay.eave+.026,.389),p(t,bay.peak+.066,.437),.182);
          const physical=flip ? w-x : x;
          if(i===2 && Math.abs(physical-mid)<.01) continue;
          seam.strut(p(x,3.138,.171),p(x,bay.eave+.058,.426),.136);
          if(!single && Math.abs(physical-mid)<.01) continue;
          const original=flip ? back : f;
          const u=p(x,3.059,.141),v=p(x,bay.eave+.043,.398);
          const z=original(x,bay.eave-.025,0);
          if (s>0) sienna.triangle(u,v,z);
          else sienna.triangle(u,z,v);
          const edge=original(x,3.062,.024);
          if (s>0) sienna.triangle(u,z,edge);
          else sienna.triangle(u,edge,z);
        }
      }
      // Three translucent bands cross each roof, at different offsets
      // in the long hall and the double bay.
      for (const z of single?[16.786,36.992,57.533,72.927]:[25.938,45.884,65.741]) {
        const width=6.184;
        for(const s of signs) {
          const x=centre+s*((b-a)/2-.462);
          const at=(u:number,v:number,h=0):[number,number,number]=>[u,roofHeight(bay,u)+.087+h,v];
          const l=Math.min(centre,x),r=Math.max(centre,x);
          zinc.quad(at(l,z),at(l,z+width),at(r,z+width),at(r,z),0,0,width,r-l);
          for(let j=0;j<=5;j++)
            seam.strut(at(l,z+width*j/5,.043),at(r,z+width*j/5,.043),.087);
        }
      }
    }

    function flank(f:Face,lo:number,hi:number,h:number,n:number) {
      const pitch=(hi-lo)/n;
      for(let i=0;i<n;i++) {
        const a=lo+i*pitch,b=a+pitch;
        const darkWidth=pitch*.524, centre=(a+b)/2;
        box(white,centre,(h+2.875)/2,.113,pitch-.046,h-2.875,.239,f);
        // Glazed stair slots between red folded screens.
        const x=a+pitch*.159;
        const corner=f===west && i===n-1;
        opening(f,a+.283,a+pitch*.312,-.076,h-1.09,corner ? .182 : .293,3);
        for(let j=1;j<4;j++) box(white,x,h*j/4,.382,pitch*.301,.262,.313,f);
        const end=b-.317;
        const face:Face=(u,y,v=0)=>f(u,y,.328+(y-2.877)*.081+(u-end)*.008+v);
        perforated(face,end-darkWidth+.051,end-.051,3.225,h,27*i+6);
        for(const side of signs) {
          const q=side>0 ? end : end-darkWidth;
          const a=f(q,2.936,.097),b=face(q,2.936,.246),c=face(q,h,.381),d=f(q,h,.111);
          if(side<0) sienna.quad(a,b,c,d);
          else sienna.quad(d,c,b,a);
          seam.strut(face(q,3.067,.207),face(q,h,.381),.148);
        }
        if (corner) {
          sheet(glass,f,.266,2.826,end-darkWidth+.276,end-.347,.072,0,0,5,1);
          for(let j=1;j<5;j++) {
            const u=end-darkWidth+.276+(darkWidth-.623)*j/5;
            sheet(charcoal,f,.263,2.882,u-.048,u+.048,.114);
          }
        } else opening(f,end-darkWidth+.276,end-.347,-.061,2.963,.141,5);
        box(sienna,end-darkWidth/2,3.023,.291,darkWidth+.086,.239,.529,f);
      }
    }
    const west:Face=(u,y,v=0)=>[.094-v,y,u];
    const east:Face=(u,y,v=0)=>[w-.048+v,y,z2-u];
    flank(west,1.18,83.649,eave,5);
    flank(east,.471,z2-rear-.439,cap,4);
    for(const [u,v] of [[84.184,86.764],[.341,1.117]]) {
      sheet(white,west,3.197,eave-.145,u,v,.073);
      for (const y of [3.48,7.636,11.795])
        sheet(glass,west,y,y+3.56,u+.156,v-.169,.156);
    }

    // The bridge has an opaque plaster skin with triangular recessed
    // glazing. Leave clear ground to the underlying lobby along the street.
    const x=(left+right)/2, z=z1-.483;
    const link:Face=(u,y,v=0)=>[x+u,y,z+v];
    box(sienna,x,6.698,22.693,right-left+.171,10.942,29.317);
    box(roof,x,12.269,22.693,right-left+.229,.274,29.527);
    const rearDoor:Face=(u,y,v=0)=>[x-u,y,7.952-v];
    storefront(rearDoor,-6.731,5.136,2,true);
    opening(rearDoor,-6.644,6.218,4.47,9.613,.103,9);
    for (const h of [3.571,10.338])
      box(seam,0,h,.739,14.417,.331,1.654,rearDoor);
    for(let i=0;i<8;i++) box(sienna,-4.817+i*1.483,7.091,.236,.251,6.531,.482,rearDoor);
    box(charcoal,x,3.235,(z1+35.913)/2,right-left,.197,z1-35.913);
    box(white,x,7.504,79.343,14.112,8.168,14.926);
    box(slate,x,11.643,79.343,14.202,.146,15.038);
    opening(link,-7.579,7.549,-.054,3.387,.642,9);
    for(const sign of signs) {
      foundation(white,x+6.176*sign,3.61,86.557,.741,.823);
      box(glow,x+3.432*sign,3.416,86.959,2.433,.101,.168);
    }
    for(const [u,y,r,angle] of [[-4.638,8.648,1.392,.687],[-5.317,6.652,.674,.13],
      [-.918,6.001,.773,.288],[.514,7.269,1.241,.661],[2.423,8.112,1.219,.133],
      [4.787,9.117,1.262,.669],[5.429,6.733,.687,.207]]) {
      const tip=(n:number,radius:number,out:number)=>{
        const a=Math.PI*(angle+n*2/3);
        return link(u+radius*Math.cos(a),y+radius*Math.sin(a),out);
      };
      charcoal.triangle(tip(0,r,.316),tip(1,r,.316),tip(2,r,.316));
      glass.triangle(tip(0,r*.787,.343),tip(1,r*.787,.343),tip(2,r*.787,.343));
    }
    for(let i=0;i<27;i++) {
      const z=37.736+1.284*i;
      box(seam,x,10.682,z,right-left+.137,.315,.721);
      if (i%5===0) for (const s of signs)
        box(sienna,x+s*7.697,7.013,z,.395,7.487,.381);
    }
    return survey.build();
  },
};
