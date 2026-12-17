import type { Ref } from 'react';
import { factoryScaleColors } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import type { Dial } from './maglevDials';

export const resin = (hex: number) => '#' + hex.toString(16).padStart(6, '0');
const rotate = (degree: number) => 'rotate(' + degree + ')';

/** HuangLong V2, one amber cam and a replaceable blue or ivory disc.
 * Three triangular indices each read a full set of six raised numbers. */
export function HuangLongBand({ band, vt, id }: { band: Dial; vt: boolean; id: string }) {
  const ink = vt ? '#90ceff' : '#fffef4';
  const recess = vt ? '#003a91' : '#cbb693';
  if (band === 'tension') return <>
    <defs>
      <linearGradient id={id+'amber'} x1="0" y1="0" x2=".7" y2="1">
        <stop stopColor="#ffdb51"/><stop offset=".3" stopColor="#da9201"/>
        <stop offset=".71" stopColor="#ae6704"/><stop offset="1" stopColor="#ffd82e"/>
      </linearGradient>
    </defs>
    <circle r="91" fill={'url(#'+id+'amber)'} stroke="#995705" strokeWidth="1.7" />
    <circle r="88" stroke="#ffda4d" strokeOpacity=".8" fill="none"/>
    <circle r="71.5" fill="#75430a" stroke="#ffdf65" strokeWidth="1.2"/>
    {Array.from({ length:12 }, (_,i) => <g key={i} transform={rotate(i*30)}>
      <path transform="rotate(-15)" d="M0-90V-72" stroke="#ffdf58" strokeWidth="1.2"/>
      {i%4 === 0 && <path d="M-7-86H7L0-74Z" fill="#ffef85" stroke="#b6780b"/>}
      {i%4 === 3 && <circle cy="-81" r="5.2" stroke="#ffe974" fill="#b97e0f" strokeWidth="1.4"/>}
    </g>)}
  </>;
  return <>
    <circle r="69.5" fill={vt ? '#025fdd' : '#f3dfb4'} stroke={recess} strokeWidth="1.5"/>
    <circle r="67.5" fill="none" stroke={ink} strokeWidth="1.1"/>
    <circle r="42" fill={vt ? '#066ee5' : '#f9eac7'} stroke={recess} strokeWidth="1.5"/>
    <circle r="40.5" fill="none" stroke={ink} strokeWidth=".9"/>
    {Array.from({ length:18 }, (_,i) => <g key={i} transform={rotate(i*20)}>
      <text textAnchor="middle" y="-49" fontSize="16" fontWeight="600" fill={ink}
        stroke={vt ? '#003d86' : '#997034'} strokeWidth={vt ? 1 : 1.3} paintOrder="stroke">{i%6+1}</text>
      {!(i%6) && <g transform="rotate(-10)">
        <path d="M0-68V-43" stroke={recess} strokeWidth="2.1"/>
        <circle cy="-37.5" r="8.2" fill={vt ? '#065cc6' : '#ecdbb5'} stroke={ink} strokeWidth=".85"/>
      </g>}
    </g>)}
    <path d="M-7-21Q0-24 7-21L8-16Q14-14 16-8L21-7Q24 0 21 7L16 8Q14 14 8 16L7 21Q0 24-7 21L-8 16Q-14 14-16 8L-21 7Q-24 0-21-7L-16-8Q-14-14-8-16Z"
      fill="#45230c" stroke={ink} strokeWidth="1.8"/>
  </>;
}

export function HuangLongKey() {
  return <>
    <circle r="14.9" fill="#38180d" stroke="#774727" strokeWidth="1.6"/>
    <path d="M-13 0H13 M0-13V13" stroke="#200f09" strokeWidth="3"/>
  </>;
}

/** WaveRider V2, natural-light photos 36206, 36219 and 36211. */
export function WaveBand({ band }: { band: Dial }) {
  const outer = band === 'tension';
  return <>
    <circle r={outer ? 91 : 57} fill={outer ? '#7841a4' : '#664693'} stroke="#411d5d" strokeWidth="1.8" />
    <circle r={outer ? 88 : 55} stroke="#b589da" strokeOpacity=".65" strokeWidth="1" fill="none" />
    {outer && [0,180].map(angle => <g key={angle} transform={rotate(angle)}>
      <path fill="#33133d" stroke="#501b6b" strokeWidth="1.2" d="M-7-56V-71A7 7 0 0 1 7-71V-56Z"/>
      {[-72,-67,-62].map(y => <path key={y} d={'M-6 '+y+'l12 1.3'} stroke="#b0a99b" strokeWidth="2.7"/>)}
    </g>)}
    {Array.from({ length: 16 }, (_, i) => {
      const slot = outer && !(i % 8);
      return <text key={i} transform={rotate(outer ? i*22.5 : 90-i*22.5)} textAnchor="middle"
        y={outer ? slot ? -78 : -70 : -44} fontSize={slot ? 9 : outer ? 14 : 12} fontWeight="650"
        fill={outer ? '#e4c3fa' : '#f1dff8'}>{1+i%8}</text>;
    })}
  </>;
}

export function WaveKey() {
  return <>
    <circle r="37" fill="#77499c" stroke="#522a78" strokeWidth="1.6"/>
    <circle r="23" fill="#381544"/>
    <path d="M-14-11A17 17 0 0 1 14-11V-6H7V6H14V11A17 17 0 0 1-14 11V6H-7V-6H-14Z" fill="#9363b7"/>
    <path d="M-25 0H-10 M10 0H25" stroke="#794d9c" strokeWidth="9"/>
    <path d="M-35 0H-28 M28 0H35" stroke="#f2e6fa" strokeWidth="2"/>
  </>;
}

/** Both columns are printed on the SAME star. Only the numerals exposed
 * through the two holes in the keyed driver move relative to the tips.
 * See the two detail photographs below the diagram in tornado-v5-19.jpg. */
export function StarBand({ ink, band, dark, ivory, smart }: { ink: string; band: Dial; dark: boolean; ivory?: boolean; smart?: boolean }) {
  if (band === 'tension') return <>
    <circle r="66" fill="#eddacc" />
    {Array.from({ length: 16 }, (_, i) => <g key={i} transform={rotate(-22.5 * i)}>
      <path d="M-6-29L-12.4-62.5Q-13-66-10-71L-2.1-88Q0-92 2.1-88L10-71Q13-66 12.4-62.5L6-29Z"
        fill={resin(factoryScaleColors[i%8])} stroke="#fff" strokeOpacity=".36" strokeWidth=".75" />
      <path d="M-10-70L-2-87Q0-90 1-87" fill="none" stroke="#fff" strokeOpacity=".76" strokeWidth="1.15"/>
      {[-74, -49].map(y => <text key={y} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="650" fill={ink}>{1 + i % 8}</text>)}
    </g>)}
  </>;
  const plate = dark ? '#36363b' : ivory ? '#f7f5ed' : '#e7e6df';
  const edge = dark ? '#292a2d' : '#858580';
  return <>
    <path fill={plate} fillRule="evenodd" stroke={edge} strokeWidth="1"
      d="M-63 0a63 63 0 1 0 126 0a63 63 0 1 0-126 0 M-9-49a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M-9 49a9 9 0 1 0 18 0a9 9 0 1 0-18 0"/>
    <circle r="61.2" fill="none" stroke="#fff" strokeOpacity=".45"/>
    {[-1,1].map(sign => <g key={sign}>
      <circle cy={sign * 49} r="9.7" stroke="#fff" strokeWidth="1.7" fill="none"/>
      <rect x={sign * 44 - 7} y="-4.5" width="14" height="9" rx="2.5" fill={edge} stroke="#18181b" strokeOpacity=".66" />
      <rect x={sign * 44 - 4.5} y="-2.8" width="9" height="4.2" rx="1.4" fill={plate}/>
    </g>)}
    <circle r="28" fill={edge} stroke="#242429" strokeWidth="1.35"/>
    <circle r="25" fill={plate} stroke="#ffffff" strokeOpacity=".38"/>
    <path d="M-6-17H6V-8L9-6H17V6H8L6 9V17H-6V8L-9 6H-17V-6H-8L-6-9Z" fill={ivory && !dark ? '#785c38' : '#27252a'} stroke="#121215" strokeWidth="1.1"/>
    <circle r="9.3" fill={smart ? '#164a9f' : ivory && !dark ? '#614631' : '#1a1920'}/>
    {smart && <path d="M-8-4H8V3H-8Z" fill="#1a77ec"/>}
  </>;
}

/** A transparent blue sleeve rides above an open spring. The three-spoke
 * compression carrier has an integral pin and no exposed screw head. */
export function Ms3rBand({ band, id }: { band: Dial; id: string }) {
  if (band === 'travel') return <>
    <circle r="87" fill="#292d39" />
    <circle r="39" fill="none" stroke="#82828e" strokeWidth="29"/>
    {[32,45,56].map(r => <circle key={r} r={r} fill="none" stroke={'url(#'+id+'bolt)'} strokeWidth="8.5"/>)}
    <circle r="77" fill="none" stroke="#347ccc" strokeOpacity=".84" strokeWidth="25" />
    <circle r="78" fill="none" stroke="#a6ceeb" strokeOpacity=".57" strokeWidth="16" />
    <circle r="88" fill="none" stroke="#72e7ee" strokeWidth="2" strokeOpacity=".7"/>
    <circle r="67" fill="none" stroke="#142f5f" strokeWidth="3"/>
    {[-90,90].map(deg => <rect key={deg} x="-12" y="-87" width="24" height="23" rx="1.65" transform={rotate(deg)}
      fill="#6998cf" fillOpacity=".88" stroke="#9ee6ff" strokeWidth="1.2"/>)}
    <path d="M-8.5-79H8.5L0-65Z" fill="#a8ebf9" stroke="#375797" strokeWidth="1.1"/>
    <path d="M-83-14A84 84 0 0 1-54-64 M20 81A84 84 0 0 0 70 44" stroke="#dcfdff" strokeWidth="2.1" fill="none" strokeLinecap="round"/>
  </>;
  return <>
    <circle r="54.7" fill="none" stroke="#c85bca" strokeWidth="19.8" opacity=".91"/>
    <circle r="55" fill="none" stroke="#fcafe7" strokeWidth="14.2" opacity=".55"/>
    {[44.9,63].map(r => <circle key={r} r={r} fill="none" stroke="#712e8c" strokeOpacity=".7" strokeWidth="1.4"/>)}
    {[0,120,240].map(deg => <path key={deg} transform={rotate(41.04 + deg)} d="M-13-46Q-9-44-9-40L-8-12H8L9-40Q9-44 13-46Z"
      fill="#e786ce" stroke="#fea9e3" strokeWidth="1.1"/>)}
    <circle r="19.6" fill="#df86c9" stroke="#fcb0ec" strokeWidth="1.55"/>
    <path d="M-17-3Q-13-17 1-17" fill="none" stroke="#ffe1f8" opacity=".58" strokeLinecap="round" strokeWidth="2"/>
    {Array.from({ length: 15 }, (_, i) => <text key={i} transform={rotate(i * 24)} y="-50.8" fill="#9e2b16"
      stroke="#fd9474" strokeWidth="1.2" paintOrder="stroke" fontSize="12.4" textAnchor="middle" fontWeight="650">{1 + i % 5}</text>)}
  </>;
}

/** The MGC3 Beta and Meta3 use a clear single compression drum. On the
 * Aero the inner cam is a separate piece on a keyed, fixed spindle.
 * The SCS cap-off photographs show the two opposed sets of raised digits. */
export function YjBand({ band, aero, meta, tint }: { band: Dial; tint?: string; aero: boolean; meta: boolean }) {
  const inner = band === 'travel';
  const stops = inner ? 5 : aero ? 6 : 9;
  const body = tint ?? (inner ? '#78c6f5' : aero ? '#4599d9' : meta ? '#1a68a5' : '#eb522f');
  const rim = tint ? '#493a3d' : inner ? '#3c84b6' : aero ? '#27699f' : meta ? '#104872' : '#af412a';
  const light = tint ? '#fffaf2' : inner ? '#c0eaff' : aero || meta ? '#9ed4ff' : '#ffb79f';
  const radius = inner ? 43 : aero ? 80 : 72;
  const size = inner ? 18 : aero ? 13 : 17;
  return <>
    <circle r={inner ? 66 : aero ? 81 : 84} fill={body} stroke={rim} strokeWidth="2" />
    {inner ? <>
      <path d="M-21 -59V-67Q0-72 21-67V-59 M-21 59V67Q0 72 21 67V59" fill={body} stroke={rim}/>
      <circle r="58" fill="none" stroke={light} strokeOpacity=".72" strokeWidth="2"/>
      <circle r="56.5" fill="none" stroke={rim}/>
    </> : !aero ? <>
      <circle r="83" fill="none" stroke={light} strokeWidth="2"/>
      <circle r="60" fill="none" stroke={rim} strokeWidth="4" />
      <circle r="59" fill="none" stroke={light} strokeWidth="2" />
    </> : <circle r="71" stroke={rim} fill="none" strokeWidth="2"/>}
    {Array.from({length: 2 * stops}, (_, i) =>
      <g key={i} transform={rotate((inner || !aero ? 45 : 0) + i * 180 / stops)}>
        {!inner && <>
          <path d={aero ? 'M-20-77C-11-79-11-90 0-90S11-79 20-77' : 'M-12-82V-87Q0-90 12-87V-82'}
            fill={body} stroke={rim} strokeWidth="1.4" />
          <path d={aero ? 'M-13-80Q-6-89 0-89' : 'M-11-85Q-2-88 9-86'} stroke={light} fill="none"/>
          {!aero && <path d="M-15-81L-11-60" stroke={rim} strokeWidth="2" opacity=".58"/>}
        </>}
        <text y={-radius + 1} dy=".35em" textAnchor="middle" fontSize={size} fontWeight="650"
          fill={rim} stroke={rim} strokeWidth="1.1">{1 + i % stops}</text>
        <text y={-radius} dy=".35em" textAnchor="middle" fontSize={size} fontWeight="650"
          fill={light}>{1 + i % stops}</text>
      </g>)}
  </>;
}

export function YjAxle({ id, aero, meta, tint, screw }: { id: string; tint?: string; aero: boolean; meta: boolean; screw: Ref<SVGGElement> }) {
  const ink = tint ? '#383637' : aero ? '#274e70' : meta ? '#15395e' : '#923215';
  return <>
    <g transform={rotate(aero ? 0 : 45)}>
      <path d="M-6-98H6L0-88Z M-6 98H6L0 88Z" fill={ink} stroke="#fff" strokeWidth=".75"/>
    </g>
    {aero ? <g transform="rotate(45)">
      <circle r="30" fill="#385577" stroke="#bce9ff" strokeWidth="2"/>
      <path d="M-30 0H30M0-30V30" stroke="#371324" strokeWidth="14"/>
      <circle r="16" fill="#55232e" stroke="#280d18" strokeWidth="1.8" />
      <path d="M-2-14Q9-16 13-6" stroke="#a36d69" fill="none"/>
      <path d="M0-33L-5-25H5Z M0 33L-5 25H5Z" fill="#fff"/>
    </g> : <>
      <defs>
        <linearGradient id={id+'steel'} x1="21%" y1="2%" x2="81%" y2="92%">
          {tint ? <>
            <stop stopColor="#fffef8"/><stop offset=".29" stopColor="#d7d4ce"/>
            <stop offset=".53" stopColor="#f6f5f3"/><stop offset="1" stopColor="#918e88"/>
          </> : meta ? <>
            <stop stopColor="#e4e8e5"/><stop offset=".12" stopColor="#737879"/>
            <stop offset=".38" stopColor="#677074"/><stop offset=".69" stopColor="#98968e"/>
            <stop offset=".94" stopColor="#575c5e"/><stop offset="1" stopColor="#b4b9ba"/>
          </> : <>
            <stop stopColor="#939a94"/><stop offset=".19" stopColor="#243740"/>
            <stop offset=".6" stopColor="#182836"/><stop offset=".9" stopColor="#34485a"/><stop offset="1" stopColor="#181f2b"/>
          </>}
        </linearGradient>
      </defs>
      <circle r="54" fill={ink} stroke={tint ?? (meta ? '#0689a2' : '#ef7f47')} strokeWidth="3"/>
      <circle r="45" fill={'url(#'+id+'steel)'} stroke="#c4c1b7" strokeWidth="2"/>
      {meta && <>
        <circle r="42.6" fill="none" stroke="#d2d4c9" strokeOpacity=".55"/>
        <circle r="39" fill="none" stroke="#3b4449" strokeOpacity=".35" strokeWidth="2"/>
        <circle r="37.3" fill="none" stroke="#efebdb" strokeOpacity=".46"/>
      </>}
      <g ref={screw}>
        {meta && <path d="M-5-21H5V-9L9-5H21V5H9L5 9V21H-5V9L-9 5H-21V-5H-9L-5-9Z"
          fill="#313438" stroke="#e4e1d8" strokeWidth="3.2" strokeLinejoin="round"/>}
        <path d="M-19 0H19M0-19V19" stroke={tint ? '#7f7f7d' : meta ? '#393a37' : '#15171b'} strokeWidth={meta ? 8.3 : 10.8}/>
        <path d="M-21 4H-5V19 M5-19V-4H20" fill="none" stroke="#e5dcbf" strokeWidth="2.4"/>
        <path d="M-19-5H-5V-20 M19 5H5V19" fill="none" stroke="#626463" strokeWidth="1.9"/>
      </g>
    </>}
  </>;
}

/** HuaMeng TG V2, 18 embossed numbers around each clear sleeve.
 * The sockets and the centre key remain visible when either dial turns. */
export function TgBand({ band, anniversary, id }: { band: Dial; anniversary: boolean; id: string }) {
  const inside = band === 'travel';
  const r = inside ? 56 : 90, stops = inside ? 6 : 9;
  const body = anniversary ? (inside ? '#25a989' : '#21ac9d') : (inside ? '#9daed2' : '#99adbf');
  const edge = anniversary ? '#006c66' : '#425379';
  const raised = anniversary ? '#064e46' : '#f1f4fe';
  return <>
    <circle r={r} fill={body} stroke={edge} strokeWidth="1.8" />
    <circle r={r-1} fill={'url(#'+id+'polymer)'} stroke="#fff" strokeOpacity=".48" strokeWidth="1.4" />
    {inside ? <>
      {[0,90,180,270].map(i => <g transform={rotate(i+10)} key={i}>
        <path d="M-4-58H4V-50H-4Z" fill={edge}/>
        <path d="M-4-58V-50H4" fill="none" stroke="#fff" strokeWidth="1" opacity=".63" />
      </g>)}
      <circle r="49" fill={body} stroke={edge} strokeWidth="1.1"/>
    </> : <>
      <circle r="61" fill="none" stroke={edge} strokeWidth="8"/>
      <circle r="62" fill="none" stroke="#fff" strokeWidth="1.25" opacity=".74"/>
      {[0,180].map(i => <circle key={i} cx="0" cy="0" r="86" transform={rotate(i-78)}
        fill="none" stroke={edge} opacity=".87" strokeWidth="5.5" strokeLinecap="round" strokeDasharray="18 535" />)}
    </>}
    {Array.from({length:18}, (_,i) =>
      <text key={i} transform={rotate(i*20)} y={inside ? -39.5 : -74} dy=".34em"
        textAnchor="middle" fontWeight="700" fontSize={inside ? 11.6 : 15.2} stroke={anniversary ? '#80dfca' : edge}
        strokeWidth={inside ? .85 : 1.2} paintOrder="stroke" fill={raised}>{1 + i % stops}</text>)}
  </>;
}

export function TgKey({ anniversary }: { anniversary: boolean }) {
  const deep = anniversary ? '#005d54' : '#263253';
  return <>
    <circle r="23" fill={anniversary ? '#229681' : '#9aadd6'} stroke="#fff" strokeOpacity=".28"/>
    <g transform="rotate(45)">
      <circle r="13" fill={deep}/>
      <path d="M-12 0H12" stroke={anniversary ? '#53cabc' : '#c4cce0'} strokeWidth="11"/>
      <path d="M-12 5V-6H12" stroke="#fff" strokeWidth="1.3" fill="none" opacity=".58"/>
    </g>
    <path d="M-7-98H7L0-88Z M-6-62H6L0-50Z" stroke="#fff" strokeWidth="1.2" fill={deep}/>
  </>;
}

/** Solar S Pyraminx, looking down the shaft without the tip. The clear
 * toothed cup stays fixed around the six-position blue compression ring. */
export function SolarSeat({ id, natural, rotor, screw }: {
  id: string; natural: boolean; rotor: Ref<SVGGElement>; screw: Ref<SVGGElement>;
}) {
  const body = natural ? '#efece0' : '#201f23';
  const socket = natural ? '#ccc9bc' : '#0d0d10';
  return <>
    <defs>
      <radialGradient id={id+'blue'}>
        <stop stopColor="#13253b"/><stop offset=".60" stopColor="#253772"/>
        <stop offset=".68" stopColor="#4859a2"/><stop offset=".91" stopColor="#415496"/>
        <stop offset="1" stopColor="#1d326d"/>
      </radialGradient>
      <linearGradient id={id+'steel'} x2=".63" y2="1">
        <stop stopColor="#b4b5b9"/><stop offset=".43" stopColor="#f6f6f5"/>
        <stop offset=".75" stopColor="#e7e7e8"/><stop offset="1" stopColor="#cacbd0"/>
      </linearGradient>
    </defs>
    <circle r="99" fill={body}/>
    <circle r="91" fill={socket}/>
    <circle r="83" fill="#767680"/>
    {Array.from({ length: 18 }, (_, i) =>
      <g key={i} transform={rotate(i*20)}>
        <path d="M-15-81 -4-85 Q0-86 4-85L15-81V-74H-15Z" fill="#c0c0c3" stroke="#9999a2" strokeWidth=".8"/>
        <path d="M-13-81 -2-84" fill="none" stroke="white" strokeOpacity=".5" strokeWidth="1.3"/>
      </g>)}
    <circle r="77.5" fill="#313643" stroke="#b2b4bd" strokeWidth="3"/>
    <g ref={rotor}>
      <circle r="70" fill={'url(#'+id+'blue)'} stroke="#7187df" strokeWidth="1.6"/>
      <circle r="67" fill="none" stroke="#b5caff" strokeWidth="1.2" strokeOpacity=".52"/>
      {Array.from({ length: 18 }, (_, i) => <g key={i} transform={rotate(i*20)}>
        {i%6===0 && <path d="M-8.8-65.5 -6.4-47" stroke="#9aaee5" strokeWidth="1.5"/>}
        <text y="-50" x="0" fontSize="18.3" textAnchor="middle" fontWeight="500" fill="#d2deff"
          stroke="#101c52" strokeWidth=".48">{i % 6 + 1}</text>
      </g>)}
      <circle r="45.4" fill="#242736" stroke="#8392c1" strokeWidth="1.8"/>
    </g>
    <g ref={screw}>
      <circle r="41.5" fill={'url(#'+id+'steel)'} stroke="#9f9fa3" strokeWidth="1.5"/>
      <path fill={'url(#'+id+'bolt)'} stroke="#454448" strokeWidth="1.3"
        d="M-5-19H5V-12Q5-5 12-5H19V5H12Q5 5 5 12V19H-5V12Q-5 5-12 5H-19V-5H-12Q-5-5-5-12Z"/>
      <path d="M0-16V16M-16 0H16" stroke="#403f43" strokeWidth="4.6"/>
    </g>
    <path d="M-7-96H7L0-82Z" fill={natural ? '#353742' : '#e2e2e6'}/>
    <path d="M-62-52A81 81 0 0 1 -16-79 M62 52A81 81 0 0 1 16 79"
      fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeOpacity=".58"/>
  </>;
}
