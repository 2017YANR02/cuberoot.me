"""离线整理报告。只序列化展示用字段，不读取、探测或修改素材。"""

import json


def render(report: dict) -> str:
    """Return a self-contained HTML snapshot for a local file."""
    fields = [
        "title",
        "updated",
        "stage",
        "finished",
        "total",
        "eligible",
        "processed",
        "moved",
        "review",
        "eta",
        "blocked",
        "notes",
    ]
    columns = [
        "src",
        "dst",
        "competition",
        "sourceTime",
        "clockCorrectionHours",
        "candidate",
        "remark",
        "player",
        "round",
        "number",
        "time",
        "reason",
        "status",
        "bytes",
        "method",
    ]
    snapshot = {k: report.get(k) for k in fields}
    snapshot["rows"] = [
        {k: r[k] for k in columns if k in r} for r in (report.get("rows") or []) if isinstance(r, dict)
    ]
    # 文件名和复核备注不能提前结束数据块。所有显示文本都通过 textContent 写入。
    data = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":"), default=str)
    return _PAGE.replace("__SNAPSHOT__", data.replace("<", r"\u003c"))


_PAGE = r"""<!doctype html>
<html lang="zh-Hans">
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>比赛视频整理报告</title>
<style>
/* 离线快照使用 classic-appearance 与 appearance.css 的默认色。 */
:root{
  color-scheme:light dark;
  --background:#fafafa;--foreground:#171717;--accent:#c15f3c;--muted:#f5f5f5;
  --signal-success:#5aac7e;--signal-info:#4a9eff;--signal-warning:#d4a259;--destructive:#e05c5c;
  --archived:color-mix(in srgb,var(--signal-success) 44%,var(--signal-info));
  --muted-foreground:color-mix(in srgb,var(--foreground) 66%,var(--background));
  --border-default:color-mix(in srgb,var(--foreground) 14%,var(--background));
  --primary:var(--foreground);--primary-foreground:var(--background);
}
@media(prefers-color-scheme:dark){:root{--background:#000;--foreground:#ededed;--accent:#d97757;--muted:#262626}}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0 auto;padding:0 clamp(16px,4vw,72px) 56px;max-width:1500px;background:var(--background);color:var(--foreground);
  font:15px/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
button,input,select{font:inherit;color:inherit;min-width:0;max-width:100%;border:0;background:var(--muted);border-radius:999px;padding:7px 15px}
button,select,summary{cursor:pointer}
button:hover,select:hover{background:var(--border-default)}
button[aria-pressed=true]{background:var(--primary);color:var(--primary-foreground)}
a{color:inherit;text-underline-offset:3px;text-decoration-color:var(--border-default)}
a:hover,summary:hover{color:var(--accent)}
h1,h2,p{margin:0}
h1{font-size:clamp(26px,3.1vw,44px);line-height:1.25;letter-spacing:-.03em}
h2{font-size:20px}
small,.sub,footer,summary,li{font-size:13px;color:var(--muted-foreground)}
header,.line,nav,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header,footer{padding:19px 0;justify-content:space-between;border-bottom:1px solid var(--border-default)}
.brand{display:flex;align-items:center;gap:9px;letter-spacing:.04em;font-weight:650}
svg{color:var(--accent);flex:none}
main{padding:30px 0 21px}
.line{justify-content:space-between}
#stage{font-weight:600;color:color-mix(in srgb,var(--accent) 80%,var(--foreground))}
#progress{height:8px;background:var(--border-default);border-radius:9px;overflow:hidden;margin:19px 0 8px}
#fill{height:100%;background:var(--accent)}
#stats{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;margin-top:28px}
.metric{padding-left:18px;border-left:1px solid var(--border-default)}
.metric:first-child{border:0;padding-left:0}
.metric strong{display:block;font-size:clamp(24px,3.2vw,42px);letter-spacing:-.04em;line-height:1.35}
.tone{color:color-mix(in srgb,var(--tone) 62%,var(--foreground))}
section{border-top:1px solid var(--border-default);padding:22px 0}
#events{margin-top:10px;max-height:280px;overflow:auto}
.event{display:grid;width:100%;grid-template-columns:minmax(170px,1fr) 2fr 80px 100px;gap:18px;
  align-items:center;background:none;border-radius:8px;padding:8px;text-align:left;font-size:14px}
.event span:nth-last-child(-n+2){text-align:right}
.event:hover{background:var(--muted)}
.bar{display:flex;background:var(--border-default);border-radius:4px;overflow:hidden;height:12px}
.bar i{background:var(--tone)}
#legend{display:flex;gap:14px;flex-wrap:wrap;margin:12px 0}
#legend span{font-size:13px;border-bottom:3px solid var(--tone);padding-bottom:2px}
details{padding:9px 0}
summary{display:flex;align-items:center;gap:7px;font-weight:600;list-style:none;color:var(--foreground);font-size:15px}
summary::-webkit-details-marker{display:none}
details[open] svg{transform:rotate(90deg)}
ul{padding-left:22px;margin:8px 0 0}
li+li{margin-top:5px}
#reviews{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
#reviews button{font-size:13px;text-align:left;overflow-wrap:anywhere}
#list{padding-top:10px;scroll-margin-top:12px}
nav{position:sticky;top:0;padding:12px 0;background:var(--background);gap:8px;border-bottom:1px solid var(--border-default);font-size:14px}
input,select{border:1px solid var(--border-default);background:var(--background)}
input{flex:1 1 225px}
select{max-width:min(280px,100%)}
.entry{display:grid;grid-template-columns:120px minmax(0,1.05fr) minmax(0,1.85fr) minmax(0,1fr);gap:20px;padding:18px 0;
  border-bottom:1px solid var(--border-default);font-size:14px;align-items:start}
.entry small,.entry b,.entry a{display:block}
.entry small{margin-top:3px}
.entry .time{font-size:17px}
.badge{display:inline-block;padding:3px 10px;border-radius:8px;background:color-mix(in srgb,var(--tone) 12%,transparent);font-size:13px;font-weight:600}
.path{font-size:13px}
.path+div{margin-top:7px}
.path span{font-size:12px;margin-right:7px;color:var(--muted-foreground)}
.path a{display:inline}
#more{display:block;margin:24px auto 0}
#empty{text-align:center;padding:44px 12px}
footer{border-bottom:0}
@media(max-width:900px){
  .entry{grid-template-columns:100px 1fr 1fr;gap:8px 14px}
  .entry .paths{grid-row:2;grid-column:2/-1}
  .event{gap:10px;grid-template-columns:minmax(148px,1fr) 1fr 62px 90px}
}
@media(max-width:620px){
  #stats{grid-template-columns:1fr 1fr;gap:16px}
  .metric:nth-child(odd){border:none;padding-left:0}
  .event{grid-template-columns:1fr auto auto;padding-inline:0}
  .bar{grid-row:2;grid-column:1/-1;height:8px}
  .entry{grid-template-columns:85px 1fr;gap:9px}
  .entry .paths{grid-column:1/-1}
  .entry>div:last-child{grid-column:1/-1}
  nav{position:static}
  input{flex-basis:100%}
  select{max-width:100%}
}
</style>
<header>
  <div class="brand"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v10M3 12l9 5 9-5"/></svg>CubeRoot Dev</div>
  <div class="line"><small id="updated"></small><button id="reload">刷新进度</button></div>
</header>
<main>
  <div class="line"><h1></h1><span id="stage"></span></div>
  <div id="progress" role="progressbar" aria-label="整理进度"><div id="fill"></div></div>
  <div class="line sub"><span id="percent"></span><span id="eta"></span></div>
  <div id="stats"></div>
</main>
<section id="summary">
  <div class="line"><h2>按比赛查看</h2><small id="scope"></small></div>
  <div id="legend"></div>
  <div id="events"></div>
</section>
<section id="attention"></section>
<section id="list">
  <div class="line"><h2>文件明细</h2><small id="count" aria-live="polite"></small></div>
  <nav aria-label="查找文件">
    <input id="query" type="search" aria-label="查找视频" placeholder="搜索姓名、成绩、文件名或原因">
    <select id="comp" aria-label="比赛"><option value="">全部比赛</option></select>
    <select id="volume" aria-label="硬盘" hidden><option value="">全部硬盘</option></select>
    <select id="status" aria-label="状态"><option value="">全部状态</option></select>
    <button id="review">只看待复核</button>
    <button id="reset">重置</button>
  </nav>
  <div id="rows"></div>
  <p id="empty" class="sub"></p>
  <button id="more">显示更多</button>
</section>
<footer>仅供本机查看，含选手姓名和原片路径。<a href="#progress">回到进度</a></footer>
<script type="application/json" id="snapshot">__SNAPSHOT__</script>
<script>
'use strict';
const d=JSON.parse(document.getElementById('snapshot').textContent);
const $=s=>document.querySelector(s);
const text=v=>String(v??'');
const num=n=>Number.isFinite(+n)?Math.max(0,+n):0;
const fmt=n=>n.toLocaleString('zh-CN');
function size(n){
  const i=Math.min(4,Math.floor(Math.log10(Math.max(n,1))/3));
  return (n/1000**i).toFixed(i?1:0)+' '+['B','KB','MB','GB','TB'][i];
}
function add(parent,tag,label,cl){
  const el=document.createElement(tag);
  if(cl)el.className=cl;
  el.textContent=text(label);
  parent.append(el);
  return el;
}
const colors=new Map([['已移动','signal-success'],['已归档','archived'],['计划移动','signal-info'],
  ['待复核','signal-warning'],['其他','accent'],['失败','destructive'],['跳过','muted-foreground'],['冻结','muted-foreground'],['日期待核','signal-warning'],['范围外','border-default'],['未处理','border-default']]);
function tint(el,status){el.style.setProperty('--tone','var(--'+(colors.get(status)||'muted-foreground')+')');return el}
const rows=d.rows,groups=new Map(),counts=new Map(),reasons=new Map(),volumes=new Set();
function bump(map,key){map.set(key,(map.get(key)||0)+1)}
const matchText=s=>text(s).normalize('NFKC').toLowerCase();
let bytes=0;
for(const r of rows){
  r.competition=r.competition||'比赛待确认';
  r.status=r.status||'未处理';
  r.volume=text(r.src).match(/^\/Volumes\/([^/]+)\//)?.[1]||'';
  if(r.volume)volumes.add(r.volume);
  if(!groups.has(r.competition))groups.set(r.competition,{count:0,states:new Map()});
  const group=groups.get(r.competition);
  group.count++; bump(group.states,r.status);bump(counts,r.status);
  if(r.status==='待复核'&&r.reason)bump(reasons,r.reason);
  bytes+=num(r.bytes);
  r.index=matchText(Object.values(r).join(' '));
}
const total=num(d.total??rows.length),processed=num(d.processed??rows.filter(r=>r.status!=='未处理').length);
const eligible=num(d.eligible??total);
const percent=eligible?Math.min(100,processed/eligible*100):0;
document.title=$('h1').textContent=d.title||'比赛视频整理报告';
$('#updated').textContent=d.updated?'更新于 '+text(d.updated).replace(/(\d)T(\d)/,'$1 $2'):'';
$('#stage').textContent=d.stage||(d.finished?'已结束':'整理中');
$('#fill').style.width=percent+'%';
$('#progress').setAttribute('aria-valuenow',String(percent));
$('#percent').textContent=(eligible===total?'已处理 ':'本轮可处理 ')+fmt(processed)+' / '+fmt(eligible)+' 段'+(eligible?'　'+(Math.floor(percent*10)/10)+'%':'');
if(d.finished && eligible<total)$('#eta').textContent='另有 '+fmt(total-eligible)+' 段保留原位，详见说明';
if(!d.finished){
  const min=Math.floor(num(d.eta)/60);
  $('#eta').textContent=d.eta==null?'正在估算剩余时间':'预计剩余 '+(min>=60?Math.floor(min/60)+' 小时 ':'')+(min?min%60+' 分 ':'')+Math.floor(num(d.eta)%60)+' 秒';
}
$('#reload').hidden=!!d.finished;
if(d.finished && d.eligible!=null){
  for(const name of ['原片路径清单','待复核清单']){
    const csv=add($('#reload').parentNode,'a',name+' CSV');
    csv.href='./'+name+'.csv';
    csv.download=name+'.csv';
  }
}
$('#reload').onclick=()=>location.reload();
for(const [label,value,color] of [
  [eligible===total?'任务视频':'盘点视频',fmt(total)],['已移动',fmt(num(d.moved??counts.get('已移动'))),'已移动'],
  ['待复核',fmt(num(d.review??counts.get('待复核'))),'待复核'],['明细总大小',size(bytes)]
]){
  const block=add($('#stats'),'div','','metric');
  add(block,'small',label);
  const number=add(block,'strong',value);
  if(color){number.className='tone';tint(number,color)}
}
const query=$('#query'),comp=$('#comp'),statusFilter=$('#status'),volume=$('#volume');
volume.hidden=volumes.size<2;
for(const name of [...volumes].sort())volume.add(new Option(name,name));
$('#summary').hidden=!groups.size;
$('#scope').textContent='点击比赛查看明细';
const statuses=[...new Set([...colors.keys(),...counts.keys()])].filter(k=>counts.has(k));
for(const name of statuses){
  tint(add($('#legend'),'span',name+' '+fmt(counts.get(name))),name);
  statusFilter.add(new Option(name,name));
}
for(const [name,group] of [...groups].sort(([a],[b])=>a.localeCompare(b,'zh-CN'))){
  comp.add(new Option(name,name));
  const b=add($('#events'),'button','','event');
  b.title=[...group.states].map(([s,n])=>s+' '+fmt(n)).join('，');
  add(b,'span',name);
  const bar=add(b,'span','','bar');
  for(const key of statuses){
    const count=group.states.get(key);
    if(count)tint(add(bar,'i'),key).style.width=(100*count/group.count)+'%';
  }
  add(b,'span',fmt(group.count)+' 段');
  const pending=group.states.get('待复核')||0;
  tint(add(b,'span',pending?'待复核 '+fmt(pending):'查看明细',pending?'tone':'sub'),'待复核');
  b.onclick=()=>selectGroup(name,'','');
}
function detail(title,items,open=false){
  if(!items.length)return;
  const block=add($('#attention'),'details');
  block.open=open;
  const summary=add(block,'summary');
  summary.innerHTML='<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M5 2l5 5-5 5"/></svg>';
  add(summary,'span',title);
  const list=add(block,'ul');
  for(const item of items)add(list,'li',item);
}
const notes=Array.isArray(d.notes)?[...d.notes]:[];
if(counts.has('失败'))notes.push('有 '+counts.get('失败')+' 段处理失败，可在明细里按「失败」筛选并核对文件位置。');
if(counts.has('计划移动'))notes.push('「计划移动」显示预期路径。实际移动以执行记录为准。');
const uncertain=[...reasons.keys()].join('\n');
if(/人脸|陌生|照片库|面部/.test(uncertain))notes.push('人脸匹配有疑问时，先核对选手姓名，再补充正脸和侧脸照片。');
if(/大显|读数|计时器|遮挡|多人同框/.test(uncertain))notes.push('核对停表时的台号与读数。多人同框时，邻台成绩可能被误认。');
if(/赛程|时区|拍摄时间/.test(uncertain))notes.push('先用一段已知轮次的视频校准相机时区，再核对同一设备的相邻片段。');
const marked=rows.filter(r=>r.status==='已移动'&&r.remark);
if(marked.length){
  const jump=add($('#attention'),'button','查看带核对备注的 '+fmt(marked.length)+' 段');
  jump.onclick=()=>selectGroup('','已移动','有核对备注');
  for(const r of marked)r.index+=' 有核对备注';
}
const blocked=Array.isArray(d.blocked)?d.blocked:[];
detail('暂不处理的传输项（'+blocked.length+'）',blocked);
detail('注意事项与改进建议',notes,true);
if(reasons.size){
  const top=[...reasons].sort((a,b)=>b[1]-a[1]).slice(0,4);
  const items=add($('#attention'),'div','','line');
  add(items,'strong','复核原因');
  const reviewButtons=add(items,'div'); reviewButtons.id='reviews';
  for(const [reason,count] of top){
    const b=add(reviewButtons,'button',reason+'（'+count+'）');
    b.onclick=()=>selectGroup('','待复核',reason);
  }
}
$('#attention').hidden=!$('#attention').childElementCount;
function pathLine(parent,label,path,active){
  if(!path)return;
  const line=add(parent,'div','','path');
  add(line,'span',label);
  // 离线链接只接受本机绝对路径，逐段编码，拒绝 UNC、协议与控制字符。
  if(active && /^\/(?!\/)/.test(path) && !/[\\\u0000-\u001f]/.test(path)){
    const a=add(line,'a',path);
    a.href='file://'+path.split('/').map(encodeURIComponent).join('/');
    a.target='_blank';a.rel='noopener noreferrer';
  }else line.append(document.createTextNode(path));
}
function entry(r,parent){
  const row=add(parent,'article','','entry');
  const info=add(row,'div');
  tint(add(info,'span',r.status,'badge tone'),r.status);
  if(r.bytes!=null)add(info,'small',size(num(r.bytes)));
  const who=add(row,'div');
  const person=r.player||(r.candidate?'候选 '+r.candidate:'');
  add(who,'b',person||r.competition);
  if(person)add(who,'small',r.competition);
  if(r.round)add(who,'small',r.round);
  const paths=add(row,'div','','paths');
  const planned=r.status==='计划移动';
  const changed=r.dst&&r.dst!==r.src;
  const applied=changed&&!planned&&!['跳过','失败','未处理'].includes(r.status);
  pathLine(paths,applied?'原路径':'当前',r.src,!applied);
  if(changed)pathLine(paths,applied?'现路径':planned?'计划':'目标',r.dst,applied);
  const proof=add(row,'div');
  if(r.number||r.time)add(proof,'b',[r.number?'第 '+r.number+' 把':'',r.time].filter(Boolean).join('　'),'time');
  if(r.sourceTime)add(proof,'small','记录时间 '+r.sourceTime.slice(0,19).replace('T',' '));
  if(r.clockCorrectionHours)add(proof,'small','时间校正 '+(r.clockCorrectionHours>0?'+':'')+r.clockCorrectionHours+' 小时');
  if(r.method)add(proof,'small',r.method);
  if(r.reason)add(proof,'small',r.reason);
}
let filtered=[],shown=0;
function more(){
  const frag=document.createDocumentFragment();
  const end=Math.min(shown+80,filtered.length);
  while(shown<end)entry(filtered[shown++],frag);
  $('#rows').append(frag);
  $('#more').hidden=shown>=filtered.length;
}
function filter(){
  const terms=matchText(query.value).trim().split(/\s+/);
  filtered=rows.filter(r=>(!comp.value||comp.value===r.competition)
    &&(!volume.value||volume.value===r.volume)
    &&(!statusFilter.value||statusFilter.value===r.status)
    &&terms.every(t=>r.index.includes(t)));
  $('#count').textContent=fmt(filtered.length)+' / '+fmt(rows.length)+' 段';
  $('#review').setAttribute('aria-pressed',String(statusFilter.value==='待复核'));
  $('#rows').replaceChildren();
  $('#empty').textContent=rows.length?'没有符合条件的视频':'当前没有文件记录';
  $('#empty').hidden=filtered.length>0;
  shown=0;more();
}
function selectGroup(name,status,term){
  comp.value=name;statusFilter.value=status;query.value=term;volume.value='';
  filter();$('#list').scrollIntoView();
}
function update(){
  const pastHeader=$('#list').getBoundingClientRect().top<0;
  filter();if(pastHeader)$('#list').scrollIntoView();
}
query.oninput=comp.onchange=volume.onchange=statusFilter.onchange=update;
$('#review').hidden=!counts.has('待复核');
$('#review').onclick=()=>{statusFilter.value=statusFilter.value==='待复核'?'':'待复核';update()};
$('#reset').onclick=()=>selectGroup('','','');
$('#more').onclick=more;
filter();
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting&&shown<filtered.length)more();
},{rootMargin:'450px'}).observe($('#more'));
if(!d.finished&&location.protocol==='file:'){
  let interacted=false;
  for(const event of ['pointerdown','keydown','scroll'])window.addEventListener(event,()=>{interacted=true},{once:true});
  setInterval(()=>{if(!interacted&&!document.hidden&&window.scrollY===0)location.reload()},15000);
}
</script>
</html>"""
