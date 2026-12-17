import type { Dial } from '../maglevDials';

// The same two independent 12-stop cams as workshopMold. The shared dial
// owns drag tracking, the keyboard, sound and the six animated followers.
export function WorkshopBand({ id, band, step }: { id: string; band: Dial; step: number }) {
  const outer = band === 'travel';
  const finish = outer ? '#087c83' : '#f1ac43';
  const ink = outer ? '#f3ffff' : '#192533';
  const rim = outer ? '#064e56' : '#924f19';
  const radius = outer ? 84 : 54;
  return <>
    <circle r={radius} fill={finish} stroke={rim} strokeWidth="1.5" />
    {Array.from({ length: 12 }, (_, i) => <g key={i} transform={'rotate(' + (-i * step) + ')'}>
      {outer && <path d="M-10-81V-86Q-10-90-6-90H6Q10-90 10-86V-81" fill={finish} stroke={rim} strokeWidth="1.4" />}
      <path d={outer ? 'M-7-86Q-7-88-5-88H5' : 'M-4-51H4'} fill="none" stroke="#fff" strokeOpacity=".64" strokeWidth="1.1"/>
    </g>)}
    <circle r={radius - 1} fill={'url(#' + id + 'polymer)'} />
    <circle r={outer ? 59 : 29} fill="#233447" stroke={rim} strokeWidth="1.5"/>
    {Array.from({ length: 12 }, (_, i) => <g key={i} transform={'rotate(' + (-i * step) + ')'}>
      <text textAnchor="middle" y={outer ? -73 : -41} dy=".34em" fontWeight="720" fontSize={outer ? 13 : 10.6}
        fill={ink}>{i + 1}</text>
      {i % 3 === 0 && <path d={outer ? 'M-3-63H3' : 'M-2-33H2'} stroke={ink} strokeWidth={i === 0 ? 2 : .8}/>}
    </g>)}
  </>;
}

export function WorkshopBolt({ id }: { id: string }) {
  return <>
    <circle r="26" fill={'url(#' + id + 'rim)'} stroke="#8d989f"/>
    <circle r="21" fill="none" stroke="#fafdff" strokeWidth="1.5"/>
    <path d="M-13 0-6.5-11.26H6.5L13 0 6.5 11.26H-6.5Z" fill="#243344" stroke="#99a8b5" strokeWidth="1.4"/>
    <path d="M-12 0-6-10H6L12 0" fill="none" stroke="#101920" strokeWidth="2"/>
  </>;
}
