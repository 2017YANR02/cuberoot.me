import { ACCENT_COLORS, customAccentColor, HOME_BACKGROUNDS, PALETTES } from '@cuberoot/shared/appearance';
import type { AssistantAnswer } from '@cuberoot/shared/site-assistant';

type Entry = { zh: string; en: string };
function mentioned<T extends Entry>(question: string, entries: readonly T[]) {
  const phrase = question.toLowerCase();
  return entries.filter(entry => question.includes(entry.zh) ||
    (/^[a-z ]+$/i.test(entry.en) && new RegExp('(?<![a-z])' + entry.en.toLowerCase() + '(?![a-z])').test(phrase)));
}

function cite(answer: string, section = ''): AssistantAnswer {
  const href = '/appearance' + section;
  const id = 'page:' + href;
  return { answer: answer + ' [[' + id + ']]', sources: [{ id, title: '外观设置', href, read: true }] };
}

function customColorFacts(question: string) {
  if (!/有效|格式|合法|黑字|白字|前景|字色|文字|标准化|归一化|色号|切.*模式|填充上的字/.test(question)) return;
  // Keep the entire input token. Truncating an invalid code can produce a valid but different color.
  const tokens = question.match(/#[a-z\d._-]+|(?<![a-z\d#])[a-f\d]{6}(?![a-z\d])/gi) ?? [];
  if (tokens.length !== 1) return;
  const value = customAccentColor(tokens[0]);
  if (!value) return cite('这个写法无效。自定义强调色需要以 # 开头，后接 6 位十六进制数字（0–9、A–F，大小写均可）。');
  const foreground = value.foreground === '#000000' ? '黑字' : '白字';
  return cite(`有效。浅色和深色模式都使用 ${value.id}，强调色填充上的前景为${foreground}（${value.foreground}）。`);
}

export function appearanceReferenceAnswer(input: string): AssistantAnswer | undefined {
  const q = input.trim();
  if (!/配色|主题|外观|强调色|背景|预览卡/.test(q)) return;
  // Only answer catalog questions. Settings changes, design advice and prose composition need other paths.
  if (/打开|带我去|跳转|入口|帮我(?:换|改|设)|怎么设|如何设|推荐|为什么|对比度|生成|写一|只(?:要|给|输出)|代码|CSS|和上次|刚才|上一[张个轮]/i.test(q)) return;
  if (!/什么|多少|哪|能否|还是|吗|告诉我|色号|各是|给我|给 HEX|也要|分别|是什么/.test(q)) return;
  if (/自定义|自选/.test(q) && /强调色/.test(q)) return customColorFacts(q);

  const palettes = mentioned(q, PALETTES);
  if (palettes.length && /配色|主题|预览卡|外观/.test(q)) {
    if (palettes.length !== 1 || /实际|网页正文|样式表/.test(q) ||
      !/英文|中文|叫什么|哪张|浅|深|亮|暗|预览|样本|色号|HEX/i.test(q)) return;
    const palette = palettes[0];
    const scheme = palette.scheme === 'dark' ? '深色' : '浅色';
    const [background, accent, text] = palette.swatch;
    const summary = `${palette.zh}（${palette.en}）属于${scheme}主题。`;
    if (/色号|预览|样本|字色|文字颜色|底色|HEX/i.test(q)) {
      return cite(summary + `选择器预览色为背景 ${background}、强调 ${accent}、文字 ${text}。`, '#palettes');
    }
    return cite(summary, '#palettes');
  }
  if (/强调色/.test(q) && /外观|本站|站[里内]|网站|预设|菜单/.test(q)) {
    const matches = mentioned(q, ACCENT_COLORS);
    if (matches.length !== 1 || !/色号|色样|样本|小圆点|预览|浅色|深色|夜间|白天|HEX/i.test(q)) return;
    const color = matches[0];
    return cite(`${color.zh}（${color.en}）的菜单色样为 ${color.swatch}。实际强调色在浅色模式为 ${color.light}，深色模式为 ${color.dark}。`);
  }
  if (/背景/.test(q) && /编号|名称|叫|名字|系列|描述|标题|简介|中[英文]|英文|图鉴|风格|哪张|哪一/.test(q)) {
    const matches = mentioned(q, HOME_BACKGROUNDS);
    const numbers = [...q.matchAll(/(?:编号\s*|第\s*)(\d+)(?!\d)/g)];
    if (matches.length + numbers.length !== 1) return;
    const scene = numbers.length ? HOME_BACKGROUNDS.find(entry => entry.id === numbers[0][1].padStart(2, '0'))
      : matches[0];
    if (scene) return cite(`背景 ${scene.id}「${scene.zh}」（${scene.en}）属于 ${scene.family} 风格。图鉴描述为“${scene.description.zh}”`, '#backgrounds');
  }
}
