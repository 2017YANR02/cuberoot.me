import {userClauses} from './site_assistant_semantic_thread.js';

// Resolve references in the same order for text, constraints and operands.
// A pure navigation turn is not an edit. Its own response must not become
// the previous version on the next undo.
export const undoRequest=/^(?:请)?(?:撤销|撤回|取消)(?:上(?:一)?(?:步|次|轮)|刚才)(?:的)?(?:修改|操作|改动)?[。！!]*$/;
const restore=/^(?:请)?(?:恢复|还原|回到|换回|切回|只保留)(?:到)?(?:最初|原稿|第一版|原始|第一种)/;
const navigation=/^(?:请)?(?:恢复|回到|还原|换回|切回)(?:到)?(?:最初的?版本|第一版|原稿|上上版)(?:,?原样(?:给我|返回|输出|发来)?)?[。!！]*$/;

export function activeBranch<T>(history:readonly T[],request:(item:T)=>string){
  const active:T[]=[];
  for(const item of history){
    const q=request(item).trim().normalize('NFKC');
    if(active.length){
      if(undoRequest.test(q) || (navigation.test(q) && q.includes('上上版'))){
        if(active.length>1)active.pop();
        continue;
      }
      if(restore.test(q) && !fieldRollback(q) && !['check','suppose'].includes(userClauses(q)[0]?.role)){
        active.splice(1);
        if(navigation.test(q))continue;
      }
    }
    active.push(item);
  }
  return active;
}

// "First" may address the original query under new assumptions. A
// comparison needs both ends of the branch; only a restore prunes edits.
export function comparesVersions(q:string){
  return /(?:比|相较|相对|差|变化|相比|几倍|多少倍|百分之几|新增|减少|增减|仍用|保留|沿用|再回答|重新回答|同时|分别)/.test(q) &&
    !/^(?:请)?(?:恢复|还原|回到|换回|切回)/.test(q);
}

export function isNavigation(q:string){
  return navigation.test(q) || undoRequest.test(q);
}

// A field rollback reads an old value but commits it on the current branch.
// Version comparisons and explicit full restores keep their original semantics.
export function restoredField(clause:string){
  const text=clause.trim().replace(/^(?:(?:现在|这次|然后|接下来|另外|请|只|再|把|将|其中|仅)\s*)+/,'');
  const match=/^([一-龥A-Za-z]{1,10}?)\s*(?:改回|恢复到?|还原到?|回到|换回|调回|用回|沿用)\s*(最初|起初|原来|原始|原版|第一版|前一版|上上版)(?:的?(?:值|设定|安排|版本))?$/.exec(text);
  if(!match || /如果|能否|是否|不要|^别|全部|整个|所有|整份|内容|条件|方案|要求|状态|版本/.test(match[1]))return;
  return {key:match[1],previous:/前一版|上上版/.test(match[2])};
}
export function fieldRollback(request:string){
  const text=request.normalize('NFKC').trim();
  if(restoredField(text.split(/[,。;!]/,1)[0]))return true;
  if(!/(?:回到|恢复|还原|改回|换回|改成|沿用|用回|调回)/.test(text) ||
     !/最初|起初|原来|原始|第一版|前一版|上上版/.test(text))return false;
  if(/其[他余]|别的|剩下的|不变|照旧|保持|仍[用按]|只(?:把|将|改|恢复|还原)|仅(?:将|把|恢复|还原)/.test(text))return true;
  return !/(?:最初|起初|原来|原始|第一版|前一版|上上版)的?(?:条件|前提|规则|状态|设定|题设|要求|内容|数据)(?:[，,。?]|$)/.test(text) &&
    /(?:最初|起初|原来|原始|第一版|前一版|上上版)的?(?:[一-龥]{1,8})(?:[，,。?]|$)/.test(text) &&
    !/(?:版本|原稿|稿子|方案|全文|整段|问题|答案|回答|所有|全部|整套)/.test(text);
}
