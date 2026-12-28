import * as THREE from 'three';
import { wordmark, type Face } from './space-shanghai-block';
import { east, south, type Lounge, type Mat } from './space-shanghai-bund-yangpu-sound-kit';

const type={weight:0,depth:.026,spacing:.03,curveSegments:2};

/** Installed channel letters and the projecting blade at the east corner.
 * The project's shared typeface lacks two glyphs. Only those two are made
 * from individual strokes, avoiding a font fetch or a change to sign-font. */
export function signs(k:Lounge) {
  const {g,m,font,box,bar}=k;
  function title(face:Face,text:string,x:number,y:number,v:number,pitch:number,mat=m.opal) {
    const scale=pitch*.872;
    for(const [i,ch] of [...text].entries()){
      const cx=x+pitch*(i-(text.length-1)/2);
      if(ch!=='抖'&&ch!=='音'){
        wordmark(g,face,font,ch,[cx,y,v],scale,scale,mat,type);
        continue;
      }
      function stroke(u:number,t:number,s:number,h:number){
        const p=(r:number,b:number)=>face(cx+(r-.5)*scale,y+(.5-b)*scale,v+.013);
        bar(mat,p(u,t),p(s,h),.102*scale,4,.025);
      }
      if(ch==='音'){
        stroke(.468,.005,.553,.155);stroke(.088,.144,.918,.144);
        stroke(.264,.174,.342,.339);stroke(.751,.169,.66,.349);
        stroke(.022,.354,.973,.354);stroke(.191,.489,.191,.975);
        stroke(.816,.489,.816,.975);
        for(const t of [.498,.712,.925])stroke(.159,t,.85,t);
      } else {
        stroke(.01,.228,.408,.228);stroke(.239,.01,.239,.924);stroke(.026,.638,.406,.458);
        stroke(.24,.938,.084,.916);stroke(.457,.104,.653,.256);stroke(.42,.328,.613,.489);
        stroke(.366,.711,.984,.552);stroke(.791,.005,.791,.977);
      }
    }
  }
  function shapes(x:number,y:number,v:number,scale:number,mat:Mat) {
    const rim=new THREE.TorusGeometry(.36,.045,5,30);
    rim.scale(.846,1.359,1).rotateZ(.317).scale(scale,scale,scale);
    g.add(rim,mat,[x+.105*scale,y,v]);
    const leaf=new THREE.CylinderGeometry(.359,.359,.044,24).rotateX(Math.PI/2);
    leaf.scale(.753,1.043,1).rotateZ(.472).scale(scale,scale,scale);
    g.add(leaf,mat,[x-.157*scale,y-.038*scale,v-.013]);
  }
  function note(x:number,y:number,v:number,h:number){
    const p=(dx:number,dy:number)=>[x+dx*h,y+dy*h,v] as [number,number,number];
    g.add(new THREE.TorusGeometry(.242,.084,6,22).scale(h,h,h),m.opal,p(-.139,-.16));
    bar(m.opal,p(.108,-.169),p(.108,.475),.167*h,4,.043);
    for(let i=0;i<6;i++){
      const pt=(t:number)=>p(.108+.321*(1-Math.cos(t)),.467-.275*Math.sin(t));
      bar(m.opal,pt(i*Math.PI/12),pt((i+1)*Math.PI/12),.126*h,4,.047);
    }
  }
  title(south,'抖音集团',-9.183,7.531,4.616,.367);
  title(south,'海上之音',-5.997,7.531,4.616,.367);
  wordmark(g,south,font,'Douyin Group',[-9.179,7.217,4.617],1.426,.151,m.opal,type);
  wordmark(g,south,font,'SOUND AND JOY',[-5.993,7.219,4.616],1.439,.144,m.opal,type);
  note(-10.387,7.408,4.667,.619);
  box(m.opal,-7.945,7.394,4.643,.022,.573,.043);
  shapes(-7.187,7.405,4.679,.609,m.opal);
  title(east,'杨浦滨',3.002,7.439,9.596,.346);
  title(east,'江',3.697,7.441,9.593,.346,m.brass);
  // Visible above the outside blue bench at the river corner.
  box(m.blue,9.949,2.858,3.07,1.491,.399,.136);
  box(m.chalk,9.371,2.863,3.072,.216,.482,.188);
  shapes(9.494,2.856,3.201,.455,m.opal);
  wordmark(g,south,font,'BREEZIN',[10.181,2.853,3.148],.877,.216,m.opal,type);
  wordmark(g,east,font,'BREEZIN',[2.799,1.598,9.138],2.157,.44,m.chalk,{...type,depth:.005,slant:.11});
}
