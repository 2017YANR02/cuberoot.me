import { useId, type Ref } from 'react';
import type { FactoryHardware, WeiLongVersion } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';

export type DialRings = {
  travelRing: Ref<SVGGElement>;
  tensionRing: Ref<SVGGElement>;
};

// Viewed down the axle. The case index reads travel, the mint tabs read
// elasticity on the same numbered teeth (CN220276263U, figs. 2–4).
export default function AoLongDial({ travelRing, tensionRing, variant, stock }: DialRings & { variant?: WeiLongVersion; stock?: FactoryHardware }) {
  const id = useId();
  const smart = variant?.ai ?? stock?.smart;
  const shell = variant?.color ?? (stock?.surface?.frameClear ? 'clear' : undefined);
  // The Super WeiLong V2 has a blue lock over a white spring follower.
  // Its MagLev editions keep the same MOYU keyways in mint plastic.
  const superWei = stock?.id === '333-super-weilong-v2' || stock?.id === '333-super-weilong-v2-ai';
  const keyed = !!variant || superWei || stock?.id === '333-super-aolong' ||
    stock?.id === '333-super-aolong-ai' || stock?.id === '333-pb-wr';
  const v6Spring = stock?.id === '333-aolong-v6' && stock.mechanism === 'magnetic';
  const springKit = stock?.id === '333-super-aolong-ai' && stock.edition === '19th' && stock.mechanism === 'core';
  const spring = variant?.spring ?? (v6Spring || springKit || (superWei && stock?.edition === 'spring'));
  const aolongAI = stock?.id === '333-aolong-v5-ai';
  const ivory = aolongAI && stock.edition !== '8m';
  const paleCup = ivory || v6Spring;
  const pink = shell === 'pink';
  const ferro = variant?.ferrocore;
  const blueCup = variant?.picube && shell === 'blue';
  const blueCap = (spring && !pink) || blueCup;
  const rim = ivory ? '#ab9d66' : ferro ? '#577188' : pink ? '#be7892' : blueCap ? '#5d8cbe' : '#4c9d86';
  const cup = pink ? ['#b36b7e', '#f5bdcf', '#ffe4ef', '#cc859c']
    : blueCup ? ['#6f90b3', '#b3daf6', '#daedff', '#7ba4cc']
    : ivory ? ['#9e988b', '#e9e8e1', '#ffffff', '#dedbd1']
    : spring ? ['#8c7a6e', '#f7f1e3', '#fffefa', '#aea597']
    : ['#307f65', '#65dfae', '#99ffcd', '#58b993'];
  const cap = ivory ? ['#fff9c1', '#f5ecaa', '#d8c97e']
    : aolongAI ? ['#cbf9de', '#9fe4bf', '#66ad8e']
    : ferro ? ['#dbe9f5', '#a7c6dc', '#789bb6']
    : pink ? ['#ffecf2', '#ffc5d5', '#dc8eaa']
    : !variant && spring ? ['#d9f1ff', '#a6d5fa', '#679fd4']
    : blueCap ? ['#c7e4ff', '#96c0f4', '#5c91c7']
    : keyed ? ['#b6ebd7', '#90d6c0', '#69caaa'] : ['#d2ffef', '#92f7ce', '#69caaa'];
  const darkBlue = shell === 'blue' && !blueCup;
  // Use the red smart-cube face. Its coloured key matches the centre
  // wall. Both are independent of the suspension and its white/mint cup.
  const caseColors = aolongAI ? ['#ff5d50', '#e22b25', '#8f1618']
    : stock?.id === '333-pb-wr' ? ['#b4cbef', '#7897d3', '#4262a1']
    : ferro ? ['#717378', '#44454b', '#24252a']
    : shell === 'black' ? ['#686869', '#2d2d30', '#0c0b11']
    : shell === 'pink' ? ['#fff0f6', '#f5b5cc', '#b16c8d']
    : darkBlue ? ['#619fe9', '#205aa1', '#102965']
    : shell === 'blue' ? ['#d7f4ff', '#8dc2eb', '#477ba6']
    : shell === 'clear' ? ['#fcfeff', '#d3dce8', '#969fa9']
    : ['#fffef2', '#fff6d7', '#d9c89e'];
  const well = aolongAI ? ['#500f0e', '#a7241a', '#771916']
    : !variant && shell === 'clear' ? ['#7d8794', '#bfc8d3', '#646773']
    : stock?.id === '333-pb-wr' ? ['#354276', '#5f75aa', '#414a72']
    : ferro ? ['#211e22', '#534a48', '#1f1d23']
    : pink ? ['#8b394e', '#cd7694', '#a34f6c']
    : shell === 'black' ? ['#15151a', '#37353a', '#121115']
    : darkBlue ? ['#112258', '#313b80', '#0b153e']
    : blueCup ? ['#164371', '#5881a8', '#356582']
    : keyed ? ['#713e2b', '#966d50', '#69422a'] : ['#fff4cd', '#cf995d', '#985628'];
  const teeth = ferro ? ['#ffe5cd', '#e7b599', '#bc8261']
    : pink ? ['#ffebef', '#ffc4d2', '#e593ab']
    : blueCup ? ['#d6f1ff', '#acdcfa', '#7eadd9']
    : keyed ? ['#f5ad81', '#e28a54', '#bd5c30'] : ['#ffbf65', '#ff9d31', '#ed7018'];
  const paint = (part: string) => `url(#${id}-${part})`;
  return <>
    <defs>
      {ferro && <radialGradient id={id + '-screw'} cx=".34" cy=".23" r=".77">
        <stop stopColor="#ffffff"/><stop offset=".22" stopColor="#d5d6da"/>
        <stop offset=".46" stopColor="#aaa18e"/><stop offset=".76" stopColor="#6f6558"/>
        <stop offset="1" stopColor="#85858b"/>
      </radialGradient>}
      <linearGradient id={id + '-shell'} x2=".36" y2="1">
        <stop stopColor={caseColors[0]}/><stop offset=".57" stopColor={caseColors[1]}/><stop offset="1" stopColor={caseColors[2]}/>
      </linearGradient>
      <radialGradient id={id + '-well'} cx=".53" cy=".59" r=".61">
        <stop offset=".64" stopColor={well[0]}/>
        <stop offset=".89" stopColor={well[1]}/>
        <stop offset="1" stopColor={well[2]}/>
      </radialGradient>
      <linearGradient id={id + '-tooth'} x2="0" y2="1">
        <stop stopColor={teeth[0]}/>
        <stop offset=".26" stopColor={teeth[1]}/>
        <stop offset="1" stopColor={teeth[2]}/>
      </linearGradient>
      <radialGradient id={id + '-cup'}>
        <stop offset=".74" stopColor={cup[0]}/><stop offset=".82" stopColor={cup[1]}/>
        <stop offset=".94" stopColor={cup[2]}/><stop offset="1" stopColor={cup[3]}/>
      </radialGradient>
      <linearGradient id={id + '-cap'} x2=".31" y2="1">
        <stop stopColor={cap[0]}/><stop offset=".58" stopColor={cap[1]}/><stop offset="1" stopColor={cap[2]}/>
      </linearGradient>
      <linearGradient id={id + '-pin'} x2=".91" y2=".45">
        <stop stopColor="#253134"/><stop offset=".5" stopColor="#56544a"/><stop offset="1" stopColor="#242023"/>
      </linearGradient>
    </defs>
    <rect x="-96" y="-96" width="192" height="192" rx="54" fill={paint('shell')}/>
    {keyed ? <rect x="-86" y="-86" width="172" height="172" rx="45" fill={paint('well')} stroke={caseColors[0]} strokeWidth="2"/>
      : <circle r="86" fill={paint('well')} stroke={caseColors[0]} strokeWidth="2"/>}
    {smart && [45,135,225,315].map(a =>
      <circle key={a} transform={`rotate(${a})`} cy="-89" r="8" fill="#241b17" stroke="#b28c6c" strokeWidth="1.5"/>
    )}
    {[45, 135, 225, 315].map(a =>
      <path key={a} transform={`rotate(${a})`} d="M-15 -103 Q0 -108 15 -103 L12 -101 Q0 -104 -12 -101Z" fill={shell === 'black' ? '#0b0b11' : caseColors[2]}/>
    )}
    <g ref={travelRing} textAnchor="middle" fontSize="14" fontWeight="650">
      <circle r="65" fill={ferro ? '#ad6d4c' : pink ? '#d16c8f' : blueCup ? '#326395' : keyed ? '#b55a2b' : '#eb741d'}/>
      {Array.from({ length: 16 }, (_, i) =>
        <g key={i} transform={`rotate(${-i * 22.5})`}>
          <path d="M-12.6 -63.4 Q-8 -65 -8 -70 L-8 -77 Q-8 -81 -4 -81 H4 Q8 -81 8 -77 V-70 Q8 -65 12.6 -63.4"
            fill={paint('tooth')} stroke={ferro ? '#ac6b4a' : pink ? '#b35377' : blueCup ? '#31638f' : '#b75319'} strokeWidth="1.1"/>
          <text y="-67" fill={pink ? '#672342' : blueCup ? '#13334c' : '#5c2107'}>{i % 8 || 8}</text>
        </g>)}
      <circle r="61" fill={ferro ? '#8b6047' : pink ? '#c06888' : blueCup ? '#386195' : '#ac581c'}/>
    </g>
    <g ref={tensionRing}>
      {keyed ? <>
        <path d="M-7 -63.6 V-59 Q-7 -57 -5 -57 H5 Q7 -57 7 -59 V-63.6 A64 64 0 0 1 7 63.6 V59 Q7 57 5 57 H-5 Q-7 57 -7 59 V63.6 A64 64 0 0 1 -7 -63.6Z"
          fill={paint('cup')} stroke={pink || blueCup ? rim : spring ? '#b1a393' : '#569b80'}/>
        {[0,180].map(a => <path key={a} transform={`rotate(${a})`} d="M-5 -57 L0 -64 L5 -57Z" fill={pink ? '#451629' : blueCup ? '#132537' : '#452512'}/>)}
      </> : <>
        <circle r="59" fill={paint('cup')} stroke={paleCup ? '#b6ae95' : '#38b28c'}/>
        {[0,180].map(a => <g key={a} transform={`rotate(${a})`}>
          <path d="M-8 -55 L0 -65 L8 -55Z" fill={paleCup ? '#766e5b' : '#1b6855'}/>
          <path d="M-5 49 H5 V60 H-5Z" transform="rotate(90)" fill={paleCup ? '#827c73' : '#28765f'} stroke={paleCup ? '#fffef0' : '#caffea'}/>
        </g>)}
      </>}
    </g>
    <path d="M-9 -94 H9 L0 -82Z" fill={shell === 'black' || darkBlue || ferro || aolongAI ? '#fff6de' : '#764627'}/>
    {keyed ? <>
      <circle r="48" fill="#1b2525"/>
      <circle r="45" fill={paint('cap')} stroke={pink ? '#ffe3f0' : blueCap ? '#cedfff' : '#bce5d3'}/>
      {['M-4 -25 V-35 L0 -29 L4 -35 V-25', 'M0 -35 A4 5 0 1 1 0 -25 A4 5 0 1 1 0 -35Z',
        'M-4 -35 L0 -30 L4 -35 M0 -30 V-25', 'M-4 -35 V-29 A4 4 0 0 0 4 -29 V-35'].map((path, i) =>
        <g key={i} transform={`rotate(${(i-1)*90 + (ferro ? 126 : 0)})`} strokeWidth="1.45" fill="none" strokeLinejoin="round">
          <path d={path} stroke={rim}/>
          <path d={path} transform="translate(-.8 -1)" stroke="#ffffffae"/>
        </g>)}
      <circle r="17" fill={rim} stroke="#ffffffae" strokeWidth="2"/>
      {ferro
        ? <g transform="rotate(14)">
          <circle r="15.8" fill={paint('screw')} stroke="#383b47" strokeWidth="1.1"/>
          <path d="M-3 -11H3L3.5 -3.5L11 -3V3L3.5 3.5L3 11H-3L-3.5 3.5L-11 3V-3L-3.5 -3.5Z"
            fill="#4a3928" stroke="#fff4cc" strokeWidth=".8"/>
          <path d="M-3 -3L-5 -8H-1L0 -1L8 -3V1L3 2Z" fill="#271d14"/>
        </g>
        : <>
          <path d="M-6 -8 A6 6 0 0 1 6 -8 Q17 0 6 8 A6 6 0 0 1 -6 8 Q-17 0 -6 -8Z" fill="#172224"/>
          <circle r="8.6" fill={paint('pin')} stroke="#4a5150" strokeWidth="1"/>
          <path d="M-6 -4 Q0 -10 6 -4" fill="none" stroke="#9cb5b5" strokeWidth="1.5"/>
        </>}
    </> : aolongAI ? <>
      <circle r="46" fill={ivory ? '#776c52' : '#336d59'}/>
      <circle r="44" fill={paint('cap')} stroke={ivory ? '#fffbdd' : '#ceffdf'} strokeWidth="1.5"/>
      {[0,180].map(a => <g key={a} transform={`rotate(${a})`}>
        <ellipse cx="31" cy="1" rx="7" ry="5.5" fill={rim} stroke={rim} strokeWidth="1.4"/>
        <ellipse cx="31" cy="-.8" rx="7" ry="5.5" fill={paint('cap')} stroke="#ffffffa6" strokeWidth="1.7"/>
        <ellipse cx="31" cy="-.8" rx="4.5" ry="3.2" fill={rim}/>
        {!ivory && <path d="M-4 -23V-33H-7L0 -40L7 -33H4V-23Z" fill={paint('cap')} stroke="#58aa8d"/>}
      </g>)}
      <circle r="15.2" fill={rim} stroke="#ffffffaf" strokeWidth="1.3"/>
      <circle r="12.8" fill="#3b372e"/>
      <circle r="11.5" fill="#d12621"/>
      <path d="M-8 -5 Q0 -13 8 -5" fill="none" stroke="#ff7975" strokeWidth="2"/>
      <circle r="3.2" fill="#b42521" stroke="#99241b"/>
    </> : <>
      <circle r="46" fill={v6Spring ? '#648caf' : '#3b9b7f'}/>
      <circle r="44" fill={paint('cap')} stroke={v6Spring ? '#d5ecff' : '#bcffe4'}/>
      {[0, 90, 180, 270].map(a => <g key={a} transform={`rotate(${a})`}>
        <rect x="-5" y="-43" width="10" height="17" rx="4" fill={paint('cap')} stroke={v6Spring ? '#eaf7ff' : '#ceffe9'} strokeWidth="1.5"/>
        <path d="M-2 -38 V-31 H2 V-38Z" fill={v6Spring ? '#729fc6' : '#47b790'}/>
      </g>)}
      <circle r="20" fill={v6Spring ? '#547ba0' : '#368569'} stroke={v6Spring ? '#deefff' : '#d0ffee'} strokeWidth="2"/>
      <circle r="15" fill={v6Spring ? '#253b59' : '#205144'}/>
      <circle r="11.5" fill={smart ? '#bbd8d2' : paint('pin')} stroke="#212424" strokeWidth="1.5"/>
      {smart && <circle r="7.5" fill="#d62a23" stroke="#921618"/>}
      <path d="M-7 -6 Q0 -11 7 -6" fill="none" stroke="#8a8e77" strokeWidth="1.5"/>
    </>}
  </>;
}
