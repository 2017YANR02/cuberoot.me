import type { Face, Plan, Point } from './space-shanghai-block';
import { arc, clipped, loop, signs, shift, type Paint, type Room } from './space-shanghai-bund-russo-gold-kit';

// The room photographs show a misty massif, a bright gorge and one long
// dark landscape on the return wall. Their broad tonal shapes are drawn
// with shallow, individually cut layers; no reproduction photos or maps.
type View='ridge'|'gorge'|'valley';
function landscape(k:Room,f:Face,view:View) {
  const {m,fill,stroke,acanthus,fan}=k;
  const texture=(p:Plan,jag:number,seed:number):Plan=>{
    const a:Plan=[p[0]];
    for(let j=1;j<p.length;j++) {
      const [x,y]=p[j-1],[u,v]=p[j];
      const n=Math.max(2,Math.ceil(Math.hypot(u-x,v-y)*24));
      for(let i=1;i<n;i++){
        const t=i/n,b=(j+seed)*19.632+i*2.11;
        a.push([x+(u-x)*t,y+(v-y)*t+jag*(Math.sin(b)+.71*Math.cos(b*3.741))]);
      }
      a.push([u,v]);
    }
    return a;
  };
  let z=.001;
  function mountain(p:Plan,mat:Paint,jag=.009) {
    const contour=texture(p,jag,z*124);
    const r=contour[contour.length-1][0],l=contour[0][0];
    z+=.0014;
    fill(f,[[l,.003],[r,.003],...contour.reverse()],z,mat);
  }
  function reeds(x:number,y:number,w:number,h:number,mat:Paint,t:number) {
    const tip:Plan=[[x+w*.042,y+h],[x-w*.44,y+h*.5],[x-w*.23,y+h*.54],
      [x-w*.61,y+h*.29],[x-w*.34,y+h*.34],[x-w*.82,y+h*.086],
      [x-w*.082,y+h*.148],[x-w*.064,y],[x+w*.051,y],[x+w*.074,y+h*.181],
      [x+w*.73,y+h*.103],[x+w*.343,y+h*.357],[x+w*.52,y+h*.27],
      [x+w*.154,y+h*.565],[x+w*.387,y+h*.491]];
    fill(f,tip,t,mat);
  }
  const mist=(x:number,y:number,w:number,h:number,mat:Paint,t:number)=>{
    for(let j=0;j<4;j++){
      const r=w*(1-.123*j),a:Point=[x-r*.48,y+h*j],b:Point=[x+r*.52,y+h*(j+.53)];
      acanthus(f,a,b,.006+.003*(j%2),t+j*.00038,mat,.00016);
    }
  };
  if(view==='ridge'){
    mountain([[0,.686],[.131,.637],[.263,.68],[.388,.74],[.467,.729],[.537,.811],
      [.645,.783],[.712,.76],[.801,.852],[.882,.811],[1,.787]],m.haze);
    mountain([[0,.53],[.112,.567],[.271,.65],[.366,.627],[.482,.59],[.607,.702],
      [.739,.648],[.856,.687],[1,.612]],m.rock,.012);
    mist(.574,.569,.687,.016,m.haze,.0041);
    mountain([[0,.446],[.136,.421],[.308,.403],[.418,.43],[.542,.513],[.608,.534],
      [.674,.576],[.772,.543],[.846,.507],[.923,.582],[1,.57]],m.pine);
    mountain([[0,.513],[.073,.486],[.151,.41],[.273,.371],[.419,.319],[.517,.335],
      [.661,.246],[.79,.276],[.909,.335],[1,.311]],m.ink,.011);
    mist(.411,.418,.543,.011,m.haze,.0061);
    mist(.393,.382,.462,.009,m.rock,.0077);
    for(let i=0;i<17;i++){
      const x=.05+.056*i;
      reeds(x,.139+.162*Math.abs(x-.6),.053,.084+.127*Math.abs(Math.sin(i*37.19)),i%3?m.pine:m.ink,.009+i*.00017);
    }
    mountain([[0,.202],[.143,.15],[.296,.158],[.403,.095],[.511,.077],[.684,.101],
      [.797,.16],[.872,.18],[1,.229]],m.ink,.016);
  }else if(view==='gorge'){
    mountain([[0,.781],[.088,.833],[.195,.767],[.251,.781],[.4,.702],[.61,.794],[.748,.8],
      [.829,.85],[1,.744]],m.haze);
    mountain([[0,.81],[.079,.772],[.211,.713],[.306,.729],[.442,.611],
      [.524,.586],[.572,.62],[.69,.801],[.76,.793],[.921,.867],[1,.852]],m.rock,.014);
    mountain([[0,.813],[.091,.736],[.189,.722],[.237,.574],[.302,.558],[.443,.44],
      [.555,.345],[.737,.585],[.829,.671],[.908,.641],[1,.713]],m.pine);
    mountain([[0,.484],[.097,.521],[.274,.477],[.421,.26],[.501,.177],
      [.627,.283],[.75,.423],[.879,.427],[1,.542]],m.ink,.012);
    const falls:Plan=[[.542,.594],[.487,.556],[.505,.487],[.548,.468],[.506,.443],[.51,.361],
      [.568,.321],[.566,.283],[.531,.238],[.556,.213],[.444,.152],[.443,.109],[.593,.056]];
    stroke(f,falls,.008,.049,m.haze);
    stroke(f,falls.map(([x,y],i)=>[x+.01*Math.sin(i*4.3),y]),.009,.013,m.sky);
    mist(.499,.151,.219,.008,m.sky,.01);
    for(let i=0;i<16;i++){
      const x=.068+(i%8)*.041+(i>7?.578:0);
      const y=.367+.114*Math.cos(i*2.71);
      reeds(x,y,.046,.134+.067*Math.sin(i*1.33),i%2?m.pine:m.ink,.011+i*.00017);
      const a:Point=[x,y+.041],b:Point=[x+.026,y-.096];
      acanthus(f,a,b,.012,.0097+i*.0002,m.rock,.00013);
    }
    mountain([[0,.249],[.097,.242],[.198,.122],[.286,.09],[.419,.055],
      [.54,.031],[.682,.074],[.816,.171],[1,.227]],m.pine);
  }else {
    mountain([[0,.753],[.137,.721],[.266,.656],[.32,.691],[.38,.674],
      [.531,.633],[.632,.769],[.774,.695],[.856,.727],[1,.841]],m.haze);
    mountain([[0,.737],[.156,.616],[.334,.571],[.427,.617],[.495,.567],
      [.681,.556],[.756,.63],[.863,.599],[1,.654]],m.rock);
    mist(.583,.523,.48,.014,m.sky,.0041);
    mountain([[0,.791],[.12,.61],[.193,.46],[.32,.356],[.532,.342],[.624,.412],
      [.704,.421],[.818,.47],[1,.717]],m.pine);
    fan(f,.368,.303,.007,arc(.368,.303,.314,.054,22),m.haze);
    mist(.35,.301,.507,.007,m.sky,.008);
    mountain([[0,.479],[.162,.42],[.217,.221],[.36,.165],[.394,.191],[.523,.156],
      [.672,.23],[.834,.288],[.946,.48],[1,.593]],m.ink);
    for(let i=0;i<13;i++){
      const x=.024+i*.076;
      reeds(x,.077+.72*(x-.51)**2,.021,.183+.121*Math.cos(i*9.226),m.ink,.011+.00017*i);
    }
  }
}

export function canvas(k:Room,f:Face,x:number,h:number,width:number,height:number,view:View) {
  const {m,ring,acanthus,fill,fan}=k;
  const base=shift(f,x,h,.03);
  const outline=(t:number)=>clipped(0,0,width+2*t,height+2*t,.193+Math.min(t,0),true);
  const sizes=[[-.016,.022,m.bronze],[-.005,.086,m.gilt],[.013,.079,m.bright],
    [.029,.057,m.brass],[.048,.067,m.gilt],[.059,.082,m.bright],[.074,.075,m.gilt],[.083,-.03,m.brass]] as const;
  for(let i=1;i<sizes.length;i++) {
    const [a,b]=sizes[i-1],[u,v,p]=sizes[i];
    ring(base,loop(outline(u)),loop(outline(a)),v,b,p);
  }
  fill(base,outline(.009),.021,m.sky);
  const normalized:Face=(a,b,z=0)=>base((a-.5)*width,(b-.5)*height,.022+z);
  landscape(k,normalized,view);
  // Curved gilt spray at the top of each frame.
  const crest=shift(base,0,height/2+.047,.077);
  for(const s of signs){
    acanthus(crest,[0,0],[s*.296,.057],.028,.001,m.gilt,.024);
    acanthus(crest,[0,.009],[s*.152,.092],.025,.008,m.bright,.027);
  }
  fan(crest,0,.029,.015,arc(0,.029,.059,.056,9),m.gilt,.038);
}
