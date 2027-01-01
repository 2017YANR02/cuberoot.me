import { printSign } from './space-bund-chen-square-inscriptions';
import { front, length, localFace, planPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { energyScreen, gridLines } from './space-shanghai-banks31-jiangnan-grid-screen';
import { footing, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { gridAngle, gridFront, gridOrigin, gridWay, screenAngle } from './space-shanghai-banks31-jiangnan-workshops-plan';

// CCDI's two folded walls, southeast display box, roof field and rear
// overhang. The display shell is separated from the gridded supports.
// https://damassets.autodesk.net/content/dam/autodesk/www/apac/zh-cn/images/aec-bim/pdf/2010-03.pdf
// https://www.cnr.cn/sbpd/sbdt/201002/t20100208_506003660.html
export const stateGrid: ShanghaiSite = {
  key:'jiangnanStateGrid',ways:[gridWay],
  build(lots,material,font) {
    const k=yard('Jiangnan State Grid Pavilion',gridOrigin,lots,material);
    const {box,g,paint}=k;
    const survey=k.axes([0,0],[Math.cos(gridAngle),Math.sin(gridAngle)]);
    const points=survey.plan(gridWay);
    if(points.length!==4||points[0][0]<52.4||points[2][1]<54.5)
      throw new Error('Recheck State Grid pavilion and its diagonal axis');
    const grey=paint('Pale exterior mesh',0xbfc5c8,.419,.509,.111);
    const aluminium=paint('Brushed aluminium',0xa6aeb9,.568,.359,.128,'aluminium');
    const silver=paint('Polished screen modules',0xb6c4d0,.612,.236,.127);
    const edge=paint('Pewter joints',0x81909f,.467,.412,.097);
    const shade=paint('Slate blue modules',0x597893,.516,.23,.077);
    const trim=paint('Smoked frame',0x273139,.363,.423,.044);
    const glass=paint('Door glazing',0x35505e,.442,.193,.037,'glass');
    const stone=paint('Grey forecourt',0x918d84,.076,.737,.098,'promenade');
    const marker=paint('Ochre marker stripe',0xaf905c,.217,.638,.095);
    const blue=paint('Electric blue',0x4f79eb,.173,.36,1.411);
    const white=paint('Blue white grid',0xc0ddff,.142,.439,1.977);
    const type=paint('Illuminated lettering',0xe9f0ef,.351,.317,.42);
    const lighting={aluminium,blue,edge,white};
    const f=localFace(...gridFront,screenAngle);
    const at=(u:number,v:number)=>planPoint(f,u,v);
    const w=points[0][0],depth=points[2][1],eave=25.942,passage=8.479;
    g.extrude({points},footing,.142-footing,stone.material);
    const east:Plan=[[16.444,0],points[0],[w,35.178],at(12.581,-.917),
      at(12.531,-28.653),[24.638,17.362],[20.324,11.662]];
    const west:Plan=[[0,18.583],[6.328,26.16],at(-12.531,-28.653),
      at(-12.581,-.917),[11.418,depth],points[2]];
    const crown:Plan=[points[3],points[0],east[2],east[3],east[4],west[2],west[3],west[4],points[2]];
    g.extrude({points:east},.138,passage-.127,grey.material);
    g.extrude({points:west},.138,passage-.127,grey.material);
    g.extrude({points:crown},passage,eave-passage,grey.material);

    function screen(face:Face,width:number,lo:number,hi:number,pitch:number) {
      gridLines(lighting,face,-width/2,width/2,lo,hi,.069,pitch);
      for(const y of [lo+.064,hi-.081])
        box(edge,0,y,.065,width+.041,.092,.113,face);
      for(const s of signs)
        box(aluminium,s*(width/2-.066),(lo+hi)/2,.078,.126,hi-lo,.159,face);
    }
    // The corner grille runs upward in one continuous field. On the
    // two street elevations it stops at the lifted entry soffit.
    sides(crown,(a,b,i,width)=>{
      const face=front(a,b);
      const small=i===2||i===5;
      if(i===0||i===8) {
        screen(face,width,passage+.043,eave,5.079);
      } else if(i===4) {
        screen(face,width,passage+.047,eave,4.782);
      } else {
        screen(face,width,.176,eave,small ? 3.644 : 5.374);
      }
      box(aluminium,0,eave+.092,-.088,width+.119,.308,.368,face);
      box(edge,0,eave+.147,.138,width+.184,.141,.097,face);
      // The mesh is woven over an inner metallic surface. Long folded
      // seams are visible even where the night strips are unlit.
      for(let j=1;j<Math.floor(width/1.354);j++) {
        const u=width*(j/Math.floor(width/1.354)-.5);
        sheet(edge,face,(i===0||i===8||i===4) ? passage+.064 : .252,eave-.138,u-.014,u+.014,.024);
      }
    });
    screen(front(east[0],east[1]),length(east[0],east[1]),.272,passage-.023,4.813);
    screen(front(west[5],west[0]),length(west[5],west[0]),.279,passage-.024,4.813);
    for(const [a,b] of [[east[4],east[5]],[east[5],east[6]],[east[6],east[0]],
      [west[0],west[1]],[west[1],west[2]]]) {
      const face=front(a,b);
      const span=length(a,b);
      screen(face,span,.213,passage-.088,3.21);
      if(span<5)continue;
      box(trim,0,.821,.197,span-.241,1.518,.29,face);
      for(let j=0;j<6;j++)box(edge,0,.38+j*.198,.381,span-.395,.094,.13,face);
    }
    // The two jambs taper towards the inner soffit. The lower corner
    // keeps the original slab clear of any new freestanding volume.
    for(const [face,q] of [[localFace(16.444,0,Math.PI),1],
      [localFace(0,18.583,Math.PI/2),-1]] as const) {
      const a=face(0,.185,.079),b=face(0,passage,.079),c=face(3.711*q,passage,.079);
      const d=face(0,.185,-2.718),e=face(3.711*q,passage,-2.718);
      if(q>0) {
        grey.triangle(a,c,b);
        edge.quad(c,a,d,e);
        trim.triangle(d,face(0,passage,-2.718),e);
      } else {
        grey.triangle(a,b,c);
        edge.quad(a,c,e,d);
        trim.triangle(d,e,face(0,passage,-2.718));
      }
      aluminium.strut(a,c,.242);
      white.strut(face(0,.484,.214),face(3.436*q,passage-.067,.214),.049);
      for(let i=1;i<6;i++) {
        const y=.184+(passage-.184)*i/6;
        edge.strut(face(0,y,.123),face(3.711*q*i/6,y,.123),.067);
      }
    }
    // Under the dark soffit, the dividing seams echo the upper diamond
    // grid and the two long piers visibly carry the projecting box.
    for(let i=0;i<7;i++) {
      const n=1.123+i*2.081;
      box(edge,n,passage-.069,9.264,.124,.137,17.894);
      box(trim,8.352,passage-.072,n,16.39,.138,.111);
      if(i%2===1)box(white,n,passage-.152,8.579,.084,.06,14.816);
    }
    for(const s of signs) {
      for(const u of [5.486,16.71,25.238]) {
        box(trim,12.389*s,3.211,-u,.436,6.289,.332,f);
        box(aluminium,12.127*s,2.117,-u,.164,4.168,.421,f);
      }
      trim.strut(f(12.397*s,.661,-5.273),f(11.317*s,6.871,-.84),.39,4,.444);
      trim.strut(f(12.38*s,.567,-23.561),f(11.441*s,6.953,-27.13),.381,4,.478);
      box(aluminium,12.368*s,5.446,-14.468,.382,.204,25.457,f);
    }
    energyScreen(k,f,{...lighting,silver,shade,trim});

    // Small angular openings provide scale along the street walls.
    function portals(f:Face,width:number,centres:number[]) {
      for(const u of centres) {
        const at=(x:number,y:number,v:number):Vec3=>f(u+x,y,v);
        const a=at(-2.316,.218,.242),b=at(2.318,.218,.242),c=at(.464,4.236,.242);
        trim.triangle(a,b,c);
        silver.strut(a,c,.217);
        silver.strut(b,c,.223);
        sheet(glass,f,.319,2.475,u-.873,u+.837,.294);
        for(const n of [-.863,0,.847])box(edge,u+n,1.411,.378,.079,2.213,.089,f);
        for(const n of [.35,2.479])box(aluminium,u,n,.378,1.821,.093,.116,f);
        box(white,u,2.733,.341,.628,.104,.09,f);
      }
      box(aluminium,0,.256,.168,width-.103,.174,.292,f);
    }
    portals(front(east[0],east[1]),length(east[0],east[1]),[-7.374,10.863]);
    portals(front(west[5],west[0]),length(west[5],west[0]),[-12.693,-.564,11.82]);
    portals(front(east[1],east[2]),length(east[1],east[2]),[-8.818,7.334]);
    portals(front(west[4],west[5]),length(west[4],west[5]),[1.433]);

    // Dark vertical lettering on the right-hand fold. The low sign is
    // canted over the planting strip to the left of the raised screen.
    const name='国家电网馆';
    const outer=front(east[2],east[3]),signU=length(east[2],east[3])*.214;
    for(let i=0;i<name.length;i++) {
      const y=23.767-i*2.097;
      printSign(g,outer,font,name[i],[signU-.091,y-.083,.253],1.821,1.897,silver.material);
      printSign(g,outer,font,name[i],[signU,y,.31],1.741,1.831,trim.material);
    }
    const base=localFace(...at(-7.154,1.298),screenAngle);
    box(trim,0,.857,0,8.323,1.549,.771,base);
    box(edge,0,.171,.087,8.787,.243,1.146,base);
    for(const s of signs) {
      box(marker,4.211*s,.842,0,.125,1.594,.879,base);
      box(white,3.743*s,.374,.397,.777,.048,.057,base);
    }
    printSign(g,base,font,name,[0,1.421,.472],7.397,1.033,type.material,-.257);
    printSign(g,base,font,'STATE GRID PAVILION',[.616,.587,.469],5.842,.316,type.material,-.147);
    for(const [a,b,m] of [[-2.137,-1.294,marker],[.031,1.135,shade],[2.443,4.582,marker]] as const)
      box(m,(a+b)/2,.159,-14.318,b-a,.036,34.834,f);
    for(const u of [-2.348,-.421,1.914,4.851]) {
      for(let j=0;j<11;j++) {
        const v=4.916-j*2.981;
        box(aluminium,u,.611,v,.085,.979,.083,f);
        box(shade,u,1.106,v,.227,.082,.193,f);
      }
      box(edge,u,1.062,-9.932,.055,.057,29.901,f);
      box(shade,u,.676,-9.932,.048,.063,29.901,f);
    }

    // No interior tour is attached to this site. Low queue stanchions
    // delineate the two edges of the original ground footprint.
    for(const [a,b] of [[[.317,.257],[15.86,.257]],[[.317,1.676],[.317,17.882]],
      [[24.697,depth-.231],[w-.214,depth-.231]],[[w-.214,37.311],[w-.214,53.927]]] as [Point,Point][]) {
      const face=front(a,b),width=length(a,b),n=Math.ceil(width/2.918);
      for(let i=0;i<=n;i++) {
        const u=width*(i/n-.5);
        box(edge,u,.193,0,.303,.12,.303,face);
        box(aluminium,u,.627,0,.092,.942,.092,face);
        box(shade,u,1.033,0,.144,.176,.144,face);
        if(i===0)continue;
        const left=u-width/n;
        const sag:Vec3[]=[];
        for(let j=0;j<=5;j++)sag.push(face(left+(u-left)*j/5,1.048-.228*Math.sin(j*Math.PI/5),0));
        shade.chain(sag,.036);
      }
    }

    // Dark field on the west roof and a small rectangular plant screen
    // along the northern edge are visible in the aerial.
    for(let i=0;i<10;i++) {
      const l=2.196+i*2.716,r=l+2.597,z=.931;
      const end=29.82-i*2.218;
      for(const j of [0,1]) {
        const x=l+j*1.341;
        box(shade,x+.612,eave+.124,(end+z)/2,1.241,.161,end-z);
        for(const s of signs)box(silver,x+.609+s*.601,eave+.222,(end+z)/2,.057,.037,end-z);
      }
      for(let j=z;j<end;j+=2.443)box(aluminium,(l+r)/2,eave+.217,j,r-l,.047,.066);
    }
    box(silver,35.541,eave+.137,9.338,14.937,.226,13.137);
    for(const s of signs) {
      box(grey,35.551+s*7.427,eave+.873,9.339,.266,1.696,13.171);
      box(grey,35.55,eave+.866,9.338+s*6.42,14.853,1.661,.271);
    }
    for(let j=0;j<4;j++) {
      const x=30.691+j*3.274;
      box(edge,x,eave+1.013,8.387,2.519,1.554,6.718);
      for(let i=0;i<14;i++)box(aluminium,x,eave+1.816,5.256+.467*i,2.493,.091,.219);
    }
    return survey.build();
  },
};
