# 账号生命周期与文档边界

状态：REFERENCE。适用于 CubeRoot 网站、安装端和微信、抖音小程序的账号流程。

## 发布范围

- 公开页 /dev/auth 提供用户能执行的操作、各端入口、失败后可采取的行动，以及合并和注销的后果。中英文均按已可用的入口描述。界面因平台或版本而异时，以用户实际看到的选项为准。
- 服务端鉴权、会话交接、权限判断、内部管理和设备接入的实现放在仓库专题文档。实验或灰度路径、后台配置、环境标识与验收证据同样在仓库维护。真实凭据和个人敏感信息遵循根 AGENTS.md 的本地留存规则。
- 先用[下方源码入口](#源码入口)核对当前行为。整理前的双语流程细节、版本状态及复核说明见[2026-11-29 归档](history/account-lifecycle-notes-2026-11-29.md)。归档保留记录时点的状态，现行操作仍以源码和对应平台实际发布为准。仓库文档由开发检查读取，不引入客户端或网站内容索引。

## 源码入口

| 主题 | 来源 |
| --- | --- |
| 网页账号与安全、跨端产品入口 | [Web 账号面板](../../core/packages/client/components/AuthPanel.tsx)、[App 路线与验收](../product/apps/mobile-app-roadmap.md)、[小程序开发手册](../../core/apps/miniprogram/docs/README.md) |
| 登录、注册、找回密码、身份选择和绑定 | [账号 API](../../core/apps/api/src/routes/account_auth.ts)、[账号事务与验证码记录](shared-foundation-auth.md) |
| 合并、删除与数据保留 | [合并实现](../../core/apps/api/src/utils/account_merge.ts)、[注销实现](../../core/apps/api/src/utils/account_delete.ts)、账号面板确认时显示的处理清单 |
| 付款、自动续费和渠道归属 | [会员与支付](../product/payments/README.md) |
| 员工、机构、后台和开发接入 | [机构与 Platform](../product/platform/README.md)、[开发预览登记](../contributing/dev-preview-onboarding.md) |
| AI 助手、访问保护和流量处置 | [助手专题](../product/assistant/README.md)、[流量防护](../operations/observability/traffic-defense.md) |

## 源码复核

按[登录系统与流程图同步](../contributing/domains.md#登录系统与流程图同步)更新下方记录。源码变化影响真实用户操作或边界时，同时检查公开页的流程图、各平台入口和中英文说明。技术细节在其所属文档更新。实现、部署和验收的状态分别记录。

安装端的「我的」提供当前账号。工具页与账号管理页分别建立对应的网页会话。切换账号或退出时，旧页面的交接结果和未完成的资料编辑随原身份失效。网络暂时不可用时保留可重试的状态，服务端确认凭据无效后清除对应会话。iOS、Android 的旧版安全存储在迁移成功后再移除旧键。Windows 分块保存超过单条容量的凭据，鸿蒙串行读写，macOS 使用系统认证会话接收本次登录的回跳。

微信和抖音小程序打开「我的」时复核当前账号。微信工具页遇到手机号验证或绑定分支时可续接「我的」中的原流程，延迟到达的网页退出消息必须与当前账号匹配。

抖音小程序在「我的」登录前检查协议勾选状态。尚未同意时会弹出确认，可分别打开用户协议和隐私政策。取消会返回账号页，确认后才继续登录。已有账号验证、第三方身份绑定和会话规则沿用原流程。

Agent 的追问状态随当前账号的私有对话保存。恢复父轮时，服务端同时核对账号、对话、父请求和 30 天保留期限。状态可记录选手和项目、纪录截止日、赛事列表顺序，以及用户描述的手表补传编号与回执；切换话题时会清除上一轮的隐式引用。

聊天的模型菜单按 API 识别的访问地区和已配置的模型生成。中国大陆及无法确定地区的请求只能选择可用的其他模型。服务端在收件、处理队列中的补充消息和选择备用模型时也校验地区。账号绑定与对话归属仍按当前登录身份核对。

从首页桌宠进入聊天时，客户端为当前身份新建空对话，历史对话和原草稿仍可从侧栏访问。公式追问可在同一对话中保留用户给出的原式、镜像结果和所选计算项；恢复这些数据时沿用父请求的账号与会话校验。

安装端通知设备由[共享控制器](../../core/packages/app-ui/src/inbox-push.ts)随账号会话登记。退出登录或切换账号时先停止原设备会话，再撤销设备登记。撤销可在账号会话已清除后使用该安装实例的凭据完成，这个凭据只用于撤销登记。网页详情和报名仍通过既有账号回跳和订单接口。

比赛的主动放弃、实际完赛时间和智能魔方迟连记录归属于原有参赛席位或对局。赛场查询按登录账号核对参赛席位。开赛后，席位对应的已发放打乱可在检录前查看，实时赛场订阅凭据须在检录后取得。普通魔方视频监督赛的检录还会核对本席位的摄像头状态。

安装端游客可在允许系统通知后订阅比赛公示，默认按 IP 所在国家或地区匹配，也可以自行选择。登录、切换账号和退出时会重新同步设备订阅，账号消息与管理员告警按接收者权限发送。

比赛裁判池按机构成员身份领取任务，已报名的选手不能领取本赛事的监督任务。赛事对局保留赛事归属，裁判账号删除后，分配到该账号的引用置空。成绩裁决和证据读取使用比赛角色权限。

正式比赛写入通过官网 HttpOnly 会话取得 [比赛签名凭证](../product/cubing/online-competition-tracker.md#正式比赛写入)。现有网页登录会在会话刷新后补发签名。报名付款和榜单读取使用各自的接口。

网站首页公告的关闭记录随账号设置同步。同一账号在不同设备关闭的公告取并集，合并账号时也保留双方的关闭记录。游客记录保存在浏览器。

<!-- auth-doc-review
{
  "fingerprint": "b1e0a6ad09d2d008d05ee9a150afa4631d2829edba4bcd4b91d7eaa00a2a2b30",
  "reason": "Reviewed the merged competition write gateway and its authenticated-session requirement, mini-program avatar refresh on account changes, administrator-only device tools, and isolation of guest settings. Harmony release product detection preserves the installed origin; the mini-program album capability check only handles local video saving. Homepage notice dismissals now follow the signed-in account across devices and are combined when accounts merge. Reviewed the installed update notice, storefront lookup and native store launch. They use the distribution channel, installed build and storefront, independently of CubeRoot sign-in, web-session tickets and account switching. The Apple release lookup now imports the numeric version comparator through the public shared package. It still checks only storefront and installed version, with credentials omitted."
}
-->
