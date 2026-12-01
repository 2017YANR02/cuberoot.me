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

从首页桌宠进入聊天时，客户端为当前身份新建空对话，历史对话和原草稿仍可从侧栏访问。公式追问可在同一对话中保留用户给出的原式、镜像结果和所选计算项；恢复这些数据时沿用父请求的账号与会话校验。

安装端通知设备由[共享控制器](../../core/packages/app-ui/src/inbox-push.ts)随账号会话登记。退出登录或切换账号时先停止原设备会话，再撤销设备登记。撤销可在账号会话已清除后使用该安装实例的凭据完成，这个凭据只用于撤销登记。网页详情和报名仍通过既有账号回跳和订单接口。

<!-- auth-doc-review
{
  "fingerprint": "511e8b5ee9b8381260efa061dc1c8c9492d9761af9ce96b7d7644aa142277829",
  "reason": "Reviewed Agent query scopes against the account, conversation, parent request and expiration checks used to restore private context. Reviewed the account and privacy entry points for the Douyin consent confirmation. Updated the public bilingual sign-in guidance and recorded the separate policy links. Competition follow requests extend the shared HTTP method type. Reviewed the isolated legacy competition review redirect, weekly arena route registration and schema, and installed-client timer state changes. Sign-in, session handoff and identity binding remain unchanged. Weekly Arena entries, attempts and device reports are removed by account deletion through foreign keys. The existing merge guard stops merges that would discard a source account\u2019s weekly entries. Reviewed the home and chat composer glass classes against guest draft capture, sign-in return and WCA binding. The changes affect how the inputs are painted. Both forms still use their existing submission handlers. Reviewed the shared installed inbox controller and server device registration. Registration uses the signed-in session and binds to the current account. Logout stops local push, and installation credentials revoke the old binding even after session removal. The desktop and mobile adapters use the shared lifecycle. Reviewed the public competition registration view switch and its return URL, which keeps the selected event and session without changing sign-in, admission or payment authorization. Reviewed the home pet and chat entry against owner-scoped drafts, and formula operands against the existing private parent-request checks. Competition table rendering and export read the displayed answer within the same conversation. Reviewed native credential migration and storage, provider callbacks, session refresh, app-to-web account handoff, account switches during profile and calendar edits, purchase attribution, and Mini Program session checks and login continuation. Updated the public App calendar and WeChat verification paths in both languages. Reviewed the integrated glass controls on the landing composer and competition review tabs; submission, account ownership and access checks use the existing handlers."
}
-->
