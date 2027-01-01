'use client';

import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowUp,ArrowDown,Box,CarFront,Eye,EyeOff,Flag,Pause,Play,RotateCcw,Sun} from '@app-foundation/icons/lucide';
import {parseAsStringEnum,useQueryState} from 'nuqs';
import {GlassButton,GlassSlider} from '@cuberoot/app-ui/appearance';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import {useDialogMotion,useNativeDialogBackdrop} from '@/hooks/useModalDismiss';
import {tr} from '@/i18n/tr';
import {persistItem} from '@/lib/safe-storage';
import {basePaint,finishes,paintChoice,paintKey,recolor,type Finish} from './paint';
import {VehicleWorkshop} from '../cybercab/CybercabWorkshop';
import {carNames} from './Garage';
import {corners,initial,inspection,piece,sections,type Corner,type Piece,type InspectState} from './inspection';
import type {CarModel,FleetModel,PartId} from './kit';
import type {showroom} from './showroom';
import {TrialUI} from './TrialUI';
import './workshop.css';

type Props = {initialSound?:import('../space-travel-audio').SoundSettings; onSound?:(settings:import('../space-travel-audio').SoundSettings)=>void; model:CarModel|'motorcycle'; onClose:()=>void; standalone?:boolean};
type Studio = Awaited<ReturnType<typeof showroom>>;

export function CarWorkshop({model,...props}:Props) {
  return model==='cybercab'||model==='motorcycle'
    ?<VehicleWorkshop key={model} motorcycle={model==='motorcycle'} {...props}/>
    :<Workshop key={model} model={model} {...props}/>;
}

function Workshop({model,onClose,standalone,initialSound,onSound}:Props & {model:FleetModel}) {
  const {motionRef,close}=useDialogMotion(onClose,{surface:true});
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const list=useRef<HTMLDivElement>(null);
  const room=useRef<Studio|null>(null);
  const book=useMemo(()=>inspection(model),[model]);
  // Reload a shared test-drive link at the start line without starting a
  // second WebGL scene. Escape still backs out one level at a time.
  const [route,setRoute]=useQueryState('track',parseAsStringEnum(['straight','weighted','slalom','slalom-weighted']).withOptions({history:'replace'}));
  const trial=route!==null;
  const handling=route==='slalom'||route==='slalom-weighted';
  function setTrial(active:boolean,slalom=false) {
    const weighted=tractor&&!removed.has('ballast')&&!removed.has('hitch');
    void setRoute(!active?null:slalom?(weighted?'slalom-weighted':'slalom'):(weighted?'weighted':'straight'));
  }
  const [ready,setReady]=useState<'loading'|'ready'|'failed'>('loading');
  const [view,setView]=useState(()=>{
    const state=initial();
    // A shared unladen test must return to the same tractor on the bench.
    if (model==='tractor' && (route==='straight'||route==='slalom')) state.removed.add('ballast');
    return state;
  });
  const [finish,setFinish]=useState(()=>basePaint(model));
  useEffect(()=>setFinish(paintChoice(model)),[model]);
  function changePaint(next:Finish) {
    setFinish(next);
    recolor(model,next);
    persistItem(paintKey(model),next);
  }
  const {selected,corner,cut,unit,rate,removed,spread,open,lift,steer,running,section,lights,braking}=view;
  const titles={
    all:tr({zh:'整车',en:'Vehicle'}),shell:tr({zh:'外观',en:'Body'}),cab:model==='tractor'?tr({zh:'驾驶室',en:'Cab'}):tr({zh:'座舱',en:'Cockpit'}),
    drive:tr({zh:'动力',en:'Power'}),frame:tr({zh:'底盘',en:'Chassis'}),wheels:tr({zh:'车轮',en:'Wheels'}),
  };
  const side={fl:tr({zh:'左前',en:'Front left'}),fr:tr({zh:'右前',en:'Front right'}),
    rl:tr({zh:'左后',en:'Rear left'}),rr:tr({zh:'右后',en:'Rear right'})};
  const parts=book.list(view);
  const installed=parts.flatMap(p=>p.pieces).filter(key=>!removed.has(key));
  const focus=parts.find(p=>p.id===selected);
  const slice=cut===null?null:book.cuts[cut];
  const tractor=model==='tractor';
  const {canRun,canOpen,canSteer,canLight,canLift,canBrake,empty}=book.actions(view);
  const displayed=useMemo(()=>view.running&&!canRun?{...view,running:false}:view,[view,canRun]);
  const latest=useRef(displayed);
  useLayoutEffect(()=>{
    latest.current=displayed;
    room.current?.update(displayed);
  },[displayed,finish]);
  const back=standalone?tr({zh:'进入魔方空间',en:'Open Cube Space'}):tr({zh:'返回上海',en:'Back to Shanghai'});
  const reset=tr({zh:'还原整车',en:'Reset vehicle'});
  function change(patch:Partial<InspectState>) { setView(v=>({...v,...patch})); }
  function inspect(id:PartId,at:Corner|null=null) {
    setView(v=>v.selected===id&&at===v.corner?{...v,selected:null,corner:null}:{...v,selected:id,corner:at});
  }
  function filter(next:InspectState) {
    setView(v=>({...next,removed:v.removed,rate:v.rate,lights:v.lights,lift:v.lift}));
  }
  function refit() {
    change({removed:new Set(),selected:null,corner:null,spread:0});
  }
  function detachKeys(keys:Piece[]):Piece[] {
    return tractor&&keys.includes('hitch')?[...keys,'ballast']:keys;
  }
  function wouldEmpty(keys:Piece[]) {
    const lost=detachKeys(keys);
    return !keys.every(key=>removed.has(key))&&installed.every(key=>lost.includes(key));
  }
  function toggle(keys:Piece[]) {
    const next=new Set(removed);
    const restore=keys.every(k=>next.has(k));
    if (restore) {
      for (const key of keys) next.delete(key);
      if (tractor&&keys.includes('ballast')) next.delete('hitch');
    } else {
      for (const key of detachKeys(keys)) next.add(key);
    }
    change({removed:next,selected:null,corner:null});
  }

  useEffect(()=>{
    const modal=dialog.current!;
    modal.showModal();
    return ()=>modal.close();
  },[]);
  useEffect(()=>{
    if (trial) return;
    const abort=new AbortController();
    setReady('loading');
    import('./showroom').then(async m=>{
      if (abort.signal.aborted) return;
      const studio=await m.showroom(canvas.current!,model,inspect,abort.signal);
      if (abort.signal.aborted) return studio.dispose();
      room.current=studio;
      studio.update(latest.current);
      setReady('ready');
    }).catch(error=>{
      if (abort.signal.aborted) return;
      abort.abort();
      room.current=null;
      console.error('Workshop',error);
      setReady('failed');
    });
    return ()=>{ abort.abort(); room.current?.dispose(); room.current=null; };
  },[model,trial]);
  function revealPart(id:PartId|null) {
    const target=list.current;
    if (!target) return;
    // Compact layouts scroll the whole panel. Keep the part controls in view.
    if (target.parentElement) target.parentElement.scrollTop=0;
    if (!id) target.scrollTop=0;
    else if (target.scrollHeight>target.clientHeight)
      target.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'});
  }
  useLayoutEffect(()=>{revealPart(selected);},[section,selected,cut,trial]);

  const intro=tractor
    ?tr({zh:'6.8 升直列六缸柴油机，通过无级变速箱驱动四轮。',en:'A 6.8 L inline-six diesel drives all four wheels through a continuously variable transmission.'})
    :tr({zh:'四台电机分别驱动四个车轮。查看转子如何通过两级减速齿轮带动半轴。',en:'Four independent motors drive the wheels. Follow the rotors through two reduction stages to the half shafts.'});
  const whole=!focus&&!slice&&section==='all';
  const selectedPieces=parts.flatMap(p=>p.pieces);
  const detached=selectedPieces.filter(id=>removed.has(id));

  const dismiss = () => trial ? setTrial(false) : close();
  const backdrop = useNativeDialogBackdrop(dismiss);
  return <dialog {...backdrop} ref={dialog} role="dialog" className="cab-workshop fleet-workshop" aria-label={carNames[model]}
    onKeyDownCapture={e=>{if (e.key==='Escape'&&e.repeat) e.preventDefault();}}
    onCancel={e=>{e.preventDefault();dismiss();}}>
    <div ref={motionRef} className={trial?'fleet-track-wrap':'cab-layout'}>
      {trial?<TrialUI model={model} initialSound={initialSound} handling={handling} rearWeight={tractor&&(route==='weighted'||route==='slalom-weighted')} onSound={onSound} onBack={()=>setTrial(false)}/>:<>
        <header className="cab-header">
          <div className="cab-brand">
            <GlassButton icon={<ArrowLeft/>} size="lg" aria-label={back} title={back} onClick={close}/>
            <h1>{carNames[model]}</h1>
          </div>
          <div className="cab-choices">
            <LiquidGlassChips ariaLabel={tr({zh:'查看总成',en:'Assembly'})} items={sections} getLabel={s=>titles[s]}
              value={slice?null:section} onChange={s=>filter(initial(s))}/>
          </div>
          <div className="fleet-tools">
            <button className="space-control cab-reset" title={reset} aria-label={reset} onClick={()=>{setView(initial());revealPart(null);room.current?.reset();}}>
              <RotateCcw size={17}/><span>{reset}</span>
            </button>
            <button type="button" className="btn-secondary fleet-handling" onClick={()=>setTrial(true,true)}>
              {tr({zh:'绕桩',en:'Slalom'})}
            </button>
            <button className="btn-primary" onClick={()=>setTrial(true)}>
              <Flag size={16}/>{tr({zh:'试车',en:'Test drive'})}
            </button>
          </div>
        </header>
        <section className="cab-stage">
          <canvas ref={canvas} aria-label={tr({zh:'可拆解三维模型',en:'Interactive vehicle model'})}/>
          {ready!=='ready'&&<div className="cab-message" role="status">{ready==='loading'
            ?tr({zh:'正在装配车辆…',en:'Assembling vehicle…'}):tr({zh:'暂时无法装配，请返回后重试。',en:'Go back and try assembling again.'})}</div>}
          {empty&&ready==='ready'&&<div className="cab-message">{tr({zh:'这组零件已拆下',en:'All parts in this group are removed'})}</div>}
          {(focus||slice)&&<div className="cab-selected"><h2>{focus?tr(focus.name):slice&&tr(slice.name)} {corner?side[corner]:''}</h2></div>}
        </section>
        <div className="cab-bar">
          {focus?<button className="space-control" onClick={()=>change({selected:null,corner:null})}>
            <ArrowLeft size={16}/>{tr({zh:'返回总成',en:'Back to assembly'})}</button>
            :<div className="cab-explode">
              <button className="btn-primary" onClick={()=>change({spread:spread>.01?0:1})}>
                <Box size={17}/>{spread>.01?tr({zh:'收拢',en:'Collapse'}):tr({zh:'展开',en:'Explode'})}
              </button>
              <GlassSlider aria-label={tr({zh:'拆解程度',en:'Separation'})} min={0} max={100} step={1}
                value={Math.round(spread*100)} onValueChange={v=>change({spread:v/100})}/>
            </div>}
          {canOpen&&<button className="space-control" aria-pressed={open} onClick={()=>change({open:!open})}>
            <CarFront size={16}/>{open?tr({zh:'关闭',en:'Close'}):tractor?tr({zh:'开门与机罩',en:'Doors & hood'}):tr({zh:'开门',en:'Open doors'})}
          </button>}
          {canLight&&<button className="space-control" aria-pressed={lights} onClick={()=>change({lights:!lights})}>
            <Sun size={16}/>{tr({zh:'车灯',en:'Lamps'})}
          </button>}
          {canLift&&
            <button className="space-control" aria-pressed={lift} onClick={()=>change({lift:!lift})}>
              {lift?<ArrowDown size={16}/>:<ArrowUp size={16}/>}{lift?tr({zh:'降悬挂',en:'Lower hitch'}):tr({zh:'升悬挂',en:'Raise hitch'})}
            </button>}
          {canRun&&<button className="space-control" aria-pressed={running} onClick={()=>change({running:!running,braking:false})}>
            {running?<Pause size={16}/>:<Play size={16}/>}{running?tr({zh:'暂停',en:'Pause'}):tr({zh:'慢速运转',en:'Slow motion'})}
          </button>}
        </div>
        <aside className="cab-parts">
          <div className="cab-info">
            <h2>{slice?tr(slice.name):titles[section]} <span>{selectedPieces.length-detached.length} / {selectedPieces.length}</span></h2>
            {removed.size>0&&<div className="fleet-detached">
              <span>{tr({zh:'整车已拆下',en:'Total removed'})} {removed.size}</span>
              <button className="space-control" onClick={refit}>{tr({zh:'全部装回',en:'Refit all'})}</button>
            </div>}
            <p>{focus?tr(focus.detail):slice?tr(parts[0].detail):intro}</p>
            {(whole||(!focus&&section==='shell'))&&<div className="fleet-paints" role="group" aria-label={tr({zh:'车漆',en:'Paint'})}>
              {([basePaint(model),'red','blue','amber','pearl','graphite'] as const).map(id=>{
                const name=tr(finishes[id]);
                return <button className="fleet-paint-action" key={id} type="button" title={name} aria-label={name} aria-pressed={finish===id}
                  onClick={()=>changePaint(id)}><span style={{backgroundColor:'#'+finishes[id].color.toString(16).padStart(6,'0')}}/></button>;
              })}
              <span>{tr(finishes[finish])}</span>
            </div>}
            {tractor&&(whole||selected==='ballast'||(!focus&&slice?.ids.includes('ballast')))&&
              <button className="space-control fleet-detach" aria-pressed={!removed.has('ballast')} disabled={wouldEmpty(['ballast'])} onClick={()=>toggle(['ballast'])}>
                {removed.has('ballast')?tr({zh:'挂上 900 kg 配重试车',en:'Fit 900 kg for test drive'}):tr({zh:'卸下 900 kg 后配重',en:'Unhook 900 kg weight'})}
              </button>}
            {slice?.unit&&<div className="fleet-corners" role="group" aria-label={tr({zh:'电机位置',en:'Motor position'})}>
              {corners.map(c=><button key={c} className="space-control" aria-pressed={unit===c}
                onClick={()=>change({unit:unit===c?null:c})}>{side[c]}</button>)}
              <button className="space-control" aria-pressed={!unit} onClick={()=>change({unit:null})}>
                {tr({zh:'全部',en:'All'})}
              </button>
            </div>}
            {focus&&focus.group==='wheels'&&<div className="fleet-corners">
              {focus.pieces.map(key=>{
                const c=key.split('/')[1] as Corner;
                return <button key={key} className="space-control" aria-pressed={corner===c}
                  onClick={()=>change({corner:corner===c?null:c})}>{side[c]}{removed.has(key)&&<EyeOff size={13}/>}</button>;
              })}
            </div>}
            {focus&&corner&&<button className="space-control fleet-detach"
              disabled={wouldEmpty([piece(focus.id,corner)])}
              onClick={()=>toggle([piece(focus.id,corner)])}>
              {removed.has(piece(focus.id,corner))?tr({zh:'装回',en:'Install'}):tr({zh:'拆下',en:'Remove'})} {side[corner]}
            </button>}
            {!focus&&<div className="fleet-cuts">
              {book.cuts.map((c,i)=><button className="fleet-cut-action" key={i} aria-pressed={cut===i} onClick={()=>filter(cut===i?initial():{...initial('drive'),cut:i,unit:c.unit?'fl':null,running:c.running})}>
                {tr(c.name)}
              </button>)}
            </div>}
            {canRun&&running&&<div className="fleet-corners" role="group" aria-label={tr({zh:'演示速度',en:'Playback rate'})}>
              {([24,48,96] as const).map(speed=><button key={speed} className="space-control" aria-pressed={speed===rate}
                onClick={()=>change({rate:speed})}>1/{speed}×</button>)}
            </div>}
            {canBrake&&<button type="button" className="space-control fleet-detach" aria-pressed={braking}
              onClick={()=>change({braking:!braking,running:false})}>
              {braking?tr({zh:'松开制动',en:'Release brake'}):tr({zh:'踩下制动',en:'Apply brake'})}
            </button>}
            {canSteer&&<div className="fleet-steer">
              <button className="fleet-steer-action" title={tr({zh:'回正方向',en:'Centre steering'})} onClick={()=>change({steer:0})}>{tr({zh:'转向',en:'Steer'})}</button>
              <GlassSlider aria-label={tr({zh:'方向盘',en:'Steering wheel'})} min={-100} max={100} step={1}
                value={Math.round(-100*steer)} onValueChange={v=>change({steer:-v/100})}/>
            </div>}
          </div>
          <div className="cab-list" ref={list}>
            {parts.map((p,i)=>{
              const off=p.pieces.every(k=>removed.has(k));
              const missing=!off&&p.pieces.some(k=>removed.has(k));
              const label=(off?tr({zh:'装回',en:'Install'}):tr({zh:'拆下',en:'Remove'}))+' '+tr(p.name);
              return <div className="cab-item" key={p.id} data-removed={off||undefined}>
                <button className="space-shortcut" aria-pressed={selected===p.id} onClick={()=>inspect(p.id)}>
                  <span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{tr(p.name)}
                  {missing&&<small>{p.pieces.filter(k=>!removed.has(k)).length}/{p.pieces.length}</small>}
                </button>
                <button className="space-icon" aria-label={label} title={label}
                  disabled={wouldEmpty(p.pieces)} onClick={()=>toggle(p.pieces)}>
                  {off?<EyeOff size={17}/>:<Eye size={17}/>}
                </button>
              </div>;
            })}
          </div>
          <p className="cab-note">{tr({zh:'根据公开资料还原。内部结构与运转为原理示意。',en:'Based on public references. Internal parts and motion are illustrative.'})}</p>
        </aside>
      </>}
    </div>
  </dialog>;
}
