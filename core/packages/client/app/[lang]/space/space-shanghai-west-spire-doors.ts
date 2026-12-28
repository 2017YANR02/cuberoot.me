import { ends, lobby, type Cmg } from './space-shanghai-west-spire-kit';

export function entry(k:Cmg,x:number,z:number,angle:number,span:number) {
  const {m,plane,drum}=k;
  const {f,piece}=plane(x,z,angle);
  const door=3.14,top=lobby+12.49,lintel=lobby+3.48,radius=1.668;
  const sheet=(u:number,v:number,y:number,h:number,d:number)=>{
    m.clear.quad(f(v,y,d),f(v,h,d),f(u,h,d),f(u,y,d));
  };
  // The structural wall is hung on glass fins and steel patch fittings.
  // Leave the two bypasses physically open, including the floor tracks.
  const panels=(a:number,b:number,n:number,bottom:number)=>{
    if (b-a<.003) return;
    for (let i=0;i<n;i++) {
      const l=a+i*(b-a)/n,r=a+(i+1)*(b-a)/n;
      sheet(l,r,bottom,top,0);
      if (i) {
        piece(m.ink,l,(top+bottom)/2,0,.025,top-bottom,.032);
        piece(m.glass,l,(top+bottom)/2,-.211,.039,top-bottom,.362);
        for (const y of [lobby+2.22,lintel+.23,lobby+6.01,lobby+8.76,lobby+11.16]) {
          if(y<=bottom) continue;
          piece(m.steel,l,y,-.083,.209,.068,.258);
          piece(m.steel,l,y,.045,.157,.132,.025);
        }
      }
    }
    for (const y of [lintel, lobby+6.294,lobby+9.277]) {
      if (y>bottom+.1) piece(m.ink,(a+b)/2,y,0,b-a-.006,.021,.033);
    }
  };
  const count=Math.ceil((span/2-door)/1.93);
  panels(-span/2,-door,count,lobby);
  panels(door,span/2,count,lobby);
  panels(-door,door,3,lintel);
  piece(m.steel,0,lintel,.018,door*2+.142,.229,.365);
  piece(m.ink,0,lobby+.009,0,door*2+.013,.019,3.97);
  for (const dir of ends) {
    for (const u of [door,1.796]) {
      piece(m.steel,dir*u,lobby+1.716,0,.137,3.44,.218);
    }
    const U=dir*2.994, leaf=1.134, y=lobby+1.653;
    // Two hold-open leaves stand at right angles to the portal.
    piece(m.clear,U,y,leaf/2,.022,3.182,leaf);
    piece(m.steel,U,y,leaf,.062,3.246,.077);
    for (const h of [.064,1.067,3.26]) {
      piece(m.steel,U,lobby+h,leaf/2,.053,.073,leaf+.036);
    }
    piece(m.steel,U-dir*.065,lobby+1.086,.863,.034,.693,.035);
    piece(m.alu,dir*(span/2+door)/2,lobby+.039,0,span/2-door-.017,.079,.143);
    const window=(a:number,h:number,r=radius)=>f(r*Math.cos(a),h,r*Math.sin(a));
    for(let j=0;j<10;j++) {
      const a=dir===1?0:Math.PI;
      const t=a+(j-5)*.161,u=t+.161;
      m.clear.quad(window(t,lobby+.06),window(t,lintel-.12),window(u,lintel-.12),window(u,lobby+.06));
      for (const h of [lobby+.072,lobby+1.072,lintel-.242])
        m.steel.strut(window(t,h),window(u,h),h===lobby+1.072?.033:.073);
      if (j===0||j===5||j===9) {
        const edge = j===9?u:t;
        m.ink.strut(window(edge,lobby+.03),window(edge,lintel-.14),.052);
      }
    }
  }
  drum(m.ink,x,lintel-.201,z,radius+.022,.229,32);
  drum(m.steel,x,lintel-.066,z,radius+.052,.297,32);
  drum(m.steel,x,lobby+1.521,z,.109,3.188);
  for(let j=0;j<4;j++) {
    const a=Math.PI*(j/2+.202);
    const {piece:blade}=plane(x,z,a);
    blade(m.clear,radius*.494,lobby+1.54,0,radius-.113,2.948,.023);
    blade(m.ink,radius-.058,lobby+1.538,0,.049,2.994,.066);
    for(const h of [.083,1.058,3.008]) blade(m.steel,radius*.493,lobby+h,0,radius-.097,.078,.064);
  }
}

// Three cabs on each side. The upper corridors have compressed heights
// and a coffered soffit. Each lift face is set back behind jamb returns.
export function lifts(k:Cmg,x:number,z:number,y:number,h:number,upper=false) {
  const {m,box,plane,sign,drum}=k;
  const half=2.13, bay=3.09, d=bay*3,head=upper?2.24:2.793;
  box(m.grey,x,y-.092,z+d/2,4.39,.184,d);
  box(m.ivory,x,y+h+.084,z+d/2,4.483,.173,d+.046);
  box(m.stone,x,y+h/2,z+d+.113,4.48,h,.221);
  box(m.ink,x,y+.058,z+d-.011,4.325,.114,.033);
  for (const dir of ends) {
    const {f,piece}=plane(x+dir*half,z,dir*Math.PI/2);
    for (let i=0;i<3;i++) {
      const u=dir*(i+.5)*bay;
      for(const side of ends) {
        const width=(bay-1.445)/2;
        piece(m.stone,u+side*(bay/2-width/2),y+h/2,-.111,width-.008,h,.219);
        piece(m.ink,u+side*(bay/2-width/2),y+.056,.004,width-.006,.114,.028);
        piece(m.steel,u+side*.694,y+head/2,-.071,.093,head,.298);
        piece(m.lamp,u+side*.753,y+h/2,.016,.024,h-.09,.029);
        piece(m.steel,u+side*.329,y+head/2,-.16,.649,head,.054);
      }
      piece(m.ink,u,y+head/2,-.241,1.43,head,.073);
      piece(m.steel,u,y+head,-.056,1.408,.104,.26);
      piece(upper?m.grey:m.cool,u,y+(h+head)/2,-.057,1.397,h-head,.142);
      piece(m.ink,u+.99,y+1.039,.048,.152,.324,.062);
      piece(m.cool,u+.99,y+1.116,.082,.091,.038,.013);
      if(upper) sign(m.ivory,f,String.fromCharCode(65+(dir>0?3:0)+i),[u+.933,y+2.107,.027],.115,.137);
    }
    box(m.vent,x+dir*1.675,y+h-.017,z+d/2,.193,.053,d-.578);
    if (upper) box(m.lamp,x+dir*1.374,y+h-.042,z+d/2,.046,.072,d-.346);
  }
  for(let j=0;j<6;j++) {
    const v=z+(.5+j)*d/6;
    if (upper) box(m.ivory,x,y+h-.074,v,2.68,.151,.144);
    drum(m.lamp,x,y+h-.031,v+.43,.094,.058,8);
  }
}

export function gates(k:Cmg,x:number,z:number,y:number) {
  const {m,box}=k;
  for (let j=0;j<4;j++) {
    const a=x+(j-1.5)*1.127;
    box(m.ink,a,y+.061,z,.218,.125,1.64);
    box(m.steel,a,y+.531,z,.187,.923,1.612);
    for (const dir of ends) {
      box(m.ink,a,y+.933,z+dir*.799,.161,.225,.044);
      box(m.steel,a,y+1.052,z+dir*.558,.207,.127,.534);
      box(m.ink,a,y+1.125,z+dir*.532,.145,.023,.247);
      box(m.cool,a,y+1.139,z+dir*.521,.082,.009,.144);
    }
    box(m.steel,a,y+1.016,z,.203,.075,.761);
    // Retracted glass leaves sit along the divider, clear of all lanes.
    box(m.glass,a+.112,y+.588,z,.027,.777,1.135);
    const mat=j===3?m.red:m.bud;
    mat.strut([a-.046,y+.935,z-.826],[a,y+.984,z-.826],.018);
    mat.strut([a+.046,y+.935,z-.826],[a,y+.984,z-.826],.018);
  }
}
