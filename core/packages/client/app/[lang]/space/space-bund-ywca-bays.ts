import type { Face, Plan } from './space-shanghai-block';
import { signs, type Ywca } from './space-bund-ywca-kit';

// Heights above the pavement. The five-storey central bays, six-storey
// bookends and upper terraces have different parapets but share sill lines.
export const sill = [1.035,5.08,8.45,11.84,15.22,18.61,21.99,25.48,28.82];
export const head = [3.56,7.06,10.39,13.77,17.16,20.54,23.94,27.48,31.08];
export const ledge = [4.14,7.51,10.9,14.28,17.66,21.04,24.46,27.93,31.47];
export const crown = [4.38,7.84,11.22,14.6,18.68,22.06,25.63,28.61,32.05];
export const shoulder = 8.94;
export const bayX = [0,3.34,6.78,11.94];
export const bayWidth = [2.1,2.46,2.46,3.36];

// Double-stepped keys in the brick pier caps. The two scrolls face each
// other at broad piers and turn the corners as single half-motifs.
export function pierCap(k: Ywca,f: Face,x: number,top: number,w: number) {
  const {box,fillet,m}=k, h=.69;
  box(f,x,top-h/2-.017,.068,w,h-.034,.22,m.shade);
  box(f,x,top-.035,.098,w+.016,.119,.526,m.relief);
  box(f,x,top-h+.031,.082,w+.012,.062,.17,m.stone);
  const pair=w>.86;
  for (const s of pair ? signs : [1]) {
    const d=pair ? w/2 : w, cx=pair ? x+s*w/4 : x;
    const key: Plan=[[-.43,-.4],[.39,-.4],[.39,.41],[-.36,.41],[-.36,-.14],[.085,-.14],[.085,.132],[-.09,.132]];
    fillet(f,key.map(([u,v])=>[cx+s*u*d,top-h/2+v*(h-.1)]),.065,.069,.049,m.relief);
  }
}

// Cast interlocking fretwork on the second floor, the central spine,
// and the parapet. Plain intermediate aprons have a shallow sunk panel.
function apron(k: Ywca,f: Face,x: number,b: number,t: number,w: number,ornate: boolean,high=false) {
  const {m,strip,fillet}=k, h=t-b, y=(b+t)/2;
  const p=w-.13, q=h-(ornate ? .27 : .17);
  const cy=ornate ? y+.043 : y;
  const border:Plan=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  const path = (points:Plan):Plan => points.map(([u,v])=>[x+p*u,cy+q*v]);
  fillet(f,path(border),-.029,.058,.025,m.stone,true);
  if (!ornate) return;
  strip(f,x,cy,-.027,p-.042,q-.04,0,m.base);
  strip(f,x,cy,-.021,p*.413,q*.468,0,m.stone);
  const corners:Plan=[[-.41,-.37],[-.24,-.37],[-.24,-.43],[.24,-.43],[.24,-.37],[.41,-.37],
    [.41,-.21],[.34,-.21],[.34,.21],[.41,.21],[.41,.37],[.24,.37],[.24,.43],
    [-.24,.43],[-.24,.37],[-.41,.37],[-.41,.21],[-.34,.21],[-.34,-.21],[-.41,-.21]];
  const narrow=w<.72;
  if (narrow) {
    for (const s of signs) {
      const key:Plan=[[.32,-.28],[.32,.38],[-.3,.38],[-.3,-.28],[0,-.28],[0,.065]];
      fillet(f,path(key.map(([u,v])=>[u,s*(v*.45+.256)])), -.033,.037,.025,m.relief);
    }
  } else {
    fillet(f,path(corners),-.028,.061,.041,m.relief,true);
    const inside:Plan=[[-.22,-.24],[-.13,-.24],[-.13,-.31],[.13,-.31],[.13,-.24],[.22,-.24],
      [.22,.24],[.13,.24],[.13,.31],[-.13,.31],[-.13,.24],[-.22,.24]];
    fillet(f,path(inside),-.024,.053,.037,m.relief,true);
    for (const s of signs) {
      // Interrupted tie bars along the straight sides.
      for (const v of [-.15,0,.15]) strip(f,x+s*p*.29,cy+q*v,.019,.148*p,.041,.049,m.relief);
      if (!high) for (const v of signs) {
        strip(f,x+s*p*.315,cy+v*q*.31,.006,.062,.052,.041,m.relief);
        strip(f,x+s*p*.116,cy+v*q*.374,.009,.048,.091,.039,m.relief);
      }
      if (w>1.32) for (const v of [-1,0,1]) {
        const hook:Plan=[[.183,.085],[.268,.085],[.268,-.063],[.178,-.063],[.178,.009],[.216,.009]];
        fillet(f,path(hook.map(([u,t])=>[s*u,t+.178*v])), -.019,.033,.041,m.stone);
      }
    }
  }
  if (!high) {
    const fringe:Plan=[[-.48,0],[-.33,0],[-.24,-.04],[.24,-.04],[.33,0],[.48,0]];
    fillet(f,fringe.map(([u,v])=>[x+u*w,b+.111+v]),-.03,.046,.029,m.relief);
  }
}

export function casement(k: Ywca,f: Face,x: number,w: number,floor: number,seed: number,street: boolean,open=false) {
  const {m,strip}=k, bottom=sill[floor], top=head[floor], h=top-bottom, y=(top+bottom)/2;
  const glass = m.glass[[0,1,0,2,3,1,2,0,1,3,0,2,0][Math.abs(17*seed+floor*7)%13]];
  const leaves=w<.75 ? 1 : w<1.5 ? 2 : w<1.84 ? 3 : 4;
  const upper=top-.362, width=w/leaves;
  strip(f,x,y,-.207,w+.01,h+.012,0,open?m.glass[1]:glass);
  for (const s of signs) {
    strip(f,x+s*(w/2-.026),y,-.148,.052,h,street ? .063 : 0,m.frame);
    strip(f,x,y+s*(h/2-.028),-.145,w,.056,street ? .066 : 0,m.frame);
  }
  strip(f,x,upper,-.133,w,.065,street ? .082 : .038,m.frame);
  for (let i=1;i<leaves;i++) {
    const u=x-w/2+i*width;
    strip(f,u,y,-.155,.043,h-.078,street ? .056 : 0,m.frame);
  }
  if (street) {
    strip(f,x,upper-.162,-.166,w,.023,.049,m.frame);
    for (let i=0;i<leaves;i++) {
      strip(f,x-w/2+(i+.5)*width,top-.178,-.174,.021,.302,.033,m.frame);
    }
  }
  if (open) {
    // The hinged panel throws its own oblique shadow over the reveal.
    const hinge=x-w/2+.047, a=.569, c=Math.cos(a), s=Math.sin(a);
    const wing:Face=(u,v,z=0)=>f(hinge+u*c-z*s,v,-.124+u*s+z*c);
    const h0=upper-bottom-.11, y0=bottom+.057+h0/2, w0=width-.066;
    k.box(wing,w0/2,y0,.003,w0,h0,.017,m.glass[3]);
    for (const sign of signs) {
      k.box(wing,w0/2+sign*(w0/2-.019),y0,.03,.038,h0,.062,m.frame);
      k.box(wing,w0/2,y0+sign*(h0/2-.021),.027,w0-.066,.042,.054,m.frame);
    }
  }
}

// The projecting end pavilions use one wide three-light casement flanked
// by two narrow sashes. At midspan the four lights read as one window.
export function streetBay(k: Ywca,f: Face,x: number,i: number,first: number,last: number) {
  const {m,box,strip,fillet}=k, w=bayWidth[i];
  const cells = i===3 ? [[-1.414,.532],[0,1.54],[1.414,.532]] :
    i===0 ? [[0,w]] : [[-.699,1.062],[.699,1.062]];
  const piers = i===3 ? [[-.959,.378],[.959,.378]] : i===0 ? [] : [[0,.336]];
  const top=crown[last], start=first===1 ? head[0] : ledge[first-1]-.19;
  for (const [dx,breadth] of piers) {
    box(f,x+dx,(start+top)/2,.003,breadth,top-start,.31,m.stone);
    box(f,x+dx,top-.075,.047,breadth-.042,.218,.19,m.relief);
    if (first===1) {
      for (const s of signs) {
        const cloud:Plan=[[.145,.18],[.145,.304],[.046,.304],[.046,.112],[.184,.112],[.184,-.008],[.069,-.008]];
        fillet(f,cloud.map(([u,v])=>[x+dx+u*s,start+v+.061]),.002,.047,.042,m.relief);
      }
    }
  }
  for (const [dx,cw] of cells) {
    for (let floor=first;floor<=last;floor++) {
      const b=floor===first ? start : head[floor-1], t=sill[floor];
      const ornate=(first===1&&floor===1)||i===0;
      const u=x+dx;
      box(f,u,(b+t)/2,-.031,cw,t-b,.29,m.stone);
      if (ornate && i===0) {
        apron(k,f,u,b,t,1.015,true);
        for (const s of signs) apron(k,f,u+s*.745,b,t,.51,true);
      } else apron(k,f,u,b,t,cw,ornate);
      box(f,u,t-.027,.011,cw+.014,.063,.326,m.shade);
      strip(f,u,b+.023,-.016,cw,.058,.08,m.shade);
      const opened=(floor===4&&i===1&&x>0&&dx>0)||(floor===1&&i===0)||(floor===3&&i===2&&x<0&&dx<0);
      casement(k,f,u,cw,floor,Math.round(3*x+dx),true,opened);
    }
    const b=head[last];
    box(f,x+dx,(b+top)/2,-.031,cw,top-b,.353,m.stone);
    if (i!==0) apron(k,f,x+dx,b,top,cw,true,true);
    else if (last>4) {
      apron(k,f,x,b,top,1.015,true,true);
      for (const s of signs) apron(k,f,x+s*.745,b,top,.51,true,true);
    }
    box(f,x+dx,top-.039,.026,cw,.103,.42,m.relief);
  }
}

// Unlettered, chamfered stone tablet visible below the flagstaff today.
export function tablet(k: Ywca,f: Face) {
  const {m,box,fillet}=k, y=18.161;
  box(f,0,y,.026,2.17,1.988,.41,m.stone);
  box(f,0,y+.983,.108,3.5,.143,.5,m.relief);
  box(f,0,y+.875,.073,3.36,.09,.416,m.shade);
  box(f,0,y-.915,.097,2.15,.161,.49,m.relief);
  const plaque:Plan=[[-.35,-.65],[.35,-.65],[.531,-.465],[.531,.465],[.35,.65],[-.35,.65],[-.531,.465],[-.531,-.465]];
  fillet(f,plaque.map(([u,v])=>[u,y+v]),.023,.114,.065,m.relief,true);
  for (const s of signs) {
    for (const v of signs) {
      const ruyi:Plan=[[.646,.057],[.972,.057],[.972,.775],[.398,.775],[.398,.729],[.684,.729],
        [.684,.559],[.882,.559],[.882,.668],[.792,.668]];
      fillet(f,ruyi.map(([u,t])=>[s*u,y+v*t]),.026,.049,.049,m.relief);
      const knot:Plan=[[.68,.466],[.876,.466],[.876,.157],[.685,.157],[.685,.358],[.774,.358],[.774,.267]];
      fillet(f,knot.map(([u,t])=>[s*u,y+v*t]),.025,.045,.052,m.relief);
    }
  }
  for (let j=-8;j<=8;j++) {
    const x=j*.184;
    box(f,x,y+.866,.106,.105,.084,.056,m.relief);
  }
}
