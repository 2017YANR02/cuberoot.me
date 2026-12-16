/* 動画は正方形で録る。three.js は縦の画角（camera.fov）を保ち、横の画角を aspect ぶん狭めるので、
   半径 r の球を収めるのに要る距離は縦・横の半画角の小さいほうで決まる：
     halfV = fov/2、halfH = atan(tan(fov/2)*aspect)、d = r / sin(min(halfV,halfH))。
   純粋な関数にしてあるので、three.js が無くても数値で確かめられる。 */
/* 動画は 4:3 の横長。箱は 640×480 CSS px を上限に、画面に収まるところまで縮める。
   寄りは CAPTURE_FRAME で決める：キューブの外接球の半径をこの倍率にしたものが画角にちょうど収まる
   距離へカメラを置く。1.0 ならキューブが画面いっぱい、1.15 でその周りに手のぶんの余白が少し残る。
   指が画面の端に触れることはある（そこまで寄せたい、という指定）。値を変えれば寄り／引きを調整できる。 */
const CAPTURE_WIDTH = 640,
  CAPTURE_RATIO = 4 / 3,
  CAPTURE_FRAME = 1.15,
  CAPTURE_MARGIN = 1.0;
function fitDistance(radius: number, fov: number, aspect: number, margin = CAPTURE_MARGIN) {
  if (!(radius > 0) || !(fov > 0) || !(aspect > 0)) return 0;
  const halfV = fov / 2,
    halfH = Math.atan(Math.tan(halfV) * aspect),
    half = Math.min(halfV, halfH);
  return (radius * margin) / Math.sin(half);
}
/* キューブの外接球の半径。キュービーの中心は ±pitch、箱の一辺は 0.955*pitch なので
   軸ごとの半分の伸びは 1.5*pitch（半キュービーぶんを少し多めに見る）。 */
function cubeRadius(view: { pitch: number[] }) {
  const pitch = view?.pitch;
  if (!Array.isArray(pitch) || pitch.length < 3) return 0;
  const half = pitch.map((v) => Math.abs(+v || 0) * 1.5);
  return Math.hypot(half[0], half[1], half[2]);
}
/* 画角合わせに使う半径。手の頂点まで測ると、前腕や手首が伸びている瞬間に半径がふくらんで
   画がだいぶ引きになる。キューブの外接球だけを基準にして CAPTURE_FRAME 倍する。 */
function captureRadius(view: { pitch: number[] }) {
  return cubeRadius(view) * CAPTURE_FRAME;
}

export { CAPTURE_WIDTH, CAPTURE_RATIO, fitDistance, cubeRadius, captureRadius };
