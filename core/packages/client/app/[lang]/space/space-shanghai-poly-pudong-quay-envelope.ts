import { between, length, sides } from './space-shanghai-block';
import { balustrade, edge, landing, level, pt,
  type Pavilion, type QuayEdge, type QuayKit } from './space-shanghai-poly-pudong-quay-kit';

// Vertical caps stop at the bronze cover plates. Above a cap's shadow,
// a fine second transom marks the opening light at each office window.
function officeFace(k:QuayKit, f:QuayEdge, p:Pavilion, face:number, az:number) {
  const {m}=k;
  const bays=Math.max(3,Math.round(f.span/1.468));
  const width=f.span/bays;
  const skin=az<-.7||face%3===1?m.dark:m.cool;
  const count=p.floors-2;
  f.pane(skin,0,f.span,landing,p.storey,0,face*43,1,bays,count);
  for(let i=0;i<bays;i++) {
    const u=width*i;
    f.band(i%5===0?m.bronze:m.silver,u-.041,u+.041,landing-.038,p.storey-.358,-.046,.073,false,false);
    if(i%3) continue;
    f.pane(m.reveal,u+.042,u+.078,landing,p.storey-.43,.012);
  }
  for(let j=1;j<=count;j++) {
    const y=level(j+1);
    f.band(m.bronze,0,f.span,y-.51,y+.028,-.076,.138,false,false);
    f.band(m.reveal,0,f.span,y-.493,y-.448,.133,.175,false,false);
    f.band(m.silver,0,f.span,y-.052,y-.024,.122,.164,false,false);
    f.band(m.bronze,0,f.span,y-1.045,y-1.011,-.023,.037,false,false);
    for(let i=(2*j+face)%6;i<bays;i+=6) {
      const x=(i+.12)*width;
      f.pane(m.reveal,x,x+width*.035,y-2.326,y-1.138,.009);
    }
  }
}

function roofLevel(k:QuayKit, p:Pavilion) {
  const {m,slab}=k;
  const y=p.storey, top=p.roof;
  slab(m.trim,p.ring,y-.402,y-.008);
  slab(m.floor,p.crown,y-.016,y+.042);
  slab(m.deck,p.terrace,y-.026,y+.045);
  // Top office front and side skins are separate from the recessed
  // terrace. The rear elevation uses real transparent doors instead.
  sides(p.crown,(a,b,i,w)=>{
    const f=edge(a,b);
    const south=[p.terrace[0],p.terrace[3]];
    const rear=south.includes(a)&&south.includes(b);
    const bays=Math.round(w/1.55);
    if(rear) {
      const c=w*.47;
      for(const [l,r] of [[0,c-1.1],[c+1.1,w]]) {
        f.pane(m.lobby,l,r,y+.045,top-.402,0);
        const n=Math.ceil((r-l)/1.47);
        for(let j=0;j<=n;j++){
          const u=l+(r-l)*j/n;
          f.band(m.bronze,u-.027,u+.027,y+.045,top-.406,-.066,.032,false);
        }
        f.band(m.bronze,l,r,y+.046,y+.115,-.075,.046);
        f.band(m.reveal,l,r,top-.597,top-.425,-.12,.083);
      }
      f.band(m.reveal,c-1.1,c+1.1,y+2.835,top-.398,-.07,.031);
      f.pane(m.lobby,c+1.1,c+3.24,y+.095,y+2.833,.104);
      f.band(m.steel,c+1.161,c+1.193,y+.87,y+1.43,.106,.183);
      f.band(m.steel,c-1.07,c+1.07,y+.044,y+.058,-.058,.051);
    } else {
      // A light internal reveal stops the view through the opaque
      // high-level glass from reading as empty sky from the terrace.
      f.pane(i%3===1?m.dark:m.cool,0,w,y+.042,top-.349,0,i*19,p.floors-1,bays,1);
      f.pane(m.soffit,w,0,y+.041,top-.341,-.179);
      for(let j=0;j<bays;j++) {
        const u=w*j/bays;
        f.band(m.silver,u-.037,u+.037,y+.048,top-.314,-.053,.056,false,false);
      }
    }
    f.band(m.grille,0,w,top-.491,top+.066,-.029,.076,false);
    for(let j=0;j<4;j++) f.band(m.bronze,0,w,top-.443+j*.116,top-.405+j*.116,.068,.103,false,false);
  });
  slab(m.soffit,p.crown,top-.365,top-.089);
  slab(m.trim,p.crown,top-.114,top+.051);
  for(let j=0;j<3;j++) balustrade(k,p.terrace[j],p.terrace[j+1],y+.046,y+.046,true);

  // The low timber deck and the recessed square uplights are visible in
  // gmp's terrace photograph. End each board against the two angled returns.
  const [nw,sw,se,ne]=p.terrace;
  const width=Math.max(length(nw,ne),length(sw,se));
  const boards=Math.ceil(width/.176);
  for(let i=1;i<boards;i++) {
    const l=between(nw,ne,i/boards),r=between(sw,se,i/boards);
    m.trim.quad(pt([l[0]-.004,l[1]],y+.046),pt([r[0]-.004,r[1]],y+.046),
      pt([r[0]+.004,r[1]],y+.046),pt([l[0]+.004,l[1]],y+.046));
  }
  const line=edge(nw,ne);
  for(const t of [.11,.24,.685,.823,.952]) {
    const u=t*line.span;
    const inset=edge(between(nw,sw,.139),between(ne,se,.139));
    inset.band(m.steel,u-.124,u+.124,y+.045,y+.053,-.12,.12);
    inset.band(m.pearl,u-.088,u+.088,y+.052,y+.058,-.088,.088);
  }
  const inner=edge(p.at(-6.8,33.78),p.at(8.6,33.78));
  inner.band(m.oak,.144,15.38,y+.041,top-.342,-.286,.35);
  for(const t of [1.73,5.62,9.43,13.31]){
    const p0=inner.at(t,p.mirror?2.473:-2.473);
    k.disk(m.reveal,p0,top-.485,top-.356,.136,10);
    k.disk(m.lamp,p0,top-.498,top-.474,.103,10);
  }

  // WES's four striped green roofs and slim plant enclosures. Stay on
  // the existing top slab and below the measured roof screen.
  const bed=(x:number,z:number,w:number,d:number)=>p.plan([[x,z],[x+w,z],[x+w,z+d],[x,z+d]]);
  for(let i=0;i<7;i++) {
    const z=2.38+4.24*i;
    const x=i<3?-6.63:-8.34;
    slab(m.turf,bed(x,z,7.94-x,3.23),top+.043,top+.172);
    slab(m.trees,bed(x+.12,z+.09,7.69-x,.263),top+.169,top+.348);
  }
  const screen=bed(.41,14.96,6.28,12.83);
  slab(m.grille,screen,top+.133,top+2.399);
  slab(m.reveal,screen,top+2.381,top+2.482);
  for(const t of [17.11,21.31,25.51]) {
    const center=p.at(3.5,t);
    k.disk(m.silver,center,top+2.475,top+2.624,1.306,12);
    k.disk(m.reveal,center,top+2.62,top+2.632,1.198,12);
    for(let i=0;i<6;i++) {
      const angle=i*Math.PI/3;
      m.trim.strut(pt(center,top+2.646),
        [center[0]+1.236*Math.cos(angle),top+2.646,center[1]+1.236*Math.sin(angle)],.046);
    }
  }
}

export function envelope(k:QuayKit,p:Pavilion) {
  const {m,slab}=k;
  slab(m.soffit,p.ring,landing-.547,landing-.09);
  sides(p.ring,(a,b,i,w)=>{
    const f=edge(a,b);
    f.band(m.bronze,0,w,landing-.623,landing+.065,-.04,.165,false);
    f.band(m.silver,0,w,landing-.62,landing-.579,.163,.203,false,false);
    f.band(m.reveal,0,w,landing-.044,landing+.021,.147,.206,false,false);
    officeFace(k,f,p,i,(b[1]-a[1])/w);
  });
  roofLevel(k,p);
}
