'use client';

import { ArrowRight, Box, GitBranch, ListChecks, ScanLine } from '@app-foundation/icons/lucide';
import Link from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import PageHeading from '@/components/PageHeading';
import { VisualCube } from '@/components/VisualCube';
import { useT } from '@/hooks/useT';
import { T } from '@/i18n/tr';
import '@/components/report-page.css';
import './video-recon-guide.css';

export default function VideoReconGuide({ upstream }: { upstream?: { name: string; url: string } }) {
  const t = useT();
  const steps = [
    { Icon: ScanLine, title: t('关键点检测', 'Keypoint detection'), method: 'YOLO Pose',
      output: t('定位角点、接缝交点和色块中心，识别可见颜色。', 'Find corners, seam junctions, sticker centers, and visible colors.') },
    { Icon: Box, title: t('三维姿态拟合', '3D pose fitting'), method: 'PnP',
      output: t('用像素关键点拟合魔方相对镜头的姿态和各层转角。', 'Estimate the cube pose and layer angles from 2D keypoints.') },
    { Icon: GitBranch, title: t('动作搜索', 'Move search'), method: t('正向与逆向搜索', 'Forward and reverse search'),
      output: t('用贴纸颜色和帧间转角筛选步序。打乱留空时，从清晰的还原末态找回动作。', 'Use sticker colors and motion to rank moves. With no scramble, trace the moves backward from a clear solved state.') },
    { Icon: ListChecks, title: t('转体改写与分段', 'Notation and stages'), method: 'x / y / z',
      output: t('按魔方朝向改写记号，标出十字、F2L 等阶段，识别顶层情况。', 'Adjust the notation for cube rotations, mark stages such as the cross and F2L, and identify last-layer cases.') },
  ];
  return <main className="report-page">
    <header className="report-header">
      <PageHeading backHref="/frame-count?mode=detector">{t('视频复盘说明', 'Video Reconstruction Guide')}</PageHeading>
      <p><T
        zh={<><Link href="/frame-count?mode=detector">导入还原视频</Link>或<Link href="/frame-count?mode=record">用摄像头录制</Link>，确认项目和还原区间。第一步前要拍清魔方，打乱留空时还需拍清已还原的末态。视频只在本机处理。</>}
        en={<><Link href="/frame-count?mode=detector">Choose a solve video</Link> or <Link href="/frame-count?mode=record">record a solve</Link>, then check the event and range. Show the puzzle clearly before the first move. If you leave the scramble blank, also show the solved puzzle at the end. Your video stays on this device.</>} />
      </p>
    </header>

    <h2>{t('选项目和区间', 'Choosing the event and range')}</h2>
    <p>{t('默认项目是三阶。除魔表外，其他 WCA 项目和 FTO 都可以选择。三盲可以保留记忆阶段，系统会尝试定位执行起点。四盲、五盲只选执行阶段。多盲每次选一颗，分段结果可保存为 JSON，不计算比赛成绩。最少步只复盘画面中的实际转动，无法推断纸上的解题思路。',
      'The default is 3×3. You can also select the other WCA events except Clock, plus FTO. For 3×3 Blindfolded, the detector can try to find the start of execution after memorization. For 4×4 and 5×5 Blindfolded, select the execution. For Multi-Blind, review one cube at a time and save the segments as JSON. No competition score is calculated. For Fewest Moves, only visible turns can be reconstructed.')}</p>
    <p>{t('三阶以外的魔方采用实验识别。尽量固定镜头，从斜上方拍清三个面。起手和还原后各停一下，减少遮挡和转体。画面中有多颗魔方时，可用“裁切画面”框选正在还原的那颗。要截取片段，拖动时间轴两端的竖线即可。录制结束后也可补填打乱再重试。',
      'Puzzles other than the 3×3 use experimental detection. Keep the camera steady and show three faces from above. Pause before and after the solve and minimize occlusion and rotations. If several puzzles appear, use Crop to frame the one being solved. To trim the clip, drag the vertical lines at the ends of the timeline. After recording, you can add a scramble and retry.')}</p>
    <p>{t('FTO 默认使用本站模拟器的面名。粘贴复盘库里的打乱时，请选择 LowCubes。同一个字母在两套记号中可能代表不同的面。选择的记号也用于显示和复制解法。',
      'FTO defaults to the CubeRoot simulator face names. Choose LowCubes for scrambles from the reconstruction library. The same letter can refer to different faces. Moves are shown and copied in the selected notation.')}</p>
    <h2>{t('怎样看实验识别结果', 'Reading experimental results')}</h2>
    <p>{t('与打乱匹配表示候选解法可以还原给定的打乱，仍需对照视频确认动作。没有打乱时，可以从还原末态反推等效打乱，它可能与实际打乱不同。如果只认出部分动作或识别失败，请按提示调整。点击动作可定位原片，问号表示这一步需要重点核对。',
      'A match means the proposed moves solve the supplied scramble. Check them against the video. With no scramble, the app may infer an equivalent scramble from the solved ending. It can differ from the original. For a partial or failed result, follow the suggestions and retry. Select a move to seek the video. A question mark flags an uncertain move.')}</p>
    <p>{t('只认出部分片段时，页面会标出各段的起止时间。开头和尾段可以切换查看，中间未确认的动作不能直接跳过。尾段的等效打乱只描述尾段的初始状态。点击“定位片段”可返回该段的开头，点击“回放这一步”可慢放原片，对照动作。',
      'When only parts of a solve are recognized, the app shows the time range of each segment. Review the opening and ending separately. Moves in the gap are unconfirmed. The equivalent scramble for the ending describes only its starting state. Select Go to segment to return to its first frame or Replay move to check a turn in slow motion.')}</p>
    <p>{t('选择“保存复盘日志”可下载 JSON 文件，包含项目、选区、打乱、候选动作、时间和诊断数据。三阶的下载按钮在复盘详情中。日志不含视频或文件名，分享前请先检查内容。',
      'Save reconstruction log downloads a JSON file with the event, range, scramble, candidate moves, timing and diagnostics. For 3×3, open Reconstruction details to find this button. Logs exclude the video and filename. Review the contents before sharing.')}</p>

    <h2 id="video-recon-flow-heading">{t('三阶识别流程', 'How 3×3 reconstruction works')}</h2>
    <ol className="video-recon-guide-flow" role="list" aria-labelledby="video-recon-flow-heading">
      {steps.map(({ Icon, title, method, output }, index) => <li key={index}>
        <Icon className="video-recon-guide-flow-icon" size={22} aria-hidden />
        <div>
          <strong>{title}</strong>
          <span className="video-recon-guide-method">{method}</span>
          <p>{output}</p>
        </div>
        {index < steps.length - 1 && <ArrowRight className="video-recon-guide-flow-arrow" size={18} aria-hidden />}
      </li>)}
    </ol>

    <h3>{t('整方转体如何改变记号', 'How a cube rotation changes notation')}</h3>
    <figure className="video-recon-guide-example">
      <div className="video-recon-guide-views">
        <div className="video-recon-guide-view">
          <span>{t('转体前', 'Before')}</span>
          <div className="video-recon-guide-cube">
            <VisualCube local view="plan" scheme="wrgyob" setup="" size={96}
              alt={t('转体前的俯视图，红色面在右侧。', 'Top view before the rotation. The red face is on the right.')} />
            <code>R</code>
          </div>
        </div>
        <div className="video-recon-guide-rotate">
          <code>y2</code>
          <ArrowRight size={22} aria-hidden />
        </div>
        <div className="video-recon-guide-view">
          <span>{t('转体后', 'After')}</span>
          <div className="video-recon-guide-cube">
            <code>L</code>
            <VisualCube local view="plan" scheme="wrgyob" setup="y2" size={96}
              alt={t('转体后的俯视图，红色面在左侧。', 'Top view after the rotation. The red face is on the left.')} />
          </div>
        </div>
      </div>
      <figcaption className="report-note"><T
        zh={<>整方绕竖直轴转 180°，顶面保持不变。转同一个红色层，记号从 <code>R</code> 变为 <code>L</code>。</>}
        en={<>A 180° rotation around the vertical axis keeps the top face up. A turn of the same red layer changes from <code>R</code> to <code>L</code>.</>} />
      </figcaption>
    </figure>

    <h2>{t('如何核对三阶结果', 'How to check a 3×3 result')}</h2>
    <p><T zh={<>系统会重放解法，在每个阶段结束时核对魔方状态是否与搜索结果一致。如果手遮住 <code>R R'</code> 的全过程，前后状态完全相同，视频复盘就可能漏掉这两步。点击解法中的动作，可跳回相应画面核对。</>}
      en={<>The app replays the solution and compares the cube state at the end of each stage with the state inferred from the video. If a hand hides <code>R R'</code>, both moves may be missed because the before and after states match. Select a move to inspect its frame.</>} /></p>
    <p>{t('每步的时间戳取自系统判定魔方状态改变的那一帧。系统以每秒约 30 帧为采样目标，相邻帧约隔 33 毫秒，遮挡或模糊还会增加误差。单张图片只能提供检测结果。',
      'Each move gets the timestamp of the frame where the app detects a change in cube state. At the target sampling rate of 30 fps, frames are about 33 ms apart. Occlusion or blur can increase the timing error. A single photo provides detection only.')}</p>

    <details className="report-details">
      <MoreToggle as="summary">{t('三阶识别与本地处理', '3×3 technology and local processing')}</MoreToggle>
      <div className="report-detail-body">
        <p>{t('检测框先圈出魔方，再把框内的像素关键点与三维模型配对。PnP 求出姿态后，把三维点投回画面，用重投影误差评估拟合。末尾画面支持还原态时，动作搜索也会从终点反推。',
          'The detector first crops to the cube. Perspective-n-Point matches image keypoints to the 3D model, and reprojection error scores how closely the projected points match. Move search also works backward when the ending frames support a solved state.')}</p>
        <p>{t('确认起手时的顶面和正面后，系统会根据后续转体调整转动记号，逐步重放解法，划分阶段并识别 OLL、PLL 等情况。',
          'Once you confirm the starting top and front faces, the app adjusts the notation for each cube rotation. It replays the moves to locate stage boundaries and identify OLL and PLL cases.')}</p>
        <p>{t('Mediabunny 读取视频帧，ONNX Runtime Web 优先通过 WebGPU 运行模型，不可用时自动回退到 CPU/WASM。Rust/WASM 执行姿态拟合和动作搜索，OpenCV 用于 PnP 求解。界面使用 React，实况魔方可选 Three.js 或 cubing.js。',
          'Mediabunny reads video frames. ONNX Runtime Web prefers WebGPU to run the models and falls back to CPU/WASM when unavailable. Rust/WASM handles pose fitting and move search, using OpenCV to solve PnP. React powers the UI, with Three.js or cubing.js for the tracked cube.')}</p>
        <p>{t('首次使用需联网下载模型；支持 WebGPU 的浏览器和设备速度更快，不支持时会自动使用 CPU 运行。视频和图片只在浏览器本地处理。',
          'First use requires an internet connection to download the models. Browsers and devices with WebGPU run faster, while others fall back to CPU automatically. Media is processed locally in the browser.')}</p>
      </div>
    </details>
    {upstream && <p className="report-note"><T
      zh={<>感谢 <a href={upstream.url}>{upstream.name}</a> 提供三阶识别模型、三维姿态拟合和动作搜索内核。</>}
      en={<>Thanks to <a href={upstream.url}>{upstream.name}</a> for the 3×3 detection models, 3D pose fitter and move-search engine.</>} /></p>}
  </main>;
}
