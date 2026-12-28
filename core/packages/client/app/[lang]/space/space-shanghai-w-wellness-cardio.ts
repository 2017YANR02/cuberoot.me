import { both, type Wellness } from './space-shanghai-w-wellness-kit';

function panel(k:Wellness,x:number,y:number,z:number) {
  const {m,bar}=k;
  k.place(x,y,z,0,()=>{
    bar(m.carbon,0,0,0,.512,.338,.058,-.194);
    bar(m.wall,0,0,.033,.466,.284,.013,-.194);
    bar(m.blue,-.092,.091,.022,.193,.014,.011,-.194);
    bar(m.silver,-.008,-.093,.061,.347,.009,.013,-.194);
    for(let i=0;i<5;i++){
      const h=.028+.012*((i*7)%5);
      bar(i%3===1?m.orange:m.blue,-.157+.061*i,-.059+h*.5,.059,.043,h,.007,-.194);
    }
  });
}

// Long-axis local -Z points toward the window. The support rails straddle
// the belt and the grips end short of the access side.
export function treadmill(k:Wellness) {
  const {m,bar,rod,wheel}=k;
  bar(m.carbon,0,.103,.002,.88,.139,1.996);
  bar(m.piano,0,.197,.142,.595,.081,1.718);
  bar(m.silver,0,.231,-.831,.799,.171,.324,.097);
  bar(m.wall,0,.311,-.822,.626,.027,.206,.097);
  wheel(m.piano,0,.178,.993,.062,.769,8);
  for(const s of both){
    bar(m.silver,s*.366,.215,.097,.123,.066,1.816);
    for(const z of [.771,-.848])bar(m.piano,s*.338,.049,z,.119,.089,.212);
    bar(m.piano,s*.336,.261,.107,.033,.023,1.617);
    bar(m.carbon,s*.379,.716,-.662,.082,1.094,.132,.274);
    bar(m.silver,s*.395,.736,-.606,.076,.973,.07,.274);
    rod(m.piano,[s*.388,1.234,-.525],[s*.391,1.074,.081],.061,.071,false);
    bar(m.carbon,s*.393,1.089,.077,.065,.073,.167,.08);
  }
  bar(m.carbon,0,1.173,-.494,.819,.107,.117);
  bar(m.silver,0,1.239,-.524,.573,.067,.076);
  bar(m.orange,0,1.196,-.421,.073,.044,.049);
  panel(k,0,1.412,-.56);
}

export function elliptical(k:Wellness) {
  const {m,bar,wheel,rod}=k;
  bar(m.carbon,0,.113,0,.216,.173,1.706);
  wheel(m.piano,0,.328,.497,.307,.356);
  wheel(m.silver,0,.328,.497,.232,.369,10);
  for(const s of both) {
    bar(m.piano,0,.048,s*.767,.789,.092,.114);
    const p=s*.234;
    bar(m.silver,p,.405,-.05+.174*s,.077,.058,1.195,s*.119);
    bar(m.carbon,p,.457,.073+s*.182,.185,.057,.409,s*.119);
    rod(m.silver,[p,.381,-.554+.153*s],[p,1.022,-.602],.06,.075,false);
    rod(m.carbon,[p,1.022,-.602],[p,1.448,-.312-.17*s],.053);
    wheel(m.piano,p,1.022,-.602,.053,.124,8);
  }
  bar(m.silver,0,.741,-.642,.107,1.333,.135,.076);
  bar(m.piano,0,1.047,-.566,.462,.049,.065);
  panel(k,0,1.45,-.589);
}

export function rower(k:Wellness) {
  const {m,bar,rod,wheel}=k;
  bar(m.silver,0,.294,.33,.09,.122,1.693);
  bar(m.carbon,0,.338,.343,.169,.053,1.674);
  for(const s of both){
    bar(m.carbon,0,.045,s*.899,.582,.089,.124);
    bar(m.silver,0,.186,s*.893,.097,.227,.101);
    bar(m.piano,.123*s,.229,-.431,.128,.327,.065,-.528);
    bar(m.silver,.123*s,.24,-.392,.15,.041,.036,-.528);
  }
  wheel(m.piano,0,.473,-.818,.308,.334);
  wheel(m.silver,0,.473,-.818,.242,.348);
  wheel(m.carbon,0,.473,-.818,.189,.356);
  bar(m.piano,0,.413,.385,.381,.124,.31,-.046);
  rod(m.piano,[0,.598,-.631],[0,.607,-.276],.023,.018,false);
  wheel(m.piano,0,.607,-.271,.024,.422,7);
  rod(m.silver,[0,.712,-.852],[0,.912,-.478],.043,.033,false);
  bar(m.wall,0,.93,-.435,.172,.098,.039,-.634);
  bar(m.blue,0,.951,-.416,.132,.058,.012,-.634);
}

export function cycle(k:Wellness,index:number) {
  const {m,bar,wheel,rod}=k;
  for(const s of both) {
    bar(m.piano,0,.044,.495*s,.577,.082,.088);
    for(const q of both)bar(m.silver,.254*q,.031,.495*s,.087,.055,.095);
  }
  bar(m.carbon,0,.119,0,.092,.122,.995);
  wheel(m.carbon,0,.358,-.335,.244,.099,12);
  wheel(m.gold,0,.358,-.335,.208,.108,12);
  wheel(m.piano,0,.358,-.335,.15,.124,10);
  wheel(m.silver,0,.358,-.335,.082,.173,8);
  wheel(m.piano,0,.364,.109,.141,.122,9);
  bar(m.carbon,0,.516,.184,.094,.798,.113,.266);
  bar(m.silver,0,.832,.271,.068,.303,.071,.266);
  bar(m.piano,0,.978,.261,.165,.069,.224,-.049);
  bar(m.piano,0,.971,.116,.085,.048,.165);
  rod(m.silver,[0,.316,.101],[0,.677,-.345],.076,.084,false);
  for(const s of both){
    rod(m.carbon,[s*.113,.343,-.369],[s*.092,.881,-.316],.054,.059,false);
    rod(m.piano,[s*.192,.986,-.176],[s*.207,1.088,-.458],.036,.036,false);
    const a=index*.715;
    const z=.109+s*.156*Math.sin(a),y=.364+s*.156*Math.cos(a);
    rod(m.silver,[.09*s,.364,.109],[.09*s,y,z],.032,.025,false);
    bar(m.piano,.14*s,y,z,.125,.028,.066);
  }
  bar(m.orange,0,.776,-.322,.16,.049,.084);
  bar(m.silver,0,.912,-.286,.091,.164,.098,.31);
  bar(m.carbon,0,.997,-.217,.437,.05,.057);
  bar(m.piano,0,1.055,-.332,.173,.133,.025,-.623);
  bar(m.blue,0,1.063,-.312,.134,.062,.017,-.623);
}
