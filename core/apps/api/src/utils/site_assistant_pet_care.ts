import { careWait, createPetCare, petLevel, type CareAction } from '@cuberoot/shared/deskpet-care';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';

const actions: ReadonlyArray<[RegExp, CareAction, string]> = [
  [/喂食|喂饭/, 'feed', '喂食'],
  [/摸摸|抚摸/, 'pet', '摸摸'],
  [/玩耍/, 'play', '玩耍'],
  [/小睡|打盹/, 'rest', '小睡'],
];

function bondAnswer(question: string, experience: number): string {
  const { level, suns, moons, stars, next } = petLevel(experience);
  let answer = `${experience} 点亲密度对应 ${level} 级`;
  if (/徽章|太阳|月亮|星星/.test(question)) {
    answer += `，徽章是 ${suns} 个太阳、${moons} 个月亮、${stars} 颗星星`;
  }
  if (/升级|下一级|差几|差多少/.test(question)) {
    answer += next === null ? '，已经满级' : `，升到下一级还差 ${next - experience} 点`;
  }
  return answer;
}

export function petCareAnswer(question: string): AssistantAnswer | undefined {
  if (question.length > 180 || !/桌宠|宠物|根号兽/.test(question)) return;
  if (/[负.\-−]\s*\d|个半|小时|分钟|每天|昨天|明天|账号|为什么|只给|只要|只写|只输出|比较|奖励|健康|能量|解锁|动作片段/.test(question)) return;
  if (/[零一二三四五六七八九十百千]+\s*(?:秒|点亲密度|级时)/.test(question)) return;

  const numbers = question.match(/\d+/g) ?? [];
  if (numbers.length > 1) return;
  const requestedActions = actions.filter(([pattern]) => pattern.test(question));
  let answer: string;
  if (/亲密度|经验|\bXP\b/i.test(question)) {
    if (requestedActions.length || numbers.length !== 1 || !/级|徽章|星星|月亮|太阳/.test(question)) return;
    if (/从|如果再|再得|增加|减少|门槛|总共需要/.test(question)) return;
    const bond = /(?:亲密度|经验(?:值)?|XP)\s*(?:为|有|刚到|正好|到|是)?\s*(\d+)|(?:^|\D)(\d+)\s*(?:点)?(?:亲密度|经验|XP)/i.exec(question);
    if (!bond) return;
    const experience = Number(bond[1] ?? bond[2]);
    if (!Number.isSafeInteger(experience) || experience > 1_000_000) return;
    answer = bondAnswer(question, experience);
  } else {
    if (requestedActions.length !== 1 || !/冷却|隔多|隔几|多久|等几秒|等多少秒/.test(question)) return;
    const [, action, label] = requestedActions[0];
    const elapsed = /(?:经?过(?:去)?了?|已过|过去)\s*(\d+)\s*秒/.exec(question);
    if (numbers.length && !elapsed) return;
    const milliseconds = Number(elapsed?.[1] ?? 0) * 1000;
    if (!Number.isSafeInteger(milliseconds)) return;
    const pet = createPetCare(0);
    pet.lastAction[action] = 0;
    const seconds = careWait(pet, action, milliseconds) / 1000;
    answer = label + (elapsed ? '的冷却还剩 ' : '的冷却时间是 ') + seconds + ' 秒';
  }
  const id = 'page:/pets';
  return { answer: `${answer}。 [[${id}]]`, sources: [{ id, href: '/pets', title: '宠物小窝', read: true }] };
}
