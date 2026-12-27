import {faceNames,oppositeFace,type OuterFace,layerSymbols} from './site_assistant_layer_symbols.js';
// A question about an observed face doesn't change the operation history.
// Compile only closed traces from solved. Keep both signs when a quarter
// turn's direction isn't given, and report only sign-independent results.
const symbol=/^([URFDLB])(2'?|')?$/;
const angle=/^(?:转动|转|拧)([上下左右前后])(?:层|面)(?:一次)?(顺时针|逆时针)?(九十度|90度|90°|四分之一圈|半圈|半转|一百八十度|180度|180°)$/;
// These two vocabularies stay disjoint: observing a face is never a write.
const observation=/^(?:[上下左右前后]面|[上下左右前后]层|其他面|其余面|原本|那个|本身|原来|改变|变化|带动|不变|同色|颜色|保证|什么|状态|怎样|如何|等效|哪一步|两次|几次|同向|第一次|回到|初态|还原|复原|[仍还的会被都是全能吗呢这到才要做])+$/;
export async function axisTrace(rows:readonly string[]){
  if(!rows.length || !/状态|同色|会|吗|呢|什么|等效|几次|哪一|[?？]/.test(rows.at(-1)!) || rows.length>8 || !/三阶/.test(rows[0]) || !/还原|复原/.test(rows[0]))return;
  let face:OuterFace|undefined,unsigned=false;
  const steps:number[]=[];
  for(const [i,row] of rows.entries()){
    if(row.length>80)return;
    const input=row.replace(/\s/g,'').replace(/[。？！?!]+$/,'').replace(/^(?:普通)?三阶(?:魔方)?/,'')
      .replace(/顶面/g,'上面').replace(/底面/g,'下面');
    const reset=/^(?:如果)?从初态(?:改成)?/.test(input);
    const body=i===0?input.replace(/^(?:复原|还原)(?:时|后)[，,]?/,''):
      reset?input.replace(/^(?:如果)?从初态(?:改成)?/,''):input;
    if(!i && input===body)return;
    const parts=body.split(/[，,]/);
    if(parts.length>2)return;
    if(i && !reset && parts.length===1 && observation.test(body)){
      if(/几次/.test(body)){
        if(i!==rows.length-1 || !/同向/.test(body) || !/回到(?:复原|还原|初态)/.test(body))return;
      }else if(/[做转拧]|次|同向/.test(body) || !/面|层|状态|同色/.test(body))return;
      continue;
    }
    if(parts.length>1 && (!observation.test(parts[1]) || /几次|同向|做/.test(parts[1])))return;
    if(i&&!reset&&!/^(?:再|继续|接着|然后)/.test(parts[0]))return;
    if(reset){steps.length=0;face=undefined;unsigned=false;}
    const actions=parts[0].replace(/^(?:再|继续|接着|然后)/,'').replace(/(?:会到什么状态|呢|吗)$/,'').split(/再|然后|接着/);
    for(const raw of actions){
      const action=raw.replace(/^(?:只)?(?:做|执行)(?:一次)?/,'').replace(/一次$/,'');
      if(action==='相同动作' && steps.length){steps.push(steps.at(-1)!);continue;}
      const op=symbol.exec(action),named=angle.exec(action);
      if(!op&&!named)return;
      const code=op?op[1] as OuterFace:layerSymbols[named![1]];
      if(face && (code!==face || unsigned || named && !named[2]))return;
      face=code;
      if(op)steps.push(op[2]?.startsWith('2')?2:op[2]?-1:1);
      if(named){
        const half=/半|180|一百八十/.test(named[3]);
        unsigned=!half && !named[2];
        steps.push(half?2:named[2]==='逆时针'?-1:1);
      }
    }
  }
  if(!face || !steps.length || steps.length>16)return;
  const sum=steps.reduce((s,x)=>s+x,0);
  const norm=(n:number)=>(n%4+4)%4;
  const token=(n:number)=>['',face,face+'2',face+"'"][norm(n)];
  const start=(await (await import('@cuberoot/shared/recon/cube3')).getCube3()).defaultPattern();
  const net=token(sum);
  for(const sign of unsigned?[1,-1]:[1]){
    const final=start.applyAlg(steps.map(n=>token(sign*n)).join(' '));
    if(!final.isIdentical(token(sign*sum)?start.applyAlg(token(sign*sum)):start))return;
  }
  const additional=[1,2,3,4].find(n=>norm(sum+n*steps.at(-1)!)===0);
  const ask=rows.at(-1)!;
  const side=faceNames[face]+'面',opp=faceNames[oppositeFace[face]]+'面';
  const effect=!net?'六面全部回到初态。':
    side+'仍同色，'+opp+'完全不变，另外四面各有一排颜色改变，不再同色。';
  const equivalent=net?(unsigned&&norm(sum)!==2?'相对初态相差四分之一圈':('等效于 '+net)):'总转角是整圈的整数倍';
  const result=/几次/.test(ask)
    ?additional?'继续按最后一步同向转 '+additional+' 次就会首次回到初态。':undefined
    :effect;
  if(!result)return;
  return {answer:equivalent+'。'+result,context:{requests:rows,face,steps,unsigned,residue:norm(sum),additional,
    task:'程序已实算完整状态。核对输入的转动层、执行次数、初态和所问范围。未指定的方向只核对与方向无关的结论。'}};
}
