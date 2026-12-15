import { useId } from 'react';
import { useMediaQuery } from '@/hooks/useIsMobile';
import { getRootBeastScene } from '@/lib/deskpet-rootbeast';

const conductor = getRootBeastScene('rootbeast:hello')!;

export function CompetitionTripLoader({ label, air = false }: { label: string; air?: boolean }) {
  const id = useId();
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <div className="ct-express" data-air={air || undefined} role="status" aria-label={label}>
      <svg viewBox="0 0 400 154" fill="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={id + '-paint'} x2="0" y2="1">
            <stop stopColor="var(--ct-snow)" />
            <stop offset=".55" stopColor="var(--ct-porcelain)" />
            <stop offset="1" stopColor="var(--ct-steel)" />
          </linearGradient>
          <linearGradient id={id + '-glass'} x2=".3" y2="1">
            <stop stopColor="var(--ct-steel)" />
            <stop offset=".45" stopColor="var(--ct-navy)" />
            <stop offset="1" stopColor="var(--ct-ink)" />
          </linearGradient>
          <radialGradient id={id + '-sky'}>
            <stop stopColor="var(--signal-warning)" stopOpacity=".25" />
            <stop offset="1" stopColor="var(--signal-warning)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id + '-mist'} x2="0" y2="1">
            <stop stopColor="var(--ct-ridge)" stopOpacity=".44" />
            <stop offset="1" stopColor="var(--ct-ridge)" stopOpacity=".04" />
          </linearGradient>
          <path id={id + '-cloud'} d="M0 10a7 7 0 0 1 9-6 10 10 0 0 1 18 2 6 6 0 0 1 9 4Z" />
          <path id={id + '-star'} d="M0-6Q.8-.8 5 0Q.8.8 0 6Q-.8.8-5 0Q-.8-.8 0-6" />
          <path id={id + '-ridge'} d="M0 97Q16 98 47 74T89 68Q122 92 151 78T200 62Q231 63 257 82T317 73Q335 56 353 76T400 97V126H0Z" />
          <path id={id + '-town'} d="M0 109h20V93h6v-9h6v9h4v13h6V87h12v16h6V76l6-5 6 5v23h7V91h13v14h13V88h11v17h17v4h65V98h11V82h6V66h2v16h6v27h7V91h10v13h9v-9h14v14h23V77h11v27h9V92h7V64l10-7v47h7V87h11v14h8V84l8-6 8 6v25h35v17H0Z" />
        </defs>

        {/* Distant hills and nearer rooftops tile at the viewBox edges. */}
        <circle cx="93" cy="67" r="67" fill={'url(#' + id + '-sky)'} />
        <circle cx="93" cy="67" r="16" fill="var(--ct-sun)" />
        <g className="ct-clouds" fill="var(--ct-ridge)" opacity=".38">
          <use href={'#' + id + '-cloud'} x="39" y="39" />
          <use href={'#' + id + '-cloud'} x="273" y="29" />
          <use href={'#' + id + '-cloud'} transform="translate(325 53) scale(.6)" />
        </g>
        <g className="ct-hills" fill={'url(#' + id + '-mist)'}>
          <use href={'#' + id + '-ridge'} x="-400" />
          <use href={'#' + id + '-ridge'} />
        </g>
        <g className="ct-town" fill="var(--ct-ridge)" opacity=".24">
          <use href={'#' + id + '-town'} x="-400" />
          <use href={'#' + id + '-town'} />
        </g>
        <g fill="var(--ct-sun)">
          <g transform="translate(132 49)"><use className="ct-twinkle" href={'#' + id + '-star'} /></g>
          <g transform="translate(264 66)"><use className="ct-twinkle" href={'#' + id + '-star'} /></g>
        </g>

        {/* The route doubles as the track. Each stop lights up as it passes under the cab. */}
        {!air && <>
          <path d="M0 126H400" stroke="var(--ct-ridge)" strokeWidth="2" opacity=".5" />
          <path className="ct-sleepers" d="M0 131H400" stroke="var(--ct-ridge)" strokeWidth="2" strokeDasharray="5 7" opacity=".35" />
          <g className="ct-stops" stroke="var(--card)" strokeWidth="2">
            {[-100, 0, 100, 200, 300].map(x => <circle key={x} cx={x} cy="126" r="4.5" />)}
          </g>
        </>}
        <g className={air ? 'ct-plane' : 'ct-car'}>
          <g stroke="var(--ct-ridge)" strokeWidth="2" strokeLinecap="round">
            <path className="ct-wind" d="M292 99h39m6 0h5m-46 12h21" />
            <path className="ct-wind" d="M268 86h26m6 0h7" />
          </g>
          {!air && <path d="M145 117h117l-5 7H150Z" fill="var(--ct-ink)" />}
          <path d="M162 92Q162 83 172 83h56q10 0 10 9" fill="var(--ct-navy)" />
          {/* An external SVG can continue its own animation when the host reduces motion. */}
          {reduced
            ? <image href="/competitions/weekly-arena-rootbeast.svg?v=2" x="153" y="21" width="93" height="80" />
            : <image href={conductor.src} x="132" y="-25" width="136" height="136" />}
          <g transform="translate(193 36) rotate(-9)">
            <g className="ct-cap">
              <path d="M-16 0Q-25-10-19-13Q-6-20 13-14Q22-11 14 0Z" fill="var(--ct-navy)" stroke="var(--ct-steel)" />
              <path d="M-16-3Q-3-6 14-3V0Q-3-3-16 0Z" fill="var(--ct-sun)" />
              <path d="M-16 0Q0-3 14 0Q-4 6-22 4Q-25 3-16 0Z" fill="var(--ct-ink)" />
              <path d="M-12-10l5 1 5-1M-7-12v5" stroke="var(--ct-sun)" strokeWidth="2" strokeLinecap="round" />
            </g>
          </g>
          {air ? <>
            <path d="M232 98l37-34q3-3 8-3h10l-13 39Z" fill="var(--ct-steel)" />
            <path d="M120 107q12-18 46-18h86l24 6q10 3 0 8l-45 12h-82q-37 0-29-8Z"
              fill={'url(#' + id + '-paint)'} stroke="var(--ct-steel)" />
            <path d="M129 99q8-6 19-7h11l-6 7Z" fill={'url(#' + id + '-glass)'} />
            <path d="M122 106h126l-17 5H125Z" fill="var(--classic-signal-info)" />
            {[169,182,195,208,221,234].map(x => <rect key={x} x={x} y="95" width="7" height="7" rx="3" fill="var(--ct-navy)" />)}
            <path d="M179 105h30l41 28h-16l-49-17Z" fill="var(--ct-porcelain)" stroke="var(--ct-steel)" />
            <rect x="181" y="115" width="27" height="12" rx="6" fill="var(--ct-navy)" />
            <ellipse cx="185" cy="121" rx="4" ry="6" fill="var(--ct-steel)" />
            <path d="M277 62h9" stroke="var(--ct-sun)" strokeWidth="3" strokeLinecap="round" />
          </> : <>
            <path d="M118 109Q144 90 167 90h96q15 0 15 14v7q0 10-12 10H124q-24 0-6-12Z"
              fill={'url(#' + id + '-paint)'} stroke="var(--ct-steel)" />
            <path d="M126 105Q146 92 162 93l-6 8q-2 4-9 4Z" fill={'url(#' + id + '-glass)'} />
            <path d="M120 114h23q9 0 15-3l5-2h115v5H166l-9 3q-5 1-16 0Z" fill="var(--classic-signal-info)" />
            <path d="M160 116h116q-2 5-11 5H136Z" fill="var(--ct-navy)" />
            <rect x="168" y="95" width="94" height="11" rx="4" fill={'url(#' + id + '-glass)'} />
            <path d="M187 95v11m19-11v11m19-11v11m19-11v11" stroke="var(--ct-porcelain)" strokeWidth="3" />
            <path d="M176 96h5l-5 9h-5Zm56 0h5l-5 9h-5Z" fill="var(--ct-snow)" opacity=".25" />
            <path d="M117 111l6-2" stroke="var(--ct-sun)" strokeWidth="3" strokeLinecap="round" />
            <circle cx="271" cy="104" r="2" fill="var(--classic-dark-accent)" />
          </>}
        </g>
      </svg>
    </div>
  );
}

function SkeletonLeg({ label }: { label?: string }) {
  return <div className="ct-leg ct-skeleton-leg" aria-hidden={label ? undefined : true}>
    <i/>
    {label ? <CompetitionTripLoader label={label}/> : <><i/><i/></>}
    <i/>
  </div>;
}

export function FlightSkeleton({ label }: { label?: string }) {
  return <div className="ct-flight-slot ct-leg ct-loading-leg">
    <div className="ct-skeleton-line" aria-hidden="true"/>
    {label ? <CompetitionTripLoader air label={label}/> : <div className="ct-skeleton-block"/>}
    <div className="ct-skeleton-line" aria-hidden="true"/>
  </div>;
}

export function TripSkeleton({ label, local }: { label: string; local: boolean }) {
  if (local) return <CompetitionTripLoader label={label}/>;
  return <>
    <div className="ct-section">
      <div className="ct-skeleton-heading" aria-hidden="true"/>
      <div className="ct-legs">
        <SkeletonLeg label={label}/>
        <SkeletonLeg/>
      </div>
      <div className="ct-skeleton-transfer" aria-hidden="true"/>
    </div>
    <div className="ct-section" aria-hidden="true">
      <div className="ct-skeleton-heading"/>
      <FlightSkeleton/>
      <div className="ct-skeleton-line"/>
      <div className="ct-skeleton-transfer"/>
    </div>
    <div className="ct-basis" aria-hidden="true"><div className="ct-skeleton-line"/></div>
  </>;
}
