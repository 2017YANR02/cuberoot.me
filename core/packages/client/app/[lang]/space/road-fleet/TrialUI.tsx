import { memo, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  ArrowDownToLine, ArrowLeft, ArrowUpFromLine, CarFront, ChevronDown, ChevronLeft, ChevronRight,
  ChevronsUp, CloudRain, Eye, Flag, Pause, Play, RotateCcw, Sun, Volume2, VolumeX,
} from '@app-foundation/icons/lucide';
import { Tooltip } from '@/components/Tooltip';
import { useT } from '@/hooks/useT';
import { loadSound, SOUND_KEY, type SoundSettings } from '../space-travel-audio';
import { persistItem } from '@/lib/safe-storage';
import { carNames } from './Garage';
import { cabinKmh, speedDigits } from './cabin-speed';
import type { FleetModel } from './kit';
import type { TestRun } from './run';
import type { trial } from './trial';
import './trial-ui.css';

type Controller = Awaited<ReturnType<typeof trial>>;
type TrialProps = { model: FleetModel; handling: boolean; rearWeight: boolean; initialSound?: SoundSettings; onSound?: (settings: SoundSettings) => void; onBack: () => void };
const trackMetres = 12_000;

// The physics loop reuses a single mutable TestRun. Read each frame in the
// callback so a concurrent render cannot combine results from different runs.
function snapshot(run: TestRun) {
  const { speed, rpm, gear } = run.pose;
  const course = run.course;
  const length = course?.distance ?? trackMetres;
  const destination = course?.gates[course.next] ?? (course && { x: 0, z: course.box.z });
  return {
    course: course && destination && {
      limiter: course.limiter, passed: course.passed, next: course.next, count: course.gates.length, hits: course.hits,
      inside: course.inside, peakG: course.peakG, pace: course.pace,
      dx: destination.x - run.x, left: run.z - destination.z,
      heading: Math.cos(run.yaw), stop: course.stopCue(speed),
      flags: course.gates.map((gate, i) => gate.clipped ? 'hit' : gate.passed ? 'pass'
        : i < course.next ? 'miss' : course.next === i ? 'next' : 'waiting'),
    },
    length,
    speed: cabinKmh(speed), rpm: Math.round(rpm), gear, odometer: run.pose.metres,
    metres: run.finishTime !== null ? length : Math.max(0, Math.min(length, -run.z)),
    elapsed: run.finishTime ?? run.elapsed, status: run.status, autoBrake: run.autoBrake,
    target: run.targetKmh, sprint: run.sprint, split400: run.time400, split1000: run.time1000,
    finished: run.finishTime !== null, peak: run.topSpeed * 3.6, stop: run.brakeDistance, from: run.brakeSpeed * 3.6,
  };
}
type Reading = ReturnType<typeof snapshot>;

function clock(seconds: number) {
  const ticks = Math.round(seconds * 100);
  const digits = (n: number) => String(n).padStart(2, '0');
  return digits(Math.floor(ticks / 6000)) + ':' + digits(Math.floor(ticks / 100) % 60) + '.' + digits(ticks % 100);
}

// A WebGL frame is painted on the next display refresh. Publish its exact
// instrument reading synchronously, without reconciling the controls or canvas.
function telemetry() {
  let reading: Reading | null = null;
  const listeners = new Set<() => void>();
  return {
    read: () => reading,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    publish(run: TestRun) {
      // An untimed reverse stop also returns to ready. The diesel can still
      // be settling to idle, and a restart clears the trip and stopping result.
      if (reading?.status === 'ready' && run.status === 'ready' &&
          reading.odometer === run.pose.metres && reading.rpm === Math.round(run.pose.rpm) &&
          reading.autoBrake === run.autoBrake && reading.stop === run.brakeDistance &&
          reading.course?.pace === run.course?.pace && reading.course?.limiter === run.course?.limiter) return;
      reading = snapshot(run);
      listeners.forEach(fn => fn());
    },
  };
}

function Instruments({ meter, paused, engine }: { meter: ReturnType<typeof telemetry>; paused: boolean; engine: Controller }) {
  const t = useT();
  const data = useSyncExternalStore(meter.subscribe, meter.read, meter.read);
  if (!data) return null;
  const { status, speed, rpm, gear, target, elapsed, metres, autoBrake, course, length } = data;
  const split = (time: number | null) => time === null ? '—' : time.toFixed(2) + ' s';
  const brake = t('制动距离', 'Braking distance');
  const automatic = status === 'finished' && data.stop === null && autoBrake;
  const from = Math.round(data.from) + '–0 km/h';
  const message = status === 'blocked' ? t('已碰到护栏，请倒车或重新开始', 'At the barrier. Reverse or restart.')
    : status === 'finished' ? t('试车完成', 'Run complete')
    : autoBrake ? t('接近跑道尽头，自动制动中', 'End of track. Braking automatically.')
    : status === 'braking' ? t('制动中', 'Braking') : '';
  const summary = course && ((course.passed === course.count
    ? t('全部通过', 'All gates clear') : t('已停入车位', 'Parked')) + '  ' + course.passed + '/' + course.count);
  const distance = course ? Math.round(Math.abs(course.left)) + ' m' : '';
  const alignment = course && Math.abs(course.dx) >= .55
    ? (course.dx > 0 ? t('向右', 'Right') : t('向左', 'Left')) + ' ' + Math.abs(course.dx).toFixed(1) + ' m' : '';
  const prompt = !course ? message : status === 'blocked' ? message
    : data.finished ? summary + t('，按 R 再来一次', '. Press R to retry.')
    : course.heading <= 0 ? t('调头面向终点', 'Turn back towards the finish')
    : course.next < course.count ? course.left > 0
      ? t('第 {n} 门', 'Gate {n}').replace('{n}', String(course.next + 1)) + '  ' + distance + (alignment && '  ' + alignment)
      : t('保持方向', 'Hold your line')
    : course.inside ? speed ? t('刹停在白框内', 'Brake inside the box') : t('保持静止', 'Hold still')
    : course.left < -1 ? t('倒回停车框', 'Reverse into the box') + '  ' + distance
    : course.left <= course.stop && speed > 4 ? t('现在制动', 'Brake now')
    : t('停入白框', 'Park in the box') + '  ' + distance + (alignment && '  ' + alignment);
  return <>
    <div className="trial-course">
      <div>
        <span><Flag size={14} aria-hidden/>{course
          ? <>{t('绕桩', 'Slalom')} {Math.floor(metres)} / {length} m</>
          : <><small>{t('模拟试车', 'Simulation')}</small>{(Math.floor(metres / 10) / 100).toFixed(2)} / 12 km</>}</span>
        <strong>{clock(elapsed)}</strong>
      </div>
      <div className="trial-strip" role="progressbar" aria-label={t('试车进度', 'Track progress')}
        aria-valuenow={Math.floor(metres)} aria-valuemin={0} aria-valuemax={length}
        aria-valuetext={Math.floor(metres) + ' m / ' + length + ' m'}>
        <i style={{ transform: 'scaleX(' + metres / length + ')' }}/>
      </div>
    </div>
    <div className="trial-cluster">
      <div className="trial-speed">
        <strong>{speedDigits(speed)}</strong>
        <span><b aria-label={t('挡位 ', 'Gear ') + gear}>{gear}</b>km/h</span>
      </div>
      <div className="trial-strip" aria-hidden>
        <i style={{ transform: 'scaleX(' + Math.min(1, rpm / (target === 100 ? 30_000 : 1900)) + ')' }}/>
      </div>
      <div className="trial-revs">{rpm} rpm</div>
    </div>
    {course ? <dl className="trial-splits trial-handling" aria-label={t('绕桩成绩', 'Slalom results')}>
      <div><dt>
        <button type="button" className="trial-limiter" aria-pressed={course.limiter} aria-keyshortcuts="F"
          aria-label={t('绕桩限速辅助', 'Slalom speed limiter')} onMouseDown={e=>e.preventDefault()} onClick={engine.switchLimiter}>
          <kbd>F</kbd>{course.limiter ? t('限速开启', 'Limiter on') : t('限速关闭', 'Limiter off')}
        </button>
      </dt><dd>{course.limiter ? '' : t('建议 ', 'Aim for ')}{course.pace} km/h</dd></div>
      <div><dt>{t('最大侧向加速度', 'Peak lateral load')}</dt><dd>{course.peakG.toFixed(2)} g</dd></div>
      <div><dt>{t('碰倒路锥', 'Cones hit')}</dt><dd>{course.hits}</dd></div>
      <div><dt>{t('过门', 'Gates clear')}</dt><dd>{course.passed} / {course.count}</dd></div>
      <div className="trial-stages" aria-hidden>
        {course.flags.map((flag,i) => <i key={i} data-result={flag}/>)}
      </div>
    </dl> : <dl className="trial-splits" aria-label={t('模拟成绩，非厂家数据', 'Simulation results, not manufacturer figures')}>
      <div><dt>0–{target} km/h</dt><dd>{split(data.sprint)}</dd></div>
      <div><dt>400 m</dt><dd>{split(data.split400)}</dd></div>
      <div><dt>1 km</dt><dd>{split(data.split1000)}</dd></div>
      <div><dt>{t('本次最高速', 'Peak speed')}</dt><dd>{data.peak.toFixed(data.finished || status === 'stopped' || paused ? 1 : 0)} km/h</dd></div>
      <div>
        <dt>{automatic ? t('自动制动', 'Auto brake') : data.stop === null ? brake : from}</dt>
        <dd aria-label={data.stop === null ? undefined : brake + ' ' + from + ' ' + data.stop.toFixed(1) + ' m'}>
          {automatic ? t('不计成绩', 'Unscored') : data.stop === null ? '—' : data.stop.toFixed(1) + ' m'}
        </dd>
      </div>
    </dl>}
    <div className="trial-message" role="status" aria-live={course && !data.finished ? 'off' : 'polite'}>
      {!paused && prompt && <span data-site-surface="popover">{prompt}</span>}
    </div>
    {(status === 'ready' || paused) && <div className="trial-hint">
      <span>
        <span><kbd>W</kbd>{t('前进', 'Drive')}</span>
        <span><kbd>S</kbd>{t('倒车', 'Reverse')}</span>
        <span><kbd>A D</kbd>{t('转向', 'Steer')}</span>
        <span><kbd>{t('空格', 'Space')}</kbd>{t('制动', 'Brake')}</span>
        <span>{t('方向键或拖动环顾', 'Arrow keys or drag to look around')}</span>
      </span>
      <span>{t('按住油门起步，拖动画面环顾', 'Hold the accelerator to start. Drag to look around.')}</span>
    </div>}
  </>;
}

function Action({ label, shortcut, children, onClick }: {
  label: string; shortcut?: string; children: ReactNode; onClick: () => void;
}) {
  return <Tooltip content={shortcut ? label + ' (' + shortcut + ')' : label} placement="bottom">
    {tip => <button {...tip} type="button" aria-label={label} aria-keyshortcuts={shortcut}
      className="trial-action" onMouseDown={e => e.preventDefault()} onClick={onClick}>{children}</button>}
  </Tooltip>;
}

// Release a shared pedal only when its last pointer or activation key lifts.
// Physical driving keys remain independent in the engine.
function Pedal({ engine, code, label, children }: {
  engine: Controller; code: string; label: string; children: ReactNode;
}) {
  const held = useRef(new Set<number | string>());
  function press(id: number | string) {
    // A reset or loss of focus clears the engine before UI release events.
    if (!engine.holds(code)) held.current.clear();
    held.current.add(id);
    engine.key(code, true);
  }
  function release(id: number | string) {
    if (held.current.delete(id) && !held.current.size) engine.key(code, false);
  }
  function releaseKeys() {
    release('Enter');
    release('Space');
  }
  return <button className="trial-pedal" type="button" aria-label={label} data-control={code}
    onPointerDown={e => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      press(e.pointerId);
    }}
    onPointerMove={e => {
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) release(e.pointerId);
    }}
    onPointerUp={e => release(e.pointerId)} onPointerCancel={e => release(e.pointerId)}
    onLostPointerCapture={e => release(e.pointerId)}
    onKeyDown={e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.nativeEvent.isComposing) { releaseKeys(); return; }
      if (e.code !== 'Enter' && e.code !== 'Space') return;
      e.preventDefault();
      if (!e.repeat) press(e.code);
    }}
    onKeyUp={e => release(e.code)}
    onBlur={releaseKeys}
  >{children}</button>;
}

type Session = { engine: Controller; volume: number; enabled: boolean };

const Controls = memo(function Controls({ model, session, paused, setPaused, onSound }: {
  model: FleetModel; onSound?: TrialProps['onSound']; session: Session; paused: boolean; setPaused: (on: boolean) => void;
}) {
  const t = useT();
  const { engine, volume } = session;
  const [sound, setSound] = useState(session.enabled);
  const [outside, setOutside] = useState(true);
  const [raised, setRaised] = useState(true);
  const [wet, setWet] = useState(false);
  const tractor = model === 'tractor';
  function pause() {
    engine.pause(!paused);
    setPaused(!paused);
  }
  function reset() {
    engine.reset();
    setRaised(true);
    if (paused) pause();
  }
  function view() {
    engine.view(!outside);
    setOutside(!outside);
  }
  function lift() {
    engine.lift(!raised);
    setRaised(!raised);
  }
  // Bind the same commands as the buttons on each control change. The memoized
  // controls are independent of the high-frequency instrument updates.
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.isComposing ||
        (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest('input,textarea,select')))) return;
      const command = e.code === 'KeyF' ? engine.switchLimiter : e.code === 'KeyV' ? view : e.code === 'KeyH' && tractor ? lift
        : ['KeyP','KeyK','Pause'].includes(e.code) ? pause : e.code === 'KeyR' ? reset : null;
      if (!command) return;
      e.preventDefault();
      if (!e.repeat) command();
    }
    engine.onCommand(action => ({ pause, view, reset, limiter: engine.switchLimiter })[action]());
    window.addEventListener('keydown', shortcut, true);
    return () => {
      engine.onCommand();
      window.removeEventListener('keydown', shortcut, true);
    };
  });

  return <>
    <div className="trial-tools" role="group" aria-label={t('试车控制', 'Test drive controls')}>
      <Action shortcut="V" label={outside ? t('切换到驾驶室', 'Cockpit view') : t('切换到车外', 'Chase view')} onClick={view}>
        {outside ? <CarFront/> : <Eye/>}
      </Action>
      {tractor && <Action shortcut="H" label={raised ? t('降下后悬挂', 'Lower hitch') : t('升起后悬挂', 'Raise hitch')} onClick={lift}>
        {raised ? <ArrowDownToLine/> : <ArrowUpFromLine/>}
      </Action>}
      <Action label={wet ? t('切换到干燥路面', 'Switch to dry track') : t('切换到湿滑路面', 'Switch to wet track')}
        onClick={() => { engine.wet(!wet); setWet(!wet); }}>{wet ? <CloudRain/> : <Sun/>}</Action>
      <Action label={sound ? t('静音', 'Mute') : t('开启声音', 'Enable sound')}
        onClick={() => {
          const settings = {enabled: !sound, volume};
          engine.sound(settings.enabled, volume);
          setSound(settings.enabled);
          if (onSound) onSound(settings);
          else persistItem(SOUND_KEY, JSON.stringify(settings));
        }}>{sound ? <Volume2/> : <VolumeX/>}</Action>
      <Action label={t('重新开始', 'Restart')} shortcut="R" onClick={reset}><RotateCcw/></Action>
      <Action label={paused ? t('继续', 'Resume') : t('暂停', 'Pause')} shortcut="K" onClick={pause}>
        {paused ? <Play/> : <Pause/>}
      </Action>
    </div>
    {paused ? <button type="button" className="trial-resume btn-primary" onClick={pause}>
      <Play size={18}/>{t('继续试车', 'Resume drive')}
    </button> : <div className="trial-touch" role="group" aria-label={t('触控驾驶', 'Touch controls')}>
      <Pedal engine={engine} code="KeyA" label={t('左转', 'Steer left')}><ChevronLeft/></Pedal>
      <Pedal engine={engine} code="KeyD" label={t('右转', 'Steer right')}><ChevronRight/></Pedal>
      <Pedal engine={engine} code="KeyS" label={t('倒车', 'Reverse')}><ChevronDown/>R</Pedal>
      <Pedal engine={engine} code="Space" label={t('制动', 'Brake')}>{t('制动', 'Brake')}</Pedal>
      <Pedal engine={engine} code="KeyW" label={t('油门', 'Accelerator')}><ChevronsUp/>{t('油门', 'Drive')}</Pedal>
    </div>}
  </>;
});

function TrialSession({ model, rearWeight, handling, initialSound, onSound, onBack }: TrialProps) {
  // The city may have recovered a muted session without a dedicated sound key.
  // Capture it once so subsequent mute toggles never restart the drive.
  const startSound = useRef(initialSound);
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [session, setSession] = useState<Session>();
  const [meter] = useState(telemetry);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    const surface = canvas.current!;
    surface.focus({ preventScroll: true });
    function report(run: TestRun) {
      if (!signal.aborted) meter.publish(run);
    }
    import('./trial').then(({ trial }) => trial(surface, model, report, signal, rearWeight, handling)).then(engine => {
      if (signal.aborted) return;
      const { enabled, volume } = startSound.current ?? loadSound();
      engine.sound(enabled, volume);
      setSession({ engine, enabled, volume });
    }).catch(error => {
      if (signal.aborted) return;
      abort.abort();
      console.error('Test drive', error);
      setFailed(true);
    });
    return () => abort.abort();
  }, [meter, model, rearWeight, handling]);

  return <section className="fleet-trial" aria-label={handling ? t('绕桩与定点停车', 'Slalom and precision stop') : t('12 公里试车', '12 km test drive')} data-paused={paused || undefined}
    onKeyDownCapture={e => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); }}>
    <canvas ref={canvas} tabIndex={0} aria-label={carNames[model] + t(' 试车跑道', ' test track')}/>
    <div className="trial-brand">
      <Action label={t('返回装配', 'Back to assembly')} shortcut="Escape" onClick={onBack}><ArrowLeft/></Action>
      <div>
        <strong>{carNames[model]}{model==='tractor' && t(' 模拟', ' (sim)')}</strong>
        <span>{model==='tractor' ? rearWeight ? t('后配重 900 kg', 'Rear weight 900 kg') : t('无后配重', 'No rear weight') : t('模拟试车', 'Simulated run')}</span>
      </div>
    </div>
    {session ? <>
      <Instruments meter={meter} paused={paused} engine={session.engine}/>
      <Controls model={model} onSound={onSound} session={session} paused={paused} setPaused={setPaused}/>
    </> : <div className="trial-loading" role="status">{failed
      ? t('无法加载试车跑道，请返回装配后重试。', 'Track unavailable. Return to assembly and try again.')
      : t('正在准备跑道…', 'Preparing track…')}</div>}
  </section>;
}

export function TrialUI(props: TrialProps) {
  return <TrialSession key={props.model + (props.handling ? '-slalom' : '') + (props.rearWeight ? '-weighted' : '')} {...props}/>;
}
