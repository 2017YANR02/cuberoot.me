import { useId } from 'react';
import type { DialRings } from './AoLongDial';

// One engraved scale is read against two different references. The outer
// index is part of the housing. The inner reference travels with the clutch.
export function MfgDial({ travelRing, tensionRing, compact }: DialRings & { compact: boolean }) {
  const id = useId();
  const fill = (name: string) => `url(#${id}-${name})`;
  const enamel = compact ? '#125646' : '#114b6a';
  return <>
    <defs>
      <linearGradient id={id + '-wall'} x2=".31" y2="1">
        <stop stopColor="#fffef9"/><stop offset=".6" stopColor="#f0ede5"/><stop offset="1" stopColor="#c6bdb0"/>
      </linearGradient>
      <radialGradient id={id + '-cavity'} cx=".55" cy=".64" r=".7">
        <stop offset=".72" stopColor="#f6eacc"/><stop offset=".88" stopColor="#b89a71"/><stop offset="1" stopColor="#736653"/>
      </radialGradient>
      <linearGradient id={id + '-tooth'} x2=".4" y2="1">
        <stop stopColor={compact ? '#cdffed' : '#c5f8ff'}/><stop offset=".38" stopColor={compact ? '#71edc4' : '#76e0eb'}/>
        <stop offset="1" stopColor={compact ? '#25b38e' : '#26adc9'}/>
      </linearGradient>
      <linearGradient id={id + '-steel'} x2=".88" y2=".68">
        <stop stopColor="#675e52"/><stop offset=".34" stopColor="#cfcec3"/><stop offset=".58" stopColor="#565266"/>
        <stop offset=".81" stopColor="#e8edef"/><stop offset="1" stopColor="#4e5352"/>
      </linearGradient>
    </defs>
    <rect x="-96" y="-96" width="192" height="192" rx="70" fill={fill('wall')}/>
    <circle r="89" fill={fill('cavity')} stroke="#fffbf1" strokeWidth="2"/>
    <g ref={travelRing}>
      <g transform="rotate(-60)" fill={fill('tooth')}>
        <circle r="64"/>
        {Array.from({ length: 12 }, (_, i) => <g key={i} transform={`rotate(${i * 30})`}>
          <path d="M-15 -61 Q-11 -62 -11 -70 V-74 Q-11 -80 -6 -80 H6 Q11 -80 11 -74 V-70 Q11 -62 15 -61"
            stroke={compact ? '#3eaa8c' : '#2b9bb2'} strokeWidth="1.1"/>
          <text y="-66" fill={enamel} fontSize="14" fontWeight="700" textAnchor="middle">{i % 6 || 6}</text>
        </g>)}
        <circle r="58" fill={enamel} opacity=".75"/>
      </g>
    </g>
    {[-60, 120].map(a => <path key={a} transform={`rotate(${a})`} d="M-8 -94H8L0 -81Z" fill="#675945"/>)}
    <g ref={tensionRing}>
      <g transform="rotate(-60)">
        {[45,135,225,315].map(a => <path key={a} transform={`rotate(${a})`} fill={fill('wall')}
          d="M-15 -51 Q-11 -54 -10 -63 Q-9 -71 0 -71 Q9 -71 10 -63 Q11 -54 15 -51" stroke="#fffdf7" strokeWidth="1.2"/>)}
        <circle r="55" fill={fill('wall')} stroke="#f8f7ee" strokeWidth="2"/>
        {[0,180].map(a => <path key={a} transform={`rotate(${a})`} d="M-7 -51 L0 -62 L7 -51Z" fill={enamel}/>)}
      </g>
    </g>
    <circle r="47" fill={fill('steel')}/>
    <circle r="43" fill={fill('wall')}/>
    {Array.from({length: 8}, (_, i) => <rect key={i} x="-6" y="-46" width="12" height="8" rx="1.4"
      transform={`rotate(${i * 45})`} fill={fill('wall')} stroke="#d6cebf"/>)}
    <circle r="20" fill={fill('steel')} stroke="#fff9eb" strokeWidth="1.5"/>
    <circle r="15" fill="#343334"/>
    <path d="M-4 -18H4V18H-4Z" fill="#343334"/>
    <path d="M-9 6Q0 12 9 6" stroke="#72695e" strokeWidth="1.6" fill="none"/>
  </>;
}

const scale = ['#55aadd', '#86cf58', '#f6da3d', '#ff9854', '#e887ab'];

export function TornadoDial({ travelRing, tensionRing, clear }: DialRings & { clear?: boolean }) {
  const id = useId();
  const fill = (name: string) => `url(#${id}-${name})`;
  return <>
    <defs>
      <linearGradient id={id + '-cup'} x2=".33" y2="1">
        <stop stopColor="#ffffff"/><stop offset=".56" stopColor="#edece7"/><stop offset="1" stopColor="#c1bdb5"/>
      </linearGradient>
      <radialGradient id={id + '-well'} cx=".52" cy=".57" r=".57">
        <stop offset=".74" stopColor="#f7ebce"/><stop offset=".91" stopColor="#c1b296"/><stop offset="1" stopColor="#8c7f66"/>
      </radialGradient>
      <linearGradient id={id + '-shaft'} x2=".7" y2=".72">
        <stop stopColor="#908c81"/><stop offset=".46" stopColor="#edeee9"/><stop offset="1" stopColor="#a6a59e"/>
      </linearGradient>
    </defs>
    <rect x="-96" y="-96" width="192" height="192" rx="61" fill={fill('cup')} fillOpacity={clear ? .58 : 1} stroke={clear ? '#c7cfd6' : undefined}/>
    <circle r="88" fill={clear ? '#e1e9eb' : fill('well')} stroke="#fff9e9" strokeWidth="2"/>
    <g ref={tensionRing}>
      <circle r="65" fill={fill('cup')}/>
      {Array.from({ length: 15 }, (_, i) => <g key={i} transform={`rotate(${-24 * i})`}>
        <path d="M-14 -63L-4 -81Q0 -87 4 -81L14 -63L8 -37H-8Z" fill={scale[i%5]} stroke="#ffffff" strokeWidth=".65"/>
        <text y="-44" textAnchor="middle" fontWeight="700" fill="#332f2b" fontSize="12">{i % 5 + 1}</text>
        <text y="-66" textAnchor="middle" fontWeight="700" fill="#332f2b" fontSize="12">{i % 5 + 1}</text>
      </g>)}
    </g>
    <path d="M-8 -95H8L0 -84Z" fill="#655a47"/>
    <g ref={travelRing}>
      <path d="M0 -61A61 61 0 1 0 0 61A61 61 0 1 0 0 -61ZM0 -59A10.5 10.5 0 1 1 0 -38A10.5 10.5 0 1 1 0 -59Z"
        fillRule="evenodd" fill={fill('cup')} fillOpacity={clear ? .38 : 1} stroke={clear ? '#a9b0b2' : '#cfccc0'}/>
      <circle cy="-48.5" r="10.3" fill="none" stroke={clear ? '#606d77' : '#b4ada2'} strokeWidth={clear ? 2.7 : 1.4}/>
      <path d="M-47 -6V5 A47 47 0 0 0 47 5V-6" fill="none" stroke={clear ? '#a0a8af' : '#b5b4ad'} strokeOpacity={clear ? .58 : 1} strokeWidth="14"/>
      <path d="M-47 -6V3 A47 47 0 0 0 47 3V-6" fill="none" stroke={fill('cup')} strokeOpacity={clear ? .54 : 1} strokeWidth="11"/>
      {[-1,1].map(direction => <rect key={direction} x={direction*42 - 12} y="-7" width="24" height="15" rx="4"
        fill={fill('cup')} stroke="#dedbd1" strokeWidth="1.5"/>)}
    </g>
    <circle r="29" fill={fill('shaft')} stroke="#fffdf5" strokeWidth="3"/>
    <circle r="21" fill={fill('cup')} stroke="#bdbbb3" strokeWidth="2"/>
    <path d="M-18 -5H-13V5H-18A19 19 0 0 0 18 5H13V-5H18A19 19 0 0 0 -18 -5Z" fill={fill('shaft')}/>
  </>;
}
