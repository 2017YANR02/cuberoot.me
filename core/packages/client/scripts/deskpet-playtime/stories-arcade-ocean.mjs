// Each of these little mechanical stages uses Clawd's original pixel grid.
// In particular, the winch and its passenger share the same lift keyframes.
export function registerArcadeOcean({add,r,p,l,at,t,o,star,heart,skin,ink,cream,gold,pink,blue,purple}) {
  const row = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const navy = '#253264', violet = '#554eac', coral = '#ff697e', cyan='#76ecde';
  const eyes = r(-2,-.8,.8,1.3,ink)+r(1,-.8,.8,1.3,ink);
  const sky = r(-10,-17,35,29,navy)+r(-8,-19,31,33,navy)+r(-6,-20,27,35,navy)
    +row(21,i=>r(-7+(i*17)%29,-18+(i*7)%20,.45,.45,i%3?cream:purple));
  const glint = (a,x,y,s) => at(a(star(gold),[[0,t(0,0,0,.27)],[28,t()],[53,t(0,0,0,.3)],[81,t()]]),x,y,s);
  add('claw-machine','夹到自己','The claw chooses me','瞄准小皇冠，爪子却把自己提了起来。还好，落地时戴上了。','The claw picks up the operator. At least the crown lands on the right head.',({a,v,crab})=>{
    const crown=p('M-3 0V-3H-2V-2H-1V-3H0V-4H1V-2H2V-3H3V0Z',gold)+r(-3,0,6,.5,'#ed8738')+r(-.5,-1.6,1,1,coral);
    const cabinet=r(-9,-17,33,34,navy)+r(-8,-15,31,30,blue)+r(-6,-13,27,27,violet)
      +r(-5,-12,25,25,'#343564')+r(-10,-18,35,5,coral)+r(-8,-19,31,1,pink)
      +row(11,i=>r(-8+i*3,-16.4,1.2,1.2,i%2?gold:cream))
      +r(-10,13,35,4,coral)+r(-10,13,35,1,pink)+r(2,14,11,2,navy)+r(16,14,4,1,gold)
      +row(5,i=>at(r(-3,-2,6,4,i%2?pink:cyan)+r(-2,-3,4,6,i%2?pink:cyan)+eyes,-3+i*5.3,10+i%2,.92));
    const lift=[[0,t()],[32,t()],[45,t(0,-9)],[58,t(0,-9)],[64,t()],[67,t(0,.4,0,1.07,.88)],[72,t()]];
    const winch=[[0,t(-8,-12)],[13,t(0,-12)],[25,t()],[32,t()],[45,t(0,-9)],[57,t(0,-9)],[66,t(0,-12)],[88,t(-8,-12)]];
    const jaw = l('M0-1H-2V0H-4V3H-3V4H-2',cream,1);
    const close = a(jaw,[[0,t(0,0,28)],[24,t(0,0,28)],[30,t()],[56,t()],[58,t(0,0,28)]]);
    const claw = r(-.48,-18,.96,17,cream)+close+'<g transform="scale(-1 1)">'+close+'</g>'+r(-1.5,-2,3,2,blue)+r(-.7,-1.6,1.4,1,cream);
    const caught = at(a(crab([[0,t()]],'',{mood:'dizzy',moodAt:36,moodEnd:64,left:[[0,t()],[38,t(0,0,60)],[46,t(0,0,-40)],[54,t(0,0,60)],[63,t()]],right:[[0,t()],[36,t(0,0,-60)],[47,t(0,0,25)],[57,t(0,0,-60)],[65,t()]]}),lift,'7.5px 15px'),1.5,.9,.8);
    const prize = a(crown,[[0,t(17,8,8,.8)],[45,t(17,8,8,.8)],[58,t(12,-9,-24)],[65,t(7.5,5.7)],[70,t(7.5,4.4)],[73,t(7.5,5.7)],[84,t(7.5,5.7)],[93,t(17,8,8,.8)]]);
    return cabinet+'<clipPath id="cab"><rect x="-6" y="-13" width="27" height="26"/></clipPath><g clip-path="url(#cab)">'+caught+at(a(claw,winch),7.5,3.1)+prize+'</g>'
      +glint(a,-3,-6,.67)+glint(a,18,-2,.63)+v(at(heart,14,1,.72),70,88);
  },.48);

  add('whale','鲸背上的月台','The midnight whale','搭上鲸鱼末班车，喷水孔把小螃蟹送到星星旁。','A midnight ride on a whale, with a surprise lift to the stars.',({a,crab})=>{
    const tail = p('M0 0H-3V-4H-5V-6H-2V-5H0V-3H2V-5H6V-3H4V-1H2V2H0Z',blue);
    const whale = p('M-7 6H-5V4H-1V3H11V4H14V6H17V7H20V4H22V10H19V12H14V14H-3V13H-6V11H-7Z',blue)
      +p('M-7 10H-2V11H10V10H17V12H14V14H-3V13H-6V12H-7Z',cream)
      +r(-4,6,1.6,2,navy)+r(-4,6,.65,.64,cream)+r(-6,8,1.6,.8,pink)
      +a(p('M5 10H10V11H12V13H14V15H9V14H7V13H5Z','#447ed6'),[[0,t()],[26,t(0,0,20)],[52,t(0,0,-22)],[80,t(0,0,15)]],'5px 10px')
      +at(a(tail,[[0,t()],[26,t(0,0,16)],[55,t(0,0,-20)],[88,t()]]),20.6,5);
    const scarf=r(3,12,9,1.5,coral)+p('M10 12H16V11H18V10H21V12H18V13H15V14H11Z',coral);
    const rider=at(crab([[0,t()],[21,t()],[30,t(0,0,0,1.1,.83)],[41,t(0,-13,-7)],[54,t(0,-15,5)],[68,t(0,-10,-6)],[75,t(0,0,0,1.15,.79)],[79,t()]],scarf,{mood:'happy',moodAt:38,moodEnd:73}),2.4,-7.3,.68);
    const jet=a(r(6,-6,3,9,cyan)+r(7,-6,1,9,cream)+p('M3-7H5V-8H7V-6H8V-8H11V-7H12V-5H3Z',blue),
      [[0,t(0,0,0,1,0)],[30,t(0,0,0,1,0)],[42,t(0,0,0,1,1)],[59,t(0,0,0,1,.9)],[74,t(0,0,0,1,0)]],'7.5px 3px');
    const bubbles=row(8,i=>a(r(0,0,.88,1.36,cyan),[[0,o(0)],[31+i*3,t(7,2)+o(0)],[39+i*3,t(i%2?2:12,-8)+o(1)],[55+i*3,t(i%2?-2:16,3)+o(0)]]));
    const wave=row(9,i=>p('M'+(-10+i*4)+' 15h2v-1h2v2h-4z',i%2?blue:cyan));
    return sky+at(p('M1-4H4V-3H2V1H3V2H5V3H4V4H0V3H-2V1H-3V-2H-2V-3H1Z',gold),-3,-12,.94)
      +glint(a,16,-14,.85)+glint(a,-3,-2,.64)+a(whale+jet+bubbles+rider,[[0,t()],[22,t(-1,1,3)],[46,t(1,-1,-2)],[73,t(0,1,2)]],'7px 5px')+wave;
  },.52);

  add('moon-egg','煎个月亮','Sunny side of the moon','把满月颠进锅里，翻面，变成一颗会笑的荷包蛋。','Flip a full moon in a skillet and catch a smiling fried egg.',({a,v,crab})=>{
    const pan=r(-6,0,12,1.5,ink)+r(-5,1.5,10,1,ink)+r(-10,-.7,5,1.3,'#db8d54')+r(-6,0,12,.5,purple);
    const luna=p('M-4-2H-3V-3H-2V-4H2V-3H3V-2H4V2H3V3H2V4H-2V3H-3V2H-4Z',gold)+r(-2,-2,1,1,'#eda54b')+r(1,1,1.5,1.5,'#eda54b');
    const egg=p('M-6-2H-4V-4H-2V-5H2V-4H4V-2H6V2H4V3H3V4H-3V3H-5V2H-6Z',cream)+at(luna,0,-.5,.76)+eyes+l('M-.6 0v.6h1v-.6',ink,.35);
    const toss=[[0,t(15,-13)],[17,t(15,-12)],[31,t(16,6)],[36,t(16,5)],[47,t(15,-11,180)],[57,t(15,-8,350)],[68,t(16,6,360)],[77,t(16,6,360)],[92,t(15,-13,720)]];
    const moon=a(luna,[[0,o(1)],[45.9,o(1)],[46,o(0)],[88,o(0)],[88.1,o(1)]]);
    const chefHat=r(3,2,9,4,cream)+r(2,1,11,2,cream)+r(4,0,7,2,cream)+r(3,5,9,1,pink);
    return sky+glint(a,-4,-12,.8)+glint(a,6,-6,.55)+glint(a,21,-3,.48)
      +at(crab([[0,t()],[27,t(0,0,4)],[33,t(0,0,0,1.12,.85)],[39,t(0,-1,-6)],[54,t()],[69,t(0,0,4)],[77,t()]],chefHat,{mood:'happy',moodAt:51,moodEnd:82,eyes:[[0,t(.45,-.85)],[32,t(.5,.3)],[46,t(.6,-.85)],[73,t()]]}),-6,.28,.9)
      +a(moon+v(egg,46,88),toss)+at(a(pan,[[0,t()],[32,t(0,1,8)],[37,t(0,-.4,-23)],[49,t()],[68,t()],[78,t()],[83,t(0,-.4,-18)],[91,t()]],'-10px 0px'),16,10)
      +v(at(star(),8,-13,.85)+at(star(),21,-16,.54),45,55);
  },.56);
}
