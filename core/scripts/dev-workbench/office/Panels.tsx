import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useDialogMotion } from '@cuberoot/timer-ui/dialog-motion';
import { useModalDismiss } from '@cuberoot/timer-ui/modal-dismiss';
import { ArrowRight, ArrowUpRight, Check, DoorOpen, Globe2, Layers, X } from 'lucide-react';
import type { Member, WorkState } from './contract.ts';
import { cleanTitle, states, toggleLanguage, tr } from './local.ts';
import { lookOf, type Floor } from './layout.ts';
import { drawPortrait } from './people.ts';
import { useOfficeFullscreen } from './Fullscreen.tsx';

export function Modal({
  title,
  close,
  children,
  kind = '',
  action,
  busy = false,
  icon,
  guard,
}: {
  title: ReactNode;
  close: () => void;
  children: ReactNode;
  kind?: string;
  action?: ReactNode;
  busy?: boolean;
  icon?: ReactNode;
  guard?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const motion = useDialogMotion(close, { sheet: true });
  const dismiss = guard ?? motion.close;
  const fullscreen = useOfficeFullscreen(
    kind === 'meeting-room' || kind === 'radio-shell' || kind.split(' ').includes('discussion')
  );
  const backdrop = useModalDismiss(dismiss, busy || fullscreen.active);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const focus = node.querySelector<HTMLElement>('[data-initial-focus]');
    focus?.focus({ preventScroll: true });
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="office-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (fullscreen.active) fullscreen.exit();
        else if (!busy) dismiss();
      }}
    >
      <div
        className="veil"
        ref={motion.motionRef}
        data-office-fullscreen={fullscreen.active || undefined}
        {...backdrop}
      >
        <section className={'panel ' + kind}>
          <div className="panel-head">
            {icon}
            <h2 id="office-title">{title}</h2>
            <div className="panel-actions">{action}</div>
            {fullscreen.button}
            <button
              type="button"
              className="round close touch-target"
              disabled={busy}
              aria-label={tr({ zh: '关闭', en: 'Close' })}
              onClick={dismiss}
            >
              <X size={19} />
            </button>
          </div>
          {children}
        </section>
      </div>
    </dialog>
  );
}

export function Portrait({ member }: { member: Member }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.setTransform(2, 0, 0, 2, 52, 52);
    c.clearRect(-26, -26, 52, 52);
    drawPortrait(c, lookOf(member));
  }, [member.id, member.employeeId, member.badge?.look]);
  return <canvas ref={ref} width={104} height={104} aria-hidden="true" className="portrait" />;
}

export function Status({ state }: { state: WorkState }) {
  return (
    <span className={'work-state ' + state}>
      <i className="status-light" />
      {states[state]}
    </span>
  );
}

export function Levels({
  floors,
  level,
  close,
  choose,
}: {
  floors: Floor[];
  level: number;
  close: () => void;
  choose: (n: number) => void;
}) {
  return (
    <Modal title={tr({ zh: '选择楼层', en: 'Floors' })} close={close} icon={<Layers size={20} />}>
      <div className="panel-scroll levels">
        {floors.map((floor, i) => (
          <button key={i} className="level-row" onClick={() => choose(i)}>
            <b>{i + 1}F</b>
            <span>
              {[
                ...new Set(
                  floor.map((r) => (r?.shared ? tr({ zh: '常驻员工', en: 'Employees' }) : r && cleanTitle(r.lead)))
                ),
              ].join(' / ')}
            </span>
            {i === level ? <Check size={19} /> : <ArrowRight size={18} />}
          </button>
        ))}
      </div>
    </Modal>
  );
}

export function Guide({ close }: { close: () => void }) {
  return (
    <Modal title={tr({ zh: '办公室指南', en: 'Office guide' })} icon={<DoorOpen size={22} />} close={close}>
      <div className="panel-scroll guide">
        <h3>{tr({ zh: '走到工位', en: 'Visit a desk' })}</h3>
        <dl>
          <dt>W A S D</dt>
          <dd>
            {tr({
              zh: '用方向键也能走。点击地面或工位可自动绕开家具。点门牌可同时看 16 个工位。',
              en: 'Arrow keys also work. Click the floor or a desk to walk there. Select a studio sign for a 16-desk view.',
            })}
          </dd>
          <dt>E</dt>
          <dd>
            {tr({
              zh: '走近电脑查看工作，或走近家具使用它。再按 E 离开。',
              en: 'Inspect a nearby computer or use the furniture next to you. Press E again to leave.',
            })}
          </dd>
          <dt>Esc</dt>
          <dd>
            {tr({
              zh: '点顶栏或会议窗口右上角的全屏按钮放大。按 Esc 退出全屏，会议和草稿都会保留。',
              en: 'Go fullscreen from the office or meeting header. Press Esc to exit and keep your meeting and draft.',
            })}
          </dd>
          <dt>Shift</dt>
          <dd>
            {tr({
              zh: '按住快跑。按 V 或点右下角的喇叭开关行走音效。',
              en: 'Hold to run. Press V or click the speaker to toggle movement sounds.',
            })}
          </dd>
          <dt>F</dt>
          <dd>
            {tr({
              zh: '在工位旁用软棒敲桌，只播放动画和音效。要催进度，请在电脑里按铃发送。',
              en: 'Tap a desk with a foam bat for sound and animation only. To request an update, use Nudge at the computer.',
            })}
          </dd>
          <dt>M</dt>
          <dd>
            {tr({
              zh: '在会议室群发或主持头脑风暴。有会议时返回讨论，Shift M 随时新开。',
              en: 'Broadcast or brainstorm in the meeting room. Return to a live discussion with M, or press Shift M for a new meeting.',
            })}
          </dd>
          <dt>[　]</dt>
          <dd>
            {tr({
              zh: '查看电脑时，沿同一团队前往上一台或下一台，点工位序号查看名册。A 和 D 翻看图片。',
              en: 'Visit the previous or next teammate, or click the desk number to see the team. Use A and D for images.',
            })}
          </dd>
          <dt>/</dt>
          <dd>
            {tr({
              zh: '也可用 ⌘ K 找人。搜名字、任务、文件、造型或座号，方向键选人。回车写消息，Shift 回车走到工位。',
              en: 'Or use ⌘ K. Search for a name, task, file, look or seat. Use the arrow keys, Enter to write, or Shift Enter to walk over.',
            })}
          </dd>
          <dt>R</dt>
          <dd>
            {tr({
              zh: '只看等你输入或出错的员工。多人近期读写同一个文件时，电脑里可以点文件名找到他们。',
              en: 'Show people waiting for input or reporting an error. Click a shared file at a desk to find others who recently read or edited it.',
            })}
          </dd>
          <dt>H</dt>
          <dd>
            {tr({
              zh: '按住打开通讯轮盘，用方向键或鼠标指向员工。松开写消息，按住 Shift 松开则去工位。',
              en: 'Hold to open the contact wheel. Select with arrows or the pointer. Release to write, or hold Shift to walk over.',
            })}
          </dd>
          <dt>Z</dt>
          <dd>
            {tr({
              zh: '扫描团队和近期文件。实线连接负责人和子任务，虚线连接近期读写过同一文件的人。',
              en: 'Scan the team. Solid lines connect leads to teammates. Dashed lines show a recent file in common.',
            })}
          </dd>
          <dt>Y</dt>
          <dd>
            {tr({
              zh: '拖动时间轴回看本轮的近期活动。预览显示文件现在的内容。',
              en: 'Scrub recent activity in the current turn. Previews show the file as it is now.',
            })}
          </dd>
          <dt>1 – 8</dt>
          <dd>
            {tr({
              zh: '直接给 406 当前组的员工写消息。全楼视角使用第一组。在员工名牌里改备注、造型和桌椅，也可以把常用的人固定在第一组。',
              en: 'Write to seats 1–8 in the current 406 group. The floor view uses group one. Edit badges to change a name, look or furniture, or pin frequent contacts to group one.',
            })}
          </dd>
          <dt>G</dt>
          <dd>
            {tr({
              zh: '进入 406，切换平面和 3D。两种视角共用八个工位和你的站位。拖动 3D 画面转身，点击姓名走近。',
              en: 'Enter 406 and switch between plan and 3D. Both views share eight desks and your position. Drag to look around in 3D and click a name to visit.',
            })}
          </dd>
          <dt>B</dt>
          <dd>
            {tr({
              zh: '在 3D 里俯瞰八个工位。再按一次回到原站位，按 C 回到门口。按住 Shift 点工位可以直接写消息。',
              en: 'See all eight seats from above in 3D. Press B again to return, or C for the door. Shift-click a desk to write directly.',
            })}
          </dd>
          <dt>C</dt>
          <dd>
            {tr({
              zh: '在全楼平面切到跟随视角，镜头跟着你走。再按一次返回全层。',
              en: 'Follow your character up close. Press again to see the full floor.',
            })}
          </dd>
          <dt>+ − 0</dt>
          <dd>
            {tr({
              zh: '缩放或复位。也可滚轮缩放、拖动画布。',
              en: 'Zoom or reset. You can also scroll to zoom and drag to pan.',
            })}
          </dd>
          <dt>N</dt>
          <dd>{tr({ zh: '新建任务。用 T 查看任务记录。', en: 'Assign a task. Press T for the task log.' })}</dd>
        </dl>
        <h3>{tr({ zh: '一起想办法', en: 'Brainstorm together' })}</h3>
        <p>
          {tr({
            zh: '用「按组邀请」复用上次名单，或选固定席、406 座位组和团队。也可按 Z，在「多人读写」中选一个文件，邀请相关员工讨论分工。',
            en: 'Choose a group to bring back your last guests, pinned staff, a 406 group or a team. You can also press Z, pick a shared file and invite the people working on it.',
          })}
        </p>
        <p>
          {tr({
            zh: '选 2 到 8 人，指定主持人，写下议题。第一轮各自提案，第二轮相互质询，选三轮时再分别回应。主持人汇总共识、分歧和下一步。点桌边头像定位发言，点引用核对原文。',
            en: 'Pick 2–8 people, a chair and a topic. Everyone proposes an idea, then challenges a peer. The optional third round answers those challenges. The chair summarizes agreements, disagreements and next steps. Click a portrait at the table or a quote to find the original message.',
          })}
        </p>
        <p>
          {tr({
            zh: '随时在下方插话。点一条发言的「@ 追问」带上原话，或输入 @ 选人。点名的人先答，其他人看完问答后跟进。不点名则请全场回答。点「发送」或按 ⌘ Enter 发送，点「会中问答」回看。',
            en: 'Join in at any time. Click @ Ask on a reply to quote it, or type @ to pick who answers first. The others read that exchange and respond. Leave out the mention to ask everyone. Click Send or press ⌘ Enter. Review questions in Q&A.',
          })}
        </p>
        <p>
          {tr({
            zh: '确认前核对消息数与权限。常驻员工只读，主会话沿用原权限。子任务经负责人转交，只有本人公开回复才记作发言。可停止尚未派发的步骤。用总结分配时先打开草稿。',
            en: 'Check the message count and permissions before confirming. Staff are read-only. Desktop threads keep their permissions. The lead relays to a child. Only that child’s public reply counts. Stop cancels unsent steps. Assigning a summary opens a draft.',
          })}
        </p>
        <h3>{tr({ zh: '休息区、茶水间与工位枪战', en: 'The lounge, coffee and desk battles' })}</h3>
        <p>
          {tr({
            zh: '在「全楼」点沙发睡觉，点茶几上的书看书，点右下方的扶手椅休息。按 E 或移动就能起身。睡觉时工作照常进行，有人等你回复，茶几上会出现信封。点信封醒来查看名单。',
            en: 'In Floors view, click the sofa to nap, the book to read or the lower armchair to relax. Press E or move to stand. Work continues while you sleep. If anyone needs a reply, click the envelopes on the table to wake up and see who’s waiting.',
          })}
        </p>
        <dl>
          <dt>K</dt>
          <dd>
            {tr({
              zh: '自动走到咖啡机。选口味，等萃取完成后点「喝一口」，也可以带走或送去工位。咖啡提速 30% 持续 25 秒，枪战时可补两格护盾。',
              en: 'Walk to the machine. Pick a drink, wait for the brew and click Take a sip. You can also take it away or deliver it. Coffee boosts speed by 30% for 25 seconds and can restore two shields.',
            })}
          </dd>
          <dt>Q / L</dt>
          <dd>
            {tr({
              zh: 'Q 拔枪或换枪，L 选激光枪。点击或按空格射击，X 换弹。右键点人打开消息草稿。Esc 结束或收枪。',
              en: 'Q equips or switches weapons. L selects the laser. Click or press Space to fire. X reloads. Right-click a character to draft a message. Esc ends the round or holsters.',
            })}
          </dd>
          <dt>J</dt>
          <dd>
            {tr({
              zh: '45 秒内按点名找员工。移动躲开反击，连续命中加分。击倒只影响游戏，角色会自动回来，真实工作照常继续。',
              en: 'Find the named colleagues in 45 seconds. Dodge return fire and chain hits. Characters respawn automatically. Real work keeps running.',
            })}
          </dd>
        </dl>
        <h3>{tr({ zh: '分配和交接', en: 'Assignments and handoffs' })}</h3>
        <p>
          {tr({
            zh: '常驻员工保留姓名、职责和会话。一个人按顺序接单，不同员工可并行，办公室每个项目同时最多运行四单，其中最多一单可写。选择前序任务可把结果摘要交给下一位。',
            en: 'Employees keep their name, role and thread. Each works in order. Up to four jobs run per project, with one writer at a time. Dependencies pass summaries to the next person.',
          })}
        </p>
        <p>
          {tr({
            zh: '在「任务 / 流程」可以保存分工。增加一步时默认等待上一步，点掉前序任务可改为并行。勾选多位前序员工时，会等他们都完成后再开始。也可以让某一步等你确认，届时在任务记录查看交接内容，再点「确认派发」。',
            en: 'Save workflows in Tasks. Each new step waits for the last one by default. Clear its dependencies to run in parallel, or select several to wait for all of them. Require review to inspect handoffs in Tasks before approving a step.',
          })}
        </p>
        <p>
          {tr({
            zh: '每次派发都会单独记录。点击任务记录里的分工图查看各步回复，「复用这组分工」会打开新草稿。归档会保留回复和交接关系。',
            en: 'Select a step in Tasks to read its result. Reusing a group opens a fresh draft. Archiving keeps its replies and handoffs.',
          })}
        </p>
        <p>
          {tr({
            zh: '在工位点「对话」发消息。负责人可用「催进度」按铃提醒，消息进入原会话队列。子 Agent 的消息经负责人转达。排队不代表已开工，回合结束也不代表工作通过验收。',
            en: 'Choose Chat at a desk or Nudge to ring a lead’s bell. Messages queue in the original thread. Leads relay subagent messages. Queued work may not have started, and a completed turn still needs review.',
          })}
        </p>
        <h3>{tr({ zh: '本机数据', en: 'Local data' })}</h3>
        <p>
          {tr({
            zh: '显示所选项目的近期主会话、当轮子任务、仍在工作的旧轮子任务和常驻员工。在名册的「管理工作室」可固定其他会话或改门牌。状态、活动和图片来自本机 Codex。五分钟无新事件会标为暂无更新。缩略图显示路径当前的文件。',
            en: 'The floor shows recent project conversations, their current team, still active subagents and employees. Pin other threads and change door signs in Directory → Manage rooms. Local Codex supplies activity and previews. Five minutes without an update is marked accordingly. Previews reflect current file contents.',
          })}
        </p>
        <p>
          {tr({
            zh: '关网页后，本机服务会继续处理已派任务。退出 Mac 应用时如果有任务在运行，请选择继续运行。服务重启后，在「任务」里手动恢复未派的任务。',
            en: 'Closing the browser tab leaves work running. In the Mac app, choose Keep Running while work is active. After a server restart, resume pending dispatches in Tasks.',
          })}
        </p>
        <div className="button-row">
          <button className="action secondary" onClick={toggleLanguage}>
            <Globe2 size={16} />
            {tr({ zh: 'English', en: '简体中文' })}
          </button>
          <a
            className="plain"
            href="https://developers.openai.com/codex/app-server/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Codex App Server <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </Modal>
  );
}
