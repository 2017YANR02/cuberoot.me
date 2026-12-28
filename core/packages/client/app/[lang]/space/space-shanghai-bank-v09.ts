import { block, front, length, localFace, panel, planPoint, scaled, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Shidong Middle School, Jingzhou Road. The 1915 schoolhouse is now
// Lü Xingwei Academy. The aerial, the restoration elevations and the lawn
// view identify the west hall, the raised link and the separate east wing.
// https://www.thepaper.cn/newsDetail_forward_27516328
// https://sghexport.shobserver.com/html/baijiahao/2023/11/19/1182101.html
// https://imagepphcloud.thepaper.cn/pph/image/306/748/509.jpg
// https://imagepphcloud.thepaper.cn/pph/image/306/748/521.jpg
// Dimensions above grade, concealed elevations and lit rooms are estimates.
const main = 1353922539, east = 1353922538;
const cornice = 12.47, ridge = 18.28;

// The west inscription, transcribed from the Jingzhou Road façade photo.
// https://imagepphcloud.thepaper.cn/pph/image/306/748/520.jpg
// Short centre lines in a ten-unit square, read in vertical columns.
const strokes: Record<string,number[][]> = {
  教: [[1,2,4,2],[2.7,.6,2.7,4],[.4,4,5.1,4],[5,.9,3,4,0,6.6],[1.8,5.5,4.6,5.5,3.3,6.9,3.3,9,2.5,9.3],[.5,7.7,5.2,6.8],[7,.5,5.1,5],[6.3,2.5,9.8,2.5],[8.9,2.6,7.7,6.4,4.8,9.6],[6,3.7,7.2,6.6,9.9,9.1]],
  育: [[4,.3,5,1.5],[.3,1.9,9.7,1.9],[4.7,2,2,4,8,3.6],[6.8,2.6,8.9,4.6],[2.5,5,2.5,9.8],[2.5,5,7.6,5,7.6,9.7,6.3,9.7],[2.6,6.5,7.6,6.5],[2.6,8,7.6,8]],
  缔: [[2.8,.4,.6,4,2.9,3.7],[3.7,2.4,.9,6.7,3.8,6],[.6,9,3.6,7.8],[6,.3,6.9,1.3],[4,1.6,9.5,1.6],[5,2,5.8,3.7],[8.5,2,7.5,3.6],[4,5,4,3.8,9.6,3.8,9.6,5],[4.8,8.8,4.8,5.9,8.9,5.9,8.9,8.6,8.2,8.6],[6.8,4.7,6.8,10]],
  造: [[.8,.8,2.6,2.7],[.3,4.1,2.4,4.1,2.4,7.9,.5,9.4],[2.4,7.8,4.5,9,9.8,9.1],[4.9,.7,3.7,3.2],[4.4,1.8,9.1,1.8],[6.4,.1,6.4,4],[3.1,4,10,4],[4.4,5.3,4.4,7.5,8.7,7.5,8.7,5.3,4.6,5.3]],
  和: [[.9,1.8,5,.6],[.1,3.9,5.4,3.9],[3,1.7,3,9.9],[3,4,.3,8],[3.4,4.9,5.1,6.9],[6.1,2,6.1,8.3,9.5,8.3,9.5,2,6.3,2]],
  谐: [[.8,.7,2.5,2.3],[.2,3.9,2.1,3.9,2.1,8.9,3.7,7.2],[4.2,.3,4.2,4.3,6.1,3.6],[4.2,2,6.2,2],[7,.3,7,4,9.5,4,9.7,3],[9.4,1.1,7.2,2.5],[6.5,4.4,5.7,5.7],[4.5,5.7,4.5,9.5,9.1,9.5,9.1,5.7,4.7,5.7],[4.6,7.6,9,7.6]],
  吕: [[2,1,2,4,8,4,8,1,2.3,1],[1.3,5.8,1.3,9.4,8.7,9.4,8.7,5.8,1.6,5.8]],
  型: [[.6,1,6,1],[.4,3.3,6.3,3.3],[2.2,1,2,4,1,5.9],[4.8,1,4.8,5.9],[7,1,7,4.3],[9,.3,9,5.5,8,5.5],[1.7,7.5,8.3,7.5],[5,6.1,5,9.4],[.5,9.5,9.7,9.5]],
  伟: [[3.6,.4,.1,5.9],[2.3,3.1,2.3,9.9],[3.9,2,9.4,2],[4,4,9.2,4],[3.5,6,9.4,6,9,8.9,8.2,8.9],[6.5,.1,6.5,10]],
};

export const bankV09: ShanghaiSite = {
  key: 'bankV09',
  ways: [main,east],
  build(lots,material) {
    const { g, finish, outline, group } = block('Shidong historic schoolhouse',[1283.55,-629.75],lots,material);
    g.group.position.y=-1;
    const hall=outline(main), wing=outline(east);
    const width=length(hall[0],hall[1]), pitch=width/5;
    const depth=length(hall[1],hall[2]);
    const span=length(wing[0],wing[1]), breadth=length(wing[1],wing[2]);
    const axis=localFace(0,0,Math.atan2(hall[1][1]-hall[0][1],hall[1][0]-hall[0][0]));
    const frontAt=(i:number)=>front(hall[i],hall[(i+1)%4]);
    const eastAt=(i:number)=>front(wing[(i+1)%4],wing[i]);
    const south=frontAt(2), north=frontAt(0), west=frontAt(3);
    const plaster=new Members(g,exteriorFinish(finish('ochre render',0xdcc6a7,.02,.84,.119),'dash'));
    const brick=new Members(g,exteriorFinish(finish('red brick dressings',0xb6603d,.025,.77,.084),'brick'));
    const tile=new Members(g,exteriorFinish(finish('clay pantiles',0x9c4935,.05,.67,.049),'tile'));
    const pale=new Members(g,finish('stone cornice',0xeddac0,.04,.74,.154));
    const slate=new Members(g,finish('patinated metal and reveals',0x392f2b,.16,.52,.04));
    const wood=new Members(g,finish('timber frames',0x916842,.07,.55,.092));
    const glass=new Members(g,finish('blue window glass',0x394853,.36,.27,.042));
    const warm=new Members(g,finish('reading rooms',0xf3c58c,.15,.37,.916));
    const shade=slate;
    const grass=finish('south lawn',0x708542,.007,.951,.036);

    function rect(m: Members, f: Face, x: number, lo: number, hi: number, w: number, d: number) {
      m.quad(f(x-w/2,lo,d),f(x+w/2,lo,d),f(x+w/2,hi,d),f(x-w/2,hi,d));
    }
    function band(m: Members, f: Face, x: number, y: number, w: number, from: number, to: number) {
      m.quad(f(x-w/2,y,from),f(x-w/2,y,to),f(x+w/2,y,to),f(x+w/2,y,from));
    }
    function box(m: Members,f: Face,x:number,y:number,d:number,w:number,h:number,t:number) {
      panel(g,f,[w,h,t],[x,y,d],m.material);
    }
    function sash(f: Face, x:number, floor:number, seed:number, w=1.21, arch=false, surround=brick, hallLight=false) {
      const lo=hallLight ? .89 : [.747,5.074,9.126][floor];
      const hi=hallLight ? 6.09 : [3.285,7.46,11.648][floor];
      const a=x-w/2, b=x+w/2, jamb=hallLight ? .244 : .164;
      const lit=Math.sin(seed*3.741+floor*4.781);
      const pane=hallLight ? (lit<-.59 ? glass : warm) : lit>.943 ? warm : lit<-.31 ? shade : glass;
      rect(pane,f,x,lo,hi,w,.056);
      for (const s of [-1,1]) {
        const u=x+s*w/2, side=u+s*jamb/2;
        rect(surround,f,side,lo-.104,hi,jamb,.213);
        for (let k=0; k<3 && w>=1.17; k++) {
          const y=lo+(hi-lo)*(.126+k*.342);
          rect(surround,f,u+s*(jamb+.036),y,y+.237,.072,.213);
        }
        const back=s===1 ? .213 : -.018, out=s===1 ? -.018 : .213;
        shade.quad(f(u,lo,back),f(u,hi,back),f(u,hi,out),f(u,lo,out));
        const r=u+s*jamb;
        surround.quad(f(r,lo-.104,out),f(r,hi,out),f(r,hi,back),f(r,lo-.104,back));
      }
      band(surround,f,x,lo,w,-.016,.261);
      rect(surround,f,x,lo-.112,lo,w,.261);
      band(shade,f,x,lo-.112,w,.261,-.014);
      if (arch) {
        const count=12, radius=w/2;
        const p=(k:number,r:number,d:number)=>f(x+Math.cos(Math.PI*k/count)*r,hi+Math.sin(Math.PI*k/count)*r,d);
        for (let k=0;k<count;k++) {
          pane.triangle(f(x,hi,.056),p(k,radius,.056),p(k+1,radius,.056));
          surround.quad(p(k,radius,.213),p(k,radius+jamb,.213),p(k+1,radius+jamb,.213),p(k+1,radius,.213));
          shade.quad(p(k,radius,.056),p(k,radius,.213),p(k+1,radius,.213),p(k+1,radius,.056));
        }
        box(brick,f,x,hi+radius+.156,.135,.229,.319,.304);
      } else {
        rect(surround,f,x,hi,hi+.256,w+2*jamb+.098,.213);
        band(shade,f,x,hi,w+2*jamb+.098,.213,-.019);
        band(surround,f,x,hi+.256,w+2*jamb+.098,-.012,.213);
      }
      const divisions=hallLight ? 5 : 3;
      for (let k=1;k<divisions;k++) rect(wood,f,a+(b-a)*k/divisions,lo-.005,hi+.006,.041,.108);
      const rows=hallLight ? 7 : 3;
      for (let k=1;k<rows;k++) {
        const y=lo+(hi-lo)*k/rows;
        rect(wood,f,x,y-.031,y+.031,w+.013,.114);
      }
    }

    function quoin(f: Face,x: number,dir:number) {
      box(brick,f,x,.5*cornice,.012,.253,cornice-.016,.178);
      for (let k=0;k<16;k++) {
        const y=.23+k*.768;
        rect(brick,f,x+dir*.207,y,y+.345,.161,.101);
        band(brick,f,x+dir*.207,y+.345,.161,-.014,.101);
      }
    }

    // Outline the dated numerals with the photographed open stroke at the
    // top of each one. Draw them on the gable rather than on a signboard.
    function date(f: Face,x:number) {
      const one=[[.04,.826],[.328,.966],[.526,.969],[.526,.764],[.526,0]];
      const nine=[[.17,0],[.48,.17],[.75,.56],[.75,.84],[.59,.99],[.29,1],[.09,.85],[.09,.6],[.29,.47],[.535,.47]];
      const six=nine.map(([u,v])=>[.84-u,1-v]);
      [one,nine,one,six].forEach((digit,i)=>{
        const point=(j:number,sign:number,d=.076)=>{
          const [u,v]=digit[Math.max(0,j-1)], [s,t]=digit[Math.min(digit.length-1,j+1)];
          const a=(s-u)*.38,b=(t-v)*.577, scale=sign*.031/Math.hypot(a,b);
          return f(x+(i-1.91)*.399+digit[j][0]*.38-b*scale,12.68+digit[j][1]*.577+a*scale,d);
        };
        for(let k=1;k<digit.length;k++) {
          brick.quad(point(k-1,-1),point(k,-1),point(k,1),point(k-1,1));
          brick.quad(point(k-1,-1,.009),point(k,-1,.009),point(k,-1),point(k-1,-1));
        }
      });
    }

    // Join each hip to its ridge with full roof planes. Members in the
    // ridge, bargeboards and gutter all use the same four eave vertices.
    function hip(f: Face, w:number, d:number, run:number, top:number, y:number) {
      const a=w/2,b=d/2,r=a-run;
      for (const s of [-1,1]) {
        const u=f(-a*s,y,b*s),v=f(a*s,y,b*s);
        const p=f(-r*s,top,0),q=f(r*s,top,0);
        tile.quad(u,v,q,p);
        tile.triangle(v,f(a*s,y,-b*s),q);
        tile.strut(v,q,.128);
        tile.strut(u,p,.128);
        const frame: Face=(x,h,z=0)=>f(x*s,h,(b+z)*s);
        const side: Face=(x,h,z=0)=>f((a+z)*s,h,-x*s);
        box(slate,frame,0,y-.061,-.075,w,.159,.193);
        box(slate,side,0,y-.065,-.072,d-.24,.161,.175);
        band(pale,frame,0,y-.116,w-.18,.012,-1.028);
        band(pale,side,0,y-.127,d-.17,.01,-.81);
      }
      tile.strut(f(-r,top,0),f(r,top,0),.178);
    }

    function gable(wall:Face, x:number, r:number, height:number, run:number, dated=false) {
      const f:Face=(u,y,d=0)=>wall(u,y,d+.546);
      const y=cornice-.019, tip=y+height;
      const apex=f(x,tip,.028);
      plaster.triangle(f(x-r,y,.028),f(x+r,y,.028),apex);
      band(plaster,f,x,y,2*r,.028,-.696);
      for (const s of [-1,1]) {
        const edge=f(x+r*s,y,.338), back=f(x+r*s,y,-run);
        const p=f(x,tip,.338), q=f(x,tip,-run);
        if(s>0) tile.quad(edge,back,q,p);
        else tile.quad(p,q,back,edge);
        const trim=(m:Members,lo:number,hi:number,d:number)=>{
          const foot=f(x+s*r,y+lo,d),peak=f(x,tip+lo,d);
          const upper=f(x,tip+hi,d),corner=f(x+s*r,y+hi,d);
          if(s>0) m.quad(foot,corner,upper,peak);
          else m.quad(foot,peak,upper,corner);
          m.quad(foot,peak,f(x,tip+lo,.012),f(x+s*r,y+lo,.012));
        };
        trim(pale,-.194,-.048,.214);
        trim(slate,-.042,.074,.338);
        for(let k=1;k<=11;k++) {
          const frac=k/12;
          const u=x+r*s*frac,h=tip-height*frac-.312;
          rect(pale,f,u,h,h+.189,.128,.192);
          band(pale,f,u,h,.128,.192,-.016);
        }
      }
      if(dated) {
        date(f,x);
        box(brick,f,x,14.05,.105,.512,1.076,.182);
        box(brick,f,x,13.644,.139,.792,.135,.227);
        for(let row=0;row<4;row++) {
          box(shade,f,x,13.855+row*.174,.204,.281,.115,.057);
        }
      }
    }

    function dormer(f:Face, x:number, r:number, y:number, rise:number, d:number) {
      const p=f(x,y+rise,d),q=f(x,y+rise,d-2.873);
      const a=f(x-r,y,d), b=f(x+r,y,d);
      shade.triangle(a,b,p);
      tile.triangle(b,q,p);
      tile.triangle(a,p,q);
      pale.strut(f(x-.064,y+rise*(1-.064/r),d),a,.125);
      pale.strut(f(x+.064,y+rise*(1-.064/r),d),b,.125);
      for(let i=0;i<4;i++) {
        const t=(i+1)/6;
        rect(slate,f,x,y+t*rise,y+t*rise+.067,2*r*(1-t)+.047,d+.021);
      }
    }

    function chimney(f:Face,x:number,d:number,h:number,w:number,t:number) {
      const foot=cornice+.488;
      box(brick,f,x,(foot+h)/2,d,w,h-foot,t);
      box(pale,f,x,h-.118,d,w+.195,.269,t+.142);
      box(slate,f,x,h+.029,d,w*.74,.071,t*.69);
      box(pale,f,x,h-.683,d,w+.107,.15,t+.114);
    }

    const half=width/2, cut=pitch*1.5;
    const base=[hall[0],hall[1],hall[2],planPoint(south,cut),
      planPoint(south,cut,-.925),planPoint(south,-cut,-.925),planPoint(south,-cut),hall[3]];
    g.extrude({points:base},-.003,cornice+.003,plaster.material);
    g.extrude({points:scaled(hall,1.007)},cornice-.037,.356,pale.material);
    const middle:Face=(x,y,d=0)=>south(x,y,d-.925);
    hip(axis,width+.836,depth+.99,5.61,ridge,cornice+.261);
    for(const s of [-1,1]) {
      const centre=s*2*pitch;
      gable(south,centre,pitch*.521,3.929,8.39,true);
      gable(north,s*13.648,2.292,2.178,4.737);
      quoin(south,s*(half-.126),-s);
      quoin(south,s*(cut+.125),s);
      quoin(north,s*(half-.127),-s);
      for (let j=0;j<3;j++) {
        for (let k=-1;k<=1;k++) sash(south,centre+k*2.051,j,101+s*13+k,1.19,j===2&&k===0);
        sash(north,16.855*s,j,12+s,1.286);
        sash(north,13.648*s,j,31+s,1.232,j===2);
      }
      for(const f of [north,south]) dormer(f,s*6.856,1.397,15.617,1.383,-5.842);
      chimney(axis,s*12.4,6.451,17.791,.716,2.185);
    }
    chimney(axis,-.902,3.516,18.927,1.435,.817);
    chimney(axis,17.016,-3.619,17.609,1.117,.822);
    for(let i=-1;i<=1;i++) {
      for(let j=0;j<3;j++) for(let k=-1;k<=1;k++) {
        sash(middle,i*pitch+k*2.055,j,48+i*13+k,1.286,false,j===2?pale:brick);
      }
      for (const y of [3.534,7.734]) {
        const a=pitch*i-3.466, b=pitch*i+3.466;
        pale.quad(middle(a,y,.814),middle(b,y,.814),middle(b,y+.452,-.014),middle(a,y+.452,-.014));
        box(pale,middle,i*pitch,y-.054,.392,6.886,.186,.874);
        for (let k=-1;k<=1;k++) box(pale,middle,i*pitch+1.97*k,y-.26,.294,.174,.381,.724);
      }
    }
    for (const i of [-1,1]) {
      box(plaster,middle,i*pitch/2,6.242,.334,.51,12.462,.898);
      box(slate,middle,i*pitch/2,6.312,.797,.103,12.525,.121);
    }
    for (let i=-3;i<=3;i++) {
      const x=i*3.391;
      sash(north,x,0,i+78,1.889,true,brick,true);
      sash(north,x,2,i+32,1.513,false,pale);
      if(i<3) box(plaster,north,x+1.697,6.253,.134,.47,12.446,.423);
    }
    box(pale,middle,0,12.312,.644,2*cut-.09,.231,1.392);
    box(pale,north,0,12.316,.178,width-.19,.22,.453);

    // West entrance on the lane. A stone segmental pediment spans two
    // leaves under the gabled stair window. The step stops short of the lane.
    gable(west,0,3.843,3.72,4.18);
    gable(frontAt(1),-1.412,3.374,3.483,4.167);
    box(pale,west,0,.112,.199,3.566,.23,.51);
    box(shade,west,0,1.741,.076,2.513,3.183,.223);
    for (const s of [-1,1]) {
      box(wood,west,s*.547,1.706,.182,1.052,3.052,.099);
      box(glass,west,s*.547,2.137,.222,.859,1.834,.062);
      box(pale,west,s*.143,1.467,.279,.048,.427,.126);
      box(slate,west,s*1.426,1.794,.158,.548,3.324,.477);
      box(pale,west,s*1.429,3.384,.243,.663,.161,.536);
      box(slate,west,s*5.985,6.289,.038,.102,12.42,.124);
      box(slate,west,s*1.684,3.543,.196,1.038,.296,.638);
    }
    const hood=(t:number,h:number,d:number)=>west(1.19*t,3.395+h+.39*(1-t*t),d);
    for(let i=0;i<12;i++) {
      const a=i/6-1,b=(i+1)/6-1;
      slate.quad(hood(a,0,.524),hood(b,0,.524),hood(b,.27,.524),hood(a,.27,.524));
      slate.quad(hood(a,0,.524),hood(a,0,-.046),hood(b,0,-.046),hood(b,0,.524));
      pale.quad(hood(a,.27,-.048),hood(a,.27,.524),hood(b,.27,.524),hood(b,.27,-.048));
    }
    for (let j=0;j<3;j++) {
      for(const x of [-9.351,-6.962,-4.532,-2.184,0,2.184,4.532]) {
        if (j>0 || Math.abs(x)>2.301) sash(west,x,j,x+8,1.046,j===2&&x===0);
      }
      for(const x of [-9.23,-6.43,-3.284,1.712,8.872]) {
        if (x>0 || j===0) sash(frontAt(1),x,j,x-8,1.008);
      }
    }
    box(brick,west,10.985,6.198,.043,.256,12.373,.189);
    box(slate,west,7.755,1.487,.082,.645,.435,.197);
    function inscription(text:string,x:number,y:number,unit:number) {
      [...text].forEach((letter,row)=>{
        strokes[letter].forEach((path,index)=>{
          const point=(i:number,side:number,d=.059+.004*index+.00087*i,edge=false)=>{
            const first=Math.max(0,i-2), last=Math.min(path.length-2,i+2);
            const dx=path[last]-path[first], dy=path[last+1]-path[first+1];
            const scale=side*.391/Math.hypot(dx,dy);
            const u=path[i]-5-path[i+1]*.074;
            return west(x+(u+dy*scale)*unit+(edge ? .018 : 0),y-(row*11.8+path[i+1]-dx*scale)*unit-(edge ? .029 : 0),d);
          };
          const rim=(i:number,k:number,d=.014+index*.0021+.00047*i)=>point(i,k,d,true);
          for(let j=2;j<path.length;j+=2) {
            slate.quad(rim(j-2,-1.133),rim(j,-1.133),rim(j,1.133),rim(j-2,1.133));
            slate.quad(rim(j-2,1.133),rim(j,1.133),rim(j,1.133,-.012),rim(j-2,1.133,-.012));
            pale.quad(point(j-2,-1),point(j,-1),point(j,1),point(j-2,1));
            slate.quad(point(j-2,-1,-.009),point(j,-1,-.009),point(j,-1),point(j-2,-1));
          }
        });
      });
    }
    inscription('教育缔造和谐',8.945,10.924,.119);
    inscription('吕型伟',7.552,5.394,.082);

    // The linked teaching wing has its own surveyed orientation. Its
    // narrow hipped roof and its two short end elevations face the track.
    const wingY=12.075;
    const inner=eastAt(0);
    const roofAxis: Face=(x,y,z=0)=>inner(x,y,z-breadth/2);
    g.extrude({points:wing},-.003,wingY+.003,plaster.material);
    hip(roofAxis,span+1.011,breadth+.978,3.918,14.872,wingY+.147);
    for (const s of [-1,1]) {
      const end=eastAt(s>0 ? 1 : 3);
      const long=eastAt(s>0 ? 2 : 0);
      for (let j=0;j<3;j++) {
        for(let k=-1;k<=1;k++) sash(end,2.413*k,j,k+93*s,1.142);
        for(let k=0;k<8;k++) {
          const x=(k-3.5)*3.505;
          if (s<0 && x>.056 && x<10.04) continue;
          sash(long,x,j,k+79*s,1.089);
        }
      }
      for(const d of [-1,1]) {
        box(brick,end,(breadth/2-.142)*d,6.032,.033,.255,12.035,.169);
        box(slate,long,(span/2-.475)*d,6.017,.038,.106,11.992,.156);
      }
      box(pale,long,0,11.94,.129,span-.174,.202,.377);
      box(pale,end,0,11.931,.122,breadth-.059,.194,.341);
      chimney(roofAxis,s*10.831,2.796,15.104,1.278,.752);
      dormer(end,0,1.164,14.097,.625,-2.447);
      box(pale,roofAxis,s*2.825,14.942,0,.825,.43,1.813);
    }

    // Two occupied storeys cross the walkway in the overhead survey.
    // Leave the whole central ground passage open.
    const link:Face=(x,y,d=0)=>axis(21.19+x,y,10.477+d);
    box(plaster,link,0,7.938,-5.127,4.979,8.448,10.203);
    box(pale,link,0,12.171,-5.146,5.028,.245,10.345);
    box(pale,link,0,12.293,-5.172,4.487,.039,9.984);
    box(slate,link,0,12.325,-8.046,.931,.122,.837);
    box(glass,link,0,12.379,-8.046,.778,.063,.701);
    for (const s of [-1,1]) {
      const f: Face=(u,y,d=0)=>link(u*s,y,s>0 ? d-.026 : -10.228-d);
      for(let j=1;j<3;j++) for(let i=-1;i<=1;i++) sash(f,i*1.392,j,i+8*s,.791);
      for(const k of [-1,1]) {
        box(plaster,f,k*1.868,1.912,-.494,.343,3.83,.373);
        box(slate,f,k*.708,6.13,.049,.086,12.266,.139);
      }
    }
    // Leave the gravel border at the schoolhouse, the passage under the
    // bridge and the west service lane clear. This is the small south lawn
    // in the 2024 oblique view, separate from the two mapped playing fields.
    // https://imagepphcloud.thepaper.cn/pph/image/306/748/508.jpg
    const lawn=[[-14.067,11.51],[18.513,11.51],[18.519,26.81],[18.099,29.374],
      [17.063,31.188],[15.342,31.838],[-12.784,31.836],[-13.882,30.649],[-14.065,28.865]];
    g.extrude({points:lawn.map(([x,z])=>planPoint(axis,x,z))},-.003,.057,grass);
    const gravel=[[-half,-.033],[-cut-.031,-.033],[-cut-.031,-.957],[cut+.028,-.957],
      [cut+.028,-.033],[half,-.033],[half,.285],[-half,.285]];
    g.extrude({points:gravel.map(([x,z])=>planPoint(south,x,z))},-.0035,.044,pale.material);
    for(const batch of [plaster,brick,tile,pale,slate,wood,glass,warm]) batch.flush();
    return group();
  },
};
