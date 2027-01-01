/** Generate a local-only progress view. The HTML contains private file links;
 * never put these artifacts under public, in the API, or on the production site. */
import { readFileSync,writeFileSync,renameSync,readdirSync,existsSync } from 'node:fs'
import { resolve,join,dirname,sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Script } from 'node:vm'
import { approvedView, eligibleView, firstRecordingYear } from '../selection.mjs'

const dir=resolve(process.argv[2])
const local=dir.split(sep+'.local-data'+sep)[0]+'/.local-data'
if(!dir.startsWith(resolve(local,'recon-multievent')+sep)) throw new Error('Expected a local evaluation directory')
const file=n=>resolve(dir,n)
const read=(n,fallback={})=>existsSync(file(n))?JSON.parse(readFileSync(file(n),'utf8')):fallback
const files=n=>existsSync(file(n))?readdirSync(file(n)):[]
const put=(name,s)=>{
  const dest=join(dir,name)
  writeFileSync(dest+'.part',s,{mode:0o600})
  renameSync(dest+'.part',dest)
}
const url=p=>p&&existsSync(file(p))?pathToFileURL(file(p)).href:''
const rows=read('source/rows.json',[]), docs=read('library/plan.json',[])
const plans=new Map(docs.map(r=>[r.id,r]))
const picked=read('match/rows.json'), videos=read('videos/rows.json'), explanations=read('verify/notes.json')
const dataDir=join(local,'video-recon','admin-runs')
const admin=new Map(), auto=new Map()
const confirmed=read('videos/missing-links/confirmed.json')
const supplements=new Map()
for(const folder of files('videos/supplement').filter(x=>x.endsWith('-apply')).sort()){
  const base=join('videos/supplement',folder)
  for(const proposal of read(join(base,'preflight.json')).entries||[]){
    const r=read(join(base,proposal.id+'-after.json'))
    if(r.id===proposal.siteId&&r.videoUrl===proposal.proposedVideoUrl)supplements.set(proposal.id,r)
  }
}
const timeLinks=new Map()
for(const folder of files('videos/video-time').filter(x=>x.endsWith('-apply')).sort()){
  const base=join('videos/video-time',folder), proof=read(join(base,'preflight.json'))
  if(!proof || proof.mode!=='apply' || !/^https:\/\/(?:www\.youtube\.com|youtu\.be)\//.test(proof.newUrl))continue
  const orig=supplements.get(proof.id), after=read(join(base,proof.id+'-after.json'))
  if(orig?.id===proof.siteId && orig.videoUrl===proof.priorUrl && after?.id===proof.siteId && after.videoUrl===proof.newUrl)
    timeLinks.set(proof.id,proof.newUrl)
}
const recent=files('library/check-all').sort().reverse().find(key=>{
  const {summary:t}=read('library/check-all/'+key+'/audit.json')
  return t?.comparedDetails>0&&!t.apiErrors?.length&&t.comparedDetails===t.publicCount
})
const links=[['新版重跑','regression/回归.html'],['入库核对',recent&&'library/check-all/'+recent+'/摘要.md'],['待核对的人工复盘','videos/ref-audit/report.md'],
  ['直播画面与停表','videos/missing-links/report.md'],['新增视频检查','videos/missing-links/intake/report.md'],['查看本轮历史','识别记录.md']].filter(([,p])=>p&&url(p))
for(const name of files(dataDir).filter(f=>/^\d+-[a-f0-9-]+\.json$/.test(f))){
  const p=join(dataDir,name), r=read(p)
  if(r.source!=='pixels'||r.mode!=='given'||!r.reconId)continue
  const prev=admin.get(r.reconId)
  if(!prev||Number(r.solved)>Number(prev.solved)||(r.solved===prev.solved&&r.recordedAt>prev.recordedAt))admin.set(r.reconId,{...r,log:url(p)})
}
const lab='../local-review/runs'
for(const start of files(lab)){
  const d=file(join(lab,start)),runs=join(d,'results.jsonl')
  if(!existsSync(runs))continue
  for(const line of readFileSync(runs,'utf8').trim().split('\n')){
    let r
    try{r=JSON.parse(line)}catch{continue}
    if(r.mode!=='known'||!r.scramble||!r.id?.startsWith('nz-'))continue
    const id=Number(r.id.slice(3)), prev=auto.get(id)
    const solved=r.score?.state?.prediction==='solved'&&r.result?.status==='complete'
    if(prev&&(prev.solved&&!solved||prev.solved===solved&&prev.recordedAt>r.at))continue
    auto.set(id,{solved,steps:r.result?.moves?.length,frames:r.result?.frames,
      elapsedMs:r.wallMs,recordedAt:r.at,log:url(join(d,'report.md'))||url(join(d,'benchmark.log'))})
  }
}
const round=v=>({1:'首轮',2:'第二轮',3:'第三轮',f:'决赛',d:'首轮',c:'决赛'}[v]||v||'')
const localName=(f)=>f.personId==='2016WUZI04'?'吴子钰':f.person
const title=f=>[f.value,f.event.replace('x','×'),localName(f)].join(' ')
const official=f=>f.compWcaId?'https://www.worldcubeassociation.org/competitions/'+f.compWcaId+'/results/all?event='+f.event[0].repeat(3):''
const where=f=>[f.date,f.comp,round(f.round),f.groupId?f.groupId+' 组':'',f.solveNum?'第 '+f.solveNum+' 把':''].filter(Boolean).join(' ')
const checked=id=>id?'http://localhost:3000/zh/recon/'+id:''
function status(row,run){
  if(run?.solved)return run.reviewedWindows?['reviewed','复核后还原']:['pass','✓ 已还原']
  if(row.skip==='occluded')return ['skip','遮挡跳过']
  if(row.skip==='incomplete')return ['skip','画面不全']
  if(run)return ['fail','未还原']
  if(!row.video&&!row.original)return ['empty','缺视频']
  if(!row.setup)return ['wait','待核打乱']
  if(row.processing)return ['work',row.processing]
  if(row.candidate)return ['next','待识别']
  return ['wait','待看片']
}
function pack(row,run){
  const [key,text]=status(row,run)
  if(row.note)row.note=row.note.replaceAll('整局','整把')
  // Keep imported competition records, but never offer an excluded angle as a video to inspect.
  if(key==='skip' && row.skip==='occluded'){
    const {id,group,event,title,where,siteId,publication,manual,author,source,link,setup,skip}=row
    const links=[['站内复盘',checked(siteId)],['人工原文',source],['官方成绩',link]].filter(([,s])=>s&&/^https?:/.test(s))
    return {id,group,event,title,where,siteId,publication,manual,author,source,link,setup,skip,links,key,text,info:'',note:'原机位有遮挡。保留比赛和人工复盘。'}
  }
  const {original,video,siteId,source,photo,log,link,setup}=row
  const links=[['同步回放',row.preview],['原片',url(original)],['视频',video],['站内复盘',checked(siteId)],['人工原文',source],
    ['官方成绩',link],['看画面',url(photo)],['对照',url(row.otherPhoto)],['查看记录',url(log)||run?.log],['逐步核对',url(row.comparisonFile)],['原方法重跑',url(row.retested)],['新方法记录',url(row.experiment)]].filter(([,s])=>s&&/^(file|https?):/.test(s))
  const info=[run?.solved&&run.steps?run.steps+' 步':'',run?.frames?run.frames+' 帧':'',run?.elapsedMs?(run.elapsedMs/1000).toFixed(2)+' 秒':''].filter(Boolean).join('　')
  if(!row.note&&run&&!run.solved)row.note='没有找到能从打乱完整还原的步骤。尚不能确定最先出错的那一步。'
  if(!row.note&&row.skip)row.note='仅保留比赛与人工记录。'
  if(!row.note&&key==='wait'&&!setup)row.note='缺少能确认对应这把的打乱。'
  return {...row,links,info,key,text}
}
const table=[]
for(const archive of ['wu','local']){
const marks=read(archive+'/notes.json'), previews=read(archive+'/export/previews.json')
const probes=new Map([...read(archive+'/probed.json',[]),...read(archive+'/match/found-probes.json',[])].map(p=>[p.index,p]))
for(const r of [...read(archive+'/match/rows.json',[]),...read(archive+'/match/additional.json',[]),...read(archive+'/match/supplement.json',[])]){
  const id=r.index,f=r.fields,p=probes.get(r.originalIndex||id),extra=marks[id]??{},base=archive+'/run/'+id+'/'
  const crop=read(base+'crop.json'),prior=read(base+'verification.json',null)
  const alternate=read(base+'automatic.json',null)
  const automaticPreview=read(archive+'/export/automatic-previews.json')[id]
  const different=!!(prior?.reviewedWindows && prior.solved && alternate?.automatic && alternate.solved && alternate.referenceHash===prior.replayHash &&
    alternate.scramble===f.wcaScramble && alternate.frames===prior.frames && alternate.join?.differences===0 && alternate.join.exactFrames>0 &&
    alternate.replayHash && read(alternate.run+'/solved.json')?.sha256?.['replay.json']===alternate.replayHash && automaticPreview)
  const ev=different?alternate:prior
  if(archive==='local' && ev && !ev.solved){
    // Archive failure audits time only the search. Include unpacking, tracking and measurement once.
    const preparation=read(base+'prepared.json')
    const measurements=file('nxn/'+ev.version+'.jsonl')
    const search=existsSync(measurements) ? readFileSync(measurements,'utf8').trim().split('\n').filter(Boolean)
      .map(line=>JSON.parse(line)).find(item=>item.id===archive+'-'+id) : null
    if(search?.id===archive+'-'+id && preparation.frames===ev.frames && search.frames===ev.frames &&
      search.duration>0 && preparation.runtime>0) ev.elapsedMs=Math.round((preparation.runtime+search.duration)*1000)
  }
  if(different){extra.finding='';extra.retested=alternate.run+'/differences.json';extra.log=base+'automatic.json'}
  const rerun=read(base+'confirmed.json',null)
  // A replay reviewed in pieces can later be reproduced from scratch.
  // Bind the independent verification to the exact registered playback.
  if(ev?.solved&&ev.reviewedWindows&&ev.replayHash&&rerun?.replayHash===ev.replayHash&&
    rerun.steps===ev.steps&&rerun.frames===ev.frames&&rerun.join?.differences===0&&rerun.join.exactFrames>0&&
    read(rerun.run+'/solved.json')?.sha256?.['replay.json']===rerun.freshHash&&rerun.freshHash){
    ev.reviewedWindows=false
    ev.elapsedMs=rerun.elapsedMs
    extra.retested=rerun.run+'/postcheck.json'
    extra.finding=''
    ev.note='只给原片和打乱重新识别，步骤、转体和时间与复核版一致。正反两个方向有 '+rerun.join.exactFrames+' 帧整颗魔方完全一致。用时含中断和恢复。'
  }
  const source=p?.fps?undefined:read(base+'boxes.json')?.source
  const width=source?.width??p?.meta?.width
  const receipt=read(archive+'/export/readback/'+id+'.json')
  const entry={group:'原片',id:archive+'-'+id,event:f.event,title:title(f),where:where(f),preview:different?automaticPreview:ev?.solved?previews[id]:'',siteId:receipt.id||r.siteIds?.[0]||ev?.siteId,
    publication:receipt.id?'已入库':r.siteIds?.[0]||ev?.siteId?'库内已有':'已核对赛果',original:r.file||p?.file,link:official(f),
    note:r.cameraLimitation||r.note||'',skip:r.status==='skip-incomplete'?'incomplete':'',interval:r.start!=null?[r.start,r.end]:null, fps:source?.fps??p?.fps,shape:width===3840?'4K':width===1920?'1080p':width?width+' 像素宽':'',setup:f.wcaScramble?'打乱已核':'待核分组',
    processing:crop.frames?'取景待复核':existsSync(file(base+'boxes.json'))?'正在裁切':'',
    photo:crop.frames?base+'contact-00.jpg':'',log:ev?base+'verification.json':crop.frames?base+'crop.json':archive+'/match/rows.json',
    ...extra}
  if(r.status==='skip-incomplete')entry.log=archive+'/match/supplement.json'
  if(ev?.kind==='independent-pixels'&&ev.verifiedScramble&&ev.fullClip){
    if(ev.note && !entry.skip)entry.note=ev.solved?ev.note:[extra.finding,ev.note].filter(Boolean).join('')
    if(!entry.skip&&!ev.solved&&!extra.photo&&ev.forward?.firstDisagreement)entry.photo=archive+'/run/'+(ev.runFolder||id)+'/'+ev.version+'/forward-drift.jpg'
  }
  if(Number.isFinite(r.start))entry.where+='　'+r.start.toFixed(2)+'–'+r.end.toFixed(2)+' 秒'
  if(!f.wcaScramble)entry.setup=''
  const eligible=ev?.kind==='independent-pixels'&&ev.verifiedScramble&&ev.fullClip&&ev.mode==='given'&&
    ev.source==='pixels'&&ev.scramble===f.wcaScramble&&(!ev.solved||(ev.replayHash&&ev.solution&&ev.join?.differences===0))
  const obstructed=entry.skip==='occluded'||entry.foreground?.duringSolve
  if(obstructed){
    if(!eligible||!ev.solved)continue
    entry.note='有遮挡，整把已还原。'+(entry.note||'')
  }
  if(entry.siteId && table.some(item=>item.siteId===entry.siteId))continue
  table.push(pack(entry,eligible?ev:null))
}
}
for(const r of rows){
  const id=r.id,p=plans.get(id)||{},match=picked[id],f=match.fields,v=videos[id]||{},extra=explanations[id]||{}
  const receipt=read('library/readback/'+id+'.json'),siteId=receipt.id||p.siteId
  const stored=receipt.id?receipt.completionStatus:p.siteState
  const publication=receipt.id?(p.op==='create'?'已新增':p.op==='update'?'已补齐':'库内已有'):
    p.op==='review'?'原文待核':p.siteId?'库内已有':'待入库'
  const runPath='nxn/public/nz-'+id+'/',ev=read(runPath+'verification.json',null)
  const verified=ev?.kind==='independent-pixels'&&ev.verifiedScramble&&ev.fullClip&&ev.mode==='given'&&ev.source==='pixels'&&
    ev.scramble===f.wcaScramble&&ev.order===Number(f.event[0])&&(!ev.solved||(ev.replayHash&&ev.solution&&ev.join?.differences===0))
  const native=verified?{...ev,log:url(runPath+'verification.json')}:null
  const saved=admin.get(siteId)
  const preview=saved?.preview
  const replayUrl=preview?.bundle&&/^[a-f0-9]{24}$/.test(preview.bundle)&&Number.isInteger(preview.attempt)
    ?'http://localhost:3000/zh/frame-count?mode=detector&event='+f.event[0].repeat(3)+'&localReview='+preview.bundle+'&attempt='+preview.attempt+'&input=given':''
  const added=supplements.get(id),broadcast=added?.id===siteId&&(timeLinks.get(id)||confirmed[id]?.newUrl)
  const runs=[native,saved,auto.get(id)].filter(Boolean).sort((a,b)=>Number(b.solved)-Number(a.solved)||Number(b===native)-Number(a===native)||String(b.recordedAt).localeCompare(a.recordedAt))
  const note=['skip-occluded','incomplete-video','unavailable','check-continuity','check-scramble'].includes(v.decision)?v.note:''
  const item=read(runPath+'comparison.json',null)
  const compare=item&&ev&&item.version===ev.version&&item.jobSha256===ev.jobSha256 ? item : null
  const separation=compare?.text||''
  const diagnosis=extra.byAttempt?.[ev?.version]
  const detail=native&&runs[0]===native?(diagnosis?.text||[ev.note,separation].filter(Boolean).join('')):''
  const trials=['plain03','frozen02','wide01','sustained1','original1'].map(v=>'nxn/legacy/'+v+'/'+id+'.json')
  const repeatFile=trials.find(file=>read(file,null)?.pass)??trials.find(file=>read(file,null))??trials.at(-1)
  const repeat=read(repeatFile,null)
  const retested=repeat?.input?.mode==='given'&&repeat.input.order===4&&repeat.input.siteId===siteId&&
    repeat.input.scramble===f.wcaScramble&&repeat.input.reference===false&&repeat.sha256&&repeat.frames>0
  const after=read(repeatFile.slice(0,-5)+'/after.json',null)
  const scored=after?.pass&&after.fullClip&&after.hash===repeat?.sha256&&after.manualComparedAfter
  const repeatText=retested?(repeat.pass?'本轮重新识别整把，'+(scored?after.steps:repeat.steps)+' 步还原。'+
    (scored?'还原后对照人工记录，按顺序吻合 '+after.hits+'/'+after.expected+' 步。':''):
    (runs[0]?.solved?'本轮重跑未还原，保留之前通过的版本。':'本轮重跑仍未还原。')):''
  const alternative=!!(native&&!native.solved&&runs[0].solved)
  const update=repeatText+(alternative?'单独用新方法未还原。'+(diagnosis?.text||separation||ev.note):
    repeatText&&!runs[0]?.solved?detail:'')
  table.push(pack({group:'公开',preview:saved?.solved===runs[0]?.solved?replayUrl:'',
    comparisonFile:compare?runPath+'comparison.json':'',id:'nz-'+id,event:f.event,title:title(f),where:where(f),siteId,
    publication,manual:stored==='solved'?'人工解法可还原':stored==='unsolved'?'人工解法未还原':stored?'待核打乱':'',
    source:r.sourceUrl,author:r.reconstructor,link:official(f),original:v.localPath,video:broadcast||v.videoUrl||r.videoUrl||added?.videoUrl?.split(/\s+/)[0],
    fps:v.fps,setup:f.wcaScramble?'官方打乱':p.state==='solved'&&f.scramble?'原文打乱':'',candidate:v.decision==='candidate',
    skip:v.decision==='skip-occluded'?'occluded':v.decision==='incomplete-video'?'incomplete':'',photo:v.evidence?.[0],note,...extra,
    ...(broadcast&&!runs.length?{note:'已用停表或记分板核对这把，待检查整把画面。'}:{}),
    ...(detail?{note:detail,photo:diagnosis?.photo||runPath+'contact-00.jpg',otherPhoto:diagnosis?.otherPhoto||runPath+ev.version+'/forward-drift.jpg'}:{}),
    ...(update?{note:update,log:undefined,retested:retested?repeatFile:undefined,experiment:alternative?runPath+'verification.json':undefined}:{})},runs[0]))
}
// Incorporate the most recent source replays without replacing earlier passes.
// The independent scorer checks the file, full interval and displayed moves.
const expanded=read('regression/expand/verified.json')
const pending=read('regression/expand/reasons.json').byId??{}
const registered=read('match/rows.json')
for(const row of table){
  if(['pass','skip','reviewed'].includes(row.key))continue
  const run=expanded[row.id],why=pending[row.id]
  if(run){
    const dirName='regression/expand/'+run.version+'/'+row.id+'/'
    const data=registered[row.id.slice(3)]?.fields
    const gate=read(dirName+'../check.json').outcomes?.find(o=>o.id===row.id)
    if(row.group!=='公开'||!data?.wcaScramble||run.scramble!==data.wcaScramble||run.order!==Number(row.event[0])||
        !run.verifiedScramble||!run.fullClip||run.mode!=='given'||run.source!=='pixels'||
        !gate||gate.state!==(run.solved?'passed':'failed')||run.checked!==gate.state||
        (run.solved&&(!run.replayHash||!run.solution||gate.steps!==run.steps))||
        run.logPath!==dirName+'receipt.json'||!url(run.logPath))throw Error('Invalid recognition receipt '+row.id)
    const current=pack({...row,log:run.logPath,photo:url(dirName+'forward-drift.jpg')?dirName+'forward-drift.jpg':row.photo,
      otherPhoto:dirName+'contact-00.jpg',comparisonFile:'',note:run.solved?'原片识别的步骤已从比赛打乱重放，六面还原。':run.note},run)
    current.links.push(...row.links.filter(([k])=>['查看记录','逐步核对'].includes(k)).map(([k,href])=>['上次'+(k==='查看记录'?'记录':k),href]))
    if(run.solved)current.links.unshift(['复盘文件',url(dirName+'replay.json')])
    Object.assign(row,current)
  }else if(why&&['next','work','wait'].includes(row.key)){
    row.reasonGroup=why.group
    row.text=why.group
    row.key='wait'
    if(why.canTest){row.key=why.activity?'work':'next';row.text=why.activity?'已排队或识别中':'待识别'}
    row.note=[why.reason,why.note].filter(Boolean).join(' ')
  }
}
// A successful full replay may be filed under an earlier camera or experiment.
// Only count the verified result once. Keep failed attempts accessible as evidence.
function fullReplay(id,scramble,event,receipts,gateFile){
  const batch=read(receipts),gate=read(gateFile)
  const run=batch.runs?.find(r=>r.id===id)
  const result=gate.outcomes?.find(r=>r.id===id)
  if(result?.state!=='passed')return
  if(!run||run.mode!=='full'||!run.input||!run.build||run.build!==gate.build||batch.baseline!==gate.baseline)
    throw Error('Unmatched source receipt '+id)
  const path=join(dirname(receipts),run.replay),replay=read(path)
  if(!scramble||replay.scramble!==scramble||replay.event!==event||replay.status!=='matched'||
    !(replay.frames>0&&result.steps>0)||(replay.steps!=null&&replay.steps!==result.steps))
    throw Error('Unmatched full replay '+id)
  return {solved:true,frames:replay.frames,steps:result.steps,elapsedMs:run.elapsed*1000,path,gateFile}
}
function record(row,fields,run){
  if(row?.key==='pass')return
  const next=pack({...row,...fields},run)
  if(run?.solved)next.links.unshift(['复盘文件',url(run.path)],['还原核验',url(run.gateFile)])
  if(row){
    next.links.push(...row.links.filter(([k,u])=>k==='查看记录'&&u!==url(next.log)).map(([,u])=>['历史记录',u]))
    Object.assign(row,next)
  }else table.push(next)
}
const history=read('regression/status.json').report||[]
const registry=read('regression/catalog/all.json',[])
for(const item of registry){
  const {id,title,siteId,scramble,event,videoUrl,competition,attempt}=item
  const row=table.find(r=>r.id===id||(siteId&&r.siteId===siteId))
  if(row?.key==='pass'||item.mode!=='given')continue
  const pass=fullReplay(id,scramble,event,'regression/hold-candidate/receipts.json','regression/hold-candidate/gate.json')
  const previous=history.find(r=>r.id===id)
  if(!pass&&(row||previous?.full?.state!=='fail'))continue
  if(row&&row.id!==id&&registered[row.id.slice(3)]?.fields?.wcaScramble!==scramble)
    throw Error('Different scramble for the same site entry '+siteId)
  const failed=previous?.full
  const fields=row?{}:{id,title,siteId,event:item.order+'x'+item.order,group:videoUrl?'公开':'原片',
    where:[competition,round(({R1:'1',Fi:'f'})[item.round]||item.round),item.group&&item.group+' 组',attempt&&'第 '+attempt+' 把'].filter(Boolean).join(' '),
    original:item.file,video:videoUrl?.includes('youtube.com')?videoUrl+'&t='+Math.floor(item.start)+'s':videoUrl,
    link:competition?'https://www.worldcubeassociation.org/competitions/'+competition+'/results/all?event='+event:'',
    fps:item.fps,publication:siteId?'库内已有':'早期记录',setup:'打乱已核'}
  const log=pass?join(dirname(pass.path),'metrics.json'):join('regression',failed.path,'metrics.json')
  if(!url(log))throw Error('Missing run log '+id)
  record(row,{...fields,log,preview:'',comparisonFile:'',note:pass?'从原片重新识别，按比赛打乱回放后六面还原。':
    [previous.cause,previous.note,...(previous.extra||[])].filter(Boolean).join(' ')},
    pass||{solved:false,frames:failed.frames,elapsedMs:failed.elapsed*1000})
}
const selection=read('selection/review.json')
for(const item of read('regression/expand/ranges/latest-results.json').cases||[]){
  const row=table.find(r=>r.id===item.key),run=item.wide
  if(!row||!run||row.key==='pass')continue
  const setup=registered[row.id.slice(3)]?.fields?.wcaScramble
  if(!setup||setup!==run.config.scramble||setup!==item.officialScramble)throw Error('Wrong scramble '+row.id)
  const proof=folder=>fullReplay(row.id,setup,row.event[0].repeat(3),join(folder,'shown-receipt.json'),join(folder,'shown-ok.json'))
  if(run.passed){
    const pass=proof(run.folder),again=item.repeat?.passed&&proof(item.repeat.folder)
    if(!pass)throw Error('Missing verification '+row.id)
    record(row,{log:join(run.folder,'shown-receipt.json'),original:item.file,video:item.video,preview:item.preview,
      comparisonFile:'',note:'按比赛打乱回放，六面还原。'+(again?'再次从原片识别也还原，用时 '+(again.elapsedMs/1000).toFixed(2)+' 秒。':'')},pass)
    if(again)row.links.push(['复测核验',url(again.gateFile)])
  }else if(selection.singleFace?.includes(row.id)&&row.key==='fail'){
    const log=join(run.folder,'run.json')
    if(read(log).status==='failed')record(row,{log,original:item.file,video:item.video,preview:''},
      {solved:false,frames:run.frames,elapsedMs:run.seconds*1000})
  }
}
for(const id of selection.singleFace||[]){
  const row=table.find(r=>r.id===id)
  if(!row||['pass','reviewed'].includes(row.key))continue
  const previousAttempt=row.key==='fail'
  Object.assign(row,{skip:'single-face',candidate:false,previousAttempt,key:'skip',text:'仅一个面，已跳过',
    reasonGroup:'单面视角',note:selection.reason,previousNote:row.note})
}
// A historical pass remains visible even when the camera is no longer eligible.
for(const proof of selection.verifiedRuns||[]){
  const row=table.find(r=>r.id===proof.id)
  if(!row||row.key==='pass')continue
  const setup=registered[proof.id.slice(3)]?.fields?.wcaScramble
  const pass=fullReplay(proof.id,setup,row.event[0].repeat(3),proof.receipt,proof.checked)
  if(pass)record(row,{log:proof.receipt,preview:proof.preview,note:proof.note},pass)
}
for(const row of table){
  row.candidate=approvedView(selection,row.id,row.original && file(row.original))
  if(!row.candidate&&['next','work'].includes(row.key))Object.assign(row,{key:'wait',text:'未入选'})
}
// Preview-only material lives outside the result table and has no run status.
const previews=(selection.pending||[]).filter(v=>eligibleView(selection,v,v.source && file(v.source))).map(v=>{
  if(selection.approved?.includes(v.id))
    throw Error('Already tested or approved '+v.id)
  return {title:v.title,review:v.review,source:url(v.source),video:v.video,reference:v.reference,fps:v.fps,times:v.sampleSeconds,
    images:v.images.map(name=>url(join('selection',name)))}
})
table.sort((a,b)=>a.group===b.group?((b.fps||0)-(a.fps||0)):(a.group==='原片'?-1:1))
const instant=new Date()
const stamp=instant.toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})
const summary=arr=>{
  const count=(fn)=>arr.filter(fn).length
  const passed=count(r=>r.key==='pass'),failed=count(r=>r.key==='fail'),reviewed=count(r=>r.key==='reviewed')
  const tested=passed+failed+reviewed
  const excluded=count(r=>r.key==='skip'&&r.previousAttempt)
  return {total:arr.length,site:count(r=>!!r.siteId),attempted:tested+excluded,excluded,passed,reviewed,failed,tested,skipped:count(r=>r.key==='skip'),ready:count(r=>r.key==='next'),
    rate:tested?Math.round(1000*passed/tested)/10+'%':'未测'}
}
const labels=['4x4','5x5','6x6','7x7']
const pub=table.filter(r=>r.group==='公开'),localRows=table.filter(r=>r.group==='原片')
const total=summary(table)
const perOrder=labels.map(e=>({event:e,...summary(table.filter(row=>row.event===e))}))
put('进度.json',JSON.stringify({at:instant,total,perOrder,table},null,2))
const md=['# 高阶视频复盘','',stamp+' 北京时间','',
  '[打开可筛选的明细表](进度.html)　[未还原](进度.html#fail)　[已还原](进度.html#pass)　[站内管理员视图](http://localhost:3000/zh/recon/?view=list&recognition=failed)','',
  '历次去重后共尝试 '+total.attempted+' 把，自动还原 '+total.passed+' 把，未还原 '+total.failed+' 把，因单面视角停止重试 '+total.excluded+' 把。历史通过率 '+total.passed+' / '+total.tested+' = '+total.rate+'。保留历次成功，未按最新版统一重跑。','',
  links.map(([label,p])=>'['+label+']('+p+')').join('　'),'',
  '先核对比赛打乱，再让工具自动识别从起手到最后一步的所有动作。只有自动识别的步骤能还原，才打勾。人工解法只供事后核对。手动选择了重读区间的整把单列为复核后还原，计入已测，未计入自动通过。','',
  '如遇外部遮挡，只保留已经整把还原的结果。其余机位不再识别，不计失败。公开的比赛和人工复盘仍保留。','',
  '| 素材 | 总数 | 已入库 | 自动还原 | 复核后还原 | 未还原 | 跳过 | 自动通过率 |','|---|---:|---:|---:|---:|---:|---:|---:|']
for(const [key,sub] of [['本机原片',localRows],...labels.map(e=>[e+' 公开记录',pub.filter(r=>r.event===e)])]){
  const t=summary(sub)
  md.push('| '+[key,t.total,t.site,t.passed,t.reviewed,t.failed,t.skipped,t.rate].join(' | ')+' |')
}
md.push('','## 需要排查的画面','')
for(const r of table.filter(r=>r.key==='fail')){
  md.push('- '+r.title+'　'+r.info+'　'+r.text+'。'+(r.note||'')+' '+r.links.map(([l,u])=>'['+l+']('+u+')').join(' '))
}
md.push('','[导入与逐条回读记录](library/operations.jsonl)　[原片核对](wu/match/rows.json)　[画面筛选](videos/rows.json)','')
put('跟踪.md',md.join('\n'))
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>高阶复盘进度</title>
<style>
*{box-sizing:border-box}body{background:#111315;color:#f3f5f8;font:15px/1.5 -apple-system,BlinkMacSystemFont,sans-serif;margin:auto;padding:30px 4vw 80px;max-width:1600px}
h1{font-size:31px;margin:0}p{margin:7px 0;color:#b9c0c9}header,.controls,#totals,.links{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between}
#totals{margin:20px 0;gap:10px 24px;justify-content:start}#totals strong{display:block;font-size:25px;font-weight:650;font-variant-numeric:tabular-nums}
#totals button{border:0;background:transparent;border-radius:12px;padding:6px 14px;text-align:left}
#totals button[aria-pressed=true],#bySize button[aria-pressed=true]{background:#353c45}button:focus-visible,button:hover{color:#8bc7ff}
.controls,.links{justify-content:start;gap:9px}nav{background:#111315f7;padding:12px 0;position:sticky;top:0;border-bottom:1px solid #383c42}
select,input,button{border:1px solid #3e434a;background:#22262c;color:inherit;border-radius:30px;min-height:39px;padding:7px 15px;font:inherit}
input{width:min(100%,280px)}button{cursor:pointer}a{color:#8bc7ff;text-decoration:none}a:hover{text-decoration:underline}a:focus-visible{color:#fff}
article{display:grid;grid-template-columns:1.28fr .69fr .78fr 1.3fr;gap:15px;padding:20px 0;border-bottom:1px solid #30353b}
label,small{display:block;color:#b1bac5;font-size:13px;margin-top:4px;overflow-wrap:anywhere}b{font-size:17px}span{font-weight:600}
.pass{color:#60daa3}.reviewed{color:#f7c879}.fail{color:#ff9189}.skip{color:#f4c576}.work,.next{color:#8bc7ff}.wait,.empty{color:#c0c6cf}
section{color:#bec9d5;margin-top:12px}.links{margin-top:8px;font-size:14px}#list{overflow-wrap:anywhere}
summary{cursor:pointer;color:#8bc7ff}details{margin-top:8px}details img{display:block;max-width:100%;height:auto;margin:8px 0}
@media(max-width:880px){article{grid-template-columns:1.35fr 1fr}nav{position:static}#totals{gap:12px 20px}}
@media(max-width:520px){article{grid-template-columns:1fr;gap:6px}#totals strong{font-size:20px}body{padding-top:18px}}
</style>
<header><h1>高阶视频复盘</h1><a href="http://localhost:3000/zh/recon/?view=list&recognition=failed">打开站内排查页</a></header>
<p>${stamp} 北京时间　仅限本机查看</p>
<p>累计按把去重。工具从视频识别整把，按核对过的打乱回放后六面还原才打勾。保留历次成功，未按最新版统一重跑。</p>
<div id="totals"></div>
<p>历史统计共 ${total.tested} 把，自动通过率 ${total.rate}。单面跳过的 ${total.excluded} 把只计入累计尝试。待确认的新视频不计入统计。</p>
<div id="previews"></div>
<p>只选 ${firstRecordingYear} 年起拍摄的高清原片。全程无外部遮挡，绝大部分时间能同时看清三个面。当前已确认 ${table.filter(r=>r.candidate).length} 把，待确认 ${previews.length} 把。上方统计保留历次结果。</p>
<div class="links">${links.map(([label,p])=>'<a href="'+url(p)+'">'+label+'</a>').join('')}</div>
<div class="controls" id="bySize" style="margin-top:16px" aria-label="各项目已还原数和已测数"></div>
<nav><div class="controls">
<select aria-label="来源" id="origin"><option value="">全部来源</option><option value="原片">本机原片</option><option value="公开">公开记录</option></select>
<select aria-label="项目" id="size"><option value="">全部项目</option>${labels.map(e=>'<option>'+e+'</option>').join('')}</select>
<select aria-label="自动识别" id="status"><option value="">全部识别状态</option><option value="attempted">累计尝试</option><option value="pass">✓ 已还原</option><option value="reviewed">复核后还原</option><option value="fail">未还原</option><option value="excluded">单面跳过</option><option value="next">待识别</option><option value="work">取景与识别中</option><option value="wait">待核对</option><option value="skip">已跳过</option><option value="empty">缺视频</option></select>
<select aria-label="入库" id="library"><option value="">全部入库状态</option><option value="1">已入库</option><option value="0">未入库</option></select>
<select aria-label="筛选原因" id="reason"><option value="">全部原因</option></select>
<input id="search" type="search" placeholder="选手、成绩或比赛" aria-label="搜索"><button id="clear">重置</button></div>
<section id="desc"></section></nav><div id="list"></div>
<script>
for(const s of ${JSON.stringify(perOrder)}){
 const b=document.createElement('button')
 b.textContent=s.event.replace('x','×')+'　'+s.passed+' / '+s.tested+' 自动还原'
 b.dataset.size=s.event
 b.onclick=()=>{get('size').value=get('size').value===s.event?'':s.event;render()}
 document.getElementById('bySize').append(b)
}
const rows=${JSON.stringify(table).replaceAll('<','\\u003c')},summary=${summary.toString()};
const get=id=>document.getElementById(id),filters=['origin','size','status','library','search','reason'];
for(const v of ${JSON.stringify(previews).replaceAll('<','\\u003c')}){
 const d=el('details')
 d.append(el('summary','待确认　'+v.title+'　'+v.fps+' 帧/秒　查看画面'),el('p',v.review))
 if(v.images[0]){
  const img=el('img');img.src=v.images[0];img.alt='起手、中段和收尾'
  d.append(img,el('small','从左到右为原片第 '+v.times.join('、')+' 秒'))
 }
 const links=el('div','','links')
 for(const [name,href] of [['原片',v.source],['在线视频',v.video],['人工复盘',v.reference],['整把画面',v.images[1]],['停表画面',v.images[2]]]){
  if(href&&/^(file|https?):/.test(href)){const a=el('a',name);a.href=href;a.target='_blank';a.rel='noopener';links.append(a)}
 }
 d.append(links);get('previews').append(d)
}
const all=summary(rows)
for(const [name,value,filter,cls] of [['累计尝试',all.attempted,'attempted'],['整把已还原',all.passed,'pass','pass'],
 ['未还原',all.failed,'fail','fail'],['单面跳过',all.excluded,'excluded','skip'],['复核后还原',all.reviewed,'reviewed','reviewed']]){
 if(!value)continue
 const b=el('button');b.dataset.filter=filter
 b.append(el('strong',value+' 把',cls),el('small',name))
 b.onclick=()=>{get('status').value=filter;render()}
 get('totals').append(b)
}
for(const name of new Set(rows.map(r=>r.reasonGroup).filter(Boolean))){
  get('reason').add(new Option(name+' '+rows.filter(r=>r.reasonGroup===name).length,name))
}
function el(tag,text,cls){const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x}
function render(){
 const [group,event,key,has,word,reason]=filters.map(f=>get(f).value.trim().toLowerCase())
 for(const b of get('totals').children)b.setAttribute('aria-pressed',String(b.dataset.filter===key))
 for(const b of get('bySize').children)b.setAttribute('aria-pressed',String(b.dataset.size===event))
 const matches=r=>key==='attempted'?['pass','fail','reviewed'].includes(r.key)||r.previousAttempt:
   key==='excluded'?r.key==='skip'&&r.previousAttempt:!key||r.key===key
 const filtered=rows.filter(r=>(!group||r.group===group)&&(!event||r.event===event)&&matches(r)&&
 (!reason||r.reasonGroup===reason)&&(!has||String(+!!r.siteId)===has)&&[r.title,r.where,r.id,r.author,r.siteId,r.note].join(' ').toLowerCase().includes(word))
 get('desc').textContent='当前显示 '+filtered.length+' 条　'+(key?'':'含未测试记录　')+'优先列出本机原片，同类按帧率排序'
 const list=get('list');list.replaceChildren()
 for(const r of filtered){
  const art=el('article'),a=el('div'),b=el('div'),c=el('div'),d=el('div')
  a.append(el('b',r.title),el('small',r.where),el('small',[r.group,r.shape,r.fps?Number(r.fps.toFixed(2))+' 帧/秒':''].filter(Boolean).join('　')))
  b.append(el('span',r.publication),el('small',r.manual||r.setup||'待核打乱'),el('small',r.author||''))
  c.append(el('span',r.text,r.key),el('small',r.info||(r.manual?r.setup:"")||''))
  d.append(el('div',r.note||''));const links=el('div','','links')
  if(r.previousNote){const more=el('details');more.append(el('summary','历史诊断'),el('p',r.previousNote));d.append(more)}
  for(const [label,url] of r.links){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noreferrer noopener';links.append(a)}
  d.append(links);art.append(a,b,c,d);list.append(art)
 }
 if(!filtered.length)list.append(el('p','没有符合条件的记录。'))
}
for(const name of filters)get(name).oninput=render
function fromLink(){get('status').value=location.hash.slice(1);render()}
get('clear').onclick=()=>{filters.forEach(f=>get(f).value='');render()}
window.addEventListener('hashchange',fromLink);fromLink()
</script></html>`
// Parse the generated filter code before replacing the last working report.
new Script(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>')))
put('进度.html',html)
console.log(JSON.stringify({public:summary(pub),local:summary(localRows)}))

