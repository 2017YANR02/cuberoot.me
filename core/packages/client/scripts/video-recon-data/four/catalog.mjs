/** Generic last-layer algorithms from the shipped training sets. No reconstructions. */
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {resolveWorkspacePath} from '../../../../../scripts/resolve-workspace-path.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {advance,cube,turns,inverse,G} from './turns.mjs'
const root=path.resolve(import.meta.dirname,'../../../../..')
const allFiles={}
function source(name,sha){
 const raw=fs.readFileSync(path.join(root,name))
 const digest=createHash('sha256').update(raw).digest('hex')
 if (sha) assert.equal(sha,digest)
 allFiles[name]=digest
 return JSON.parse(raw.toString())
}
const base='packages/client/public/data/double-zbll/'
const manifest=source(base+'manifest.json')
const pll=source(base+manifest.casesFile,manifest.casesSha256).cases.filter(c=>c.subgroup.startsWith('PLL/'))
const oll=source(path.relative(root,fileURLToPath(import.meta.resolve('@cuberoot/shared/data/oll.json'))).replaceAll('\\','/'))
const parity=source(resolveWorkspacePath('@cuberoot/alg-build')+'/fixtures/4x4-pll-parity-baseline.json')
const existing=source('packages/client/lib/video-recon/multi/last-layer-catalog.generated.json')
const signature=a=>Buffer.from(a).toString('latin1')
const list=cube.turns.filter(t=>!t.rotation&&!t.setupOnly)
const direct=new Map(list.map((m,i)=>[signature(m.to),i+1]))
function parse(raw,order){
 let cleaned=raw.replace(/\(([^()]*)\)([23])/g,(_,body,count)=>(' '+body+' ').repeat(+count))
 cleaned=cleaned.replace(/[()\s\u00b7↑↓]/gu,'')
 let parts=(order===4?raw.trim().split(/\s+/):cleaned.match(/(?:[2-3]?[URFDLB]w?|[rludfbMESxyz])2?'?/g))
 if (!parts || parts.join('')!==cleaned)return
 if(order===3)parts=parts.map(m=>m.replace(/^([rludfb])/,(_,c)=>'3'+c.toUpperCase()+'w').replace(/^([RLUDFB]w)/,'3$1'))
 const unique=cube.parse(parts.join(' '))
 return unique
}
function normalized(seq){
 let map=Uint8Array.from(cube.solved.keys())
 const result=[]
 for(const word of seq){
  const m=turns.get(word)
  if(m.rotation){
   let p=map.slice()
   for (let i=0;i<96;i++)p[m.to[i]]=map[i]
   map=p
   continue
  }
  const action=map.slice()
  for(let i=0;i<96;i++)action[map[i]]=map[m.to[i]]
  const id=direct.get(signature(action)); assert(id)
  result.push(id)
 }
 return result
}
const paths=new Map(),counts={}
function record(group,name,raw,order=3){
 const seq=parse(raw,order)
 if(!seq)return
 const rev=normalized(inverse(seq.join(' ')).split(' '))
 const matchU=id=>id&&/^U2?'?$/.test(list[id-1].token)
 while(matchU(rev[0]))rev.shift()
 while(matchU(rev.at(-1)))rev.pop()
 if(rev.length<5||rev.length>30)return
 const test=advance(cube.solved,rev.map(i=>list[i-1].token).join(' '))
 // A real permutation changes only U-layer stickers after removing whole rotations.
 const check=G.some(g=>{const a=advance(test,g.token); return a.every((v,i)=>v===cube.solved[i] || (cube.slots[i].center[1]>.9&&(group!=='pll'||i>=16)))})
 if(!check)return
 const key=group+' '+rev.join(' ')
 if(paths.has(key))return
 paths.set(key,{group,name,ids:rev,word:rev.map(i=>list[i-1].token).join(' ')})
 counts[group]=(counts[group]||0)+1
}
for(const c of existing)for(const a of c.variants)record('pll',c.name,a)
for(const c of pll)for(const a of c.algs[0])record('pll',c.name,a.alg)
for(const c of parity)for(const a of c.algs)record('parity',c.name,a,4)
for(const [name,c] of Object.entries(oll))for(const a of [c.alg,c.alg2])if(a)record('oll',name,a)
const rows=[...paths.values()]
const data=rows.map(r=>r.group+' '+r.ids.length+' '+r.ids.join(' ')).join('\n')+'\n'
const output=import.meta.dirname+'/catalog.txt'
if(process.argv.includes('--write'))fs.writeFileSync(output,data)
else assert.equal(fs.readFileSync(output,'utf8'),data)
if(process.argv.includes('--audit'))fs.writeFileSync(output+'.json',JSON.stringify({allFiles,counts,rows,sha:createHash('sha256').update(data).digest('hex')},null,2))
console.log({allFiles,counts,examples:rows.filter(r=>r.group==='parity').slice(0,3)})
