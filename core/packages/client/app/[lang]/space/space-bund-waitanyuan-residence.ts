import { front, length, wall, type Face, type Plan } from './space-shanghai-block';
import { base, belt, coping, lower, middle, frontage, pair, type Estate, type Mat } from './space-bund-waitanyuan-kit';
import { residenceOpening } from './space-shanghai-bund-33-hall-layout';
import { casement, cornice } from './space-bund-waitanyuan-front';

// The consul's house has its own OSM outline and an octagonal east bay.
// The red arcade between these houses is open underneath its upper walk.
const south=47.03, north=76.08, west=-14.283, east=11.946;
const southEnd=middle+frontage;
const galleryAxis=-9.659;
const balconyTop=belt-.196;
const projection:Plan=[[69.74,11.04],[67.78,14.57],[59.87,14.93],[58.15,east]];

// The projecting entrance keeps the door leaves against the jambs. The
// resulting centre opening remains wider than the walking body's diameter.
const entranceRadius=1.899;
const entranceLeafWidth=.48;
const entranceLeafOffset=entranceRadius+.28;
export const WAITANYUAN_ENTRY_CLEAR_WIDTH =
  2 * (entranceLeafOffset - entranceLeafWidth / 2);

function capital(h:Estate,f:Face,x:number,top:number,z:number) {
  const {m,box,lathe,ellipsoid}=h;
  box(f,x,lower+.142,z,.794,.283,.796,m.granite);
  box(f,x,lower+.299,z,.689,.101,.692,m.rail);
  lathe(f,x,lower,z,[[.339,.317],[.349,.396],[.275,.456],[.301,.522],[.262,.582],
    [.219,top-lower-.593],[.246,top-lower-.567],[.231,top-lower-.537],
    [.228,top-lower-.466],[.252,top-lower-.374],[.353,top-lower-.236],
    [.36,top-lower-.194],[.286,top-lower-.134],[.364,top-lower-.09]],m.carved,14);
  for(let j=0;j<8;j++) {
    const t=Math.PI*j/4;
    const a=Math.cos(t),b=Math.sin(t);
    ellipsoid(f,x+.239*a,top-.353,z+.239*b,.069,.128,.07,m.rail,0);
    if(j%2)ellipsoid(f,x+.363*a,top-.197,z+.363*b,.079,.091,.079,m.carved,0);
  }
  box(f,x,top-.057,z,.803,.129,.803,m.rail);
}

function arcade(h:Estate,f:Face,width:number,count:number,open:boolean) {
  const {m,move,box,slab,arch,arc,balusters}=h;
  const pitch=width/count, r=(pitch-.587)*.5;
  const top=3.836, rise=1.573;
  for(let j=0;j<=count;j++) {
    const x=pitch*(j-count/2);
    if((j===0||j===count)&&!open) {
      box(f,x,(lower+top)*.5,-.34,.742,top-lower,.72,m.brick);
      box(f,x,top-.077,-.341,.843,.244,.876,m.carved);
    } else capital(h,f,x,top,-.34);
  }
  for(let j=0;j<count;j++) {
    const x=pitch*(j+.5-count/2),section=move(f,x);
    slab(section,[[-pitch/2,top],...arc(0,top,r,rise),[pitch/2,top],
      [pitch/2,balconyTop-.198],[-pitch/2,balconyTop-.198]],-.68,0,m.red);
    arch(section,0,top,r,rise,.003,.096,.093,m.red);
    arch(section,0,top,r+.146,rise+.146,.006,.056,.078,m.red);
    for(const k of pair) {
      box(section,k*(r+.162),top+.064,.007,.287,.128,.251,m.red);
    }
    if(open) {
      balusters(section,0,balconyTop+.038,-.257,pitch-.38,.943,.294);
      box(section,-pitch/2,balconyTop+.493,-.251,.401,.908,.448,m.red);
      box(section,-pitch/2,balconyTop+.962,-.251,.504,.126,.51,m.rail);
      box(section,0,.635,-.133,.547,.274,.129,m.dark);
      for (let j=-2;j<=2;j++)box(section,j*.089,.637,-.051,.023,.278,.036,m.copper);
    }
  }
  box(f,0,balconyTop-.189,-.18,width+.233,.175,.553,m.rail);
  box(f,0,balconyTop-.07,-.221,width+.29,.149,.751,m.carved);
  box(f,0,lower-.204,-.284,width+.402,.243,.754,m.rail);
}

function gallery(h:Estate) {
  const {m,box,plane,lamp}=h;
  const w=south-southEnd;
  const centre=(southEnd+south)/2;
  const f=plane(centre,galleryAxis);
  box(f,0,(lower-.145)/2,0,w,lower+.145,4.87,m.granite);
  box(f,0,balconyTop-.192,0,w,.379,4.878,m.path);
  box(f,0,balconyTop-.451,0,w,.175,4.754,m.reveal);
  for(const s of pair) {
    const side=plane(centre,galleryAxis+s*2.278,s>0?0:Math.PI);
    arcade(h,side,w-.83,7,true);
    box(side,0,lower+.079,-.084,w,.157,.472,m.carved);
  }
  for(let i=-3;i<=3;i++)lamp(f,i*(w-.83)/7,balconyTop-.55,0);
  // Connect the two terraces at both levels. Preserve the portal where the
  // narrow external walk enters the larger body, behind the arcade columns.
  const link=plane(southEnd,galleryAxis,-Math.PI/2);
  for(const y of [lower,balconyTop]){
    const door=h.move(link,0,.109);
    casement(h,door,2.123,y+.069,y+3.591,true,true,true);
    for (const s of pair)box(link,s*1.139,y+1.811,.036,.164,3.571,.365,m.carved);
    box(link,0,y+3.634,.055,2.453,.158,.341,m.carved);
  }
}

function residenceWindow(h:Estate,f:Face,width:number,index:number,raised:boolean,arched:boolean,edge:number,bay:number) {
  const {m,box,move,arch,slab,arc,balusters}=h;
  const y=raised?belt:lower, end=raised?coping:belt;
  const sill=raised?7.144:lower+.077;
  const rise=arched?.819:0;
  const head=raised?10.213:4.659, spring=head-(arched?.18:0);
  const r=Math.min(width*.33,1.045), body=width*.5-r;
  for(const s of pair)box(f,s*(r+body/2),(y+end)/2,-.276,body,end-y,.553,m.brick);
  const glaze=move(f,0,-.268);
  const opening=residenceOpening(edge,bay,raised);
  // The transparent panes and swung doors share these exact stations
  // with the residence interior. Retain every closed sash and muntin.
  if(!opening?.door) {
    const frame:Estate=opening ? {
      ...h,
      box(face:Face,x:number,y:number,z:number,w:number,height:number,d:number,mat:Mat) {
        if(mat!==m.clear && mat!==m.glow) box(face,x,y,z,w,height,d,mat);
      },
    } : h;
    casement(frame,glaze,2*r-.045,sill,spring-.042,index%5!==0,!raised,true);
  }
  if(!(raised && opening?.door)) {
    box(f,0,(sill+y)/2,-.244,2*r,sill-y,.26,m.brick);
    box(f,0,sill-.031,-.071,2*r+.212,.177,.554,m.rail);
  }
  if(arched) {
    slab(f,[[-r,spring],...arc(0,spring,r,rise).slice(1),[r,end],[-r,end]],-.546,0,m.brick);
    arch(f,0,spring,r,rise,.002,.176,.133,m.red);
    arch(f,0,spring,r+.177,rise+.177,.022,.072,.167,m.carved);
    arch(f,0,spring,r-.068,rise-.068,-.296,.079,.143,m.oak);
    slab(f,arc(0,spring,r-.065,rise-.065),-.332,-.276,m.glow);
  } else {
    box(f,0,(end+spring)/2,-.274,2*r,end-spring,.548,m.brick);
    box(f,0,spring+.136,.074,2*r+.317,.296,.269,m.carved);
    box(f,0,spring+.312,.081,2*r+.432,.071,.367,m.rail);
  }
  for(const s of pair) {
    box(f,s*(r-.036),(spring+sill)/2,-.212,.099,spring-sill,.19,m.oak);
    for(let k=0;k<4;k++)box(f,s*(r+.084),sill+.316+k*.831,.024,.198,.23,.089,m.red);
  }
  if(raised && !opening?.door)balusters(f,0,belt+.083,.003,2*r+.133,.838,.253);
}

// The projecting bay has a shallow segmental arch, set-back paired
// entrance leaves and a lower grated opening below the raised landing.
function entranceBay(h:Estate,f:Face,w:number) {
  const {m,box,move,arch,slab,arc,lamp,rod}=h;
  const depth=2.208, r=entranceRadius, rise=.433, spring=4.456;
  const gap=w/2-r;
  const frame=move(f,0,-depth+.094);
  box(f,0,(lower+belt)/2,-depth-.263,2*r,belt-lower,.526,m.reveal);
  // Keep the entry visually open. A full transparent pane is still indexed by
  // BundWalk as a solid triangle, so two narrow leaves sit against the jambs
  // and leave the centre continuously clear for a person and the Cybercab.
  for (const s of pair) {
    const leaf=move(frame,s*entranceLeafOffset);
    casement(h,leaf,entranceLeafWidth,lower+.091,4.413,true,true,true,true);
  }
  box(frame,0,4.47,.092,2.773,.213,.177,m.oak);
  for (const s of pair) {
    box(f,s*(r+gap/2),.5*(belt+lower),-1.133,gap,belt-lower,2.268,m.brick);
    box(frame,s*1.267,2.778,.084,.154,3.462,.196,m.oak);
    box(f,s*(r+.123),2.798,.04,.209,3.361,.222,m.rail);
    box(f,s*(r+.135),4.342,.047,.377,.177,.337,m.carved);
    box(f,s*(r+.147),4.222,.051,.263,.083,.289,m.carved);
    box(f,s*(r+.125),1.242,.043,.333,.241,.267,m.granite);
    rod(f,[s*1.644,lower+.21,-.277],[s*1.644,3.676,-.277],.042,m.bronze);
  }
  slab(f,[...arc(0,spring,r,rise),[r,belt],[-r,belt]],-depth,0,m.brick);
  arch(f,0,spring,r,rise,-.004,.169,.205,m.rail);
  arch(f,0,spring,r+.151,rise+.173,.033,.074,.226,m.carved);
  slab(f,[[-.156,4.824],[.156,4.824],[.237,5.202],[-.237,5.202]],.129,.306,m.rail);
  box(f,0,5.343,.041,4.448,.112,.387,m.carved);
  box(f,0,lower+.017,-.891,r*2,.086,2.663,m.rail);
  lamp(f,0,4.778,-1.286);
  const radius=1.295, height=.634;
  slab(f,[[-radius,.013],...arc(0,.128,radius,height),[radius,.013]],.014,.069,m.dark);
  arch(f,0,.128,radius,height,.04,.113,.107,m.granite);
  for(let j=-8;j<=8;j++) {
    const x=.147*j, top=.131+height*Math.sqrt(1-(x/radius)**2);
    rod(f,[x,.023,.094],[x,top,.094],.041,m.gate);
  }
  for(const y of [.192,.404,.586]) {
    const width=2*radius*Math.sqrt(1-((y-.128)/height)**2);
    box(f,0,y,.096,width,.032,.047,m.gate);
  }
  box(f,2.98,3.008,.017,1.177,.695,.069,m.granite);
  const metal=move(f,2.98,.069);
  for(let i=0;i<4;i++) {
    const a=Math.PI*.5*i, c=Math.cos(a),s=Math.sin(a);
    rod(metal,[0,3.131,0],[c*.116,3.131+s*.116,0],.031,m.pots);
    rod(metal,[c*.081-s*.048,3.131+s*.081+c*.048,0],
      [c*.081+s*.048,3.131+s*.081-c*.048,0],.021,m.pots);
  }
  for(let j=0;j<2;j++)box(metal,0,2.905-j*.083,0,.737-j*.26,.026,.041,m.bronze);
}

function roof(h:Estate) {
  const {g,m,plane,box}=h;
  const bottom:Plan=[[-46.421,14.757],[-46.421,-12.594],[-57.72,-12.594],[-59.68,-15.387],
    [-68.024,-15.075],[-70.139,-11.631],[-76.663,-11.631],
    [-76.663,8.792],[-71.692,8.792],[-71.692,14.757]];
  const upper:Plan=[[-55.377,1.48],[-55.377,-1.097],[-60.491,-1.093],[-61.123,-1.688],
    [-65.204,-1.651],[-65.891,-1.092],[-67.644,-1.097],
    [-67.644,.431],[-66.519,.431],[-66.519,1.481]];
  const peak=coping+3.162;
  wall(g,bottom,coping+base+.173,peak+base,m.tiles,upper);
  g.extrude({points:upper},peak+base-.061,.062,m.tiles);
  for(let j=0;j<bottom.length;j++) {
    const k=(j+1)%bottom.length;
    const a=bottom[j],b=upper[j],c=bottom[k];
    g.beam([a[0],coping+base+.162,a[1]],[b[0],peak+base,b[1]],.157,m.tiles,.157,true);
    g.beam([a[0],coping+base+.146,a[1]],[c[0],coping+base+.146,c[1]],.12,m.copper,.135,true);
  }
  const f=plane(0,0);
  for (const s of pair)for (const t of pair) {
    const x=61.426+s*7.456,z=t*6.327;
    box(f,x,13.852,z,1.337,4.164,.661,m.brick);
    box(f,x,15.649,z,1.431,.143,.744,m.red);
    box(f,x,15.863,z,1.55,.117,.893,m.granite);
  }
}

export function residence(h:Estate) {
  const {g,m,move,box,plane,place}=h;
  const path:Plan=[[south,west],[71.043,west],[71.043,-8.17],[north,-8.17],[north,11.04],...projection,[south,east]];
  const raw=(points:Plan):Plan=>points.map(([x,z])=>[-x,-z]);
  g.extrude({points:raw(path)},base-.111,lower+.121,m.granite);
  g.extrude({points:raw(path)},base+coping-.253,.422,m.brick);
  // Brick masonry on the north and west, the two exposed facets and the
  // tall angled bay. Windows and bases follow the actual sloping return.
  for(let i=0;i<path.length-1;i++) {
    const a=path[i],b=path[i+1],w=length(a,b);
    const outer=front(a,b);
    const side:Face=(u,y,d=0)=>place(...outer(u,y,d));
    const n=Math.max(1,Math.round(w/3.46));
    const loggia=i===path.length-2;
    const entrance=i===path.length-4;
    for(let j=0;j<n;j++) {
      const offset=(j+.5)*w/n-w*.5;
      residenceWindow(h,move(side,offset),w/n,j+1,true,i<4||i===5,i,j);
      if(!entrance)residenceWindow(h,move(side,offset,loggia?-2.975:0),w/n,j,false,false,i,j);
    }
    if(entrance)entranceBay(h,side,w);
    if (loggia) {
      for(let j=0;j<=n;j++)capital(h,side,(j/n-.5)*w,5.578,-.417);
      box(side,0,5.731,-1.548,w,.465,3.105,m.brick);
      for(let j=0;j<n;j++)h.lamp(side,(j+.5-n/2)*w/n,5.476,-1.636);
      for(let j=0;j<7;j++) {
        const height=lower-.157*j;
        // Keep every nosing in place. The upper tread must meet the plinth
        // at depth zero so short walking steps cannot land in a 26.5 mm gap.
        const nose=.208+j*.353+.363/2, back=j===0 ? 0 : nose-.363;
        box(side,0,.5*height-.039,(nose+back)/2,w-.43+j*.081,height+.078,nose-back,m.granite);
        box(side,0,height-.036,.411+j*.353,w-.363+j*.081,.079,.124,m.carved);
      }
      for(const s of pair){
        const x=s*(w*.5-.112);
        box(side,x,.526,.994,.328,1.214,2.003,m.granite);
        box(side,x,1.156,.994,.376,.083,2.116,m.carved);
        h.lathe(side,x,1.214,1.377,[[.31,.003],[.333,.087],[.435,.53],[.484,.646],[.451,.697]],m.pots,8);
        h.ellipsoid(side,x,2.21,1.377,.586,.554,.569,m.young,1);
      }
      for(const s of pair)box(side,s*(w/2-.207),3.355,-1.874,.36,4.45,2.168,m.brick);
    }
    cornice(h,side,w,belt,false);
    cornice(h,side,w,coping,true);
    for (let k=0;k<15;k++)box(side,-w/2+.114,1.611+k*.662,.028,k%2?.359:.254,.323,.138,m.rail);
  }
  const southern=plane(south,(east+west)*.5,Math.PI/2);
  const d=east-west, width=d-2.32;
  // Upper verandah with brick piers and lower open Corinthian arcade.
  arcade(h,southern,width,6,false);
  for(let j=0;j<6;j++){
    const x=(j-2.5)*width/6;
    const floor=move(southern,x,-3.455);
    residenceWindow(h,floor,width/6,j+4,false,false,9,j);
    residenceWindow(h,floor,width/6,j+1,true,true,9,j);
    if((j===0||j===1) && !residenceOpening(9,j,true)?.door) {
      const opening=h.move(southern,x,-3.321);
      casement(h,opening,2.211,balconyTop+.193,9.914,true,true,true);
    } else if(j>=2)h.balusters(southern,x,belt+.126,-.313,width/6-.637,.924,.253);
    h.lamp(southern,x,belt-.478,-1.662);
  }
  box(southern,0,belt-.232,-1.933,d,.386,3.935,m.path);
  for(const s of pair) {
    const u=galleryAxis+s*1.802;
    const f=plane(0,u);
    h.lathe(f,44.016,balconyTop,.023,[[.366,.004],[.386,.074],[.462,.62],[.493,.702],[.413,.779]],m.pots,9);
    h.ellipsoid(f,44.016,balconyTop+1.087,.023,.525,.559,.533,m.young,1);
  }
  box(southern,0,10.943,-.44,d,1.507,.88,m.brick);
  for(let i=0;i<=6;i++) {
    const x=(i-3)*width/6;
    box(southern,x,8.296,-.39,.637,4.216,.769,m.red);
    for(const y of [6.318,9.937,10.074])box(southern,x,y,-.393,.774,.145,.803,m.rail);
  }
  for(const s of pair)box(southern,s*(d-.912)/2,6.338,-.353,.941,10.549,.709,m.brick);
  cornice(h,southern,d,belt,false);
  cornice(h,southern,d,coping,true);
  gallery(h);
  roof(h);
}
