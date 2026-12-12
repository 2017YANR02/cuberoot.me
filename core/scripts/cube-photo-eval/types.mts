export type Color = 'white' | 'red' | 'green' | 'yellow' | 'orange' | 'blue';
export type Outcome = 'correct' | 'wrong' | 'no-answer';
export interface Row {
  id: string;
  split: 'dev' | 'holdout';
  light: string; // 中文场景名
  group: string; // 同一组固定魔方状态、材质、视角；只换光照
  caseName: string;
  target: string; // 指定公式集 oll / pll / zbll 等
  size: number; // 真实阶数
  detectedSize: number | null;
  status: string; // no-grid / wrong-size / recognition.status
  outcome: Outcome; // 指定类别返回的公式(含 AUF)在真实状态模拟是否通过
  alg?: string;
  exactState: boolean; // 唯一恢复且与真值相符
  gridOk: boolean; // 正确阶数且所有要求格中心均落入对应格内安全区
  elapsedMs: number; // 正常自动模式，不含解码及辅助实验
  truth: Color[]; // U F R 可见格，三阶 9+3+3
  raw: Color[]; // 自动网格下的初判色，含低信色，不含状态推断。无网格或阶数不同则空数组
  reliable: boolean[];
  oracle: Outcome; // 给真实角点，不给颜色
  oracleRaw: Color[];
  assisted?: {
    used: boolean;
    fitted: boolean;
    detectedSize?: 2 | 3 | 4 | null; // 模型独立判阶。未尝试或未拟合为 null，旧版记录缺少此字段
    outcome: Outcome;
    alg?: string;
    elapsedMs: number;
    gridOk: boolean;
    exactState: boolean;
  };
  yolo?: { box: boolean; colors: (Color | null)[]; elapsedMs: number }; // 只做检测，与已知投影匹配后的格色，未检出为 null
}
