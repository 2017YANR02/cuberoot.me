import {replayWithoutImages,type TimerReplay} from './timer-replay';
import type {TimerReconstructionResult} from './cube-timer';

export interface ReplayStorage {
  save(clip:TimerReplay):Promise<void>;
  load(id:string):Promise<TimerReplay|undefined>;
  remove(id:string):Promise<void>;
}
// Bound both solve count and the geometry retained for long solves. A separate
// order list keeps eviction atomic with writes without loading old frame data.
const MAX_CLIPS = 50;
const MAX_FRAMES = 18_000;
type ReplayEntry = { id: string; frames: number };
export class LocalReplayStorage implements ReplayStorage {
  private database?:Promise<IDBDatabase>;
  private open(){return this.database??=new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open('live-recognition-replays',3);
    request.onupgradeneeded=event=>{
      request.result.createObjectStore('metadata');
      if(event.oldVersion===0)request.result.createObjectStore('clips',{keyPath:'id'});
      else if(event.oldVersion===1) {
        // Migrate existing replays without losing their projected-cube geometry.
        const cursor=request.transaction!.objectStore('clips').openCursor();
        cursor.onsuccess=()=>{const row=cursor.result;if(!row)return;row.update(replayWithoutImages(row.value));row.continue();};
      }
    };
    request.onsuccess=()=>{
      const db=request.result;db.onversionchange=()=>{db.close();this.database=undefined;};resolve(db);
    };request.onerror=()=>reject(request.error);
  });}
  private async transaction<T>(mode:IDBTransactionMode,run:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
    const db=await this.open();return new Promise((resolve,reject)=>{
      const transaction=db.transaction(mode==='readonly'?'clips':['clips','metadata'],mode),request=run(transaction.objectStore('clips'));
      transaction.oncomplete=()=>resolve(request.result);
      transaction.onabort=transaction.onerror=()=>reject(transaction.error??request.error??new Error('Replay storage failed'));
    });
  }
  private update(id:string,clip?:TimerReplay){
    return this.transaction('readwrite',store=>{
      const metadata=store.transaction.objectStore('metadata');
      const order=metadata.get('order');
      const apply=(previous:ReplayEntry[])=>{
        const entries=previous.filter(entry=>entry.id!==id);
        if(clip && clip.frames.length<=MAX_FRAMES){
          entries.push({id,frames:clip.frames.length});
          store.put(replayWithoutImages(clip));
        }else store.delete(id);
        let frames=0,first=entries.length;
        while(first>0 && entries.length-first<MAX_CLIPS){
          frames+=entries[first-1].frames;
          if(frames>MAX_FRAMES)break;
          first--;
        }
        for(const entry of entries.slice(0,first))store.delete(entry.id);
        metadata.put(entries.slice(first),'order');
      };
      order.onsuccess=()=>{
        if(order.result)return apply(order.result);
        // v2 did not record insertion times or frame counts. Bound old entries
        // by count; avoid decoding every old mesh on the first new save.
        const keys=store.getAllKeys();
        keys.onsuccess=()=>apply(keys.result.map(key=>({id:String(key),frames:0})));
      };
      return order;
    });
  }
  async save(clip:TimerReplay){await this.update(clip.id,clip);}
  load(id:string):Promise<TimerReplay|undefined>{return this.transaction('readonly',store=>store.get(id));}
  async remove(id:string){await this.update(id);}
}

/** Persist geometry-only replays. Keep camera frames for the latest solve in
 * memory only, releasing them as soon as another solve starts. */
export class TimerReplayCache {
  private pending=new Map<string,{clip?:TimerReplay;finished:boolean;persist:boolean;saving?:Promise<void>;reconstruction?:TimerReconstructionResult}>();
  private selected?:string;
  private latestId?:string;
  private latest?:TimerReplay;
  private version=0;
  private removed=new Set<string>();
  constructor(private storage:ReplayStorage,private display:(clip?:TimerReplay,loading?:boolean,error?:string)=>void){}
  begin(id:string,persist=true){
    if(this.latest&&this.selected===this.latest.id)this.display(replayWithoutImages(this.latest));
    for(const entry of this.pending.values())if(entry.clip)entry.clip=replayWithoutImages(entry.clip);
    this.latestId=id;this.latest=undefined;
    this.removed.delete(id);this.pending.set(id,{finished:false,persist});
  }
  publish(clip:TimerReplay){
    const entry=this.pending.get(clip.id);if(!entry)return;
    if(clip.id===this.latestId)this.latest=clip;
    else clip=replayWithoutImages(clip);
    entry.clip=clip;if(this.selected===clip.id)this.display(clip);
    void this.archive(clip.id);
  }
  finish(id:string,reconstruction?:TimerReconstructionResult){const entry=this.pending.get(id);if(entry){entry.finished=true;entry.reconstruction=reconstruction;void this.archive(id);}}
  private async archive(id:string){
    const entry=this.pending.get(id);if(!entry?.finished||!entry.clip?.complete||entry.saving)return;
    const clip={...entry.clip,reconstruction:entry.reconstruction};
    if(id===this.latestId)this.latest=clip;
    if(this.selected===id)this.display(clip);
    if(!entry.persist){this.pending.delete(id);return;}
    entry.saving=this.storage.save(replayWithoutImages(clip));
    try{
      await entry.saving;
      if(this.pending.get(id)!==entry){if(this.removed.has(id))await this.storage.remove(id);return;}
      this.pending.delete(id);
    }catch(error){
      // Do not accumulate failed archives either. The selected replay remains
      // visible until another is selected; report that it could not be saved.
      if(this.pending.get(id)===entry)this.pending.delete(id);
      if(this.selected===id)this.display(id===this.latestId?this.latest:replayWithoutImages(clip),false,`Replay could not be saved: ${error instanceof Error?error.message:String(error)}`);
    }
  }
  async select(id?:string){
    if(id===this.selected)return;
    this.selected=id;const version=++this.version;
    const clip=id?(this.pending.get(id)?.clip??(this.latestId===id?this.latest:undefined)):undefined;
    this.display(clip,!!id&&!clip);
    if(!id||clip)return;
    try{const saved=await this.storage.load(id);if(version===this.version)this.display(this.pending.get(id)?.clip??(this.latestId===id?this.latest:undefined)??(saved?replayWithoutImages(saved):undefined));}
    catch(error){if(version===this.version)this.display(undefined,false,`Replay could not be loaded: ${error instanceof Error?error.message:String(error)}`);}
  }
  remove(id:string){if(this.latestId===id){this.latestId=undefined;this.latest=undefined;}this.removed.add(id);this.pending.delete(id);if(this.selected===id){this.selected=undefined;++this.version;this.display();}void this.storage.remove(id);}
  clear(){this.latest=undefined;this.latestId=undefined;this.pending.clear();this.selected=undefined;++this.version;this.display();}
  get pendingCount(){return this.pending.size;}
}
