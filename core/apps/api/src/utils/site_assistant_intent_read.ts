// A constrained interpretation pass for supported operations. It cannot issue
// tools, construct URLs, or supply factual results.
export type ReadAssistantIntent=(instruction:string,context:Record<string,unknown>)=>Promise<unknown>;

export function intentJson(text:string):unknown {
  try { return JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')); }
  catch { return undefined; }
}
