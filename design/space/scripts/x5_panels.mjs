import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const output = process.argv[2];
if (!output) throw new Error('Pass a temporary print directory');
const core = fileURLToPath(new URL('../../../core/', import.meta.url));
const sharp = createRequire(join(core, 'package.json'))('sharp');

// Original, fictional set dressing. No references to device data, usernames,
// operating system screenshots or user documents. All sizes below are pixels.
const pieces = [];
const box = (x, y, w, h, color, r = 0) =>
  pieces.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#${color}"/>`);
const label = (x, y, size, color, s, align = 'start', bold = false) => {
  const text = s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  pieces.push(`<text x="${x}" y="${y}" font-family="Menlo,monospace" font-weight="${bold ? 600 : 400}" font-size="${size}" text-anchor="${align}" fill="#${color}">${text}</text>`);
};
const lamp = (x, y, r, color) => pieces.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#${color}"/>`);
async function print(name, w, h) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${pieces.join('')}</svg>`;
  pieces.length = 0;
  await sharp(Buffer.from(svg)).removeAlpha().png({compressionLevel: 9}).toFile(join(output, `${name}.png`));
}

const text = 'e4e4eb', secondary = '9696aa', accent = 'aba0f5';
const shots = ['Window light', 'A quiet morning', 'Green tiles', 'A long table', 'Silver and glass',
  'Spin the record', 'Ink on paper', 'Under the track', 'The reading room', 'Wood and linen',
  'Shared spaces', 'Dusk study', 'Two doors', 'The landing', 'Room tone', 'The river walk',
  'Across the water', 'Ferry lights', 'The clock tower', 'Pier reflections', 'Lanterns', 'Blue hour',
  'Southbound', 'After sunset', 'Neon in the rain'];
function frame(w, h, title) {
  box(0, 0, w, h, '161722');
  box(0, 0, w, h*.035, '312c43');
  box(0, h*.035, w, h*.965, '1c1f2b');
  box(0, h*.035, w*.177, h*.965, '27262d');
  box(w*.177, h*.035, w*.823, 37, '1e1f25');
  ['e78069','e7b55a','67bc7b'].forEach((c,i) => lamp(18+i*22, h*.0175, 7, c));
  label(101,h*.0175+6,16,text,'Studio     File     Edit     View     Window     Help');
  label(w-26,h*.0175+6,16,text,'AUDIO    100%     21:00','end');
  label(w*.177+27, h*.035+24, 15, text, title, 'start', true);
  label(20, h*.035+28, 17, text,'Space');
  label(20, h*.035+76, 15, secondary, 'Collections');
  for (let i=0; i<shots.length; i++) {
    const y = h*.035+110+i*h*.031;
    if(i===4) box(9,y-21,w*.177-18,29,'484453',6);
    box(20,y-14,14,12,i===4?accent:'777984',3);
    box(23,y-11,8,6,'27262d',1);
    label(47,y,15,i===4?'ffffff':text,shots[i]);
  }
  label(20,h-22,15,secondary,'Archive');
}

async function monitor() {
  frame(2048,1152,'Window light     /     Camera notes');
  const left = 918;
  label(left,128,20,accent,'A WALK THROUGH THE STUDIO', 'start',true);
  label(left,172,23,text,'Silver and glass', 'start',true);
  const lines = [
    'Camera A    /    window desk',
    'Start above the left edge of the table.',
    'Leave the silver keyboard in the foreground.',
    'Move towards the notebooks very slowly.',
    'Wait for a glint on the corner of the glass.',
    '',
    'FOLLOW THE REFLECTION',
    'The light crosses the tablet as we move.',
    'Turn towards the window when it disappears.',
    'Hold the edge of the blue book in the frame.',
    'Keep the window reflection a little softer.',
    '',
    'Camera B    /    reading room',
    'Follow the seam in the floor to the first turn.',
    'Pan across the long table. Stop by the chair.',
    'The red lantern should read in the varnish.',
    'Let the lounge fall just out of focus.',
    '',
    'SOUND',
    'Keep the room tone through the cut.',
    'Soften the last two steps on carpet.',
    'Listen for the change at the open door.',
    '',
    'CHECK THE CUT',
    'The reflection leads into the river at dusk.',
    'Let the last sound bridge the two scenes.'
  ];
  lines.forEach((s, i) => label(left,211+i*27,18,
    s===s.toUpperCase()?accent:s.startsWith('Camera')?'f5c789':text,s));
  box(left,935,645,48,'282933',8);
  box(left+17,957,584,3,'50535d');
  box(left+17,957,195,3,'a7a6ff');
  lamp(left+212,959,6,'dfddff');
  box(left-12,1009,681,88,'2b2b33',16);
  label(left+14,1049,18,secondary,'Add a shot note');
  label(left+14,1084,14,secondary,'Reference     Camera A');
  lamp(left+626,1051,17,'8c85db');
  label(left+626,1058,20,text,'↑','middle');
  for(let i=0;i<3;i++)box(1902+i*40,54,24,14,'636371',3);
  await print('monitor',2048,1152);
}

async function notebook() {
  frame(1680,1040,'Library     /     Field recordings');
  box(332,122,1073,738,'24222d',15);
  box(332,122,1073,62,'403844',15);
  label(362,162,22,'fff7ff','Contact sheets');
  box(1124,137,253,32,'352e3a',10);
  label(1144,159,17,'92889c','Search');
  const colors=['9697de','c7907d','719493','c5889e','71aac1','ebbd68'];
  for(let j=0;j<23;j++){
    const x=370+(j%6)*171,y=211+Math.floor(j/6)*149;
    const c=colors[(j*5+Math.floor(j/6))%6];
    // Keep the compact portrait / landscape mix legible in a reflection.
    const width=[66,58,82,50,60,76,49][j%7],height=j%3===2?53:70;
    const l=x+60-width/2,t=y+51-height/2;
    const back=['38344a','b7b7b8','1f2335','6e767a','adadbc'][j%5];
    box(l,t,width,height,back,5);
    box(l+4,t+4,width-8,height*.48,c,2);
    lamp(l+width*(j % 2 ? .37 : .63),t+height*.23,6,'ffedbe');
    for(let row=0;row<3;row++)box(l+5,t+height*.62+row*6,(width-10)*(.45+.47*((j*5+row*31)%13)/12),3,'888293');
    label(x+60,y+111,15,text,'Take '+String(j+1).padStart(2,'0'),'middle');
    label(x+60,y+130,12,secondary,'UHD','middle');
  }
  box(1429,122,218,738,'24232d',12);
  for(let j=0;j<7;j++){
    box(1447,144+j*100,182,82,'413b46',5);
    box(1457,155+j*100,48,59,colors[(j*3+2)%6],4);
    label(1516,180+j*100,15,text,'Scene '+(j+1));
    label(1516,204+j*100,12,secondary,'25 fps');
  }
  box(160,926,1386,98,'51495a',26);
  for(let i=0;i<21;i++){
    const x=180+i*65;
    box(x,943,56,57,colors[(i*7+Math.floor(i/4))%6],13);
    if(i%2)lamp(x+28,971,15,'eae5f4');
    else box(x+13,957,30,29,'e7e1fa',6);
  }
  await print('notebook',1680,1040);
}

async function keys(light) {
  const finish=light?'eeeae1':'0c0d11',ink=light?'676965':'c2c3c7';
  const rows = [
    ['esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','vol','pwr'],
    ['~','1','2','3','4','5','6','7','8','9','0','-','=','delete'],
    ['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
    ['caps','A','S','D','F','G','H','J','K','L',';',"'","return"],
    ['shift','Z','X','C','V','B','N','M',',','.','/','shift'],
    ['fn','ctrl','opt','cmd','','cmd','opt','←','↓','→']
  ];
  const extra = [['ins','del','end','pgup','pgdn'],['num','/','*','-'],['7','8','9','+'],['4','5','6','+'],['1','2','3','enter'],['0','.','↑']];
  box(0,0,1920,576,finish);
  for(let y=0;y<6;y++){
    const names=light?rows[y].concat(extra[y]):rows[y];
    names.forEach((s,i)=>{
      const font=s.length===1?29:s.length<=3?19:14;
      label(i*96+48,y*96+48+font*.35,font,ink,s,'middle',true);
    });
  }
  await print(light?'pearl-keys':'graphite-keys',1920,576);
}
function chinese(x,y,px,color,s,align='start',weight=500) {
  pieces.push(`<text x="${x}" y="${y}" font-family="PingFang SC,Heiti SC,sans-serif" font-weight="${weight}" font-size="${px}" text-anchor="${align}" fill="#${color}">${s}</text>`);
}
async function rollup() {
  const purple='352573',lavender='dbd4ee',white='fffefa';
  const muted='686276',dark='362e4e';
  box(0,0,1024,2150,white);
  pieces.push(`<defs><linearGradient id="ink" x2=".97" y2=".4"><stop stop-color="#27205d"/><stop offset=".55" stop-color="#49318a"/><stop offset="1" stop-color="#7264ac"/></linearGradient></defs>
    <path fill="url(#ink)" d="M0 0H1024V328Q530 442 0 323Z"/>
    <path fill="url(#ink)" d="M0 1818Q483 1690 1024 1818V2150H0Z"/>`);
  // IMG_4283 at 29–31 s. Preserve only legible copy. No invented
  // captions, contact details or working QR in the fine-print blocks.
  chinese(25,55,34,white,'Mirafans');
  chinese(512,135,77,white,'演员入驻与','middle',700);
  chinese(512,238,79,white,'现场采集须知','middle',700);
  box(208,288,608,11,lavender,5);
  for(let i=0;i<4;i++) {
    const x=150+i*241;
    lamp(x,451,43,purple);
    label(x,464,36,white,'0'+(i+1),'middle',true);
    box(x-39,510,78,54,lavender,10);
    box(x-60,596,120,13,dark,6);
  }
  for(const [i,y] of [[1,665],[2,1260]]) {
    box(34,y,956,79,lavender,5);
    box(34,y,115,79,purple,5);
    label(91,y+53,38,white,'0'+i,'middle',true);
    box(185,y+31,315,17,purple,6);
    for(let j=0;j<2;j++) for(let k=0;k<(i===1?3:2);k++){
      const x=63+j*478,top=y+139+k*(i===1?115:166);
      lamp(x+12,top,14,purple);
      box(x+40,top-7,186,14,dark,3);
      for(let h=1;h<(i===1?4:6);h++) box(x+37,top+23*h,356-((k+j+h)*47%144),6,muted,3);
    }
  }
  box(38,1163,948,72,'eeebf7',5);
  box(71,1874,179,179,white,5);
  for(const [x,y] of [[87,1890],[177,1890],[87,1980]]) {
    box(x,y,56,56,dark); box(x+8,y+8,40,40,white); box(x+16,y+16,24,24,dark);
  }
  for(let i=0;i<4;i++)box(303,1898+i*39,305-(i%2)*110,11,lavender,4);
  await print('capture-notice',1024,2150);
  box(0,0,760,190,'efeaf5');
  chinese(380,133,118,'343059','浦光星奕','middle',600);
  await print('company-name',760,190);
}
await Promise.all([monitor(),notebook(),keys(false),keys(true),rollup()]);

// Upper shelf at 2.83 s in IMG_4293. The lower boards are partly covered.
for (const [key, first, second] of [
  ['sill-id', '我的数字人', '独一无二'],
  ['sill-ai', 'AI自动融脸', '侵权悄无声息'],
  ['sill-real', '真人', '哪有数字人香'],
]) {
  box(0,0,768,248,'efeae0');
  chinese(298,112,108,'2b2441',first,'middle',800);
  chinese(298,225,98,'674792',second,'middle',800);
  pieces.push('<path fill="#cec2e7" stroke="#51436a" stroke-width="7" d="M612 91Q602 14 648 59Q680 34 707 56Q766 18 744 105Q750 202 680 205Q591 190 612 91Z"/>');
  lamp(654,122,10,'352573');
  lamp(707,122,10,'352573');
  box(670,150,20,8,'644191',4);
  await print(key,768,248);
}
