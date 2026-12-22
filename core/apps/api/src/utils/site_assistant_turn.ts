/** An order edit permutes display slots only. It never assigns arithmetic
 * roles, changes a selected identity or resolves a "second place" ranking. */
export type Pair<T> = [T,T];
export type Order = 'swap' | 'restore' | 'keep';

const subject = '(?:两份(?:资料|文件|文档)?|两篇(?:文档)?|两套(?:公式)?|两人|两位选手|两个选手|他们|她们|这两项|两项|两个词|这?两行|上下两行|两者)';
const field = '(?:显示顺序|展示顺序|排列次序|顺序|次序|行序|位置|上下位置)';
const swap = '(?:交换|调换|互换|对换|互调|对调|反转|反一下|颠倒|反过来|倒过来|翻转|倒序|换个位置|换(?:个|一下)(?=顺序|次序|行序|位置))';
const orderPhrase = new RegExp([
  '(?:把|将)?(?:两个人|两个选手|两人|两行)?(?:在表里|在表中)?(?:上下|前后)(?:互换|对调|交换|换)(?:位置|顺序|行序)',
  '(?:恢复|回到|还原|换回|改回|按|照)(?:一开始|最初|原本|原来|最早|起初|原始|原)的?'+field,
  '(?:保持|保留|沿用)?'+field+'(?:不变|不动|照旧)',
  '(?:把|将)?(?:'+subject+'的?)?'+field+'(?:再|给我)?'+swap,
  '(?:把|将)?'+subject+'(?:的)?'+swap+'(?:一下)?(?:'+field+')?',
  swap+'(?:一下)?(?:'+subject+'的?)?'+field,
  swap+'(?:一下)?'+subject+'(?=[,，。!?]|$)',
  '(?:把|将)?(?:'+subject+'的?)?'+field+'换一下(?=[,，。!?]|$)',
  '(?:把|将)?(?:第二|第2|后面那一)(?:个|项|位|行)(?:放|排|挪|移)(?:在|到|至)?(?:最?前面?|首位|第一(?:位|行|个))',
  '(?:^|[,，])(?:倒序|逆序)(?=输出|列|写|[,，。]|$)',
].join('|'),'gu');

export function displayEdit(text:string) {
  const matches=[...text.matchAll(orderPhrase)];
  const m=matches[0];
  if (!m) return {rest:text};
  if (matches.length!==1 || /(?:不要|不必|别|不用|禁止|不准|不)(?:再|去)?$/.test(text.slice(0,m.index)))
    return {rest:text,conflict:true};
  const order:Order=/^(恢复|回到|还原|换回|改回|按|照)/.test(m[0])?'restore':
    /不变|照旧|不动/.test(m[0])?'keep':'swap';
  return {rest:text.slice(0,m.index)+text.slice(m.index!+m[0].length),order};
}

export function orderPair<T>(values:Pair<T>, reversed:boolean, order?:Order) {
  const flip = order==='swap' || (order==='restore' && reversed);
  const pair:Pair<T> = flip ? [values[1],values[0]] : [...values];
  return {pair,reversed:flip!==reversed};
}

// Resolve a pointer against the ordered identities, not the most recent
// text. A single-cell answer does not shrink a pair to a one-element list.
// Only consume a complete instruction. Other predicates need a domain parser.
export function pairReference<T>(text:string, pair:Pair<T>, reversed:boolean, selected?:T){
  // Separate a slot reference from a request to reuse presentation.
  // Do not let "另一份" bind to a demonstrative inside a format modifier.
  const normal=text.normalize('NFKC').trim()
    .replace(/(?:排在?|列表|位于)?(?:开头|头一个|最上面|上边|上方|上面|首位|最前面|首行)的?(?:那|这)?一?(?=篇|份|条|项|个|套)/g,'第一')
    .replace(/(?:排在?|列表|位于)?(?:末尾|最下面|下边|下方|下面|末位|最后面|末行)的?(?:那|这)?一?(?=篇|份|条|项|个|套)/g,'第二')
    .replace(/(?:排在?)?第([一二12])的(?=那|这|[,。!?]|$)/g,'第$1项')
    .replace(/(?:其余|余下|剩下|剩余)的?(?:那一?)?(?=篇|份|条|项|个|套)/g,'另一')
    .replace(/(?:另一个|另外一|余下|剩下|剩余)的(?=[,。!?]|$)/g,'另一项')
    .replace(/(?:前后|上下)(?=两(?:项|份|篇|行|套)(?:的)?(?:顺序|位置|次序|排))/g,'')
    .replace(/(?:现在|刚才|刚)?(?:选中|选定|选)的?那(?:一)?(?=项|篇|份|条|套|个)/g,'这一')
    .replace(/^(?:互换|换位|调换|交换|调序|换序)(?:之)?后(?:的|,)?/,'')
    .replace(/(?:格式|排版|形式)(?:照旧|不变|一样|同上)/g,'照旧')
    .replace(/(?:按|照|沿用)(?:上面|前面|上条)的?格式(?:来)?/g,'照旧')
    .replace(/(?:按|照|用|沿用)(?:这个|同样的?|那个|上次的?|刚才的?|上一个)格式(?:来)?/g,'照旧')
    .replace(/^(?:先|这次|这回)(?=只|仅|单独)/,'')
    .replace(/^按(?:刚才|上次)的顺序[,，]/,'')
    .replace(/(?:第[一二12]个|另一个)词(?!条)/g,t=>t.slice(0,-1))
    .replace(/(?:排在|位于|放在)?(?:前边|前面|最前面|头一位)的?那(?:一)?(?=份|篇|条|项|个|套)/g,'第一')
    .replace(/(?:排在|位于|放在)?(?:后边|后面|最后面|末位)的?那(?:一)?(?=份|篇|条|项|个|套)/g,'第二')
    .replace(/(?:另(?:外)?那|剩(?:下)?的?那)一?(?=份|篇|条|项|个|套)/g,'另一');
  const {rest,order,conflict}=displayEdit(normal);
  if(conflict || /不要|除外|排名|名次|不是|或者|还是哪|如果|均值/.test(rest))return;
  const result=orderPair(pair,reversed,order);
  const markers=/(?:排)?在前面的?|(?:排)?在后面的?|前者|后者|第[一二12](?:篇|份|个|行|条|项|种|套)|(?:另外?一|剩下的?那一?|(?:刚才)?没(?:选|挑)的?那一?|刚才那一?|这(?:一)?|那一)(?:个|份|条|项|篇|种|套)|它|两(?:份|篇|者|个|项|行|条|套)|二者/g;
  // "按新顺序" repeats a preceding edit. In isolation it gives no order.
  const target=order ? rest.replace(/(?:按|照)(?:新|调整后|调换后)的?(?:顺序|次序|位置)/g,'') : rest;
  const hits=target.match(markers)??[];
  if(hits.length>1 || (!hits.length && !order))return;
  const ref=hits[0]??'';
  const previous=selected===undefined?-1:result.pair.indexOf(selected);
  const all=!ref || /^(?:两|二者)/.test(ref);
  const index=all ? undefined : /前者|在前面|第[一1]/.test(ref)?0 : /后者|在后面|第[二2]/.test(ref)?1
    : previous<0 ? undefined : /另|剩|没选|没挑/.test(ref)?1-previous:previous;
  const residue=target.replace(markers,'').replace(/还是仅|只保留|保留|也来|只留|仅留|照办|同理|同样来|就行|就可以|其余省略|别的不用/g,'').replace(/提案|文档|词条|术语|标准|缩略语|那边|这一栏|这一列|一栏|一列/g,'')
    .replace(/(?:格式|形式)(?:跟|和|同)(?:刚才|前面|上次|上轮)(?:一样|相同)|(?:按|照)(?:这个|原来|刚才的?)格式|(?:列|写|放)回来|处理|来一遍|发我|目前|现在|刚才|只想(?:看|要|知道)|我只要|是哪个/g,'')
    .replace(/(?:同样|相同)(?:的)?(?:格式|要求|方式)?|同上|仍然|依旧|照旧|不变|一样|沿用|接着|继续|按刚才的?|只需|就好|即可|单独|改成|换成|换到|切到|给我|展示|显示|列出|输出|返回|发来|告诉我|分别|依次|只看|还要|改看|再看|再说|换看/g,'')
    .replace(/[\s,。.!?、请吧那也换再看改给要发写仅只的呢了就报列都用把]/g,'');
  if(residue)return;
  return {...result,index,all,selected:all?selected:index===undefined?undefined:result.pair[index]};
}
