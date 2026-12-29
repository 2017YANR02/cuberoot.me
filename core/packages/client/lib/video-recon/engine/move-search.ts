import { createVideoWorker } from "./worker-assets";
import type { FrameResult } from "./detector";
import type { FittedPose } from "./pose-types";
import { RECONSTRUCTION_TIMEOUT_MESSAGE, RECONSTRUCTION_TIMEOUT_MS, type MoveSearchConfig, type MoveSearchResult } from "./move-search-types";
import {videoFrameIdentity} from '../pose-fitter/runtime/reconstruction-policy.mjs';
import type {SearchAction} from '../pose-fitter/runtime/incremental-search.mjs';
import {ParallelMoveSearch} from './parallel-move-search';
import {blindExecution, type BlindFrame} from './blind-execution';
const COLORS=["corner","corner-edge","corner-edge-center","white","yellow","orange","red","blue","green"];

/** Frame sequence is assigned on admission, before fitting promises finish.
 * Rust can precompute out-of-order arrivals while withholding missing depths. */
export class MoveSearch {
  readonly actions:SearchAction[]=[];
  private worker:Worker|ParallelMoveSearch;private sequence=0;private seen=new Set<number>();private lastSequence=-1;
  private lastVideoBucket=-1;
  private lastVideoFrame=-1;
  private cameraQueue = Promise.resolve();
  private pending=new Set<Promise<void>>();private closed=false;private ended=false;private endRequested=false;
  private solutionFound=false;
  private deadline:ReturnType<typeof setTimeout>|undefined;
  private terminal=false;
  private preview?: MoveSearch;
  private blindFrames?: BlindFrame[];
  private execution?: MoveSearchResult['blind_execution'];
  private observedScramble?: string;
  get solved(){return this.solutionFound;}
  constructor(private baseUrl:string,readonly config:MoveSearchConfig,onResult:(value:MoveSearchResult,ended:boolean)=>void,onError:(message:string)=>void,private video=false,
    onPreview?:(value:MoveSearchResult)=>void,blindfolded=false){
    this.onError=onError;
    // A blindfold solve includes memorization. Keep the same fit banks until we
    // know where the execution starts. Use the existing single-worker budget
    // for long executions instead of retaining two frontiers and meeting keys.
    if(blindfolded && video && config.frame_clock==='video_milliseconds'){
      this.blindFrames=[];
    }
    this.worker=!this.blindFrames&&config.bidirectional?new ParallelMoveSearch(baseUrl):createVideoWorker("move-search");
    this.worker.onmessage=({data})=>{
      if(this.closed)return;
      if(data.type==="result"){
        if(this.execution)data.result.blind_execution=this.execution;
        if(this.observedScramble)data.result.inferred_scramble=this.observedScramble;
        if(["solved","already_solved","exhausted","state_limit"].includes(data.result.status)){
          this.terminal=true;clearTimeout(this.deadline);this.deadline=undefined;
        }
        if(data.result.status==="solved"||data.result.status==="already_solved")this.solutionFound=true;
        if(this.config.diagnostics!==false)this.actions.push(...(data.actions??[]));onResult(data.result,!!data.ended);
      }
      if(data.type==="error"){this.dispose();onError(data.message);}
    };
    this.worker.onerror=()=>{this.dispose();onError("The Rust move-search worker stopped");};
    if(this.blindFrames)return;
    this.worker.postMessage({type:"init",baseUrl,config});
    if (video && config.bidirectional && onPreview) {
      // The preview consumes admitted fits without changing the two-sided search
      // or its recorded actions. Give it a smaller budget and yield between batches.
      this.preview = new MoveSearch(baseUrl, {
        ...config, bidirectional: false, diagnostics: false, state_limit: Math.min(20_000, config.state_limit),
        postprocess_identity_loops: false, postprocess_pose_cleanup: false,
      }, value => {
        onPreview(value);
        if (this.preview?.terminal) this.stopPreview();
      }, () => this.stopPreview(), true);
      this.preview.setPacing(4);
    }
  }
  private onError:(message:string)=>void;
  submit(timestamp:number,frame:FrameResult,fitting:Promise<FittedPose>){
    if(this.closed||this.ended||this.endRequested||this.solutionFound)return;
    const camera = this.config.frame_clock === 'camera_milliseconds';
    if (camera) {
      // Fit in parallel, but number live frames only after successful fitting
      // in capture order. A rejected frame is a gap in time, not in ordinals.
      const fitted = fitting.catch(() => undefined);
      const task = this.cameraQueue.then(async () => {
        const pose = await fitted;
        if (pose && !this.closed && !this.solutionFound) await this.admit(timestamp, frame, Promise.resolve(pose));
      });
      this.cameraQueue = task;
      this.track(task);
      return;
    }
    this.track(this.admit(timestamp, frame, fitting));
  }
  private async admit(timestamp: number, frame: FrameResult, fitting: Promise<FittedPose>) {
    const identity=videoFrameIdentity(timestamp,this.config),sourceFrame=identity.sourceFrame;
    const timestamped = this.config.frame_clock === 'camera_milliseconds' || this.config.frame_clock === 'video_milliseconds';
    const denseVideo = timestamped || (this.video && this.config.infer_scramble);
    if(denseVideo){
      // A VFR source can skip buckets. Keep motion timing in sourceFrame and
      // give each accepted observation a queue ordinal with no gaps.
      // Timestamped files have already been sampled by FrameSelector. Adjacent
      // decoded frames can share a nominal bucket while having distinct ticks.
      if(sourceFrame<=this.lastVideoFrame || (!timestamped && identity.sequence<=this.lastVideoBucket))return;
      this.lastVideoBucket=identity.sequence;
      this.lastVideoFrame=sourceFrame;
    }
    const sequence=this.video&&!denseVideo?identity.sequence:this.sequence++;
    if(sequence<0)return;
    if(this.seen.has(sequence))return;
    this.seen.add(sequence);this.lastSequence=Math.max(this.lastSequence,sequence);
    this.preview?.submit(timestamp, frame, fitting);
    const pose = await fitting;
    if(this.closed||this.ended||this.solutionFound)return;
    let landmarkCount=0;const colors:string[]=[];
    for(const point of frame.detections){if(point.classId<3)landmarkCount++;else colors.push(COLORS[point.classId]);}
    const packet={sequence,frame:sourceFrame,bank:pose.bank,
      ...(denseVideo?{timestamp_ms:Math.round(timestamp*1000)}:{}),
      landmark_count:landmarkCount,colors,
      flagged:pose.pose_flag_reason===undefined?undefined:pose.pose_flag_reason!==null,
      geometry_flagged:pose.pose_geometry_flag_reason===undefined?undefined:pose.pose_geometry_flag_reason!==null};
    if(this.blindFrames)this.blindFrames[sequence]=packet;
    else this.worker.postMessage({type:"frame",frame:packet});
  }
  private track(input: Promise<void>) {
    const task=input.catch(cause=>{
      if(!this.closed&&!this.solutionFound){this.dispose();this.onError(cause instanceof Error?cause.message:String(cause));}
    });
    this.pending.add(task);void task.finally(()=>{this.pending.delete(task);this.maybeEnd();}).catch(()=>{});
  }
  async end(){
    if(this.closed||this.ended)return;this.endRequested=true;
    this.stopPreview();
    this.startDeadline();
    if(!this.solutionFound)await Promise.all([...this.pending]);this.maybeEnd();
  }
  startDeadline(budgetMs = RECONSTRUCTION_TIMEOUT_MS){
    // Keep the deadline on the UI thread so a blocked worker or fitting promise
    // cannot prevent termination. Repeated closure attempts keep the same limit.
    if(this.video&&!this.closed&&!this.terminal&&this.deadline===undefined)this.deadline=setTimeout(()=>{
      this.dispose();this.onError(RECONSTRUCTION_TIMEOUT_MESSAGE);
    },Math.min(RECONSTRUCTION_TIMEOUT_MS, Math.max(1, budgetMs)));
  }
  private maybeEnd(){
    if(!this.closed&&!this.ended&&this.endRequested&&
      (this.solutionFound||!this.pending.size&&this.seen.size===this.lastSequence+1)){
      this.ended=true;
      if(this.blindFrames){
        void this.sendBlindFrames(this.blindFrames).catch(cause=>{
          if(!this.closed){this.dispose();this.onError(cause instanceof Error?cause.message:String(cause));}
        });
      }else this.worker.postMessage({type:"end"});
    }
  }
  private async sendBlindFrames(frames:BlindFrame[]){
    const execution=this.execution=blindExecution(frames);
    // With only a brief flat view after long occlusion, allow Rust to join
    // against the solved end within the same worker and memory cap.
    const config={...this.config,bidirectional:!!execution?.brief_view && !!this.config.bidirectional};
    let first=0;
    if(execution){
      first=frames.findIndex(row=>row.frame===execution.start_ms);
      config.source_origin_seconds=config.requested_start_seconds=execution.start_ms/1000;
      if(config.infer_scramble&&!config.scramble){
        // Any uncertainty in the inspection views falls back to the ordinary
        // reverse search. No setup turns can enter the execution path.
        try{
          const {observedOpening}=await import('./blind-memory');
          if(this.closed)return;
          this.observedScramble=await observedOpening(frames.slice(0,first));
        }catch{ /* Optional visual opening unavailable. */ }
        if(this.observedScramble){
          execution.inferred_from_memory=true;
          config.scramble=this.observedScramble;
          config.infer_scramble=false;
          config.skip_failed_spans=false;
        }
      }
    }
    if(this.closed)return;
    this.worker.postMessage({type:"init",baseUrl:this.baseUrl,config});
    // Only the queue ordinal changes. All user-visible frame/PTS values remain
    // absolute, so playback and manual trimming still address the original file.
    for(let i=first;i<frames.length;i++){
      this.worker.postMessage({type:"frame",frame:{...frames[i],sequence:i-first}});
    }
    this.blindFrames=undefined;
    this.worker.postMessage({type:"end"});
  }
  private stopPreview() {
    const preview = this.preview;
    this.preview = undefined;
    if (preview && !preview.closed) preview.dispose();
  }
  dispose(){clearTimeout(this.deadline);this.deadline=undefined;this.closed=true;this.blindFrames=undefined;this.stopPreview();this.worker.terminate();}
  pause(){if(!this.closed)this.worker.postMessage({type:'pause'});}
  resume(){if(!this.closed)this.worker.postMessage({type:'resume'});}
  setPacing(delayMs:number){if(!this.closed)this.worker.postMessage({type:'pace',delayMs});}
}
