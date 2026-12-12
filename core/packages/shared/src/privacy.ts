/** Canonical agreement and privacy copy, shared by Web and native Mini Programs. */
export type PrivacyNode = { zh: string; en: string } | {
  tag: 'h1' | 'h2' | 'p' | 'ul' | 'li' | 'a';
  id?: string;
  className?: string;
  href?: string;
  target?: string;
  rel?: string;
  children: readonly PrivacyNode[];
};
export const TERMS_SECTIONS: readonly PrivacyNode[] = [
  {
    "tag": "h2",
    "id": "services",
    "children": [
      {
        "zh": "服务范围",
        "en": "Services"
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "上海魔方根科技有限公司通过 CubeRoot 网站、官方 App 和小程序提供计时、训练、比赛资料、社区及教学服务。你可以直接使用公开工具和 App 离线计时器。",
        "en": "Shanghai CubeRoot Technology Co., Ltd. provides timing and training tools, competition information, community spaces and teaching services through the CubeRoot website, apps and Mini Programs. Public tools and the offline app timer are available without an account."
      }
    ]
  },
  {
    "tag": "h2",
    "id": "account",
    "children": [
      {
        "zh": "账号注册与管理",
        "en": "Your account"
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "注册时，请阅读并同意本协议及《隐私政策》。请使用你有权使用的登录方式。已有账号的用户可以在验证身份后绑定新的登录方式，以便继续使用原账号的资料及会员权益。",
        "en": "To register, read and agree to this agreement and the Privacy Policy. Use a sign-in method you control. If you already have an account, you can verify your identity and link a new sign-in method to keep your profile and membership."
      }
    ]
  },
  {
    "tag": "h2",
    "id": "conduct",
    "children": [
      {
        "zh": "社区内容与使用规范",
        "en": "Community content and conduct"
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "发布帖子、复盘、图片或教学资料时，请确认你有权分享这些内容，并尊重他人的著作权、肖像权和隐私。请依法使用服务，不得发布违法或有害内容、冒用他人身份或干扰服务运行。",
        "en": "When posting discussions, reconstructions, images or teaching materials, make sure you have the right to share them. Respect other people’s copyright, likeness and privacy. Use the service lawfully. Do not publish unlawful or harmful content, impersonate others or disrupt the service."
      }
    ]
  },
  {
    "tag": "h2",
    "id": "membership",
    "children": [
      {
        "zh": "会员与订阅",
        "en": "Membership and subscriptions"
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "购买前请核对账号、价格、有效期和续费方式。通过 Apple 或 Google Play 订阅的会员，请在相应商店管理或取消续费。卸载 App 或注销 CubeRoot 账号不会取消商店订阅。",
        "en": "Before purchasing, check the account, price, membership period and renewal terms. Manage or cancel Apple and Google Play subscriptions in the store where you subscribed. Uninstalling the app or deleting your CubeRoot account does not cancel a store subscription."
      }
    ]
  },
  {
    "tag": "h2",
    "id": "deletion",
    "children": [
      {
        "zh": "服务调整与账号注销",
        "en": "Service changes and account deletion"
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "我们可能因维护、平台规则或安全需要调整功能。你可以随时停止使用服务，或前往网站的账号管理申请注销。有关注销后公开内容、交易凭证及备份的处理，请查看《隐私政策》。",
        "en": "Features may change for maintenance, platform requirements or security. You may stop using CubeRoot at any time or request deletion in account settings on the website. The Privacy Policy explains what happens to public content, transaction records and backups after deletion."
      }
    ]
  },
  {
    "tag": "h2",
    "id": "contact",
    "children": [
      {
        "zh": "联系我们",
        "en": "Contact"
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "如对本协议有疑问，请发邮件至 ",
        "en": "For questions about this agreement, email "
      },
      {
        "tag": "a",
        "href": "mailto:yrmfxc@gmail.com",
        "children": [
          {
            "zh": "yrmfxc@gmail.com",
            "en": "yrmfxc@gmail.com"
          }
        ]
      },
      {
        "zh": "。",
        "en": "."
      }
    ]
  }
];

export const PRIVACY_INTRO: PrivacyNode = {
  "tag": "p",
  "children": [
    {
      "zh": "本政策适用于 CubeRoot 网站、官方 App（Android、iOS、HarmonyOS、Windows 和 macOS）以及微信与抖音小程序，包括其中打开的 CubeRoot 在线页面。各端可用功能和系统权限可能不同；下文按功能说明数据处理，不表示每个平台都提供全部功能。App 的核心离线计时无需登录；账号、社区、教学、订单等在线功能会按你的操作处理相应数据。",
      "en": "This policy covers the CubeRoot website, official apps for Android, iOS, HarmonyOS, Windows and macOS, and WeChat and Douyin Mini Programs, including CubeRoot online pages opened within them. Features and system permissions vary by platform; the descriptions below do not mean every platform offers every feature. Core offline timing works without sign-in. Account, community, teaching, order and other online features process the relevant data when you use them."
    }
  ]
};

export const PRIVACY_SECTIONS: readonly PrivacyNode[] = [
  {
    "tag": "h2",
    "id": "privacy-policy",
    "children": [
      {
        "zh": "离线计时与设备权限",
        "en": "Offline timing and device permissions"
      }
    ]
  },
  {
    "tag": "ul",
    "children": [
      {
        "tag": "li",
        "children": [
          {
            "zh": "普通离线计时的记录、打乱、罚时、备注和偏好设置保存在设备本地，不因登录而自动上传或跨设备同步。主动分享、发布或参加联网对战时，相关数据按下文所述发送。",
            "en": "Ordinary offline solve records, scrambles, penalties, comments and preferences stay on your device; signing in does not automatically upload or synchronize them. When you choose to share, publish or join an online battle, the relevant data is transmitted as described below."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "App 会读取网络连接状态，用于显示在线或离线状态以及安排比赛打乱刷新。",
            "en": "The app reads network connection status to show whether the device is online or offline and to schedule competition-scramble refreshes."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "App 会自动从 CubeRoot API 下载公开的三阶比赛打乱，并在设备上最多缓存 50 条、最长 7 天。请求不会包含你的计时记录、备注或设置；服务器会处理并记录 IP 地址、设备或客户端类型等标准请求信息，用于提供服务、安全防护和故障诊断。",
            "en": "The app automatically downloads public 3×3 competition scrambles from the CubeRoot API and caches at most 50 on the device for up to seven days. Requests do not include your solve times, comments, or settings. The server processes and logs standard request information such as IP address and device or client type to deliver the service, protect it, and diagnose failures."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "普通计时不需要摄像头或麦克风。你主动使用音视频通话、拍摄或媒体上传时，相应页面可能请求系统权限或打开文件选择器；拒绝不会影响普通计时。Android 11 及以下版本可能把蓝牙扫描兼容授权显示为定位权限，计时器不使用扫描结果推断位置。地区资料和服务器 IP 地域处理与蓝牙扫描无关，详见下文。",
            "en": "Ordinary timing does not require a camera or microphone. When you choose audio/video calls, capture or media uploads, the relevant page may request system permissions or open a file picker; declining does not affect ordinary timing. Android 11 and earlier may present Bluetooth scanning compatibility access as a location permission; the timer does not infer location from scan results. Profile regions and server-side IP region processing are separate from Bluetooth scanning and are described below."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "只有在你点击连接智能魔方后，App 才会请求附近设备或蓝牙权限，扫描并连接你选择的兼容魔方。蓝牙扫描不用于确定或记录位置；拒绝授权不会影响普通计时。",
            "en": "Only after you tap Connect smart cube does the app request Nearby devices or Bluetooth access to scan for and connect to a compatible cube you select. Bluetooth scanning is not used to determine or record location, and denying access does not affect ordinary timing."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "连接期间，App 在设备本地读取并处理魔方名称、蓝牙地址、转动和状态，用于协议解密、显示打乱进度和自动计时。扫描列表与连接地址不会自动上传或写入成绩库，断开连接或关闭 App 后从运行内存清除。成绩会在本机保存转动记录、设备型号和名称；开启“记录姿态”时也保存该次还原的姿态轨迹，用于复盘。设备名称可能含设备标识。你可以在设置中关闭姿态记录，也可以删除对应成绩。",
            "en": "While connected, the app processes the cube name, Bluetooth address, turns, and state locally for protocol decryption, scramble progress, and automatic timing. Scan results and connection addresses are not automatically uploaded or written to the solve database and are cleared from runtime memory after disconnection or app exit. Solves retain turns, device model and name locally; when Record orientation is enabled, they also retain that solve’s orientation track for replay. Device names may contain device identifiers. You can turn off orientation recording in Settings or delete the corresponding solve."
          }
        ]
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "纪录订阅与通知",
        "en": "Record subscriptions and notifications"
      }
    ],
    "id": "notifications"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "纪录订阅在网站与 App 共用，可在「消息」调整项目、单次/平均、纪录级别和地区。绑定 WCA 后，本人纪录自动纳入。邮件通过既有邮件服务发送到已验证邮箱，并尊重邮件总开关。Android 推送仅在服务已配置、你同意推送用途且允许系统通知后启用；拒绝不影响计时和站内消息，可在系统设置关闭通知。",
        "en": "Record subscriptions are shared by the website and apps. In Notifications you can choose events, single/average, record levels and regions. Records belonging to your linked WCA identity are included automatically. Email uses the existing email service, a verified address and your email switch. Android push starts only when configured, after your consent and system notification permission. Declining does not affect timing or the inbox; system settings let you disable notifications."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "开启 Android 推送后，即使你没有操作 App 或已切到后台，CubeRoot 也可能根据你绑定的 WCA 身份、订阅的纪录及比赛提醒设置，向对应设备发送通知。为匹配收件设备，CubeRoot 将安装标识和推送标识与账号或访客订阅设置关联。推送服务可能在后台使用推送标识、设备和应用信息、网络连接状态来接收消息、恢复连接和反馈送达结果。选择「暂不」或拒绝通知不影响计时。真题打乱和在线工具仍会按需联网。",
        "en": "When you enable Android notifications, CubeRoot may send alerts based on your linked WCA identity, record subscriptions and competition reminders even while the app is idle or in the background. CubeRoot links installation and push identifiers to your account or guest preferences to route notifications. Push services may use push identifiers, device and app information, and network status in the background to receive messages, reconnect and report delivery. Choosing “Not now” or denying notifications does not affect timing. Competition scrambles and online tools still use the network as needed."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "服务器保存账号与设备推送标识的绑定；定期清理连续 30 天未刷新的绑定和 7 天前的投递队列条目。退出此 App 时关闭本机推送并撤销绑定；断网时在安全存储保留仅能撤销该设备的凭据，联网后重试。删除账号会删除设备绑定。已经交给系统或厂商的通知可能仍在队列中。开启系统推送时，iOS 和 macOS 使用 Apple APNs，鸿蒙使用华为 Push Kit，支持推送的 Windows 安装包使用 Microsoft WNS。相应服务处理应用标识、设备 token 或通道地址、消息编号以及用于核对收件账号的标识。推送服务还处理用于展示的发送者、标题和消息正文，例如比赛成绩、评论和私信。锁屏预览遵循设备的系统设置。可在系统设置中关闭通知。",
        "en": "The server stores the account-to-push-device binding and periodically removes bindings not refreshed for 30 days and delivery queue entries older than seven days. Signing out stops local push and revokes the binding. Offline, secure storage retains a credential that can only revoke that device, for retry when online. Account deletion removes device bindings. Notifications already handed to the system or manufacturer may remain queued. When system push is enabled, iOS and macOS use Apple APNs, HarmonyOS uses Huawei Push Kit, and supported Windows packages use Microsoft WNS. The relevant provider handles the app identifier, device token or channel address, notification ID, and a recipient identifier for account matching. The provider also processes the sender, title and message text shown in the alert, such as competition results, comments or private messages. Lock screen previews follow your device settings. You can turn off notifications in system settings."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "微信小程序中，只有点击连接外接计时器后才会使用蓝牙；只有点击启动 Stackmat 音频输入后才会申请麦克风权限。有线输入音频在本机实时解码，不上传音频。设备名称、计时状态与读数通过短时内存中继交给网页计时器；断开连接后停止采集，录音中断或达到 10 分钟上限后需重新连接。拒绝权限不影响普通计时。",
        "en": "In the WeChat Mini Program, Bluetooth is used only after you choose to connect an external timer; microphone permission is requested only when you start Stackmat audio input. Wired audio is decoded locally and is not uploaded. The device name, timer state, and reading are passed to the web timer through a short-lived in-memory relay. Disconnecting stops capture; reconnect after an interruption or the 10-minute recording limit. Denying permission does not affect ordinary timing."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "在 Android 上使用视频复盘时，点「录制」会请求摄像头和麦克风权限，用于拍摄还原过程和录制同期声音。拒绝摄像头权限后，你仍可通过系统文件选择器选取已有视频。App 在本机处理所选视频，录制完成后会尝试把 MP4 保存到系统相册的 DCIM/CubeRoot 目录。Android 8 和 9 还会请求写入外部存储权限，Android 10 及以上通过系统媒体库保存。你可以在相册中删除保存的视频。",
        "en": "When you choose Record in Video review on Android, the app requests camera and microphone access to record your solve with sound. If you deny camera access, you can still choose an existing video through the system file picker. The app processes the selected video on your device. After recording, it tries to save the MP4 to DCIM/CubeRoot in your gallery. Android 8 and 9 also request permission to write to external storage. Android 10 and later use the system media library. You can delete saved videos from your gallery."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "本地视频复盘不会自动上传原视频。登录后主动选择「分享复盘和原视频」时，App 会把复盘数据和原视频上传到服务器，生成分享链接。持有链接的人可以查看视频及其中的画面和声音。删除相册中的视频不会撤回已分享的内容。",
        "en": "Local video review does not automatically upload your original video. If you sign in and choose to share the review and original video, the app uploads both to the server to create a link. Anyone with the link can see and hear the recording. Deleting the video from your gallery does not revoke the shared content."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "Android App 的 Stackmat 音频计时功能在你主动连接时申请麦克风权限。该功能的输入音频用于在本机解码计时器信号，不上传音频；断开音频计时器时停止采集并释放音频输入。拒绝麦克风权限不影响触摸普通计时和本地历史记录。",
        "en": "The Android app requests microphone permission for Stackmat audio timing when you choose to connect an audio timer. Audio captured by this feature is decoded on your device to read timer signals and is not uploaded. Disconnecting the audio timer stops capture and releases the audio input. Denying microphone permission does not affect ordinary touch timing or local solve history."
      }
    ]
  },
  {
    "tag": "h2",
    "id": "android-push-sdks",
    "children": [
      {
        "zh": "Android 推送 SDK 清单",
        "en": "Android push SDKs"
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "支持推送的 Android 版本在你同意推送说明并允许系统通知后启用相应服务。安装包配置了手机厂商推送通道时，还会使用对应厂商的推送 SDK 投递通知并反馈送达结果。这些服务会处理推送令牌或标识、消息编号，以及登录时用于核对收件账号的标识。通知可能包含发送者、标题和正文。你可以在 App 的「消息」中调整订阅，或在系统设置中关闭通知。",
        "en": "On Android builds that support push, the relevant services start after you accept the push notice and allow system notifications. Builds with a manufacturer push channel also use the manufacturer’s SDK to deliver alerts and report delivery. These services process push tokens or identifiers, notification IDs and, when you are signed in, an identifier to match the recipient account. Alerts may include the sender, title and message. Manage subscriptions in Notifications or turn off notifications in system settings."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "个推消息推送 SDK 及核心组件由每日互动股份有限公司提供。为识别接收设备、投递通知和反馈结果，个推会处理推送标识（CID）、设备标识（GID）、设备品牌和型号、系统版本、OAID、Android ID，以及运营商、Wi-Fi 连接、SSID、BSSID 和 DHCP 等网络信息。可选设备标识和位置相关信息的处理范围取决于应用配置和系统授权。应用关闭了个推的智能推送、应景推送、应急推送和跨应用链路合并功能。 ",
        "en": "The Getui push SDK and its core component from Daily Interactive Co., Ltd. identify the receiving device, deliver alerts and report delivery. They process push identifiers (CID), device identifiers (GID), device brand and model, OS version, OAID, Android ID and network details such as carrier, Wi-Fi connection, SSID, BSSID and DHCP data. Processing of optional device identifiers and location-related data depends on the app configuration and system permissions. CubeRoot disables Getui’s personalized, location-based and emergency push features and cross-app connection sharing. "
      },
      {
        "tag": "a",
        "href": "https://docs.getui.com/privacy/",
        "target": "_blank",
        "rel": "noopener noreferrer",
        "children": [
          {
            "zh": "个推隐私政策",
            "en": "Getui privacy policy"
          }
        ]
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "个推附带中互智安（北京）科技有限公司的卓信 ID SDK。它在被调用时生成用于防范欺诈的可变匿名标识，可能处理设备厂商、型号、系统、联网方式和状态、屏幕亮度、电池状态、所在地区，以及常见应用的名称、包名、版本、安装和更新时间。 ",
        "en": "Getui includes the ZX ID SDK from Zhonghu Zhian (Beijing) Technology Co., Ltd. When called, it generates a rotating anonymous identifier to help prevent fraud. It may process the device manufacturer, model, OS, network type and status, screen brightness, battery status, region, and the names, package names, versions, installation details and update times of common apps. "
      },
      {
        "tag": "a",
        "href": "https://zxid.mobileservice.cn/privacy",
        "target": "_blank",
        "rel": "noopener noreferrer",
        "children": [
          {
            "zh": "卓信 ID 隐私政策",
            "en": "ZX ID privacy policy"
          }
        ]
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "华为渠道的 Android 版启用离线推送时，还会使用华为软件技术有限公司的华为推送 SDK（HMS Push Kit）。即使应用已与个推断开连接，个推也可通过该通道投递通知并接收送达回执。华为推送 SDK 处理应用基本信息、设备型号、操作系统和网络信息。系统设置、应用匿名标识（AAID）、运营商、Wi-Fi 名称（SSID）和 IP 地址由华为推送 SDK 在本机处理，不会由该 SDK 上传至华为服务器。在非华为设备上，SDK 可能启动 HMS Core。 ",
        "en": "Android builds distributed through Huawei also use Huawei Push Kit from Huawei Software Technologies Co., Ltd. when offline push is enabled. Getui can use this channel to deliver alerts and receive delivery receipts even when the app is disconnected from Getui. The SDK processes basic app information, device model, operating system and network information. It processes system settings, the anonymous app identifier (AAID), carrier, Wi-Fi name (SSID) and IP address only on the device. It may start HMS Core on non-Huawei devices. "
      },
      {
        "tag": "a",
        "href": "https://developer.huawei.com/consumer/cn/doc/HMSCore-Guides/sdk-data-security-0000001050042177/",
        "target": "_blank",
        "rel": "noopener noreferrer",
        "children": [
          {
            "zh": "华为推送 SDK 隐私声明",
            "en": "Huawei Push SDK privacy statement (Chinese)"
          }
        ]
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "App、小程序与账号数据",
        "en": "App, Mini Program, and account data"
      }
    ],
    "id": "accounts"
  },
  {
    "tag": "ul",
    "children": [
      {
        "tag": "li",
        "children": [
          {
            "zh": "当 Apple 登录已开放且你主动选择登录或绑定时，服务器会验证 Apple 返回的凭据，保存 Apple 账号标识和加密的授权令牌，用于维护绑定和撤销授权。此流程不保存 Apple 返回的姓名或邮箱，也不按邮箱自动合并已有账号。解除 Apple 绑定或注销该账号时，需先完成 Apple 授权撤销；失败时会保留必要记录供你重试。",
            "en": "When Apple sign-in is available and you choose to sign in or link it, the server verifies Apple’s credentials and stores the Apple account identifier and encrypted authorization token to maintain the link and revoke authorization. This flow does not store the name or email returned by Apple or automatically merge accounts by email. Unlinking Apple or deleting that account requires successful Apple authorization revocation first; if it fails, necessary records are retained so you can retry."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "只有在你主动登录或绑定账号时，App 才会在系统浏览器打开 CubeRoot 网站的统一账号流程，使用当时已启用的邮箱、手机号或第三方登录方式。登录回到 App 时使用短时、单次使用且与本次请求绑定的换票；账号绑定在独立浏览器会话中完成。长期会话凭证不会放入网址。",
            "en": "Only when you choose to sign in or link an account does the app open CubeRoot’s shared account flow in the system browser, using the email, phone, or third-party sign-in methods currently enabled. Sign-in returns to the app through a short-lived, single-use handoff ticket bound to that request; account linking takes place in a separate browser session. Long-lived session tokens are never placed in URLs."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "登录后，iOS 和 Android App 将会话凭证和账号资料保存在由 Keychain 或 Keystore 保护的安全存储中，其他宿主使用相应的系统安全存储。App 向 CubeRoot API 校验账号并按需刷新凭证。登录本身不会上传普通离线计时的记录、备注和设置；在线功能的数据另行保存到服务器。",
            "en": "After sign-in, the iOS and Android apps keep session credentials and account profiles in storage protected by Keychain or Keystore; other hosts use their corresponding secure storage. The app validates the account with the CubeRoot API and refreshes credentials as needed. Signing in itself does not upload ordinary offline solve records, comments or settings; online features separately store their data on the server."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "只有在你点击“微信登录”后，小程序才会调用微信登录能力，并将一次性登录凭证发送到 CubeRoot 服务器。服务器与微信交换账号标识，用同一开放平台下的 UnionID 识别你在网站与小程序中的同一账号。",
            "en": "Only after you tap WeChat sign-in does the Mini Program request a one-time login code and send it to the CubeRoot server. The server exchanges it with WeChat and uses the UnionID under the same WeChat Open Platform account to recognize the same CubeRoot account across the website and Mini Program."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "只有在你点击“抖音登录”后，抖音小程序才会将一次性登录凭证发送到 CubeRoot 服务器，由服务器换取抖音 openid。未绑定身份需由你明确选择创建账号或验证并绑定原账号，不会按昵称或其他资料猜测合并账号。",
            "en": "Only after you tap Douyin sign-in does the Douyin Mini Program send a one-time login code to the CubeRoot server, which exchanges it for a Douyin openid. An unlinked identity requires you to explicitly create an account or verify and link an existing one. Accounts are never merged by guessing from names or other profile data."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "小程序不请求你的微信或抖音昵称和头像。微信首次未绑定时，你可以主动选择手机号实时验证授权。服务器向微信验证一次性凭证及所属小程序、当前微信用户，用取得的手机号查找原账号；你确认后才将手机号和微信绑定至同一账号。手机号未匹配时不会自动注册，也不会自动合并两个账号。拒绝或无法授权时可使用其他方式登录原账号，不影响公开工具和普通计时。抖音不请求手机号。",
            "en": "The Mini Programs do not request your WeChat or Douyin nickname or avatar. For an unlinked WeChat identity, you may choose real-time phone authorization. The server verifies the one-time credential, app and current WeChat user with WeChat, then uses the phone number to find an existing account. Phone and WeChat identities are linked to one account only after confirmation. No match never triggers automatic registration, and two accounts are never merged automatically. If authorization is declined or unavailable, other existing-account sign-in methods remain available; public tools and ordinary timing are unaffected. Douyin does not request a phone number."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "未完成的微信手机号认证资料仅在服务器的短期认证记录中保留，15 分钟过期并定期清理；成功后只在原账号身份表保存必要的手机号与微信标识，直到换绑、解绑或注销按对应流程删除。小程序不持久化手机号授权码或待确认票据；登录后在本地保存 CubeRoot 会话凭证和账号资料，用于保持登录状态。",
            "en": "Unfinished WeChat phone verification data is held only in short-lived server authentication records, expiring after 15 minutes with periodic cleanup. After completion, necessary phone and WeChat identifiers remain in the existing account identity table until replacement, unlinking or account deletion removes them through the corresponding flow. The Mini Program does not persist phone authorization codes or pending tickets; after sign-in it stores the CubeRoot session token and account profile locally to maintain the session."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "小程序原生外壳不包含广告或分析 SDK，也不调用定位、摄像头、相册或通讯录权限。主动搜索智能魔方或外接计时器时才使用蓝牙；主动启动 Stackmat 音频计时时才请求麦克风授权，在本机解码且不上传音频，断开后停止采集。拒绝授权不影响普通计时。",
            "en": "The native Mini Program shell contains no advertising or analytics SDK and does not access location, camera, photo library, or contacts. Bluetooth is used only when you search for a smart cube or external timer. Starting Stackmat audio timing requests microphone permission for local decoding without uploading audio; collection stops on disconnect. Declining permission does not affect ordinary timing."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "连接期间，小程序读取兼容魔方发送的转动、状态、电量和姿态数据，并通过仅保存在服务器内存中的短时中继实时交给网页计时器。扫描列表、蓝牙地址和实时魔方数据不会写入数据库；断开连接或会话结束后，中继状态会被清除。",
            "en": "While connected, the Mini Program reads moves, cube state, battery level, and orientation sent by the compatible cube, then delivers them to the web timer through a short-lived relay held only in server memory. Scan results, Bluetooth addresses, and live cube data are not written to the database; relay state is cleared after disconnection or session end."
          }
        ]
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "网页内容与跨端登录",
        "en": "Web content and cross-platform sign-in"
      }
    ],
    "id": "web-sign-in"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "App 的工具和账号页面以及小程序中的部分功能使用 CubeRoot 在线页面。已登录时，可通过短时、单次使用的换票使网页识别同一账号，长期会话凭证不会放入网址。这些页面产生的账号资料、内容、订单和使用记录同样受本政策约束，不属于“全部仅在本地”的离线计时数据。",
        "en": "App tools and account pages, and some Mini Program features, use CubeRoot online pages. A short-lived, single-use handoff ticket can let these pages recognize the signed-in account; long-lived session tokens are not placed in URLs. Account details, content, orders and usage records from these pages are covered by this policy and are separate from local-only offline timing data."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "在线功能收集的信息与用途",
        "en": "Information collected by online features and its uses"
      }
    ],
    "id": "online-features"
  },
  {
    "tag": "ul",
    "children": [
      {
        "tag": "li",
        "children": [
          {
            "zh": "账号与资料：处理你提供或绑定的姓名、昵称、邮箱、手机号、头像、CubeRoot 用户标识、WCA 标识和第三方账号标识，以及你填写的生日、性别、国家、地区和城市，用于登录验证、展示资料、账号管理和提供相关功能。地区资料属于大致位置，并非 GPS 精确定位。",
            "en": "Accounts and profiles: we process names, nicknames, email addresses, phone numbers, avatars, CubeRoot user IDs, WCA IDs and linked third-party account IDs, plus any birth date, gender, country, region and city you provide, for authentication, profile display, account management and related features. Profile regions describe coarse location, not precise GPS location."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "内容与交流：保存你上传或发布的图片、视频、音频、文章、帖子、回复、笔记、答题内容和评价，以及师生消息的发送方、接收方和正文，用于存储、展示、交流和内容管理。公开发布的内容及作者信息可被其他用户查看；师生交流内容向相应参与者提供。请勿在公开内容中包含不希望公开的个人信息。",
            "en": "Content and communication: we store uploaded or published images, videos, audio, articles, posts, replies, notes, answers and reviews, as well as senders, recipients and text of teacher–student messages, for storage, display, communication and content management. Public content and author information can be viewed by other users; teacher–student communication is provided to the relevant participants. Do not include personal information you do not want public in public posts."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "生成合成内容：发布或转发利用深度学习、虚拟现实、生成式人工智能等技术制作的非真实内容时，请在显著位置标明内容经过生成或合成。不得将合成内容冒充真实记录，也不得利用这些技术制作或传播虚假新闻及其他法律法规禁止的信息。违反上述要求时，CubeRoot 可视情况添加标识、移除内容或限制相关账号的发布功能。",
            "en": "Generated and synthetic content: when publishing or sharing non-authentic content created using deep learning, virtual reality, generative AI or similar technologies, clearly label it as generated or synthetic. Do not present synthetic content as an authentic record or use these technologies to create or spread false news or other prohibited information. CubeRoot may label or remove the content or restrict the account’s ability to publish."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "为帮助读者识别 AI 生成或合成的内容，论坛编辑器会在你上传图片或视频时，在设备上检查文件元数据中的 AI 标识。服务器会独立检查收到的文件，也会检查通过文章配图和会员图库入口上传的图片。检出标识或未能完整核验时，编辑器会提醒你核对。核验不分析画面或声音，也不会为此将附件发送给第三方 AI 服务。文件经过转码等处理后可能丢失标识，未检出标识不能证明内容由人创作。",
            "en": "To help readers recognize AI-generated or synthesized content, the forum editor checks image and video metadata on your device when you upload a file. Our server independently checks the file it receives. It also checks images uploaded for articles or to the member gallery. The editor prompts you to review the file if a marker is found or the check is incomplete. We do not analyze images or sound or send attachments to a third-party AI service for this check. Processing such as transcoding can remove markers. Finding no marker does not establish that a person created the content."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "服务器记录每个附件的核验结果，包括检出标识、未检出标识或未能完整核验。结果与附件记录的保存期限相同。上传的原文件本身可能包含元数据，核验功能不会另存一份完整元数据。发布或编辑论坛正文时，我们根据帖子实际引用的站内公开图片和绑定的视频，记录是否检出标识。我们将这一结果与你的声明分开保存，两者都随帖子记录保留。从正文移除图片会更新帖子提示，但不会自动删除已上传的图片及其核验记录。",
            "en": "For each attachment, the server records whether it found a marker, found none or could not complete the check. We keep this result for as long as we keep the attachment record. The original file may contain metadata. We do not keep a separate copy of the full metadata for this check. When you publish or edit a forum post or reply, we record whether any public image embedded from CubeRoot or any attached video has a marker. We keep this result and your disclosure separately for as long as we keep the post record. Removing an image from the post updates the notice but does not automatically delete the uploaded image or its check result."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "发布或编辑论坛主题和回复时，你可以勾选或更改 AI 内容声明。你作出声明后，公开的帖子会显示“作者声明含 AI 生成内容”。如果你没有声明，但服务器检出了标识，读者会看到“附件含 AI 生成合成标识”。这项提示只说明文件中有标识，不代表你作了声明。相关提示也可能出现在动态、搜索结果、分享和通知摘要中。审核人员处理待审内容或举报时也可看到相应提示。",
            "en": "You can make or change your AI disclosure when posting or editing a topic or reply. Once the content is public, readers see “Author disclosed AI-generated content” if you made a disclosure. Otherwise, if the server found a marker, readers see “An attachment contains an AI generation or synthesis marker”. This describes the file and does not attribute a disclosure to you. Notices may also appear in feeds, search results, shared previews and notification summaries. Moderators can see the relevant notices when reviewing submissions or reports."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "音视频交流：主动加入音视频房间并启用摄像头、麦克风或屏幕分享时，媒体通过实时通信服务传输给房间参与者。实时传输不等于自动录制；当前通话流程没有自动录制存档。你另行上传的音视频文件则会保存到服务器，参与者也可能自行保存其接收到的内容。",
            "en": "Audio/video communication: when you join a room and enable your camera, microphone or screen sharing, media is transmitted to room participants through the real-time communication service. Live transmission is not automatic recording; the current call flow does not automatically archive recordings. Audio/video files you separately upload are stored on the server, and participants may independently save content they receive."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "联网对战与学习：保存房间参与者、昵称或关联 WCA 标识、回合成绩、罚时和对战历史，以及课程进度、播放位置、完成状态和学习记录，用于对战、回看和教学。普通离线计时记录不会因为这些功能存在而全部上传。",
            "en": "Online battles and learning: we store room participants, nicknames or linked WCA IDs, round results, penalties and battle history, plus course progress, playback position, completion status and learning records, to support battles, history and teaching. These features do not cause all ordinary offline solve records to be uploaded."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "订单与履约：保存订单、购买项目、金额、支付状态和交易关联标识，用于会员权益、订单查询、履约和售后。使用收货地址功能时，保存收件人、联系电话和地址；地址在服务器加密保存，但仍属于收集的数据。支付服务商按相应支付流程处理支付凭据。",
            "en": "Orders and fulfillment: we store orders, purchased items, amounts, payment status and transaction references to provide membership benefits, order history, fulfillment and after-sales support. Shipping-address features store recipient names, contact phone numbers and addresses. Addresses are encrypted on the server but are still collected data. Payment providers handle payment credentials through the applicable payment flow."
          }
        ]
      },
      {
        "tag": "li",
        "children": [
          {
            "zh": "客服与反馈：保存反馈正文、联系方式、相关账号、客服对话，以及你附加的截图或视频。反馈还可能附带当前页面、语言、主题、窗口尺寸和浏览器信息，帮助重现问题、回复和排查故障。",
            "en": "Support and feedback: we store feedback text, contact details, the relevant account, support conversations and any screenshots or videos you attach. Feedback may also include the current page, language, theme, viewport size and browser information to help reproduce problems, respond and troubleshoot."
          }
        ]
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "请求日志、诊断与分析",
        "en": "Request logs, diagnostics and analytics"
      }
    ],
    "id": "diagnostics"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "访问在线服务时，服务器日志会记录 IP 地址、时间、请求路径及查询参数、来源页面、客户端信息、响应状态和请求耗时。查询参数可能包含你在应用内输入的搜索词。IP 地址可用于判断大致地域、安全限流和流量来源分析，不用于获取 GPS 精确位置。启动与错误诊断会处理事件标识、错误代码或消息、页面、网络状态和设备环境；这些信息用于维护服务、排查故障和改善性能。",
        "en": "When you access online services, server logs record IP addresses, timestamps, request paths and query parameters, referring pages, client information, response status and request duration. Query parameters may include searches you enter within the app. IP addresses may be used for coarse region checks, security rate limiting and traffic-source analysis, not precise GPS location. Startup and error diagnostics process event IDs, error codes or messages, pages, network status and device environment to maintain the service, investigate failures and improve performance."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "我们使用账号、购买和产品使用记录进行用户、会员、订单及功能使用统计，使用请求日志分析流量和服务状态。全站 Web 产品分析默认启用，包括登录用户和匿名访客，记录页面类型、入口曝光与点击、功能使用、语言及屏幕分类；登录后关联账号以统计跨日频率，未登录时只关联短期会话。分析事件不记录输入内容、完整网址或 IP，原始事件有效期为 30 天，到期后由定时任务分批清理。不再使用产品分析授权开关；浏览器的 DNT / GPC 隐私信号仍会停止采集。Vercel Web Analytics 是独立服务，本次产品分析不启用该服务。",
        "en": "We use account, purchase and product-interaction records for user, membership, order and feature-use statistics, and request logs to analyze traffic and service health. Website product analytics is enabled by default for signed-in users and anonymous visitors. It records page categories, entry impressions and clicks, feature usage, language and screen category. Signed-in activity is linked to your account for cross-day frequency; anonymous activity is linked only to a short-lived session. Analytics events contain no input contents, full URLs or IP addresses. Raw events expire after 30 days and are removed by scheduled batch cleanup. Product analytics no longer uses a consent toggle. Browser DNT / GPC privacy signals still disable collection. Vercel Web Analytics is a separate service and is not enabled by this product analytics feature."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "上述数据可能通过账号、内容作者、订单、请求或设备信息与你关联。加密保存或汇总展示不代表原始数据已匿名化。CubeRoot 不将这些数据与其他公司的数据结合用于定向广告或广告效果衡量，也不向数据经纪商提供这些数据。",
        "en": "The data described above may be linked to you through accounts, content authorship, orders, requests or device information. Encryption or aggregate display does not mean the source data is anonymous. CubeRoot does not combine this data with other companies’ data for targeted advertising or advertising measurement, or provide it to data brokers."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "服务提供方与信息共享",
        "en": "Service providers and sharing"
      }
    ],
    "id": "providers"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "为提供所选功能，数据会由相关的服务器托管、存储、邮件或短信、身份验证、支付、实时通信和通知服务处理。第三方登录只在你选择相应方式时进行；邮件和短信服务处理验证或通知所需的联系方式与内容，支付服务处理交易所需的信息，实时通信服务处理房间连接与媒体。公开内容会按发布范围展示给其他用户；订单与教学资料向履约、教学或管理所需的相关角色提供。Android 推送的服务方与数据范围见上文，不能据此认为 iOS 也集成了这些推送 SDK。",
        "en": "Relevant hosting, storage, email or SMS, authentication, payment, real-time communication and notification services process data to deliver the features you choose. Third-party sign-in occurs when you select that method. Email and SMS services process contact details and content needed for verification or notifications; payment services process transaction information; real-time communication services process room connections and media. Public content is shown according to its publication scope, while order and teaching information is available to the relevant fulfillment, teaching or administrative roles. Android push providers and their data scope are described above; this does not mean those push SDKs are integrated into iOS."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "AI 问答与质量监控",
        "en": "AI chat and quality monitoring"
      }
    ],
    "id": "ai"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "你发送的问题、必要的对话上下文和主动附加的图片会交给所配置的 AI 服务处理。CubeRoot 为排查错误和改进回答，保存已通过身份校验的问答文字及来源、页面入口、结果表和管理员复核备注 30 天；账号关联、时间、状态、耗时、图片数量、工具调用、模型用量、会话关联、主动评价及推荐链接点击记录保留 90 天，仅授权管理员可查看，读取和复核操作留有 90 天审计。无身份的每日汇总保留两年。数据库暂不可用时，完成记录在服务器受限目录中暂存，恢复后重放并删除，仍执行相同保留期限。监控不保存图片二进制、模型思考原文或完整上下文副本；识别到的常见密钥会遮盖，但问答文字仍可能包含个人信息，请勿发送密码等敏感信息。在线记录到期后按分钟分批清理，读取接口即时隐藏过期正文；账号注销会级联删除相关监控记录。备份按备份保留周期处理，恢复后需再次执行清理。",
        "en": "Your questions, necessary conversation context and attached images are processed by the configured AI service. To investigate errors and improve answers, CubeRoot retains authenticated chat text, sources, destinations, result tables and admin review notes for 30 days. Account links, timestamps, status, latency, image counts, tool calls, model usage, conversation links, voluntary ratings and destination clicks are retained for 90 days, accessible only to authorized administrators with access and review audits retained for 90 days. Anonymous daily totals are retained for two years. During database outages, completions are temporarily stored in a restricted server directory and replayed then removed, subject to the same retention periods. Monitoring does not retain image bytes, model reasoning text or copies of full conversation context. Recognized common credentials are redacted, but text may still contain personal information; do not submit passwords or other sensitive information. Expired online records are cleaned in batches every minute and expired text is hidden immediately by read APIs. Account deletion cascades to these monitoring records. Backups follow their backup retention cycle and cleanup must run again after restoration."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "为支持 Web 聊天排队、调整任务和中断恢复，私有会话另行保存原始消息、必要上下文、引用、附件标识、回答和工具检查点。会话接口按登录账号隔离，检查点不通过该接口返回；会话闲置 30 天后按小时清理，账号注销时级联删除。浏览器保存最近会话入口、草稿和未确认发送的数据，置顶会话继续保存在本机。关闭页面不会取消已经接收的任务，可使用停止按钮暂停任务与队列。",
        "en": "To support Web chat queues, task updates and recovery, private conversations separately retain original messages, necessary context, quotations, attachment references, answers and tool checkpoints. Conversation APIs isolate data by signed-in account and do not return checkpoints. Conversations are cleaned hourly after 30 days of inactivity and cascade-deleted when the account is deleted. Your browser stores recent conversation links, drafts and unconfirmed submissions; pinned chats remain stored locally. Closing the page does not cancel accepted work. Use Stop to pause the task and queue."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "服务器数据保留与管理",
        "en": "Server retention and controls"
      }
    ],
    "id": "retention"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "账号、已发布内容、消息、学习与对战记录、订单和客服记录按相关功能持续保存，不会因退出登录或卸载 App 而自动全部删除。不同数据采用不同的清理规则，没有适用于所有数据的统一自动删除期限。你可以通过功能内提供的编辑、删除、解绑和隐私设置管理数据，或联系下方邮箱提出查询、更正、导出或删除请求。账号注销按统一账号流程执行；公开内容、交易、客服及其他关联记录的处理范围需结合对应功能核实，不承诺注销会即时清除全部记录或备份。",
        "en": "Accounts, published content, messages, learning and battle history, orders and support records are retained for their respective features and are not all automatically deleted by signing out or uninstalling the app. Cleanup rules vary by data type; there is no single automatic deletion period for all data. Use available editing, deletion, unlinking and privacy controls, or contact the email below to request access, correction, export or deletion. Account deletion follows the shared account flow. The treatment of public content, transactions, support and other linked records depends on the relevant feature; account deletion does not promise immediate removal of every record or backup."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "注销会删除账号及相应私有数据，并撤销相关身份绑定。部分公开内容会保留并调整作者关联；部分交易、教学消息和审计记录也会保留，其中可能仍有正文或姓名快照，不能视为完全匿名。注销前可能需要处理续费合约、转移机构所有权或完成第三方授权撤销。已下载、转发或由其他参与者保存的内容无法通过注销撤回；退出登录也不会删除这些服务器记录。",
        "en": "Account deletion removes the account and its corresponding private data and revokes relevant identity links. Some public content remains with adjusted authorship links. Some transactions, teaching messages and audit records also remain and may still contain text or name snapshots, so they are not necessarily anonymous. Deletion may require resolving recurring agreements, transferring organization ownership or revoking third-party authorization first. Copies downloaded, forwarded or retained by other participants cannot be recalled through account deletion; signing out does not delete these server records either."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "会员购买与商店订阅",
        "en": "Membership purchases and store subscriptions"
      }
    ],
    "id": "purchases"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "Android 支付方式由安装包发行渠道决定。官网直链版使用网站的支付宝或微信手机收银台单次购买；下文 Google Play 订阅说明适用于 Play 版。直链版通过系统浏览器打开支付服务，服务方会处理订单金额、订单标识及交易必要的设备或网络信息；CubeRoot 保存订单和服务端确认结果用于权益与对账，不接收支付密码或银行卡信息，不把 CubeRoot 登录凭据传入收银台。返回 App 仅触发查单，不代表支付成功。切换发行渠道不会取消原商店订阅。",
        "en": "Android payment methods depend on the app distribution. The website APK uses Alipay or WeChat mobile website checkout for one-time purchases; the Google Play subscription description below applies to the Play version. The direct version opens payment services in the system browser. Providers process the amount, order identifier and device or network information needed for the transaction. CubeRoot retains orders and server-confirmed results for membership and reconciliation, receives no payment passwords or card details, and does not transfer CubeRoot sign-in credentials to checkout. Returning to the app only triggers a status check, not confirmation of payment. Switching distribution does not cancel existing store subscriptions."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "Android 会员通过 Google Play 自动续费订阅购买（以商店开放状态为准）。Google 处理付款，CubeRoot 不接收银行卡信息。我们向 Google 提供随机的混淆账号标识，并保存购买 token、商品、到期时间和订阅状态，用于验单、权益、恢复、续费及退款处理；这些交易凭据不传给内嵌网页。恢复购买不会转绑账号；主动确认的账号合并会保留原购买归属标识。注销会解除账号关联并保留必要对账凭据，旧购买不能恢复到新账号。注销或卸载不会取消订阅，请先到 Google Play 取消自动续费。",
        "en": "Android memberships use Google Play auto-renewing subscriptions when available in the store. Google processes payment; CubeRoot does not receive payment-card information. We provide Google with a random obfuscated account identifier and retain purchase tokens, products, expiry dates and subscription states for verification, benefits, restoration, renewals and refunds. Transaction credentials are not sent to embedded web pages. Restoration cannot reassign a purchase; a confirmed account merge preserves its original ownership identifiers. Account deletion clears the account link but retains necessary accounting evidence, and old purchases cannot restore to a new account. Deleting the account or uninstalling does not cancel a subscription; cancel auto-renewal in Google Play first."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "iOS 会员月卡与年卡通过 Apple 自动续费订阅购买。购买前请登录要获得权益的 CubeRoot 账号；价格、周期和币种以 Apple 购买界面为准。费用由 Apple 向你的 Apple 账户收取，除非至少在当前周期结束前 24 小时取消，否则订阅自动续费。你可以通过 App 的“管理订阅”进入 Apple 设置取消续费，并通过“恢复购买”恢复同一 CubeRoot 账号的购买。注销 CubeRoot 账号不会自动取消 Apple 订阅，请先在 Apple 中取消。",
        "en": "Monthly and yearly iOS memberships are Apple auto-renewable subscriptions. Sign in to the CubeRoot account that should receive the benefits before purchasing. The Apple purchase sheet shows the price, period, and currency. Apple charges your Apple Account, and the subscription renews automatically unless canceled at least 24 hours before the current period ends. Use Manage subscriptions in the app to cancel through Apple settings, or Restore purchases to restore purchases for the same CubeRoot account. Deleting your CubeRoot account does not cancel an Apple subscription; cancel it through Apple first."
      }
    ]
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "为校验购买、提供会员权益并处理续期、退款及争议，CubeRoot 向 Apple 提交随机生成的账号关联标识，并保存 Apple 签名的交易记录、商品与交易标识、订阅状态、有效期及该标识与 CubeRoot 账号的关联。我们不接收你的银行卡号或 Apple 账户密码。账号注销后解除与账号的关联，必要的交易凭证仍保留用于财务核对和防止重复领取；不会用于广告追踪。Apple 自行处理付款与退款，适用 Apple 的条款和隐私政策。",
        "en": "To verify purchases, provide membership benefits, and handle renewals, refunds, and disputes, CubeRoot sends Apple a randomly generated account association token. We retain Apple-signed transactions, product and transaction identifiers, subscription status and expiration, and the token’s link to your CubeRoot account. We do not receive your card number or Apple Account password. Account deletion removes the account link; necessary transaction evidence remains for financial reconciliation and prevention of duplicate claims, not advertising tracking. Apple handles payments and refunds under its own terms and privacy policy."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "备份与删除",
        "en": "Backups and deletion"
      }
    ],
    "id": "backups"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "只有在你主动导出时，App 才会创建 JSON 备份并交给系统分享或下载界面。App 不会自动上传备份。你可以删除活动记录中的单条成绩；可使用应用或系统提供的数据清除操作移除本地计时数据。卸载是否移除全部应用数据取决于平台；导出副本、系统备份和安全存储需分别管理。导出文件由你选择的位置或接收方保管，需要由你自行删除。",
        "en": "The app creates a JSON backup only when you choose Export and hands it to the system share or download interface. Backups are not uploaded automatically. You can delete individual solves from the active history; use available app or system data-clearing controls to remove local timing data. Whether uninstalling removes all app data depends on the platform; exported copies, system backups and secure storage need separate management. You control and must delete any exported copies from their chosen destination or recipient."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "复盘分享",
        "en": "Replay sharing"
      }
    ],
    "id": "replays"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "主动分享复盘时，生成的链接会包含该条成绩的打乱、时间、动作、设备名称、可用的姿态轨迹以及已确认的复盘还原步骤。链接接收方可以查看并再次转发这些数据；删除本机成绩不会撤回已分享链接或导出副本。App 不会自动分享复盘。",
        "en": "When you choose to share a replay, its link contains that solve’s scramble, time, turns, device name, available orientation track, and confirmed reconstruction lines. Recipients can view and forward these data; deleting the local solve does not revoke shared links or exported copies. The app does not share replays automatically."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "导入与本地恢复",
        "en": "Import and local recovery"
      }
    ],
    "id": "imports"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "当你主动选择 JSON 文件导入时，App 只在设备上读取并校验该文件，然后把有效数据保存到 App 的本地数据库。替换前的有效数据会在本地保留为一次撤销恢复点，因此之后从活动记录删除的成绩仍可能存在于该恢复点中。使用一次“撤销导入”会删除恢复点；下一次成功导入会替换它；清除保存计时数据的本地数据库会将它一并删除；卸载是否清除该数据库取决于平台。导入文件和恢复点都不会由 App 上传。",
        "en": "When you choose a JSON file to import, the app reads and validates it only on the device, then stores valid data in the app’s local database. Valid data replaced by the import is retained locally as a one-time undo recovery point, so a solve later deleted from the active history may still remain in that recovery point. Using Undo import deletes the recovery point, the next successful import replaces it, and clearing the local timing database removes it as well; whether uninstalling clears that database depends on the platform. Neither the imported file nor the recovery point is uploaded by the app."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "安全、退出与删除",
        "en": "Security, sign-out, and deletion"
      }
    ],
    "id": "security"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "App 使用操作系统提供的应用隔离存储，并在导入或保存前校验数据结构和大小。你可以在 App 设置或小程序“我的”页退出并清除对应设备的本地会话；App 还提供网站统一账号管理与注销入口，不复制第二套账号删除流程。CubeRoot 无法控制设备本身、系统备份或你导出文件的安全性；请为设备设置锁屏并谨慎选择备份接收方。",
        "en": "The app uses operating-system app-isolated storage and validates data structure and size before importing or saving it. You can sign out in app Settings or on the Mini Program Account page to clear that device’s local session. The app also links to the website’s single account-management and deletion flows instead of duplicating account deletion. CubeRoot cannot control the security of your device, operating-system backups, or exported files; use a device lock and choose backup recipients carefully."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "网站与第三方链接",
        "en": "Website and third-party links"
      }
    ],
    "id": "websites"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "App 内的 CubeRoot 在线页面适用本政策；需要系统浏览器的登录、绑定或外部链接会打开相应浏览器流程。你主动打开的第三方网站由其运营者负责，请查看其隐私说明。",
        "en": "CubeRoot online pages within the app are covered by this policy. Sign-in, linking or external links that require a system browser open the corresponding browser flow. Third-party websites you choose to open are operated by their respective providers; review their privacy information."
      }
    ]
  },
  {
    "tag": "h2",
    "children": [
      {
        "zh": "联系我们",
        "en": "Contact"
      }
    ],
    "id": "contact"
  },
  {
    "tag": "p",
    "children": [
      {
        "zh": "本 App 由商店页面列明的 CubeRoot 发布主体运营。如有隐私或支持问题，请发送邮件至 ",
        "en": "This app is operated by the CubeRoot publisher identified on its store listing. For privacy or support questions, email "
      },
      {
        "tag": "a",
        "href": "mailto:yrmfxc@gmail.com",
        "children": [
          {
            "zh": "yrmfxc@gmail.com",
            "en": "yrmfxc@gmail.com"
          }
        ]
      },
      {
        "zh": "。",
        "en": "."
      }
    ]
  }
];

// The native Mini Program reader displays both documents offline.
export const PRIVACY_DOCUMENT: readonly PrivacyNode[] = [
  { tag: 'h1', children: [{ zh: 'CubeRoot 用户协议与隐私政策', en: 'CubeRoot User Agreement and Privacy Policy' }] },
  { tag: 'p', children: [{ zh: '更新日期：2026-12-12', en: 'Updated December 12, 2026' }] },
  ...TERMS_SECTIONS,
  { tag: 'h2', children: [{ zh: '隐私政策', en: 'Privacy Policy' }] },
  PRIVACY_INTRO,
  ...PRIVACY_SECTIONS,
];
