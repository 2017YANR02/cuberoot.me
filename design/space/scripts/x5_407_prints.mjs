// Studio 407 artwork. Never embed badges, faces, phone captures or video frames.
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const sharp = createRequire(fileURLToPath(new URL("../../../core/package.json", import.meta.url)))("sharp");
const out = process.argv[2];
const txt = (x, y, size, s, fill = "white", weight = 700) =>
  `<text x="${x}" y="${y}" font-family="PingFang SC,Heiti SC,sans-serif" font-weight="${weight}" font-size="${size}" fill="${fill}">${s}</text>`;
async function draw(file, w, h, art) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art}</svg>`;
  await sharp(Buffer.from(svg))
    .png()
    .toFile(join(out, file + ".png"));
}
await draw(
  "banner",
  860,
  1930,
  `
 <defs>
 <linearGradient id="a" x2=".9" y2="1"><stop stop-color="#292761"/><stop offset=".52" stop-color="#211b61"/><stop offset="1" stop-color="#6744ac"/></linearGradient>
 <linearGradient id="b" x2="1" y2=".3"><stop stop-color="#7948d1"/><stop offset="1" stop-color="#d19aed"/></linearGradient>
 </defs>
 <path fill="url(#a)" d="M0 0H860V1930H0Z"/>
 <g fill="url(#b)"><path opacity=".5" d="M-35 315 Q308 135 860 146 Q353 160 -35 420Z"/>
 <path opacity=".35" d="M0 1310 C310 1280 579 1482 860 1090 V1420 Q401 1210 0 1540Z"/>
 <path opacity=".26" d="M0 1520 Q296 1430 860 1254L860 1680Q518 1410 0 1695Z"/></g>
 <g transform="translate(40 62)" fill="none" stroke-width="11" stroke-linecap="round"><path stroke="#64beff" d="M0 36V2L21 27L41 2V36"/><path stroke="#a17bea" d="M11 36L29 19L46 31"/></g>
 ${txt(102, 99, 35, "Mirafans")}${txt(83, 572, 84, "镜界 Mirafans")}
 ${txt(71, 812, 173, "徐汇西岸")}${txt(93, 1057, 185, "采集点")}
 <g opacity=".11">${txt(118, 1570, 141, "Mirafans")}</g>${txt(165, 1816, 46, "遇见你的另一种可能", "#f8e9ff", 500)}`,
);
for (const [i, a, b] of [
  [0, "我的脸", "我做主！"],
  [1, "数字形象商用", "需本人授权方可使用"],
]) {
  const cat = `<g transform="translate(8,40)"><path d="M24 113 Q-1 63 25 2 L73 29Q94 17 128 25L177 0L189 93Q202 190 109 206Q14 199 24 113Z" stroke="#544888" fill="#e7dfeb" stroke-width="9"/><path d="M40 82 Q103 13 170 76L154 128 Q99 181 49 133Z" fill="#6755ae"/><circle cx="80" cy="99" r="10" fill="white"/><circle cx="130" cy="99" r="10" fill="white"/><path d="M84 126Q106 143 125 123" fill="none" stroke="white" stroke-width="6"/></g>`;
  await draw(
    "sign" + i,
    760,
    290,
    `<rect width="760" height="290" fill="#fff9e7"/>${cat}${txt(215, 127, i ? 83 : 106, a, "#332755", 900)}${txt(212, 232, i ? 59 : 103, b, "#6456ae", 900)}<path fill="#3d8dd4" d="M177 10L186 35L209 44L184 52L176 78L168 54L145 45L167 37Z"/>`,
  );
}
const portraits = Array.from(
  { length: 5 },
  (_, i) =>
    `<g transform="translate(${i * 178 + 5} 11)"><rect width="172" height="238" fill="#eddbcf"/><ellipse cx="86" cy="110" rx="68" ry="90" fill="#34292e"/><ellipse cx="${86 + (i - 2) * 13}" cy="121" rx="${53 - 6 * Math.abs(i - 2)}" ry="67" fill="#f5b59b"/><path fill="#462f39" d="M27 101Q36 -12 143 54L151 122L${95 + (i - 2) * 14} 60Z"/><path fill="#fff" d="M8 236Q80 121 168 236Z"/></g>`,
).join("");
await draw(
  "guide",
  900,
  375,
  `<rect width="900" height="375" fill="white"/>${portraits}<path d="M38 328H845M38 345H664" stroke="#ada0a7" stroke-width="5"/>`,
);
await draw(
  "plate",
  530,
  310,
  `<rect width="530" height="310" fill="#fcf8f4"/>${txt(32, 110, 99, "407", "#383238", 500)}<path d="M0 145H530" stroke="#554d55" stroke-width="3"/><rect x="0" y="148" width="530" height="132" fill="#eae3eb"/><g stroke="#515375" fill="none" stroke-width="4"><circle cx="93" cy="211" r="47"/><ellipse cx="93" cy="211" rx="71" ry="17" transform="rotate(-26 93 211)"/></g>${txt(172, 232, 74, "浦光星奕", "#343059", 650)}`,
);
