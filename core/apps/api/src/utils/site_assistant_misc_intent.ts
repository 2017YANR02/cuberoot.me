// Keep the high-confidence predicates shared by fast routing and execution.
// Avoid unqualified social relationships, friends chat and pet affinity.
export const peerRequest = /(?:亲密|最佳|最熟|最常(?:碰到|遇到|见到))的?魔友|魔友(?:排行榜|排名|榜)|见过(?:了)?(?:的|多少|几|过)(?:位|个|名)?魔友|同场(?:比赛|参赛)?(?:的)?(?:次数|场次|数量)?(?:最多|分布|排行榜)|同场(?:参赛|比赛)?\s*\d+\s*(?:次|场).{0,8}(?:魔友|人|选手|谁)|(?:谁|哪些魔友|哪些选手).{0,8}同场(?:参赛|比赛)?\s*\d+\s*(?:次|场)|(?:谁|哪位选手).{0,15}(?:一起|共同|相同|同场).{0,12}(?:参赛|比赛|参加).{0,8}最多|(?:谁|哪个选手).{0,10}(?:最常|经常).{0,6}(?:一起参赛|同场)|连续.{0,9}(?:个人[纪记]录|个人最佳|PR\b)|closest cubers?|(?:record|PR) streak|cubers (?:have I )?met|(?:competed (?:with|alongside)|shared (?:the )?most competitions)|most (?:shared )?competitions (?:with|together)|regions visited|去过的省份|(?:去过|点亮|参加过|到过).{0,6}(?:哪些|多少|几个)省份?/i;
const numerals='零一二三四五六七八九';
function ordinal(s:string){
  if(/^\d+$/.test(s))return Number(s);
  const [tens,units]=s.split('十');
  if(units===undefined)return numerals.indexOf(s);
  return (tens?numerals.indexOf(tens):1)*10+(units?numerals.indexOf(units):0);
}
export function peerIntent(q:string){
  const n=q.match(/第\s*(\d{1,6}|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])\s*(?:名|位|个)|(?:rank|place)\s*(\d{1,6})/i);
  const rank=n?ordinal(n[1]??n[2]):undefined;
  const shared=q.match(/同场(?:参赛|比赛)?\s*(\d{1,4})\s*(?:次|场)/)?.[1];
  const metric=/省份?|regions visited/i.test(q)?'regions':/连续|streak/i.test(q)?'streak':
    shared||/见过|分布|cubers (?:have I )?met/i.test(q)?'met':'closest';
  const follow=/^(?:那|再看|只看|换成|看)?(?:第\s*[一二三四五六七八九十\d]+\s*(?:名|位|个)|(?:今|去|前|全|\d{4})年|全部年份|最长|当前|同场(?:参赛|比赛)?\s*\d+\s*(?:次|场)|(?:rank|place)\s*\d+|this year|last year)(?:的|是谁|有哪些|呢|有多少人|是多少)*[？?。!！]?$/i.test(q);
  return {rank,shared:shared?Number(shared):undefined,metric,follow} as const;
}
