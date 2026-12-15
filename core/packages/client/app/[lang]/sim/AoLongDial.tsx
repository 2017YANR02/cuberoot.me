import { useId, type Ref } from 'react';

export type DialRings = {
  travelRing: Ref<SVGGElement>;
  tensionRing: Ref<SVGGElement>;
};

// Viewed down the axle. The case index reads travel, the mint tabs read
// elasticity on the same numbered teeth (CN220276263U, figs. 2–4).
export default function AoLongDial({ travelRing, tensionRing }: DialRings) {
  const id = useId();
  const paint = (part: string) => `url(#${id}-${part})`;
  return <>
    <defs>
      <linearGradient id={id + '-shell'} x2=".36" y2="1">
        <stop stopColor="#fffef2"/><stop offset=".57" stopColor="#fff6d7"/><stop offset="1" stopColor="#d9c89e"/>
      </linearGradient>
      <radialGradient id={id + '-well'} cx=".53" cy=".59" r=".61">
        <stop offset=".64" stopColor="#fff4cd"/><stop offset=".89" stopColor="#cf995d"/><stop offset="1" stopColor="#985628"/>
      </radialGradient>
      <linearGradient id={id + '-tooth'} x2="0" y2="1">
        <stop stopColor="#ffbf65"/><stop offset=".26" stopColor="#ff9d31"/><stop offset="1" stopColor="#ed7018"/>
      </linearGradient>
      <radialGradient id={id + '-cup'}>
        <stop offset=".74" stopColor="#307f65"/><stop offset=".82" stopColor="#65dfae"/>
        <stop offset=".94" stopColor="#99ffcd"/><stop offset="1" stopColor="#58b993"/>
      </radialGradient>
      <linearGradient id={id + '-cap'} x2=".31" y2="1">
        <stop stopColor="#d2ffef"/><stop offset=".58" stopColor="#92f7ce"/><stop offset="1" stopColor="#69caaa"/>
      </linearGradient>
      <linearGradient id={id + '-pin'} x2=".91" y2=".45">
        <stop stopColor="#253134"/><stop offset=".5" stopColor="#56544a"/><stop offset="1" stopColor="#242023"/>
      </linearGradient>
    </defs>
    <rect x="-96" y="-96" width="192" height="192" rx="54" fill={paint('shell')}/>
    <circle r="86" fill={paint('well')} stroke="#fff7e1" strokeWidth="2"/>
    {[45, 135, 225, 315].map(a =>
      <path key={a} transform={`rotate(${a})`} d="M-15 -103 Q0 -108 15 -103 L12 -101 Q0 -104 -12 -101Z" fill="#b69870"/>
    )}
    <g ref={travelRing} textAnchor="middle" fontSize="14" fontWeight="650">
      <circle r="65" fill="#eb741d"/>
      {Array.from({ length: 16 }, (_, i) =>
        <g key={i} transform={`rotate(${-i * 22.5})`}>
          <path d="M-12.6 -63.4 Q-8 -65 -8 -70 L-8 -77 Q-8 -81 -4 -81 H4 Q8 -81 8 -77 V-70 Q8 -65 12.6 -63.4"
            fill={paint('tooth')} stroke="#b75319" strokeWidth="1.1"/>
          <text y="-67" fill="#5c2107">{i % 8 || 8}</text>
        </g>)}
      <circle r="61" fill="#ac581c"/>
    </g>
    <g ref={tensionRing}>
      <circle r="59" fill={paint('cup')} stroke="#38b28c"/>
      {[0, 180].map(a => <g key={a} transform={`rotate(${a})`}>
        <path d="M-8 -55 L0 -65 L8 -55Z" fill="#1b6855"/>
        <path d="M-5 49 H5 V60 H-5Z" transform="rotate(90)" fill="#28765f" stroke="#caffea"/>
      </g>)}
    </g>
    <path d="M-9 -94 H9 L0 -82Z" fill="#764627"/>
    <circle r="46" fill="#3b9b7f"/>
    <circle r="44" fill={paint('cap')} stroke="#bcffe4"/>
    {[0, 90, 180, 270].map(a => <g key={a} transform={`rotate(${a})`}>
      <rect x="-5" y="-43" width="10" height="17" rx="4" fill={paint('cap')} stroke="#ceffe9" strokeWidth="1.5"/>
      <path d="M-2 -38 V-31 H2 V-38Z" fill="#47b790"/>
    </g>)}
    <circle r="20" fill="#368569" stroke="#d0ffee" strokeWidth="2"/>
    <circle r="15" fill="#205144"/>
    <circle r="11.5" fill={paint('pin')} stroke="#212424" strokeWidth="1.5"/>
    <path d="M-7 -6 Q0 -11 7 -6" fill="none" stroke="#8a8e77" strokeWidth="1.5"/>
  </>;
}
