import { localFace } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { lifts } from './space-shanghai-west-spire-doors';
import { ends, fillet, half, northZ, panorama, plate, research, type Cmg } from './space-shanghai-west-spire-kit';

// Nominal lift numbers differ from structural storeys. Offices use the
// corresponding published middle and upper plates, with a 3 m clear soffit.
export function workFloor(k:Cmg,upper:boolean) {
  const {m,box}=k;
  const y=upper?panorama:research, back=plate(upper?27:14)[6][1]-.129;
  const d=back-northZ, mid=northZ+d/2, h=3.072;
  box(upper?m.grey:m.rug,0,y-.138,mid,55.153,.276,d+.067);
  box(m.ivory,0,y+h+.133,mid,55.162,.266,d+.071);
  for (const dir of ends) {
    const z=dir<0?northZ+.29:back-.209;
    box(m.ink,0,y+.091,z,55.07,.191,.267);
    box(m.alu,0,y+.201,z,55.063,.055,.325);
    box(m.ivory,0,y+2.956,z,55.008,.239,.487);
    box(m.ink,dir*(half-.243),y+.109,mid,.289,.224,d-.56);
    box(m.steel,dir*(half-.243),y+.228,mid,.328,.042,d-.563);
    box(m.ivory,dir*(half-.214),y+2.982,mid,.396,.192,d-.647);
    // Six columns along each elevation, four mirrored on each return.
    for (let i=0;i<6;i++) {
      const x=(i-2.5)*8.297;
      box(m.ivory,x,y+h/2,z-dir*1.608,.788,h,.829);
      box(m.ink,x,y+.053,z-dir*1.608,.812,.102,.842);
    }
    for (let i=0;i<4;i++) {
      const size=i===0||i===3?.879:.79;
      box(m.ivory,dir*25.783,y+h/2,mid+(i-1.5)*9.44,.838,h,size);
      box(m.ink,dir*25.783,y+.054,mid+(i-1.5)*9.44,.863,.115,size+.026);
    }
  }
  // West lift bank on the middle plate, east on the upper one. The
  // internal shops and the opposite service bank are outside the visit.
  const liftX=upper?8.983:-8.983;
  for (const [a,b] of [[-16.83,liftX-2.202],[liftX+2.202,16.83]]) {
    box(upper?m.ivory:m.stone,(a+b)/2,y+1.527,-5.126,b-a,3.097,.253);
    box(m.ink,(a+b)/2,y+.059,-5.264,b-a,.116,.041);
  }
  for (const s of ends) {
    box(m.ivory,s*16.719,y+1.537,1.15,.241,3.074,12.615);
    box(m.ink,s*16.842,y+.062,1.15,.026,.124,12.625);
    box(m.vent,s*17.14,y+3.051,1.141,.198,.046,11.677);
  }
  box(m.ivory,0,y+1.534,7.57,33.686,3.084,.247);
  box(m.ink,0,y+.057,7.692,33.698,.116,.037);
  lifts(k,liftX,-5.338,y+.012,2.947,true);
  box(m.ink,liftX,y+3.009,-5.232,4.491,.139,.219);
  box(m.ink,liftX,y+.023,-5.335,4.372,.026,.128);
  // Recessed paired strips and slot returns, on a common ceiling grid.
  const slot = (mat:Members,x:number,z:number,w:number,d:number,rise:number)=>{
    const v=y+rise;
    mat.quad([x-w/2,v,z-d/2],[x+w/2,v,z-d/2],[x+w/2,v,z+d/2],[x-w/2,v,z+d/2]);
  };
  for(let i=-4;i<=4;i++) {
    for(let j=-3;j<=3;j++) {
      const x=i*5.68, z=mid+j*4.62;
      if (Math.abs(x)<17&&Math.abs(j)<2 || !upper&&i===0&&j===-2) continue;
      slot(m.ink,x,z,1.017,.416,3.047);
      for (const s of ends) slot(m.cool,x+s*.233,z,.162,.373,3.041);
      if ((i+j)%3===0) {
        slot(m.vent,x+1.303,z,.548,.523,3.049);
        slot(m.ivory,x+.797,z,.17,.17,3.043);
      }
    }
  }
  return { y,back };
}

export function chair(k:Cmg,x:number,y:number,z:number,heading:number,mat:Members,high=false) {
  const {m,plane}=k;
  const { f,piece }=plane(x,z,heading),seat=high?.751:.436;
  piece(mat,0,y+seat,0,.487,.105,.478);
  piece(mat,0,y+seat+.237,.198,.462,.456,.094);
  piece(mat,0,y+seat+.452,.21,.427,.046,.067);
  for (const s of ends) {
    for (const t of ends) m.ink.strut(f(s*.205,y+.013,t*.214),f(s*.157,y+seat-.044,t*.164),.03);
    if (high) piece(m.ink,0,y+.237,s*.191,.401,.024,.026);
    if (mat===m.ink&&!high) {
      m.steel.chain([f(s*.253,y+seat+.002,-.09),f(s*.253,y+seat+.155,-.13),
        f(s*.253,y+seat+.182,.183)],.026);
    }
  }
}

export function longTable(k:Cmg,x:number,y:number,z:number,w:number,d:number,mat:Members,h=.75) {
  const {m,box,slab}=k;
  slab(mat,fillet(x,z,w,d,.245,3),y+h,.078);
  const along=w>=d;
  for (const s of ends) {
    const a=x+(along?s*w*.325:0), b=z+(along?0:s*d*.325);
    box(m.ink,a,y+h*.466,b,along?.125:.774,h-.066,along?.774:.125);
    box(m.steel,a,y+.027,b,along?.327:.909,.043,along?.909:.327);
  }
  box(m.steel,x,y+h+.001,z,along?.448:.141,.008,along?.141:.448);
}

export function bench(k:Cmg,x:number,y:number,z:number,angle:number,n:number,mat:Members) {
  const {m,plane}=k;
  const {piece}=plane(x,z,angle);
  const w=.828*n;
  piece(m.ink,0,y+.113,0,w-.062,.194,.76);
  piece(mat,0,y+.341,0,w,.274,.854);
  piece(mat,0,y+.554,.366,w,.644,.159);
  for(let i=0;i<n;i++) {
    const u=(i-(n-1)/2)*.825;
    piece(mat,u,y+.468,-.054,.803,.114,.683);
    piece(i%3===1?m.rug:mat,u,y+.704,.235,.779,.477,.159);
  }
  for (const s of ends) piece(mat,s*(w/2-.052),y+.523,-.081,.122,.384,.746);
}

export function display(k:Cmg, x:number,y:number,z:number,a:number,w:number) {
  const {m,plane}=k;
  const {piece}=plane(x,z,a);
  piece(m.ink,0,y,0,w,.582*w,.103);
  piece(m.navy,0,y,.059,w*.962,w*.547,.021);
  for (let i=0;i<9;i++) {
    const h=w*(.066+.113*(1+Math.sin(1.68*i+.94)));
    piece(i%4===3?m.edge:m.cool,w*(-.313+.078*i),y-w*.182+h/2,.073,w*.043,h,.01);
  }
  piece(m.ivory,-w*.172,y+w*.171,.072,w*.386,w*.022,.014);
}

export function galleryDesk(k:Cmg,y:number) {
  const { m,box,slab,sign }=k;
  slab(m.ink,fillet(8.984,-11.902,8.297,1.157,.39),y+.814,.792);
  slab(m.ivory,fillet(8.984,-11.902,8.344,1.183,.404),y+.859,.058);
  // A rising white ribbon wraps the walnut counter as in the upper
  // gallery photograph. Top and bottom outlines have different radii.
  for (let i=0;i<18;i++) {
    const t=i/18,u=(i+1)/18;
    const at=(a:number,top:boolean):[number,number,number]=>[
      5.194+7.57*a,y+(top?.635+.505*a*a:.281+.536*Math.pow(a,4)),-11.254+.05*Math.sin(Math.PI*a)];
    m.ivory.quad(at(u,false),at(u,true),at(t,true),at(t,false));
    m.ivory.strut(at(u,true),at(t,true),.056);
    const rear = (a:number):[number,number,number]=>[5.194+7.57*a,y+.852,-11.471];
    m.ivory.quad(at(t,true),at(u,true),rear(u),rear(t));
  }
  box(m.vent,8.983,y+1.478,-13.983,8.217,2.966,.283);
  sign(m.red,localFace(8.983,-13.803,0),'CMG',[0,y+2.009,.022],1.72,.423,.048);
  sign(m.ivory,localFace(8.983,-13.801,0),'INTERNATIONAL MEDIA PORT',[0,y+1.514,.022],3.231,.157,.036);
}
