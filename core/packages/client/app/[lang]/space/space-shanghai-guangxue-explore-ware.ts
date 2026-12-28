import type { Face } from './space-shanghai-block';
import { signs, type Finish, type TeaRoom } from './space-shanghai-guangxue-explore-kit';

// Small handmade vessels and tools for the tea islands, bar and window.
export function vessels({ m, g, box, quad, rect, lathe, post, sweep }: TeaRoom) {
  function liquid(f: Face, x: number, y: number, d: number, r: number, mat: Finish, count: number) {
    for (let i=0; i<count; i++) {
      const a=i*2*Math.PI/count, b=(i+1)*2*Math.PI/count;
      quad(mat,f(x,y,d),f(x+Math.cos(b)*r,y,d+Math.sin(b)*r),f(x+Math.cos(a)*r,y,d+Math.sin(a)*r));
    }
  }
  function bowl(f: Face, x: number, y: number, d: number, size: number, mat: Finish, full = false) {
    const r=.051*size, h=.058*size;
    lathe(f,x,y,d,[[.48*r,0],[.526*r,.164*h],[.846*r,.531*h],[r,h],
      [.919*r,1.022*h],[.776*r,.554*h],[.476*r,.289*h]],mat,10);
    liquid(f,x,y+h*(full ? .812 : .292),d,(full ? .864 : .484)*r,full ? m.tea : mat,10);
  }
  function jar(f: Face, x: number, y: number, d: number, h=.138, mat: Finish=m.ivory) {
    const r=h*.276;
    post(f,x,y+.476*h,d,r,.952*h,mat,10);
    // A dark rim, a slip lid and two rules on the unprinted paper label.
    post(f,x,y+.975*h,d,r*1.018,.045*h,m.tin,10);
    rect(f,x-.412*r,x+.412*r,y+.837*h,y+.854*h,d+.989*r,m.joint);
    rect(f,x-.274*r,x+.274*r,y+.543*h,y+.596*h,d+1.017*r,m.wood);
  }
  function tray(f: Face, x: number, y: number, d: number, width=.453, depth=.302, mat: Finish=m.oak) {
    box(f,x,y+.011,d,width,.022,depth,mat);
    for (const s of signs) {
      box(f,x+s*(width/2-.006),y+.027,d,.009,.014,depth-.004,mat);
      box(f,x,y+.028,d+s*(depth/2-.006),width-.028,.014,.011,mat);
    }
  }
  function pot(f: Face, x: number, y: number, d: number, size=1, mat: Finish=m.steel) {
    const r=.074*size;
    lathe(f,x,y,d,[[.59*r,0],[.81*r,.055*r],[r,.79*r],[.79*r,1.06*r],[.579*r,1.11*r]],mat,12);
    post(f,x,y+1.135*r,d,.652*r,.097*r,mat,12);
    post(f,x,y+1.252*r,d,.131*r,.174*r,m.bronze,8);
    sweep(f,[[x+.781*r,y+.434*r,d],[x+1.19*r,y+.711*r,d],[x+1.421*r,y+1.042*r,d],
      [x+1.729*r,y+1.136*r,d]],.119*r,mat,6,6);
    sweep(f,[[x-.731*r,y+.822*r,d],[x-1.093*r,y+1.278*r,d],[x-.773*r,y+2.047*r,d],
      [x,y+2.306*r,d],[x+.826*r,y+2.015*r,d],[x+1.008*r,y+1.345*r,d],[x+.726*r,y+.832*r,d]],
      .049*r,m.bronze,14,6);
  }
  function setting(f: Face, x: number, y: number, d: number, mat: Finish=m.oak) {
    tray(f,x,y,d,.456,.282,mat);
    bowl(f,x-.109,y+.022,d+.023,.816,m.ivory,true);
    bowl(f,x+.076,y+.022,d-.021,.665,m.celadon);
    box(f,x+.029,y+.026,d+.093,.184,.007,.011,m.walnut);
  }
  // A narrow dark vase and a gesture of flowering stems. The twig tips
  // carry folded leaves and small porcelain-coloured buds.
  function sprig(f: Face, x: number, y: number, d: number, size=1) {
    const r=.082*size;
    lathe(f,x,y,d,[[.451*r,0],[r,.692*r],[.389*r,1.193*r],[.296*r,1.676*r],[.24*r,1.694*r]],m.steel,11);
    for (let j=0; j<4; j++) {
      const z=d+.035*Math.cos(j)*size;
      const tip=f(x+size*(j-.875)*.093,y+size*(.238+.063*j),z);
      const mid=f(x+size*(j-1.281)*.035,y+size*(.201+.028*j),d-.016);
      g.beam(f(x,y+1.201*r,d),mid,.005,m.wood);
      g.beam(mid,tip,.004,m.wood);
      for (const s of signs) {
        quad(m.leaf,mid,f((j-.741)*.073*size+x,y+size*(.243+.048*j),z+s*.051*size),tip);
      }
      post(f,(j-.875)*.093*size+x,y+.244*size+.063*j*size,z,.009*size,.014*size,m.ivory,5);
    }
  }
  return { bowl, jar, tray, pot, setting, sprig };
}

export type Ware = ReturnType<typeof vessels>;
