'use client';

import { useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import { useBluetoothCube } from '@/lib/bluetooth';
import { gradeTrace, type TurnResult } from '@/lib/replay-retrace';
import type { VerifiedRetrace } from '@cuberoot/timer-ui/reconstruct/replay-coaching';
import type { MoveClockSample } from '@cuberoot/shared/smart-cube/move-clock';
import { practiceTimes } from '@/lib/replay-guided-practice';

type Run={initial:string;start:number;valid:boolean;clocks:MoveClockSample[];moves:{m:string;faces:string}[]};

/** Mounted only while the user explicitly requests device verification. */
export default function ReplayRouteCheck({plan,onResult,onClose}:{
  plan:VerifiedRetrace;onResult:(result:TurnResult)=>void;onClose:()=>void;
}){
  const t=useT();
  const stream=useRef<Run|null>(null);
  const [running,setRunning]=useState(false);
  const [error,setError]=useState(false);
  const [mac,setMac]=useState('');
  const [request,setRequest]=useState<{device:string;finish:(value:string|null)=>void}>();
  const cube=useBluetoothCube({
    shareConnection:true,allowSimulated:false,
    onNeedMac:device=>new Promise(finish=>{setMac('');setRequest({device,finish});}),
    onConnectionEvent:()=>{if(stream.current)stream.current.valid=false;},
    onMove:(m,ts,faces,meta,clock)=>{
      const run=stream.current;
      if(!run || !run.valid)return;
      if(ts<run.start || !clock || meta?.estimatedTime || meta?.futureHistory || run.moves.length>=256){run.valid=false;return;}
      run.moves.push({m,faces});
      run.clocks.push(clock);
    },
  });
  function start(){
    if(!cube.facelets || cube.hijacked || stream.current)return;
    stream.current={initial:cube.facelets,start:performance.now(),valid:true,moves:[],clocks:[]};
    setRunning(true);
  }
  function finish(){
    const run=stream.current;
    if(!run)return;
    stream.current=null;
    const times=practiceTimes(run.clocks);
    const result=run.valid && !cube.hijacked && cube.status.connected && run.moves.at(-1)?.faces===cube.facelets ?
      gradeTrace(plan,run.initial,run.moves.map((move,i)=>({...move,ts:times[i]}))):'uncertain';
    onResult(result);
  }
  return <div className="rr-check">
    <p>{running?t('按图示方向完成这段，结束后核对。','Finish the segment in the shown grip, then check.')
      :t('从还原状态按起始打乱摆好，保持图示朝向。','From solved, apply the setup and keep the shown grip.')}</p>
    {request && <form onSubmit={e=>{e.preventDefault();request.finish(mac.trim());setRequest(undefined);}}>
      <label>{request.device} MAC <input required value={mac} onChange={e=>setMac(e.target.value)}/></label>
      <button type="submit">{t('确认','Confirm')}</button>
    </form>}
    {error && <p role="status">{t('连接未完成，可返回手动练习。','Connection failed. You can return to manual practice.')}</p>}
    <div className="rr-actions">
      {running?<button className="rr-action rr-time-primary" type="button" onClick={finish}>{t('核对本次转动','Check my turns')}</button>
        :cube.status.connected?<button className="rr-action rr-time-primary" type="button" disabled={cube.hijacked || !cube.facelets} onClick={start}>{t('开始记录','Record turns')}</button>
        :!request && <button className="rr-action rr-time-primary" type="button" onClick={()=>{setError(false);void cube.connect().catch(()=>setError(true));}}>{t('连接智能魔方','Connect cube')}</button>}
      <button className="rr-action" type="button" onClick={()=>{request?.finish(null);onClose();}}>{t('取消','Cancel')}</button>
    </div>
  </div>;
}
