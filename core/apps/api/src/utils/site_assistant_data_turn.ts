import {advanceResourceRead,resolveResourceRead,type AssistantMessage,type ResourcePlan} from '@cuberoot/shared/site-assistant';
import type {QueryScope} from './site_assistant_context.js';
import {funBoardRequest} from './site_assistant_fun_board.js';
import {podiumIntent} from './site_assistant_meet.js';
import {recommendationRequest} from './site_assistant_owner_data.js';
import {committedHistory,restarts} from './site_assistant_response_scope.js';

type Request={
  question:string; history:AssistantMessage[]; prior?:QueryScope;
  resource?:ResourcePlan|null; year:number;
};

// A selected result is an address and a projection, never retrieved values.
// null records an explicit boundary. Only legacy callers with no recorded
// selection can reconstruct one from contiguous completed user turns.
export function dataTurn({question,history,prior,resource,year}:Request){
  const reset=restarts.test(question.trim());
  const scope=reset || resource ? undefined : prior;
  const podium=podiumIntent(question,scope);
  if(podium)return {kind:'podium',intent:podium} as const;
  if(recommendationRequest(question,scope))return {kind:'recommendation',scope} as const;
  const board=funBoardRequest(question,scope,year);
  if(board)return {kind:'board',board} as const;
  const plan=resource===undefined && !scope && !reset
    ? resolveResourceRead(question,committedHistory(history,question,32,true)
      .filter(m=>m.role==='user').map(m=>m.content))
    : advanceResourceRead(question,reset?undefined:resource??undefined);
  if(plan)return {kind:'resource',plan} as const;
}
