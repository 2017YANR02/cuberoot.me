'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Box, CarFront, Eye, EyeOff, Pause, Play, RotateCcw } from '@app-foundation/icons/lucide';
import { GlassButton, GlassSlider } from '@cuberoot/app-ui/appearance';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useDialogMotion } from '@/hooks/useModalDismiss';
import { tr } from '@/i18n/tr';
import { labels, partNote } from './catalogue';
import { initial, isMotorcyclePart, motorcycleIds, motorcycleParts, sections, type PartId, type Section } from './explorer';
import { reductionRatio } from './kit';
import type { showroom } from './showroom';
import './workshop.css';

const choices=Object.keys(sections) as Section[];

export function VehicleWorkshop({onClose,standalone=false,motorcycle=false}:{
  onClose:()=>void;standalone?:boolean;motorcycle?:boolean;
}) {
  const {motionRef,close}=useDialogMotion(onClose,{surface:true});
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const list=useRef<HTMLDivElement>(null);
  const studio=useRef<ReturnType<typeof showroom>|null>(null);
  const [ready,setReady]=useState<'loading'|'ready'|'failed'>('loading');
  const [view,setView]=useState(()=>initial());
  const {section,selected,removed,running,open,spread,wheelRpm,regenerating}=view;
  const {names,titles,details}=labels();
  const title=motorcycle?tr({zh:'摩托车',en:'Motorcycle'}):'Cybercab';
  const name=(id:PartId)=>isMotorcyclePart(id)?tr(motorcycleParts[id]):names[id];
  const parts:readonly PartId[]=motorcycle?motorcycleIds:sections[section];
  const canOpen=!motorcycle && (section==='car'||section==='cabin');
  const canRun=motorcycle ? (['motorFront','motorRear'] as const).some(id=>selected?selected===id:!removed.has(id))
    : section!=='pack' && section!=='cabin';
  const runningNow=running && canRun;
  const inspect=(id:PartId)=>setView(v=>({...v,selected:v.selected===id?null:id}));
  function remove(id:PartId) {
    const next=new Set(removed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setView({...view,selected:null,removed:next});
  }
  useEffect(()=>{
    const modal=dialog.current!;
    modal.showModal();
    let active=true;
    Promise.all([import('./showroom'),motorcycle?import('../space-bund-traveller'):null]).then(([{showroom},bike])=>{
      if (!active) return;
      studio.current=showroom(canvas.current!,inspect,bike?.motorcycleStudio);
      setReady('ready');
    }).catch(error=>{
      if (active) {
        console.error('Vehicle workshop',error);
        setReady('failed');
      }
    });
    return ()=>{
      active=false;
      studio.current?.dispose();
      studio.current=null;
      modal.close();
    };
  },[motorcycle]);
  useEffect(()=>{studio.current?.update(motorcycle?{...view,running:runningNow}:view);},[ready,view,motorcycle,runningNow]);
  useEffect(()=>{
    const scroll=list.current;
    if (!scroll) return;
    if (!selected) scroll.scrollTop=0;
    scroll.parentElement?.scrollTo(0,0);
    const row=scroll.querySelector('[aria-pressed="true"]');
    if (row && scroll.scrollHeight>scroll.clientHeight) row.scrollIntoView({block:'nearest'});
  },[section,selected]);
  const back=standalone?tr({zh:'进入魔方空间',en:'Open Cube Space'}):tr({zh:'返回上海',en:'Back to Shanghai'});
  const reset=tr({zh:'还原整车',en:'Reset car'});
  const reveal=tr({zh:'展开',en:'Explode'});
  return <dialog className="cab-workshop" ref={dialog} role="dialog" aria-label={title}
    onCancel={e=>{e.preventDefault();close();}}>
    <div className="cab-layout" ref={motionRef}>
      <header className="cab-header">
        <div className="cab-brand">
          <GlassButton icon={<ArrowLeft/>} size="lg" aria-label={back} title={back} onClick={close}/>
          <h1>{title}</h1>
        </div>
        {!motorcycle && <div className="cab-choices">
          <LiquidGlassChips ariaLabel={tr({zh:'查看总成',en:'Assembly'})} items={choices} getLabel={s=>titles[s]}
            value={section} onChange={s=>setView(initial(s))}/>
        </div>}
        <button className="space-control cab-reset" title={reset} aria-label={reset}
          onClick={()=>{setView(initial());studio.current?.reset();}}>
          <RotateCcw size={17}/><span>{reset}</span>
        </button>
      </header>
      <section className="cab-stage">
        <canvas ref={canvas} aria-label={motorcycle?tr({zh:'摩托车三维模型',en:'Motorcycle 3D model'}):tr({zh:'Cybercab 三维模型',en:'Cybercab 3D model'})}/>
        {ready!=='ready' && <div role="status" className="cab-message">{ready==='loading'
          ?tr({zh:'正在装配车辆…',en:'Assembling car…'}):tr({zh:'无法显示车辆，请返回后重试。',en:'Could not display the car. Go back and try again.'})}</div>}
        {selected && <div className="cab-selected">
          <h2>{name(selected)}</h2>
        </div>}
      </section>
      <div className="cab-bar">
        {!selected && <div className="cab-explode">
          <button className="btn-primary" onClick={()=>setView({...view,spread:spread>.01?0:1})}>
            <Box size={17}/>{spread>.01?tr({zh:'装回',en:'Assemble'}):reveal}
          </button>
          <GlassSlider aria-label={tr({zh:'拆解程度',en:'Separation'})} min={0} max={100} step={1}
            value={Math.round(spread*100)} onValueChange={v=>setView(s=>({...s,spread:v/100}))}/>
        </div>}
        {selected && <button className="space-control" onClick={()=>inspect(selected)}>
          <ArrowLeft size={16}/>{tr({zh:'返回总成',en:'Back to assembly'})}</button>}
        {canOpen && (!selected||selected==='leftDoor'||selected==='rightDoor') &&
          <button className="space-control" aria-pressed={open} onClick={()=>setView({...view,open:!open})}>
            <CarFront size={17}/>{open?tr({zh:'关门',en:'Close doors'}):tr({zh:'开门',en:'Open doors'})}
          </button>}
        {canRun && (motorcycle||!selected||['tires','covers','rims','brakes','motor','rotor','shafts','gears'].includes(selected)) &&
          <button className="space-control" aria-pressed={running} onClick={()=>setView({...view,running:!running})}>
            {running?<Pause size={16}/>:<Play size={16}/>}{running?tr({zh:'暂停',en:'Pause'}):tr({zh:'运转',en:'Run'})}
          </button>}
      </div>
      <aside className="cab-parts">
        <div className="cab-info">
          <h2>{titles[section]} <span>{parts.length-removed.size} / {parts.length}</span></h2>
          <p>{selected && !isMotorcyclePart(selected)?partNote(selected):section==='drive' && regenerating
            ?tr({zh:'前轮继续向前转，通过半轴和齿轮带动转子发电。绕组里的电流改变方向，反向扭矩减慢车辆，电能返回电池。',
              en:'The wheels keep turning forward and spin the rotor through the shafts and gears. Current reverses to oppose motion and recharge the battery.'})
            :details[section]}</p>
          {section==='drive' && <div className="cab-drive">
            <LiquidGlassChips ariaLabel={tr({zh:'能量流向',en:'Energy flow'})}
              items={[{value:'drive',label:tr({zh:'驱动',en:'Drive'})},{value:'regen',label:tr({zh:'能量回收',en:'Regenerate'})}] as const}
              value={regenerating?'regen':'drive'} onChange={v=>setView(s=>({...s,regenerating:v==='regen',running:true}))}/>
            <div className="cab-speed">
              <span>{tr({zh:'前轮',en:'Wheel'})} <strong>{wheelRpm}</strong></span>
              <span>{tr({zh:'电机',en:'Motor'})} <strong>{wheelRpm*reductionRatio}</strong> rpm</span>
            </div>
            <GlassSlider aria-label={tr({zh:'前轮转速',en:'Wheel speed'})} min={6} max={90} step={6} value={wheelRpm}
              onValueChange={rpm=>setView(s=>({...s,wheelRpm:rpm,running:true}))}/>
            <div className="cab-flow">{regenerating
              ?tr({zh:'前轮 → 电机 → 电池',en:'Wheels → Motor → Pack'})
              :tr({zh:'电池 → 电机 → 前轮',en:'Pack → Motor → Wheels'})}
              <span>{tr({zh:'1/10 倍速',en:'0.1× speed'})}</span></div>
          </div>}
        </div>
        <div className="cab-list" ref={list}>
          {parts.map((part,i)=>{
            const off=removed.has(part);
            const toggle=off?tr({zh:'装回',en:'Install'}):tr({zh:'拆下',en:'Remove'});
            const label=toggle+' '+name(part);
            return <div className="cab-item" key={part} data-removed={off&&!selected||undefined}>
              <button className="space-shortcut" aria-pressed={selected===part} onClick={()=>inspect(part)}>
                <span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{name(part)}
              </button>
              <button className="space-icon" title={label} aria-label={label}
                disabled={!off&&removed.size===parts.length-1} onClick={()=>remove(part)}>
                {off?<EyeOff size={17}/>:<Eye size={17}/>}
              </button>
            </div>;
          })}
        </div>
        {!motorcycle && <p className="cab-note">{tr({zh:'根据公开资料还原，内部构造与运转为原理示意。',en:'Reconstructed from public references. Internals and motion are illustrative.'})}</p>}
      </aside>
    </div>
  </dialog>;
}
