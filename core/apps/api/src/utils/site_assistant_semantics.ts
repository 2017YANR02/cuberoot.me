import {conditionEdit,type ConditionEdit} from './site_assistant_condition_edit.js';
import type {AssistantAnswer} from '@cuberoot/shared/site-assistant';
import type {QueryScope} from './site_assistant_context.js';
import {pairReference} from './site_assistant_turn.js';

type Documents=Extract<QueryScope,{kind:'standard-pair'}>;
type Terms=Extract<QueryScope,{kind:'term-pair'}>;
type Sample=Extract<QueryScope,{kind:'sample'}>;
type Clarify={kind:'ask';scope:QueryScope;result:AssistantAnswer};
export type MenuOrder='current-first'|'current-last'|'swap'|'restore'|'initial-first'|'initial-last';
type Edit={kind:'edit';question:string;conditions?:ConditionEdit;menuOrder?:MenuOrder};
type Resolution=Edit|Clarify|undefined;
const edit=(question:string):Edit=>({kind:'edit',question});
const fieldNames={title:'标题',authors:'作者',version:'Python 版本',created:'创建日期',published:'发布年月',category:'类别',status:'状态',
  full:'英文全称',short:'缩写'} as const;
const fieldOf={
  title:/(?:原版|英文|原文)?(?:原题名?|题名|标题|篇名)/,
  authors:/作者|署名|谁写的?/, version:/(?:python)?版本号?/i, created:/创建(?:时间|日期|日)/,published:/(?:发布|出版|发表)(?:年月|月份)|哪年哪月(?:发(?:布)?的?)?|年月/,
  category:/类别/,status:/状态/,full:/(?:完整的?)?(?:英语|英文)(?:全名|全称|原名|名称)|完整英文|全称|全名/,short:/(?:英文)?缩写|英文简称|简称|简写/,
};
const documentKeys=['title','authors','version','created','published','category','status'] as const;
const termKeys=['short','full'] as const;

// Parse a complete sequence of independent slots. Keep unresolved words
// intact for the regular route (comparisons, exclusions, extra requests).
function projectSlots(input:string,scope:Documents|Terms):Resolution{
  const docs=scope.kind==='standard-pair';
  // Keep deictic targets, ordering and selection independent. Only
  // collapse output qualifiers when the entire clause denotes a field.
  let rest=input
    .replace(/(?:的)?(?:英文|英语)(?:全称)?(?:要)?怎么(?:写全|拼全|完整拼写|完整写出)/g,m=>docs?m:'英文全称')
    .replace(/(?:前面|后面)(?:的)?那(?:一)?(?:个|项|条|份|篇)/g,m=>m.startsWith('前')?'前者':'后者')
    .replace(/(?:按|用|照)(?:刚才|上一次|上一条|上条|前一条|先前)(?:那种|的)?(?:写法|格式|样式|方式)(?:处理)?/g,'照旧')
    .replace(/(?:同样处理|如法炮制|也一样|照着做|和刚才一样)/g,'照旧')
    .replace(/(?:现在|刚才|上轮)?(?:排在?|放在?|列在?)(?:最)?(前|后)(?:面|头|边)?的?(?:那一?)?(?:篇|份|条|项|个)/g,(_,side)=>side==='前'?'第一项':'第二项')
    .replace(/(?:换到|转到|换成|改成|切换到|切到|切回)?(?:另一|另外一|剩下那一?|刚才没选的那一?|还没看的那一?)(?:份|篇|条|项|个)/g,'另一项')
    .replace(/(?:我)?(?:上轮|上条|刚才|刚刚)(?:看的?|选的?|问的?|选中的?)(?:那一?)?(?:篇|份|条|项|个)/g,'这一项')
    .replace(/(?:其余|其它|其他)(?:部分|内容|字段)?(?:不要|不用|不必)(?:写|给|列|说|输出)?(?=[,.。!?]|$)/g,'只给')
    .replace(/(?:现在|此时|刚才|当前)(?:的?(?:排列|排序|次序|顺序))?/g,'当前')
    .replace(/(?:照|按)(?:当前|刚才|上轮|上面)的?格式/g,'照旧')
    .replace(/(?:按|照)?当前[,，]?/g,'')
    .replace(/对应的?/g,'的')
    .replace(/(?:我)?(?:想问|需要|指|选|问)的是/g,'')
    .replace(/同一项|这同一项/g,'这一项')
    .replace(/单给|单发|(?:简单|单独)写/g,'只给')
    .replace(/(?<!不)还是(?=取|给|选|报|用|看)/g,'')
    .replace(/(?:不用|别加|不要)(?:注释|说明|解释|中文)(?=[。!?]|$)/,'')
    .replace(/是(哪年哪月)(?:发(?:布)?的?)?/g,'$1')
    .replace(/发布日期(?=呢?[,。!?].*年月)/g,'发布年月')
    .replace(/(?:切到|切回|改列)(?=另一|只给)/g,'')
    .replace(/^(?:两个|两条)(?:的)?(?:调换|交换)顺序/,'交换两行')
    .replace(/(?:只给|只写|只报)?数字(?=[。!?]|$)/,m=>docs && /版本/.test(input)?'只给':m)
    .replace(/(?:原文|英文)?名称/g,m=>docs?'标题':m)
    // An output-language qualifier restates the selected English field.
    // Do not infer a field from a request to translate arbitrary content.
    .replace(/(?:只|仅)(?:需要?|给|用|留|保留|要|输出|写|发)(?:英文|英语)(?:就好|即可|就行)?(?=[。!?]|$)/,
      m=>!docs && (fieldOf.full.test(input)||fieldOf.short.test(input))?'只给':m)
    .replace(/(?:用英文|只发英文)(?=[。!?]|$)/,m=>docs && /标题|名称/.test(input)?'只给':m)
    .replace(/(?:别带其他字段|别加中文|就可以了|就够了|就好了|单独抄下来)/g,'只给');
  let target:string|undefined,order:string|undefined,bare=false;
  const fields=new Set<string>();
  const tokens=[
    ['按原始顺序',/^(?:照着?|按(?:照)?|依|(?:切|回|转|换|退|返回)到|切回|换回|调回|改回|恢复|用)?(?:我)?(?:原始|原先|原来|最初|起初|一开始|最开始|最早|初始)(?:我)?(?:给出?|写下?|列出?|提到|报出?|输入)?的?(?:排列|排序|顺序|次序|列表)?排?/],
    ['交换两行',/^(?:把|将)?(?:这?两[个行份项条篇])?(?:先后|位置|顺序|次序)?(?:反过来|反转|反着|倒过来|倒序|颠倒|对调|互换|交换|调换|换一下)(?:一下)?(?:位置|顺序|次序)?/],
    ['第一项',/^(?:(?:排|位|放)?(?:在|于)?)?(?:排头|首行|首项|前一(?=项|份|篇|条)|最前面|前边|前面|开头|最上面|前者|首位|头一|第[一1])(?:位)?/],
    ['第二项',/^(?:(?:排|位|放)?(?:在|于)?)?(?:最下方|最后面|最后|后边|后面|末尾|最下面|后者|末位|末项|后一(?=项|份|篇|条)|第[二2]|末行)(?:位)?/],
    ['另一项',/^(?:另外?|其余|剩下|余下|剩余|没选中?|未选中?)/],
    ['这一项',/^(?:同一(?:个|篇|条|项|份)?(?=词条|文档|术语|提案|的|[,。!?])|它|该|上次选|刚才选|选中|选定|刚选|这(?:一)?[个项篇条份]|那一?[个项篇条份])/],
    ['两项',/^(?:两[个份项篇条行者]|二者|全部)/],
  ] as const;
  while(rest){
    const field=(docs?documentKeys:termKeys).find(k=>fieldOf[k].exec(rest)?.index===0);
    if(field){
      fields.add(field);
      rest=rest.replace(fieldOf[field],'');
      continue;
    }
    const slot=tokens.find(([,pattern])=>pattern.test(rest));
    if(slot){
      const [value,pattern]=slot;
      if(value==='按原始顺序'||value==='交换两行'){
        if(order)return;
        order=value;
      }else{
        if(target && !(value==='这一项' && pattern.exec(rest)?.[0]==='它'))return;
        target??=value;
      }
      rest=rest.replace(pattern,'').replace(/^(?:的)?(?:那|这)?一?(?:个|份|篇|行|条|项|位)/,'');
      continue;
    }
    const modifier=/^(?:只|仅|单独|单列|光|就行|即可|就好|就够了|别加解释|不要解释)/.exec(rest);
    if(modifier){bare=true;rest=rest.slice(modifier[0].length);continue;}
    const filler=/^(?:照旧|刚排完|重新|还是|单独|还有(?=没选|未选|剩|另一)|好了|抄下来|把|将|贴|问|当前|能不能|能|位于|现有次序|调整后|调换后|转换后|都|按|用|就|这样|原列表|出来|来|现在|目前|刚刚|刚才|上次|上轮|这次|这回|接下来|接着|先|然后|再|还|也|那就|这边|我想|能否|可以|麻烦|帮我|请|给我|让我|我|想|需要|看|知道|查|取|告诉|选|留|要|保留|返回|展示|显示|列出?|提供|贴|写出?|报|发|给|输出|读|改成|换成|换|改|为|的|词条|文档|那篇|提案|术语|一下|一遍|一行|是什么|是啥|就可以了|吧|呢|吗|[,.!?。])/;
    if(!filler.test(rest))return;
    rest=rest.replace(filler,'');
  }
  // Referents, field and format are independent edits. Reuse only
  // established slots. An unresolved noun must never pick row one.
  const currentField=docs?scope.field:scope.form;
  const selected=scope.selected!==undefined;
  if(!target && !order && fields.size===1 && selected)target='这一项';
  if(fields.size>1 || (!target&&!order) || !fields.size&&!bare&&!order&&!scope.choosing && !currentField)return;
  if(!fields.size && !bare && currentField)bare=docs && !!scope.bare;
  const field=(docs?documentKeys:termKeys).find(k=>fields.has(k));
  if(!fields.size && /这样|照旧/.test(input))bare=scope.kind==='standard-pair'?!!scope.bare:true;
  return projection((order?order+',':'')+(bare?'只给':'')+(target??'两项')+(field?'的'+fieldNames[field].replace(' ',''):''),scope);
}

// Consume edits only when the domain and every modifier can be accounted
// for. The original question remains the source for policy and evidence.
function projection(q:string,scope:Documents|Terms):Resolution{
  const docs=scope.kind==='standard-pair';
  const pair=docs?scope.labels:scope.pair;
  const last=docs?scope.selected===undefined?undefined:pair[scope.selected]:scope.selected;
  const pending=scope.choosing;
  const keys=docs?documentKeys:termKeys;
  // Resolve order, field and output modifiers separately. A reference
  // to the initial order must survive a sort on a derived field.
  q=q.replace(/^(?:依|照|按)(?:我)?(?:一开始|最初|原先)(?:给出?|提供|列出)?的?顺序,?(?:给)?/,'按原始顺序')
    .replace(/^(恢复|回到|还原)原始排列/,'$1原始顺序')
    .replace(/^就(?:目前|当前)顺序而言,|^刚才列在(?=第)/,'')
    .replace(/第([一二])位的/,'第$1项的')
    .replace(/^(?:我是指|我还想看看|请再看一?下)/,'')
    .replace(/(?:能再给我看一?下吗|吧|是啥)(?=[。!?]|$)/,'')
    .replace(/(?:也请)?只(?:贴|回)/,'只给');
  q=q.replace(/^(?:请|麻烦|我|现在|如果|那|再|只想|这次|这回)*(?:指的是|指|选的是|选中|就选|想选)(?=列表|上|下|末|开|前|后|第|那)/,'')
    .replace(/(?:照|按)(?:此|这个|那个)(?:格式)?(?:办[理]?|处理|来)?/g,'照旧')
    .replace(/^(?:调整|重排|排序|调换|对调)(?:之)?后的?[,，]?/,'')
    .replace(/(?:原文|英文)题名/g,'标题')
    .replace(/(?:这个|刚才的?)?(?:排列|排列顺序)(?=倒过来|反转|颠倒)/g,'顺序')
    .replace(/(?:只|仅)(?:列|抄|写)两行/g,'只给')
    .replace(/^(?:如果|假如)(?=只)/,'')
    .replace(/(?:这回|单独给我|可以吗|好吗|写的是谁|请问|,?是什么)(?=[,。?!]|$)/g,'')
    .replace(/(?:^|,)(?:这回|这次)(?=只)/g,'')
    .replace(/(?:作者|署名)[,，]?(?:只给|仅给)?姓名/g,'作者');
  q=q.replace(/^(?:新|当前|刚才的?)顺序(?:里|中|下)[,，]?/,'')
    .replace(/^(?:上次|刚才|之前)(?:没有|没|未)选(?:中)?的(?:那个)?(?:词条|文档|提案)/,'另一项')
    .replace(/^(?:我)?(?:要|想)(?:看|查|知道)(?=第|前|后)/,'')
    .replace(/(?:单独)?写一下(?=[,。!?]|$)/,'写')
    .replace(/还是(?=只|仅)/g,'').replace(/(?:先|这回)?只想确认/g,'只看')
    .replace(/叫什么(?=英文标题|标题)/,'的');
  // Parse the requested projection independently of its exclusions.
  q=q.replace(/^(?:把|请把)(?=它的|最初|原来)/,'')
    .replace(/(?:再)?(?:报|说|写|列)一遍(?=[。!?]|$)/,'')
    .replace(/(?:最初|原来)列在(前|后)面的/,(_,p)=>'按原始顺序'+(p==='前'?'第一项':'第二项')+'的')
    .replace(/(?:也是)?只发字母(?=[。!?]|$)/,'只发缩写')
    .replace(/(?:英文)?字母缩写/g,'缩写')
    .replace(/缩写是什么(?=[?,]只回(?:两个)?字母)/,'')
    .replace(/(?:是什么)?[,，]只回(?:两个)?字母(?=[。!?]|$)/,'只给缩写');
  if(!docs)q=q.replace(/英文(?:是什么)?(?=[。!?]|$)/,'英文全称');
  else q=q.replace(/([项份篇])叫什么(?=[。!?]|$)/,'$1的标题');
  const excluded=new Set<string>();
  q=q.replace(/(?:不需要|不要|不用|无需|省略|去掉|不带|不写)(?:再)?(?:附上|带上|写|列|给)?(英文缩写|缩写|版本号?|标题|作者|中文|解释)(?=[,。.!?]|$)/g,(raw,s:string)=>{
    const key=keys.find(k=>fieldOf[k].test(s));
    if(key)excluded.add(key);
    return key || s==='中文' || s==='解释'?'':raw;
  });
  q=q.replace(/(?:它|这[份篇])叫(?:什么|啥)(?:来着)?/g,docs?'它的标题':'它的英文全称')
    .replace(/(?:只想看|只要|只看)?其中一[篇份条个]/g,'只给它')
    .replace(/(?:按|照)(?:最早|开始|最初|原来)(?:给出?|提供|列出)?的?顺序/g,'按原始顺序')
    .replace(/^(?:倒过来|反过来|反着)(?:给我|写|发)?(?=,|[。!?]|$)/,'交换两行')
    .replace(/(顺序(?:互换|交换|对调))一下/g,'$1')
    .replace(/^(?:我|那)(?=只给它|后[一面]|前[一面]|排)/,'')
    .replace(/(?:光要|只留下|单独发一下|单独发|光给)/g,'只给')
    .replace(/(?:的)?(?:英文|英语)(?:就够了|即可|就好)(?=[,。!?]|$)/g,docs?'只给':'只给英文全称')
    .replace(/(?:这)?两(?:个)?字母/g,'缩写')
    .replace(/[?。]只回缩写/,'只给缩写')
    .replace(/(?:现在)?排(?:在)?(前面|后面|第一|第二)的?(?:那|这)?(?:项|个|条)?/g,(_,side:string)=>/前|一/.test(side)?'第一项':'第二项')
    .replace(/(?:^|,)(?:一行一条|各占一行)(?=[。!?]|$)/g,'');
  const hits=keys.filter(k=>fieldOf[k].test(q));
  if(hits.length>1)return;
  const field=hits[0]??(docs?scope.field:scope.form??(pending?'full':undefined));
  if(!field || excluded.has(field))return;
  if(excluded.size)q+='只给';
  // Repeating a property as part of an output constraint does not
  // introduce a second field ("version, version number only").
  let rest=q.replace(new RegExp(fieldOf[field].source,'gi'),'');
  const format=/(?:按|用|照|沿用|保持|套用)?(?:跟|和)?(?:刚才|之前|上面|上一次|上次|上一轮|前面|刚刚|同样|一样|相同|原来)的?(?:格式|方式|形式|要求|样式)(?:一样|相同|来|处理|输出|给我?)?|(?:格式|形式|样式)(?:别变|不变|照旧|同上)|(?:也)?(?:同上|照旧|照办|同理|一样)/g;
  const reuse=!!rest.match(format);
  rest=rest.replace(format,'');
  const bare=/(?:仅|只)(?:需要?|要|想(?:看|知道|要)|给|留|保留|看|显示|输出|报|写|列|发|抄|返回)|单独|单列|就好|就行|即可/.test(q) ||
    !!(docs && scope.bare && (reuse || !hits.length));
  rest=rest.replace(/^(?:请|麻烦|帮我|我想|这次|现在|然后|接下来|再来|再(?=给)|那就|我要的是|我选|就选|选中?|我(?=只))+/,'')
    .replace(/(?:文档|提案|词条|术语)(?=的|也|呢|[,.!?]|$)/g,'')
    .replace(/(?:刚刚?|上次|之前)(?:看|选|查|提到)(?:过|了)?的?(?:这|那)一?(?:个|篇|项|份|条|行)/g,'这一项')
    .replace(/(?:要?求|格式|方式|样式)(?:与|跟|和)(?:上次|上轮|之前|刚才)(?:一样|相同)|(?:按|用|照)(?:上一轮|刚才|上次)的?(?:要求|样式|方式)/g,'')
    .replace(/(?:给|写|发|告诉)我|只想知道|单独发我?|只留|单独列出|就可以了|就行|(?:换|改)(?:成|看)|(?:是)?谁|别的?都不用|其他都不用/g,'')
    .replace(/^(?:把|将)?(?:这)?两(?:行|篇|份|项|个|条)(?:的)?(?:先后|顺序|次序|位置)?(?:颠倒|换一下|倒过来|对调|互换|交换|反过来)(?:一下)?(?:顺序|次序|位置)?/,'交换两行')
    .replace(/(?:最初|原本|一开始|原来)的?(?:排列|次序|顺序)/g,'原始顺序')
    .replace(/(?:第一|第二)(?:篇|个|项|份|条|行)(?:文档|词条|提案|术语)?/g,w=>w.slice(0,2)+'项')
    .replace(/(?:排在)?(?:前面|前一|开头|最上面|上面|头一)(?:的)?(?:那)?一?(?:篇|个|项|份|条|行)/g,'第一项')
    .replace(/(?:排在)?(?:后面|后一|末尾|最下面|下面|最后)(?:的)?(?:那)?一?(?:篇|个|项|份|条|行)/g,'第二项')
    .replace(/(?:还?剩下?|没选中?|未选中?|另外|另|余下)的?那?一?(?:个|项|篇|份|条|行)/g,'另一项')
    .replace(/(?:当前|刚才|上次|刚刚|刚|现在)?(?:选中|选定|选|看|提到|说)的?那一?(?:份|个|篇|条|行|项)/g,'这一项')
    .replace(/(?:刚才|当前|刚刚|上次)?(?:这一?|那一?|该)(?:篇|份|个|项|条|行)/g,'这一项')
    .replace(/(?:照着|照|按)?(?:上面|刚才|上次)的?(?=[,。?!]|$)/g,'')
    .replace(/(?:只|仅)(?:需要?|想要|想看|给我|显示|提供|保留|列出|留下|要|写|看|列|发|给|报|返回|输出|留|抄)|就够了?|就可以了?|单独|(?:就)?行了|即可|要的?是|是什么|给我/g,'');
  rest=rest.replace(/^(?:先|单列)(?=只|这|[,。]|$)/,'').replace(/单列(?=[,。]|$)/,'').replace(/(?:还)?剩一(?:篇|项|条|份)/g,'另一项').replace(/名字|数字/g,m=>
    m==='名字' && field==='authors' || m==='数字' && field==='version' ? '' : m);
  if(pending){
    if(!docs && /^(?:EP|EO|CO|CP)[。.!?]?$/i.test(rest))return;
    const exact=pair.findIndex(v=>v.replace(/\s/g,'').toLowerCase()===rest.replace(/[。.!?]/g,'').toLowerCase());
    if(exact>=0)rest='第'+(exact+1)+'项';
    else rest=rest.replace(/^第?([一二12])(?:号)?[。.!?]?$/,'第$1项');
  }
  if(last && hits.length && /^[,。.!?的]*$/.test(rest))rest='它';
  const ref=pairReference(rest,pair,!!scope.reversed,last);
  if(!ref)return;
  if(!ref.all && ref.index===undefined){
    if(!docs){
      if(field==='full')return edit('只给它的英文全称。');
      if(field!=='short')return;
      const next:Terms={kind:'term-pair',pair:ref.pair,form:field,choosing:true,reversed:ref.reversed};
      return {kind:'ask',scope:next,result:{answer:'你想看哪一个词条的'+fieldNames[field]+'？',sources:[],
        clarificationOptions:ref.pair.map(label=>({label,reply:label,compose:true}))}};
    }
    const selectedField=documentKeys.find(k=>k===field);
    if(!selectedField)return;
    const next:Documents={kind:'standard-pair',labels:ref.pair,field:selectedField,choosing:true,
      reversed:ref.reversed||undefined,bare:bare||undefined};
    return {kind:'ask',scope:next,result:{answer:'你想查哪份文档的'+fieldNames[field]+'？也可以直接输入文档编号。',sources:[],
      clarificationOptions:ref.pair.map(label=>({label,reply:label,compose:true}))}};
  }
  const order=ref.reversed!==!!scope.reversed?'交换两行，':'';
  const target=ref.all?'两份':ref.index===0?'前者':'后者';
  return edit(order+(bare?'只给':'')+target+'的'+fieldNames[field]);
}

// Keep the source position separate from the ordinal of a clarification
// option, especially for repeated values in non-adjacent rows.
function sampleEdit(q:string,scope:Sample):Resolution {
  q=q.replace(/^(?:我想|这次)(?=把|将)/,'').replace(/,按原顺序(?=[。!?]|$)/,'')
    .replace(/,更新这两项(?=[。!?]|$)/,scope.measures.length===2?'':'，更新这两项')
    .replace(/[。.!?]$/,'').replace(/^(?:我要|我想|需要)?(?:改|修改|更正)(?:的是)?(?=第)/,'')
    .replace(/,?(?:其他|其余)(?:项|数)?(?:都)?(?:不动|照旧|不变|原封不动)/,'')
    .replace(/,?(?:这|那|上面那)?两个指标(?:重新算|重算|更新|重新计算)$/,'重算');
  if(scope.measures.length===2)q=q.replace(/,(?:重算|重新算)(?:这)?(?:两项|两个指标)$/,'');
  q=q.replace(/^(把|将)?(?:其中|里面|当中|这组数里)的?(?=\d)/,'$1')
    .replace(/(?:订正|修订|纠正|修正)(?:为|成)/,'改为')
    .replace(/^(?:我)?指(?=第)/,'')
    .replace(/,?(?:刚才|之前|上次|这|那)?的?两项(?:都|一起)?(?:重新算|重算|更新|重新计算)$/,'重算');
  const change=/^(?:请)?(?:将|把)?(\d{1,6})(?:更正为|替换成|换为|改为|改成|调整为|换成)(\d{1,6})(?:,?(?:再算|重算|重新算|更新)(?:这?两项|两个指标)?)?[。.!?]?$/.exec(q);
  if(!change && !scope.pending){
    const scalar=/^(?:改完后|更正后|更新后)(?:帮我)?只(?:报|回|给)(中位数|平均数|极差|总和)的?数字$/.exec(q);
    if(scalar)return edit(scalar[1]+'只报数字');
    const position=/^(?:在)?原顺序下把第([一二三四五六七八九十]|\d+)个(?:数|值)改成(\d{1,6})$/.exec(q);
    if(position)return edit('第'+position[1]+'个数改成'+position[2]+'，重算');
  }
  const pending=change?{old:Number(change[1]),next:Number(change[2])}:scope.pending;
  if(!pending)return;
  const positions=scope.values.flatMap((x,i)=>x===pending.old?[i+1]:[]);
  if(positions.length<2 || pending.old===pending.next)return;
  if(!change){
    if(positions.length===2 && /^(?:选)?[前后]面?那?一?个$/.test(q))q=q.includes('前')?'1':'2';
    if(scope.measures.length===2)q=q.replace(/,?重算$/,'');
    const selection=/^(?:我选|选|改|是|选中)?第?([一二三四五六七八九十]|\d{1,2})(个数|个值|号位|行|项|个|号)?[。.!?]?$/.exec(q);
    if(!selection)return;
    const n=Number(selection[1])||'零一二三四五六七八九十'.indexOf(selection[1]);
    const pos=/^(?:个数|个值|号位|行)$/.test(selection[2]??'')?n:positions[n-1];
    if(positions.includes(pos))return edit('第'+pos+'个数改成'+pending.next+'，重算');
  }
  return {kind:'ask',scope:{...scope,pending},result:{answer:'有多个 '+pending.old+'，要把哪一个改成 '+pending.next+'？',sources:[],
    clarificationOptions:positions.map(i=>({label:'第 '+i+' 个数',reply:'第 '+i+' 个数',compose:true}))}};
}

// A menu projection has three independent axes: which menu, which row,
// and what to do with the result. Never turn a request to open into a link.
function readMenuProjection(question:string):MenuOrder|undefined{
  const text=question.normalize('NFKC').replace(/\s|[,.。!?]/g,'')
    .replace(/(?:先|暂时)?(?:别|不|不要|不用)(?:直接)?(?:跳转|跳过去|打开|跳走|跳)/g,'');
  const base=text.match(/最开始|最初|原始|原来|原本|起初|最早|当前|现在|刚才/g)??[];
  if(base.length>1)return;
  const original=base.length===1 && !/当前|现在|刚才/.test(base[0]);
  const targets=text.match(/首位|首项|第一项|第一条|第一行|第1项|末位|末项|第二项|第二条|第二行|第2项/g)??[];
  const swap=text.match(/对换|交换|颠倒|对调|逆序|反过来|倒过来|互换|调个位置|换个位置/g)??[];
  const links=/链接|网址|地址|入口/.test(text);
  const residual=text.replace(base[0]??'','').replace(targets[0]??'','').replace(swap[0]??'','')
    .replace(/(?:这)?两[套个条份项]|菜单|清单|列表|位置|顺序|先后|先|单发|单独|就行|仍然|仍|选|换|切回|回到|恢复|按|排在?|那条|网址|链接|地址|入口|再|只|仅|暂时|还是|也|都|给我|列出?来?|给|发|贴|一下|一遍|下|的|把|将/g,'');
  if(residual || targets.length>1 || swap.length>1)return;
  if(swap.length)return !original && !targets.length?'swap':undefined;
  if(!targets.length)return original && /两[个条项]/.test(text)?'restore':undefined;
  if(!links || /两[套个条份项]/.test(text))return;
  const first=/首|一|1/.test(targets[0]!);
  return original?(first?'initial-first':'initial-last'):(first?'current-first':'current-last');
}

// Keep the proposed value separate from both operands until the user
// identifies the unit. Never replay an ordinal from a different conversation.
function numericChoice(question:string, scope:Extract<QueryScope,{kind:'practice-target'}>):Resolution {
  const q=question.normalize('NFKC').replace(/\s+/g,'').replace(/[。?!]+$/,'');
  const proposed=/^(?:那|请|再|只|这次)*(?:改|换|调|设)(?:到|成|为|回)([1-9]\d{0,2})$/.exec(q);
  const n=proposed ? Number(proposed[1]) : scope.pendingNumber;
  if(!n || n>500)return;
  const options=[
    {label:'每把门槛改为 '+n+' 秒',reply:'门槛改为'+n+'秒'},
    {label:'窗宽改为 '+n+' 把',reply:'窗宽改为'+n+'把'},
  ];
  if(!proposed){
    const index=/^(?:我?选|要|指的是|我说的是)?(?:第?[1一](?:个|项)?|前者|每把|秒|门槛|阈值|达标线)$/.test(q)?0:
      /^(?:我?选|要|指的是|我说的是)?(?:第?[2二](?:个|项)?|后者|把|窗宽|窗口(?:宽度|大小)?|连续把数)$/.test(q)?1:-1;
    if(index>=0){
      const conditions=conditionEdit(options[index].reply,scope);
      if(conditions)return {kind:'edit',question:options[index].reply,conditions};
    }
    if(!/^(?:第?[三四五六七八九3-9](?:个|项)?|哪个|不确定|再说一次)$/.test(q))return;
  }
  return {kind:'ask',scope:{...scope,pendingNumber:n},result:{
    answer:'要把哪一项改成 '+n+'？当前每把'+(scope.inclusive?'不超过':'低于')+' '+scope.limit/100+' 秒，连续 '+scope.width+' 把算一窗。也可以直接输入新条件。',
    sources:[],clarificationOptions:options}};
}

export function resolveTurnEdit(question:string,scope?:QueryScope):Resolution {
  if(scope?.kind==='practice-target' && question.length<=64){
    const choice=numericChoice(question,scope);
    if(choice)return choice;
  }
  const conditions=conditionEdit(question,scope);
  if(conditions)return {kind:'edit',question,conditions};
  if(!scope || question.length>150 || /(?:并且|同时|或者|还是(?!先不打开|取|给|选|报|用|看|仅|只|刚才选|刚选|上次选|这个|那一项)|不必|禁止|别改|别换|除了|其余都|翻译|不准|不是)|[\r\n]|https?:|原样引用|换个话题|新问题|另外问|排名|第.{1,2}名/.test(question))return;
  if(scope.kind==='term-pair'||scope.kind==='standard-pair'){
    let text=question.normalize('NFKC').replace(/\s+/g,'').replace(/只展示/g,'只给')
      .replace(/^(?:我)?(?:的?意思是|(?:指|选|说|想要|要|问|确认)的是)/,'')
      .replace(/(?:能否|能不能|可以|能)(?=单列|单独|只给)/,'')
      .replace(/(?:只|仅)?(?:报|发|给)(?:一下)?它的(?=[^,]*$)/,m=>/第[一二]|首行|末行|首位|末位/.test(question)?m.replace('它的',''):m);
    if(scope.kind==='standard-pair'){
      // A document number refers to an identity, not its current row.
      // A new identifier, an explicit sort or multiple IDs needs research.
      text=text.replace(/python[-_]?version/ig,'Python版本').replace(/英文(?:全名|题目)|原文题目/g,'英文标题')
        .replace(/发(?:布|表)的?年月|出版年月/g,'发布年月');
      const ids=[...text.matchAll(/(?:PEP|RFC)?-?\d+/gi)];
      if(ids.length===1 && !/排序|顺序|颠倒|交换|大于|小于|去掉|排除|除外/.test(text)){
        const literal=ids[0][0].toUpperCase().replace('-','');
        const indices=scope.labels.flatMap((label,i)=>[label.replace(' ',''),label.split(' ')[1]].includes(literal)?[i]:[]);
        if(indices.length===1)text=text.replace(ids[0][0],indices[0]?'第二项':'第一项');
      }
    }
    if(scope.kind==='term-pair' && !/不要|无需|不用|翻译|不展开|中文|解释|除外/.test(text)){
      text=text.replace(/(?:把)?(?:英文)?缩写(?:还原|展开)(?:成英文)?(?:,?只(?:发|写|给)英文)?/g,'英文全称')
        .replace(/(?<!没|未)(?<!没|未)(?:就)?(?:沿用|使用)?(?:当前|上次|刚刚)?选中(?:的)?(?:这个|那个)?/,'这一项')
        .replace(/^就给(?=那|这|它)/,'只给')
        .replace(/,?照(?:上面|刚才)的格式(?:输出)?/,'照旧')
        .replace(/^(?:能不能|可否|可以)?把顺序(颠倒|倒过来|反转|对调)/,'交换两行')
        .replace(/^(?:先)?交换两行,再/,'交换两行,')
        .replace(/^(?:第一|第二)(?:条|项)照这个格式来一遍/,m=>m.slice(0,2)+'项照旧');
    }
    // Prefer a complete parse over the permissive historical parser:
    // the latter can silently discard an order change as filler.
    return projectSlots(text,scope) ?? projection(text,scope);
  }
  if(scope.kind==='training-menu'){
    const menu=scope.entries.filter(e=>e.paths.length>1).at(-1);
    // Only replay a previously shown menu. A reordered menu and its
    // original must contain the same paths, regardless of display order.
    const menuOrder=menu?.paths.length===2 ? readMenuProjection(question) : undefined;
    if(menuOrder)return {kind:'edit',question,menuOrder};
  }
  if(/不要|无需/.test(question))return;
  const q=question.normalize('NFKC').replace(/\s+/g,'');
  switch(scope.kind){
    case 'sample':return sampleEdit(q,scope);
  }
}
