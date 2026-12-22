import {conditionEdit} from './site_assistant_condition_edit.js';
import {scopePolicy} from './site_assistant_state.js';
import { parseAssistantContext, type AssistantContext, type QueryScope } from './site_assistant_context.js';
import type { AssistantMemory } from './site_assistant_memory.js';

function topicMemory(graph: AssistantMemory | undefined, id?: string) {
  if (!graph) return;
  const selected = new Set<string>();
  // Follow only the selected chain, never adjacent messages by position.
  while (id && !selected.has(id) && selected.size < 6) {
    selected.add(id);
    id = graph.edges.find(edge=>edge.from===id)?.to;
  }
  return {...graph, episodes:graph.episodes.filter(item=>selected.has(item.id)),
    edges:graph.edges.filter(edge=>selected.has(edge.from) && selected.has(edge.to))};
}

export function resumeAssistantTopic(question:string, prior?:AssistantContext, now=Date.now()) {
  if (!prior) return;
  const parts=/^(?:(?:请)?(?:回到|回(?=刚才|之前|最早)|切回|说回|接着聊?|回过头看)(?:刚才|之前|先前|上次|原来|前面|最早)?的?(?:那道|那个|那份|那张)?|(?:go back to|back to|resume|return to) (?:the )?(?:previous )?)\s*([^,，:：。;；\n]{1,32})\s*[,，:：。;；\n]\s*(\S[\s\S]*)$/i.exec(question.trim());
  if (!parts) {
    // Only a domain-specific, fully parsed edit may recover a task without
    // its explicit name. A bare year, number, or ordinal cannot switch topics.
    if(!prior.topics?.length || prior.scenario || question.length>160 ||
        !/窗宽|窗口(?:宽度|长度|大小)|每窗|达标线|每段起止|各段起止/.test(question))return;
    const context=parseAssistantContext(prior,now);
    if(!context || conditionEdit(question,context.queryScope))return;
    const matches=context.topics?.filter(item=>conditionEdit(question,item.scope));
    if(!matches || matches.length!==1)return;
    const {scope,episodeId}=matches[0];
    const working:AssistantContext={version:context.version,createdAt:context.createdAt,expiresAt:context.expiresAt,
      queryScope:scope,sources:[],observations:[],memory:topicMemory(context.memory,episodeId)};
    return {question,working,episodeId:episodeId??null};
  }
  const context=parseAssistantContext(prior,now);
  if (!context) return;
  const matches=(scope:QueryScope)=>scopePolicy[scope.kind].subject?.test(parts[1].trim());
  const item=context.queryScope && matches(context.queryScope)
    ? {scope:context.queryScope,episodeId:context.memory?.episodes.at(-1)?.id}
    : context.topics?.find(entry=>matches(entry.scope));
  if (!item) return;
  // Fresh facts still require the domain reader. Only the task parameters
  // and relevant turns are visible to routing and generation.
  const working:AssistantContext={
    version:context.version,createdAt:context.createdAt,expiresAt:context.expiresAt,
    queryScope:item.scope,sources:[],observations:[],memory:topicMemory(context.memory,item.episodeId),
  };
  // In a pair comparison the subject can itself select a measure. Keep
  // it for the domain parser (e.g. returning to wins after asking for net).
  const metric = item.scope.kind==='practice-pair' && /连胜|净差|winning streak|net difference/i.test(parts[1]);
  // An output-only suffix cannot restore a trimmed mean by itself.
  const resumeAverage=item.scope.kind==='ao5' && /^(?:只给数字|用三个字母表示)[。？?]?$/.test(parts[2]);
  // A restore is also an operand edit. Do not strip it as a topic
  // prefix, or the next statistic will use the most recent replacement.
  const restoreSample=item.scope.kind==='sample' &&
    /^(?:请)?(?:切回|回到)(?:最初|原来|起初|原始)的?(?:数据|样本|数列)[，,。:：;]/.test(question.trim());
  return {question:restoreSample?'恢复原始数据，'+parts[2]:resumeAverage?'切回Ao5，'+parts[2]:metric ? question : parts[2],working,episodeId:item.episodeId??null};
}
