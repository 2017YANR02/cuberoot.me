import { cross, face, pane, sweep, turned, upper, zero, type Hall } from './space-shanghai-pearl-museum-kit';

function concourse(k:Hall) {
  const { m, box, sign }=k;
  // Three entrances belong to the base. Keep the walking ring between
  // the entrance to the exhibition and the gift shopfronts unobstructed.
  for(const a of [114,126,138,150,162,174,186,198,210,222,234,246,258]) {
    const f=face(a,16.49,true);
    box(f,m.steel,0,2.874,0,1.82,.056,.314);
    box(f,m.light,0,2.842,0,1.767,.019,.194);
  }
  // Upper stair exit has no lower gate. The straight route passes the
  // storefronts on the way to the public circulation and glass lift.
  for(const [a,b] of [[106,114],[126,234],[246,267]]) {
    sweep(m.silk,a,b,[[23.68,upper-.213],[23.68,.205]]);
    sweep(m.steel,a,b,[[20.38,2.918],[20.38,2.573],[20.712,2.573]]);
    sweep(m.milk,a,b,[[20.723,2.607],[20.893,2.607]]);
    sweep(m.wood,a,b,[[20.68,.472],[20.68,.221]]);
  }
  // Unbranded gift boxes, not reproductions of licensed shop merchandise.
  const packs=[m.silk,m.lake,m.milk,m.jade,m.stone,m.lime];
  for (const t of [111,132,144,156,168,180,192,204,216,228,252,264]) {
    const f=face(t,21.04,true);
    const shop=t>=156 && t<=204;
    const width=t===111 || t===264?1.93:4.061;
    const shell=shop?m.wood:m.iron;
    box(f,shell,0,1.49,-.7,width,2.54,.213);
    box(f,m.wood,0,.655,-.401,width,.785,.522);
    for (const j of [-1,1]) box(f,m.brass,j*(width-.06)/2,1.42,.148,.082,2.379,.297);
    if(shop) {
      for(let i=0;i<3;i++) {
        const y=1.057+i*.537;
        box(f,m.brass,0,y,-.212,width-.181,.036,.77);
        box(f,m.light,0,y-.026,.093,width-.241,.016,.049);
        for (let j=0;j<8;j++) {
          const h=.194+.132*((i*3+j+t)%4)/3;
          const x=(j-3.5)*.433, finish=packs[(j*3+i+Math.floor(t/4))%packs.length];
          if(i===1 && (j===1 || j===5)) {
            turned(finish,f,x,-.212,[[.121,y+.018],[.121,y+.212],[.056,y+.271],[.056,y+.306],[0,y+.306]],8);
            box(f,m.brass,x,y+.324,-.212,.114,.047,.111);
          } else {
            box(f,finish,x,y+h*.5+.021,-.227,.309,h,.332);
            pane(m.lime,f,x,y+h*.53+.021,-.058,.173,.071);
            if(i===2 && (j===0 || j===6))m.wood.chain([f(x-.084,y+h+.012,-.153),
              f(x-.059,y+h+.113,-.153),f(x+.059,y+h+.113,-.153),f(x+.084,y+h+.012,-.153)],.019);
          }
        }
      }
      if(t===180) {
        box(f,m.lake,0,2.604,.978,4.342,.443,.213);
        for (const s of [-1,1])box(f,m.steel,s*1.608,2.661,.706,.047,.056,.536);
        sign(f,m.light,'SHANGHAI GIFTS',0,2.605,1.091,3.414,.249);
      }
    } else {
      box(f,m.silk,0,1.617,-.511,width-.257,1.383,.074);
      for(let i=0;i<5;i++) {
        const h=.338+.776*Math.sin(i*2.32+t)**2;
        box(f,packs[(t+i)%6],(i-2)*width/6,1.049+h*.5,-.266,width/8,h,.149);
      }
    }
    m.glass.quad(f(-width/2,.443,.279),f(width/2,.443,.279),
      f(width/2,2.627,.279),f(-width/2,2.627,.279));
  }
}

function wings(k:Hall) {
  const {m,box}=k;
  const a=63-Math.atan(4.5/14.5)*180/Math.PI, b=126-a;
  // End the brick side returns exactly on the two jambs of the arch.
  const corner=Math.hypot(14.5,4.5);
  sweep(m.blue,42,a,[[corner,6.61],[corner,zero]]);
  sweep(m.blue,b,101,[[corner,6.61],[corner,zero]]);
  sweep(m.blue,42,a,[[corner+.17,zero],[corner+.17,6.61]]);
  sweep(m.blue,b,101,[[corner+.17,zero],[corner+.17,6.61]]);
  for(const t of [42,101]) {
    const f=cross(t,(corner+24.04)/2);
    if(t===42) box(f,m.blue,0,3.412,0,24.04-corner+.35,6.409,.18);
    else box(f,m.blue,0,1.593,0,24.04-corner+.35,2.702,.18);
  }
  for(const side of [-1,1]) {
    const f=face(63,14.5,true);
    box(f,m.blue,side*4.478,3.369,-.395,.11,6.334,.803);
  }
  sweep(m.ink,42,101,[[24.045,6.664],[24.045,.205]]);
  sweep(m.ink,42,101,[[14.547,6.606],[24.08,6.606]]);
  sweep(m.iron,43,99,[[18.48,6.607],[18.48,6.503],[18.599,6.503],[18.599,6.61]]);
  for (let t=45;t<101;t+=3) {
    const f=face(t,18.54);
    box(f,m.iron,0,6.382,0,.213,.285,.289);
    box(f,m.light,0,6.22,.02,.164,.049,.205);
  }
  // Three-dimensional ribs, dado and cornice behind the tram and stairs.
  for (let t=43;t<101;t+=4) {
    const f=face(t,23.961,true);
    box(f,m.blue,0,2.59,0,.238,4.721,.16);
    box(f,m.stone,0,4.956,.036,.418,.143,.31);
    box(f,m.wood,0,5.127,.036,.542,.224,.31);
  }
  sweep(m.red,42,101,[[23.94,1.511],[23.94,.19]]);
  sweep(m.stone,42,101,[[23.927,1.538],[23.79,1.538],[23.79,1.426]]);
  sweep(m.wood,42,101,[[23.763,5.38],[23.763,5.212],[23.964,5.212]]);
  sweep(m.milk,42,101,[[23.735,5.404],[23.735,5.338]]);
}

function upperStreet(k:Hall) {
  const {m,box}=k;
  // The public walkway is stone, with the slab and its soffit modelled
  // independently of the original glass cylinder.
  sweep(m.flags,101,268,[[23.84,upper],[14.59,upper]],62);
  sweep(m.lime,101,268,[[14.59,upper-.215],[23.84,upper-.215]],62);
  sweep(m.iron,101,268,[[14.59,upper],[14.59,upper-.215]],62);
  sweep(m.silk,101,268,[[14.59,6.752],[14.59,upper]],62);
  sweep(m.ink,101,268,[[14.69,upper],[14.69,6.611]],62);
  sweep(m.ink,101,268,[[23.83,6.61],[23.83,upper]],62);
  sweep(m.ink,101,268,[[14.61,6.589],[23.88,6.589]],62);
  sweep(m.brass,101,268,[[14.55,3.445],[14.55,3.369]]);
  sweep(m.lime,101,268,[[14.52,6.377],[14.52,5.998]]);
  sweep(m.cool,101,268,[[14.504,6.037],[14.504,5.994]]);
  for(let t=103;t<268;t+=5) {
    const f=face(t,14.559,true);
    box(f,m.steel,0,4.632,.013,.031,3.327,.084);
  }
  for(const t of [101,268]) {
    const f=cross(t,18.86);
    for (const s of [-1,1]) {
      const x=s===1?2.794:-3.151;
      const w=s===1?2.975:3.713;
      box(f,m.blue,x,4.778,0,w,3.656,.186);
      box(f,m.stone,s*1.366,4.603,0,.142,2.911,.222);
    }
    box(f,m.wood,0,6.307,0,2.752,.575,.227);
  }
  // The lit tracks run above the unobstructed visitor lane, recessed
  // against the black ceiling rather than visible through the old eaves.
  sweep(m.iron,101,268,[[18.66,6.604],[18.66,6.49],[18.82,6.49],[18.82,6.604]],58);
  for(let i=0;i<28;i++) {
    if(i===13)continue; // Leave the shallow gateway inscription clear.
    const f=face(104+i*5.9,18.74);
    const s=i%2?1:-1;
    box(f,m.iron,0,6.381,0,.189,.289,.241);
    box(f,m.light,0,6.224,.028*s,.13,.036,.152);
    m.iron.strut(f(.092,6.392,0),f(.092,6.194,.302*s),.144,8);
    box(f,m.milk,.092,6.187,.313*s,.093,.086,.077);
  }
}

export function envelope(k:Hall) {
  wings(k);
  upperStreet(k);
  concourse(k);
}
