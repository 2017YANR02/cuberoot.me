// Read-only routes reviewed separately from sign-in, jobs, files and capability links.
// Paths are server templates. Only a browser can bind parameters, after a local selection or a recognized read request.
export type ResourceMode = 'read' | 'authorize' | 'check' | 'config' | 'confirm' | 'conversation' | 'discovery' | 'evidence' | 'export' | 'file' | 'invite' | 'job' | 'lesson' | 'location' | 'media' | 'pair' | 'payment' | 'proof' | 'proxy' | 'random' | 'redirect' | 'relay' | 'room' | 'session' | 'share' | 'stream' | 'vault';
export type AssistantResource = {
  path: string; access: 'public' | 'login' | 'admin' | 'proof';
  page: string; mode: ResourceMode; filters: string[]; zh: string; en: string;
};
function entry(path:string, access:AssistantResource['access'], page:string, mode:ResourceMode,
  filters:string, zh:string, en:string):AssistantResource {
  return {path,access,page,mode,filters:filters ? filters.split(' ') : [],zh,en};
}
export const assistantResources: readonly AssistantResource[] = [
  entry("/v1/timing-reviews/shares/photos", "login", "account", "share", "", "本人查看可共享图片数量及接收人", "Preview own photos and list recipients"),
  entry("/v1/timing-photos/inbox", "login", "account", "share", "", "查看共享给本人的图片，可按选手和把次筛选，ongoing=1 时包含持续共享的附件和备注", "List received photos and optionally ongoing media and notes, optionally filtered by person and attempt"),
  entry("/v1/timing-photos/files/:file/:part", "login", "account", "file", "", "读取共享给本人的图片分块", "Read a photo chunk granted to the signed-in account"),
  entry("/v1/timing-photos/media/:grant/:file/:part", "login", "account", "file", "", "凭本人持续共享权限读取图片或视频分块", "Read a media chunk under an ongoing grant for the signed-in account"),
  entry("/v1/timing-reviews/mine", "login", "account", "read", "", "绑定 WCA ID 后列出自己的全部数帧记录", "Linked WCA ID required. List all own frame counts"),
  entry("/v1/timing-reviews/:person", "login", "account", "read", "", "绑定 WCA ID 后读取自己的数帧记录", "Linked WCA ID required. Read own frame counts"),
  entry("/v1/timing-reviews/files/:file/:part", "login", "account", "file", "", "绑定 WCA ID 后读取自己的附件块", "Linked WCA ID required. Read own attachment chunk"),
  entry("/v1/timing-reviews/report/:person", "login", "account", "read", "includeClear", "数帧报告，includeClear=1 时包含所有数帧结果", "Frame count report, including all results with includeClear=1"),
  entry("/v1/timing-reports/:person", "public", "wca", "read", "", "选手的数帧判罚建议和自愿公开的举报人 ID", "Frame count suggestions with optional reporter IDs"),
  entry("/v1/timing-reports/:person/attempts", "public", "wca", "read", "", "选手全部已数帧还原，按把次去重", "All counted attempts for a competitor, grouped by attempt"),
  entry("/v1/timing-reports/:person/:compId/:eventId/:round/:attempt", "public", "wca", "read", "", "单次数帧结果及自愿公开的举报人 ID 和截图", "Frame count results, with optional reporter IDs and screenshots"),
  entry("/v1/timing-reports/image/:id/:slot", "public", "wca", "file", "", "经本人明确公开的数帧截图", "Read a frame count screenshot explicitly made public by its owner"),
  entry("/_internal/verify-walk", "proof", "dev/api", "proof", "", "仅供本机 Nginx 校验 Vercel 发来的流量记录签名", "Local nginx only. Verify signed traffic observations from Vercel"),
  entry("/_internal/verify-automation", "proof", "dev/api", "proof", "", "仅供本机 Nginx 校验 自有任务的读取请求签名", "Local nginx only. Verify signed read requests from automated tasks"),
  entry("/v1/career-applications/status", "public", "careers", "read", "", "招聘投递服务可用状态", "Career application availability"),
  entry("/v1/feedback/:id/thread", "public", "feedback", "read", "", "公开反馈对话", "Public feedback thread"),
  entry("/v1/feedback/public", "public", "feedback", "read", "page size status", "公开反馈流(不含联系方式与环境字段)", "Public feedback feed without contact or environment fields"),
  entry("/v1/membership/benefits", "public", "membership", "read", "", "会员权益展示内容与版本；英文可空", "Versioned benefit copy; English may be empty"),
  entry("/v1/membership/gallery", "public", "membership", "read", "", "已审核公开的会员照片", "Approved public member photos"),
  entry("/v1/membership/members", "public", "membership", "read", "", "首页公开会员名单", "Public homepage member list"),
  entry("/v1/membership/plans", "public", "membership", "read", "", "会员套餐", "Membership plans"),
  entry("/v1/membership/profile/:wcaId", "public", "membership", "read", "", "有效会员的公开个人资料和图片", "Public profile and images for an active member"),
  entry("/v1/pb/leaderboard", "public", "account", "read", "event limit size type", "当前 PB 排行榜", "Current-PB leaderboard"),
  entry("/v1/pb/person/:wcaId", "public", "account", "read", "", "按 WCA ID 获取公开 PB", "Public PBs by WCA ID"),
  entry("/v1/pb/profile/:userId", "public", "account", "read", "", "公开 PB 主页", "Public PB profile"),
  entry("/v1/trail-films/availability", "public", "gallery", "read", "", "查询影片服务是否在线", "Check film service availability"),
  entry("/v1/article", "public", "docs", "read", "author mine", "文章列表", "Article list"),
  entry("/v1/article/:slug", "public", "docs", "read", "", "单篇文章", "Single article"),
  entry("/v1/colpi/lang-counts", "public", "memo/colpi", "read", "", "各语言词条数", "Word counts per language"),
  entry("/v1/colpi/recent", "public", "memo/colpi", "read", "limit", "最近词条", "Recent words"),
  entry("/v1/colpi/words", "public", "memo/colpi", "read", "lang", "COLL/PLL 助记词条", "Colpi mnemonic words"),
  entry("/v1/contributors", "public", "credits", "read", "", "贡献者名单(score 降序)", "Contributors wall (by score)"),
  entry("/v1/creator-gallery/captions", "public", "ruimin-yan", "read", "", "颜瑞民个人页图库说明", "Captions for Ruimin Yan’s profile gallery"),
  entry("/v1/cube-agents", "public", "sim", "read", "", "国产模型魔方对比的配置、运行状态与最近一次真实结果；不返回 API 密钥", "Domestic-model cube experiment availability, active state and latest real result; no API credentials"),
  entry("/v1/forum/f/:slug", "public", "forum/feed", "read", "page size sort", "版块主题分页。pinned 和 threads 中的 aiGenerated 均取首帖声明。同层的 aiDetected 表示附件是否检出 AI 标识。", "Paginated board threads. Both pinned and threads use the first post’s aiGenerated flag. The corresponding aiDetected flag indicates a detected attachment marker."),
  entry("/v1/forum/feed", "public", "forum/feed", "read", "forum page size sort", "按活跃度或发布时间排列首帖图文与视频。threads[i].aiGenerated 取首帖声明。同层的 aiDetected 表示附件是否检出 AI 标识。", "First-post text, images and videos ordered by activity or recency. threads[i].aiGenerated reflects the first post’s disclosure. The corresponding aiDetected flag indicates a detected attachment marker."),
  entry("/v1/forum/index", "public", "forum/feed", "read", "", "首页分类、版块与全站统计。forum.lastThread.aiGenerated 取首帖作者的 AI 生成声明。同层的 aiDetected 表示附件是否检出 AI 标识。", "Categories, boards and site stats. forum.lastThread.aiGenerated reflects the first post’s AI disclosure. The corresponding aiDetected flag indicates a detected attachment marker."),
  entry("/v1/forum/latest", "public", "forum/feed", "read", "limit", "全站最新活跃主题。threads[i].aiGenerated 取首帖声明。同层的 aiDetected 表示附件是否检出 AI 标识。", "Latest active threads. threads[i].aiGenerated reflects the first post’s disclosure. The corresponding aiDetected flag indicates a detected attachment marker."),
  entry("/v1/forum/t/:id", "public", "forum/feed", "read", "page size", "帖子分页，登录后附本人反应。thread.aiGenerated 取首帖，posts[i].aiGenerated 取各楼层声明，隐藏或软删楼层返回 false。同层的 aiDetected 表示附件是否检出 AI 标识。", "Paginated posts with the signed-in user’s reactions. thread.aiGenerated comes from the first post. posts[i].aiGenerated is false for hidden or soft-deleted posts. The corresponding aiDetected flag indicates a detected attachment marker."),
  entry("/v1/music/static-overrides", "public", "music", "read", "", "静态曲库的元数据覆盖与下架状态", "Metadata overrides and removal states for the static library"),
  entry("/v1/music/tracks", "public", "music", "read", "", "已发布的会员音乐列表", "Published member-uploaded music"),
  entry("/v1/nav/deskpet-catalog", "public", "pets", "read", "", "桌宠展示配置", "Pet presentation settings"),
  entry("/v1/nav/home-locks", "public", "site", "read", "", "首页卡片锁定状态", "Homepage card locks"),
  entry("/v1/nav/home-order", "public", "site", "read", "", "首页与账号页卡片顺序", "Homepage and account card order"),
  entry("/v1/nav/sites", "public", "site", "read", "", "导航站点", "Nav sites"),
  entry("/v1/nav/topics", "public", "site", "read", "", "导航话题", "Directory topics"),
  entry("/v1/news/china", "public", "news", "read", "", "国家体育总局魔方与速拧相关公开报道（服务端缓存 1 小时）", "Public Chinese sports news covering cubing and speedcubing (1-hour server cache)"),
  entry("/v1/news/discoveries", "public", "news", "read", "", "魔方资讯工作台本地汇总的社区发现条目", "Locally aggregated community discovery items for the cubing news desk"),
  entry("/v1/news/speedcubing", "public", "news", "read", "", "Speedcubing.org 博客公开新闻标题与链接（服务端缓存 5 分钟）", "Speedcubing.org blog headlines and permalinks (5-minute server cache)"),
  entry("/v1/news/speedsolving", "public", "news", "read", "", "SpeedSolving 论坛公开话题标题与链接（服务端缓存 5 分钟）", "SpeedSolving public thread headlines and permalinks (5-minute server cache)"),
  entry("/v1/news/wca", "public", "news", "read", "", "WCA 官方最新公告与新闻摘要（服务端缓存 5 分钟）", "Official WCA news announcements and summaries (5-minute server cache)"),
  entry("/v1/page-notices", "public", "notifications", "read", "", "每页顶部通知条(enabled)", "Per-page notice bars (enabled)"),
  entry("/v1/pattern-examples", "public", "scramble", "read", "", "图案搜索示例预设", "Pattern-search example presets"),
  entry("/v1/sim-masks", "public", "sim", "read", "", "/sim 遮罩清单的管理员覆盖层 + 自建遮罩", "/sim mask-list overrides and admin-built masks"),
  entry("/v1/sim-masks/layout", "public", "sim", "read", "", "按阶数读取阶段分组顺序与归属", "Read stage group order and membership per cube size"),
  entry("/v1/sponsors", "public", "support", "read", "", "赞助墙；admin=1 为管理员无缓存账号关联视图", "Sponsors wall; admin=1 is an authenticated, uncached account-link view"),
  entry("/v1/teachers", "public", "teachers", "read", "id", "公开讲师与机构目录，支持按 ID 查询", "Public instructors and schools, with optional lookup by ID"),
  entry("/v1/teachers/scripts", "public", "teachers/scripts", "read", "teacher", "公开的话术库，可按讲师筛选", "Public livestream scripts, optionally filtered by instructor"),
  entry("/v1/teachers/scripts/:id", "public", "teachers/scripts", "read", "", "读取一条公开话术", "Read one public livestream script"),
  entry("/v1/teaching/advanced", "public", "courses", "read", "", "CFOP 后续三阶与二阶课程", "Post-CFOP 3×3 and 2×2 lessons"),
  entry("/v1/teaching/trial", "public", "courses", "read", "", "试听课双语内容覆盖与英文待同步状态", "Bilingual trial-lesson overrides and English sync status"),
  entry("/v1/recon/:id", "public", "recon", "read", "", "单条复盘", "Single recon"),
  entry("/v1/recon/:id/same-scramble", "public", "recon", "read", "", "同打乱的其它复盘", "Same-scramble recons"),
  entry("/v1/recon/comments", "public", "recon", "read", "reconId", "复盘评论", "Recon comments"),
  entry("/v1/recon/cubing-attempts", "public", "recon", "read", "compId event personId round slug", "cubing.com 成绩明细", "cubing.com attempt detail"),
  entry("/v1/recon/edits", "public", "recon", "read", "", "编辑记录", "Edit log"),
  entry("/v1/recon/featured", "public", "recon", "read", "", "精选复盘", "Featured solves"),
  entry("/v1/recon/history", "public", "recon", "read", "id", "历史记录", "History"),
  entry("/v1/recon/latest", "public", "recon", "read", "", "最新复盘", "Latest recons"),
  entry("/v1/recon/list-persons", "public", "recon", "read", "", "复盘作者列表", "Recon authors"),
  entry("/v1/recon/method-cube-history", "public", "recon", "read", "event wcaId", "按选手和项目读取最近使用的复盘方法和魔方", "List recently used reconstruction methods and cubes by solver and event"),
  entry("/v1/recon/person/:wcaId", "public", "recon", "read", "", "某选手的复盘", "Recons by person"),
  entry("/v1/recon/pinned", "public", "recon", "read", "", "首页置顶复盘", "Pinned homepage recons"),
  entry("/v1/recon/search-solvers", "public", "recon", "read", "q", "按作者搜索", "Search solvers"),
  entry("/v1/recon/today", "public", "recon", "read", "", "今日复盘", "Today's recons"),
  entry("/v1/recon/user-stats", "public", "recon", "read", "wcaId", "作者统计", "Author stats"),
  entry("/v1/recon/wca-attempts", "public", "recon", "read", "compId personId", "WCA 单次成绩明细", "WCA attempt detail"),
  entry("/v1/recon/wca-results", "public", "recon", "read", "compId wcaEvent", "WCA 结果", "WCA results"),
  entry("/v1/scramble-marks", "public", "scramble", "read", "ci e g n r x", "某打乱的公开标记", "Public marks for a scramble"),
  entry("/v1/scramble-marks/recent", "public", "scramble", "read", "before event limit q wcaId", "最近标记 feed", "Recent marks feed"),
  entry("/v1/alg/:puzzle/:set/submissions", "public", "alg/progress", "read", "", "用户投稿的公式与标签", "User-submitted algs and tags"),
  entry("/v1/alg/lsll/case/:key", "public", "alg/lsll", "read", "", "LSLL case 的整方 HTM 最优解;未回填返 pending", "Whole-cube HTM-optimal solution for an LSLL case; pending until backfilled"),
  entry("/v1/alg/lsll/dist", "public", "alg/lsll", "read", "", "LSLL 最优步数直方图 + 覆盖数", "LSLL optimal-length histogram and coverage"),
  entry("/v1/alg/lsll/htm", "public", "alg/lsll", "read", "keys", "用逗号分隔的 keys 批量读取 LSLL 步数。结果完整时可缓存", "Read LSLL move counts for comma-separated keys. Complete results can be cached"),
  entry("/v1/alg/sets/:puzzle/:set", "public", "alg/progress", "read", "", "一套公式的全部 case", "All cases of a set"),
  entry("/v1/alg/sets/:puzzle/catalog", "public", "alg/progress", "read", "", "公式集目录摘要与封面状态", "Alg catalog summaries and cover states"),
  entry("/v1/alg/sets/:puzzle/order", "public", "alg/progress", "read", "", "公式库首页卡片顺序", "Alg catalog card order"),
  entry("/v1/nemesizer/h2h", "public", "nemesizer", "read", "p1 p2", "正面交锋", "Head-to-head"),
  entry("/v1/nemesizer/meta", "public", "nemesizer", "read", "", "数据集元信息", "Dataset meta"),
  entry("/v1/nemesizer/nemeses", "public", "nemesizer", "read", "scope view wcaId", "宿敌列表", "Nemeses"),
  entry("/v1/nemesizer/person", "public", "nemesizer", "read", "wcaId", "选手解析", "Resolve person"),
  entry("/v1/nemesizer/stats", "public", "nemesizer", "read", "tab", "汇总统计", "Stats"),
  entry("/v1/quiz/questions", "public", "quiz", "read", "level", "某一档的全部已发布社区题", "Published community questions at one level"),
  entry("/v1/scramble/stats", "public", "scramble/stats", "read", "colors method set stage", "三阶打乱各方法与阶段难度分布统计", "3x3 scramble substep difficulty distributions across methods and stages"),
  entry("/v1/platform/certificates/:code", "public", "platform/account/badges", "read", "", "验证证书", "Verify a certificate"),
  entry("/v1/platform/courses", "public", "platform/courses", "read", "category facets owned puzzle q sort trial", "公开目录按项目、主题、标价、难度、试听和关键词筛选，owned=1 需登录并按当前有效权益分页", "Filter courses by puzzle, topic, price, level, trial and keyword. The owned=1 filter requires login and paginates current grants."),
  entry("/v1/platform/courses/:courseId/lessons/:lessonId", "public", "platform/courses", "read", "", "读取公开或已获权课时，含课时类型和可空媒体 ID", "Read a public or entitled lesson with its type and nullable media ID"),
  entry("/v1/platform/courses/:id", "public", "platform/courses", "read", "includeAccess reviewPage reviewsOnly", "课程详情与课时分组，登录后 includeAccess=1 返回本人学习权益和该课程的管理入口标识", "Course and lesson sections. Signed-in includeAccess=1 responses include personal lesson access and the course management link eligibility."),
  entry("/v1/platform/events", "public", "platform/events", "read", "category q sort", "公开教学活动", "Public learning events"),
  entry("/v1/platform/events/:id", "public", "platform/events", "read", "", "活动与票种详情", "Event and ticket detail"),
  entry("/v1/platform/homepage", "public", "platform", "read", "", "按展示时间和有效学员统计读取公开首页推荐", "Public homepage recommendations from display schedules and active learner counts"),
  entry("/v1/platform/leaderboard", "public", "platform/leaderboard", "read", "metric period", "Platform 积分榜", "Platform points leaderboard"),
  entry("/v1/platform/membership-plans", "public", "platform/membership", "read", "", "公开的在售课程权益会员计划；空结果不缓存", "Active public course-entitlement membership plans; empty results are not cached"),
  entry("/v1/platform/news", "public", "platform/news", "read", "category q sort", "Platform 资讯", "Platform news"),
  entry("/v1/platform/news/:id", "public", "platform/news", "read", "", "资讯详情", "News detail"),
  entry("/v1/platform/paths", "public", "platform/paths", "read", "q sort", "公开学习路径", "Public learning paths"),
  entry("/v1/platform/paths/:id", "public", "platform/paths", "read", "", "学习路径详情", "Learning-path detail"),
  entry("/v1/platform/products", "public", "platform/shop", "read", "category q sort", "商品目录", "Product catalog"),
  entry("/v1/platform/products/:id", "public", "platform/shop", "read", "", "商品、规格、价格与可售库存", "Product variants, pricing, and available inventory"),
  entry("/v1/platform/search", "public", "platform/search", "read", "q", "搜索课程、路径、活动、资讯和商品", "Search courses, paths, events, news, and products"),
  entry("/v1/platform/teachers/:id/courses", "public", "platform/teachers", "read", "", "主站讲师名录关联的已发布课程", "Published courses owned by a main-site teacher"),
  entry("/v1/cubing-zh/:wcaId", "public", "wca", "read", "", "国内选手中文信息", "CN cuber Chinese info"),
  entry("/v1/group-awards/competitions/:id", "public", "wca/comp", "read", "cubingSlug", "比赛分组领奖台；独立缓存粗饼来源", "Competition category podiums persisted from Cubing China"),
  entry("/v1/wca/all-events-done", "public", "wca/all-events-done", "read", "country onlyDone order page size", "全项目达成榜", "All-events finishers"),
  entry("/v1/wca/cohort-ranks", "public", "wca/cohort-ranks", "read", "cohort country event page size type", "同期选手名次", "Cohort ranks"),
  entry("/v1/wca/comp/:id/schedule", "public", "wca/comp", "read", "", "比赛赛程(服务端缓存)", "Competition schedule (cached)"),
  entry("/v1/wca/comp/:id/trip", "public", "wca/comp", "read", "arriveBy flight lang leaveAt origin", "按出发城市和比赛赛程计算往返路线，不调用大模型", "Plan round trips by origin city and competition schedule without model calls"),
  entry("/v1/wca/fun/most-solves-person-year/years", "public", "wca/fun-stats", "read", "", "年度参与榜可选年份与项目", "Available years and events for annual participation"),
  entry("/v1/wca/grand-slam", "public", "wca/grand-slam", "read", "event hasWr onlyFirst", "大满贯榜", "Grand-slam leaderboard"),
  entry("/v1/wca/historical-ranks/countries", "public", "wca", "read", "", "国家列表", "Country list"),
  entry("/v1/wca/kinch", "public", "wca/kinch", "read", "country page size wcaId", "Kinch 综合分榜单与选手逐项分", "Kinch leaderboard and per-event person scores"),
  entry("/v1/wca/persons-directory", "public", "wca", "read", "country dir gender lmax lmin name page size sort team", "选手名录，可按战队筛选后分页", "Persons directory with optional team filtering before pagination"),
  entry("/v1/wca/pr-streaks", "public", "wca/longest_streak_of_personal_records", "read", "country page size", "连续取得个人纪录的最多参赛场数榜单", "Longest personal-record competition streak leaderboard"),
  entry("/v1/wca/rank-for", "public", "wca", "read", "centis country event exclude_comp type", "某成绩在当下的名次", "Live rank for a result"),
  entry("/v1/wca/recent-records", "public", "wca/records", "read", "", "近期纪录(WCA Live 轮询)", "Recent records (WCA Live poll)"),
  entry("/v1/wca/regulations", "public", "regulation", "read", "chapter clause limit q", "WCA 规则英中双语条款按编号、章节与关键词检索", "Search aligned English and Chinese WCA Regulation clauses by ID, chapter or text"),
  entry("/v1/wca/result-watch/media", "public", "wca/results", "media", "", "公开成绩复盘与已审核视频", "Public result reconstructions and approved videos"),
  entry("/v1/wca/result-watch/changes", "public", "wca/result-watch", "read", "compId limit status wcaId", "已记录的成绩变更", "Recorded result changes"),
  entry("/v1/wca/result-watch/status", "public", "wca/result-watch", "read", "", "往期成绩监控状态", "Result-watch status"),
  entry("/v1/wca/success-rate", "public", "wca/success-rate", "read", "country event minAttempted page size", "成功率统计", "Success rate"),
  entry("/v1/wca/sum-of-ranks", "public", "wca/results", "read", "country dir events hidePodium page size sort type", "名次和总表", "Sum-of-ranks table"),
  entry("/v1/wca/sum-of-ranks/census", "public", "wca/results", "read", "cancelled limit no_podium timeline type year", "名次和普查", "Sum-of-ranks census"),
  entry("/v1/wca/sum-of-ranks/player-combos", "public", "wca/results", "read", "cancelled isAvg limit offset wcaId", "项目组合名次和", "Player event combos"),
  entry("/v1/wca/teachers", "public", "wca/persons/students", "read", "events options students teachers", "按选手与项目批量读取老师，或按老师反查学生；options=1 返回项目老师筛选目录（no-store）", "Batch-read teachers or students; options=1 returns event teacher filter options (no-store)"),
  entry("/v1/wca/teachers/:teacherId/named-students", "public", "wca/persons/students", "read", "", "列出该老师登记的暂无 WCA ID 的学员", "List students without a WCA ID in the teacher roster"),
  entry("/v1/wca/training-institutions", "public", "wca/persons/students", "read", "students", "公开培训机构目录及学生机构归属，支持未参赛学生", "Public training institutions and WCA/named student affiliations"),
  entry("/v1/wca/translations", "public", "regulation/translation", "read", "component limit q", "官方英中译文检索；重复 q 批量查询，返回来源版本与后备链接", "Official bilingual lookup; repeated q for batches, with provenance and fallback links"),
  entry("/v1/wca/translations/status", "public", "regulation/translation", "read", "", "翻译索引覆盖范围及同步状态", "Translation index coverage and sync status"),
  entry("/v1/wca/world-bests", "public", "wca", "read", "category event format q tab", "非官方世界纪录（UWR）按项目与赛制检索", "Query Unofficial World Records (UWR) by tab, category, event and format"),
  entry("/v1/cn-comp-names", "public", "wca/comp", "read", "", "中国比赛中文名", "Chinese comp names"),
  entry("/v1/comp/chat/:compId", "public", "wca/comp", "conversation", "", "读取比赛聊天及纪录播报时间，可按轮次或发言人筛选", "Read competition chat and record observation times, optionally filtered by round or sender"),
  entry("/v1/comp/chat/:compId/:id/reaction", "public", "wca/comp", "conversation", "", "按表情分页查看比赛消息或播报的回应者", "List people who reacted to a competition message or broadcast, by emoji"),
  entry("/v1/comp/announced", "public", "wca/comp", "read", "", "今日公示比赛", "Today's announced comps"),
  entry("/v1/competition-info/:slug", "public", "wca/comp", "read", "", "比赛详情与报名时间", "Competition information and registration times"),
  entry("/v1/competitions/weekly/:week/attempts/:attemptId/replay", "public", "competitions/weekly", "read", "", "读取计分把次公开复盘", "Read a public scoring replay"),
  entry("/v1/competitions/weekly/:week/entries/:entryId", "public", "competitions/weekly", "read", "", "读取上榜选手的计分明细", "Read a ranked cuber’s scoring solves"),
  entry("/v1/competitions/weekly/:week/leaderboard", "public", "competitions/weekly", "read", "continent country limit offset project region", "读取分区 Top-20 榜单", "Read regional Top-20 standings"),
  entry("/v1/competitions/weekly/meta", "public", "competitions/weekly", "read", "", "本周、历史周次和智能项目", "Current week, history and smart events"),
  entry("/v1/contests", "public", "contests", "read", "category event group history id offset q region source stat type view", "Contests 公开项目、比赛、纪录、排名及选手；view 选择资源，支持 event/region/group/category/type/history/id/q/offset，成绩格式由 RecordRanks 提供", "Public Contests catalog, competitions, records, rankings and persons; select view, filter by event/region/group/category/type/history/id/q/offset; RecordRanks formats results"),
  entry("/v1/cubing-registration", "public", "wca/comp", "read", "", "粗饼比赛报名时间与满员状态", "Cubing China registration times and capacity state"),
  entry("/v1/draw/competitions", "public", "lucky-draw", "read", "picker q", "从粗饼查询抽奖比赛列表，支持 q 和 picker", "Find Cubing China competitions for the draw tool using q or picker"),
  entry("/v1/draw/competitions/:id/registrations", "public", "lucky-draw", "read", "", "读取指定比赛的已通过报名名单及来源", "Read accepted registrations and their source for a competition"),
  entry("/v1/platform/competitions", "public", "competitions", "read", "", "分页列出公开的线上比赛", "List published online competitions by page"),
  entry("/v1/platform/competitions/:eventId/matches/:id/watch", "public", "competitions", "read", "", "读取智能组对战比分、成绩与魔方实况观赛凭证", "Read smart match scores, results, and read-only cube stream credentials"),
  entry("/v1/platform/competitions/:eventId/solo-watch", "public", "competitions", "read", "entry", "读取智能组单人观赛桌台、成绩与魔方实况观赛凭证", "List solo smart seats and read results and read-only cube stream credentials"),
  entry("/v1/platform/competitions/:id", "public", "competitions", "read", "", "赛事、项目与监督场次", "Read competition, projects and supervised sessions"),
  entry("/v1/platform/competitions/:id/brackets", "public", "competitions", "read", "", "按项目和设备读取签表、比分与名次", "Read bracket, scores and standings by event and equipment"),
  entry("/v1/platform/competitions/:id/results", "public", "competitions", "read", "", "读取公开比赛成绩", "Read public competition results"),
  entry("/v1/wca/upcoming-competitions", "public", "wca/comp", "read", "country from page q size to", "即将举办的 WCA 比赛分页目录（含中文名、城市与报名时间）", "Paginated upcoming WCA competitions with localized Chinese names and registration dates"),
  entry("/v1/ops/commands", "public", "admin", "read", "", "运维命令手册", "Ops runbook commands"),
  entry("/v1/auth/identities", "login", "account", "read", "", "当前账号已绑定的身份列表 + 是否已设密码", "Linked identities of current account + whether a password is set"),
  entry("/v1/auth/me", "login", "account", "read", "", "当前登录用户信息", "Current signed-in user"),
  entry("/v1/auth/site-settings", "login", "account", "read", "", "读取当前账号的网站设置", "Read the current account’s site settings"),
  entry("/v1/calendar/bootstrap", "login", "calendar", "read", "tz", "首屏:我的日历列表 + 对外展示设置(首访自动建主日历)", "First paint: my calendars + share settings (creates the default calendar on first visit)"),
  entry("/v1/calendar/people", "login", "calendar", "read", "q", "加嘉宾时的站内用户搜索", "Site-user search for adding guests"),
  entry("/v1/chat/conversations", "login", "friends", "read", "cursor limit", "分页读取本人聊天会话、最新消息、未读数量与可发送状态；cursor 按最近消息时间和会话 ID 翻页", "Page through own conversations with latest messages, unread counts, and send availability; cursor uses last-message time and conversation ID"),
  entry("/v1/chat/peers/:peer/messages", "login", "friends", "read", "after before limit", "读取与指定账号的消息及已读位置；before / after 按序号加载历史或增量，互斥；解除好友后已有历史仍可读", "Read messages and read position for a peer; mutually exclusive before / after sequence cursors load history or new messages; existing history remains readable after friendship ends"),
  entry("/v1/chat/stickers", "login", "friends", "read", "", "读取本账号收藏的表情包", "Read account sticker favorites"),
  entry("/v1/documents", "login", "sheets", "read", "kind q", "按 kind 筛选可见文档，q 搜索标题、正文或单元格，并返回新建权限", "List accessible files by kind, search titles, body and cells with q, and return creation permission"),
  entry("/v1/documents/people", "login", "sheets", "read", "q", "搜索可邀请的站内用户", "Search registered users to invite"),
  entry("/v1/enterprise-verification/organizations/:slug", "login", "org", "read", "", "读取企业认证状态", "Read enterprise verification"),
  entry("/v1/enterprise-verification/organizations/:slug/status", "login", "org", "read", "", "读取机构工作台所需的认证状态", "Read verification status for the school workspace"),
  entry("/v1/friends/search", "login", "friends", "read", "q", "按用户名、CubeRoot ID 或 WCA ID 搜索可见账号", "Search visible accounts by username, CubeRoot ID, or WCA ID"),
  entry("/v1/membership/apple/me", "login", "membership", "read", "", "Apple 订阅账号标识及状态，view=status 仅读取本人订阅记录", "Apple subscription account token and status. Use view=status for own subscription records only"),
  entry("/v1/membership/gallery/mine", "login", "membership", "read", "", "本人照片的公开状态", "Own photo publication status"),
  entry("/v1/membership/google/me", "login", "membership", "read", "", "Google Play 混淆账号标识，view=status 仅读取本人订阅记录", "Google Play obfuscated account identifier. Use view=status for own subscription records only"),
  entry("/v1/membership/orders/:no", "login", "membership", "read", "", "查订单状态", "Order status"),
  entry("/v1/membership/subscriptions", "login", "membership", "read", "", "查询本人自动续费合约并向微信核验状态", "List owned renewal contracts and verify their state with WeChat"),
  entry("/v1/notifications/:id/homework", "login", "notifications", "read", "", "从本人系统通知定位作业入口", "Resolve a homework destination from the signed-in user’s notification."),
  entry("/v1/notifications/competitions", "login", "notifications", "read", "", "比赛公示、地区比赛六项提醒及已关注比赛设置", "Competition announcement, regional milestone and followed-competition settings"),
  entry("/v1/notifications/records", "login", "notifications", "read", "", "纪录订阅、本人 WCA 身份和邮箱就绪状态", "Record subscriptions, linked WCA identity, and email readiness"),
  entry("/v1/paint/drawings", "login", "paint", "read", "", "我的矢量画作", "My paint drawings"),
  entry("/v1/pb/manage/:wcaId", "login", "account", "read", "", "本人或管理员读取选手完整 PB 历史", "Owner or admin access to a person’s complete PB history"),
  entry("/v1/sponsor-claims/mine", "login", "support", "read", "", "我的赞助认领历史", "My supporter claim history"),
  entry("/v1/trail-films", "login", "gallery", "read", "", "查看本人参赛轨迹影片和队列进度", "Read own competition film and queue status"),
  entry("/v1/article/me", "login", "docs", "read", "", "我的文章", "My articles"),
  entry("/v1/teachers/mine", "login", "teachers", "read", "", "本人讲师与机构资料（含未公开）", "Owned teaching and school profiles including private entries"),
  entry("/v1/teachers/scripts/mine", "login", "teachers/scripts", "read", "", "我名下的全部话术", "All livestream scripts owned by my profiles"),
  entry("/v1/teachers/scripts/owned/:id", "login", "teachers/scripts", "read", "", "作者预览自己未公开的话术;管理员可查看任意话术", "Authors preview their private scripts; admins may view any script"),
  entry("/v1/wiki/me", "login", "wiki", "read", "", "我的术语贡献", "My wiki contributions"),
  entry("/v1/alg/marks/:puzzle/:set", "login", "alg/progress", "read", "", "我的 case 学习标记", "My case learning marks"),
  entry("/v1/alg/preferred-algs/:puzzle/:set", "login", "alg/progress", "read", "", "我的主公式偏好", "My primary algorithm preferences"),
  entry("/v1/alg/srs/:puzzle/:set", "login", "alg/progress", "read", "", "我的 case 记忆调度状态", "My per-case memory schedule"),
  entry("/v1/alg/sweep", "login", "alg/progress", "read", "", "跨 set 的「过遍」进度(哪些范围整轮过完了 + 停在哪)", "Cross-set sweep progress (which scopes are done, and where you stopped)"),
  entry("/v1/alg/sweep/:puzzle/:set", "login", "alg/progress", "read", "", "这一套的过遍进度 + 游标", "This set’s sweep progress and cursor"),
  entry("/v1/alg/time-attack-order/:puzzle/:set", "login", "alg/progress", "read", "scope", "我的公式连拧顺序", "My algorithm time attack order"),
  entry("/v1/platform/learning/lessons/:lessonId/timer-task", "login", "platform/account/courses", "read", "all taskVersion", "读取可访问课时的当前计时目标和进度", "Read the current timer goal and progress for an accessible lesson"),
  entry("/v1/platform/me/entry", "login", "platform/progress", "read", "", "读取学习中心的跨项目学习摘要", "Read the learning center summary across puzzles"),
  entry("/v1/platform/me/learning-stage", "login", "platform/progress", "read", "", "读取当前账号的学习阶段和最近一次五把定档结果", "Read the signed-in learner’s stage and latest five-solve assessment"),
  entry("/v1/platform/me/lesson-tasks", "login", "platform/progress", "read", "", "查看已跟课程和已学课时的作业及完成进度", "List assignments and progress for enrolled courses and studied lessons"),
  entry("/v1/platform/me/practice-event", "login", "platform/skills", "read", "", "读取主练项目", "Read the preferred practice event"),
  entry("/v1/platform/me/skills", "login", "platform/skills", "read", "eventId", "按项目读取技术、课程进度、测验与作业记录", "Read puzzle skills, course progress, quiz and homework evidence"),
  entry("/v1/progress/:algSetId", "login", "alg/progress", "read", "", "读取训练进度", "Read training progress"),
  entry("/v1/workspace/checklists", "login", "admin/team", "read", "archived page", "分页读取当前员工可查看的清单", "List checklists accessible to the current employee"),
  entry("/v1/workspace/contract-draft", "login", "admin/team", "read", "id", "超级管理员读取合同草稿正文", "Super administrators read a contract draft"),
  entry("/v1/workspace/contract-drafts", "login", "admin/team", "read", "", "超级管理员列出合同草稿和本人私有模板", "Super administrators list contract drafts and their own private templates"),
  entry("/v1/workspace/contract-preview", "login", "admin/team", "read", "id version", "本人或超级管理员读取 DOCX 纯文本预览，不使用外部预览服务", "Private DOCX text preview for the owner or super administrator, without external viewers"),
  entry("/v1/workspace/contract-versions", "login", "admin/team", "read", "id", "按合同归属校验后读取版本元数据", "Version metadata after checking contract ownership"),
  entry("/v1/workspace/contracts", "login", "admin/team", "read", "", "仅本人和超级管理员可见的合同列表；普通管理员无额外权限", "Contracts belonging to the caller; super administrators can list all; ordinary admins get no additional access"),
  entry("/v1/workspace/detail", "login", "admin/team", "read", "id", "读取有权查看的报告及其讨论和修订", "Read an accessible report with its discussion and revisions"),
  entry("/v1/workspace/development-urls", "login", "admin/team", "read", "", "工作台成员查看已批准的开发网址及所属成员姓名", "Workspace members read approved development URLs and their owners’ names"),
  entry("/v1/workspace/employee-profile", "login", "admin/team", "read", "", "读取本人资料，首次预填已绑定应聘信息", "Read own profile or initial linked applicant details"),
  entry("/v1/workspace/expense-settings", "login", "admin/team", "read", "", "读取公司的员工报销助手设置", "Read company expense assistant settings"),
  entry("/v1/workspace/hub-overview", "login", "admin/team", "read", "", "读取员工工作台概览", "Read the employee workspace overview"),
  entry("/v1/workspace/hub-search", "login", "admin/team", "read", "q", "按当前员工权限搜索工作台资料", "Search workspace resources visible to the employee"),
  entry("/v1/workspace/meetings", "login", "admin/team", "read", "id member page q", "团队成员检索和阅读会议纪要", "Search and read team meeting minutes"),
  entry("/v1/workspace/member-request", "login", "admin/team", "read", "", "读取本人申请及员工权限状态", "Read own employee access and request status"),
  entry("/v1/workspace/my-overview", "login", "admin/team", "read", "range today", "读取当前员工的个人进展统计、热力轨迹、负责排期、未关闭反馈及绑定的 Git 提交汇总", "Read the signed-in employee’s progress stats, activity heatmap, owned schedule items, open issues and bound Git summary"),
  entry("/v1/workspace/payout-review", "login", "admin/team", "read", "userId", "超级管理员查看待审收款信息", "Super administrators inspect pending payout changes"),
  entry("/v1/workspace/payroll", "login", "admin/team", "read", "month userId", "本人或超级管理员查看指定月份的出勤、已验收项目和应发金额", "Monthly attendance, accepted projects and gross amount for the employee or super administrators"),
  entry("/v1/workspace/post", "login", "admin/team", "read", "id", "员工查看单条信息和回复", "Employees read a post and its replies"),
  entry("/v1/workspace/post-edit", "login", "admin/team", "read", "id", "读取本人协作消息的编辑内容", "Load an editable collaboration message owned by the author"),
  entry("/v1/workspace/posts", "login", "admin/team", "read", "kind page", "员工按类别分页查看交流信息", "Employees list team posts by category"),
  entry("/v1/workspace/project-tasks", "login", "admin/team", "read", "id page", "指定员工与超级管理员可按权限查看有金额的项目任务卡", "Private project task cards with amounts visible to the assigned employee and super administrators"),
  entry("/v1/workspace/reports", "login", "admin/team", "read", "date memberId mine page search", "按查看权限分页读取报告，支持人员、日期及关键词筛选", "List reports within the caller’s access, with pagination and filters for author, date and text"),
  entry("/v1/workspace/room-messages", "login", "admin/team", "read", "before id", "分页读取项目群聊消息", "Read project group messages by cursor"),
  entry("/v1/workspace/schedules", "login", "admin/team", "read", "id page", "分页读取当前员工可查看的排期", "List schedules accessible to the current employee"),
  entry("/v1/workspace/share-pages", "login", "admin/team", "read", "", "列出本人发布的网页", "List your HTML publications"),
  entry("/v1/workspace/team-room", "login", "admin/team", "read", "id", "读取项目群成员和总结", "Read a project group and its summary"),
  entry("/v1/workspace/team-rooms", "login", "admin/team", "read", "", "列出本人可访问的项目群", "List accessible project groups"),
  entry("/v1/workspace/weekly-reports", "login", "admin/team", "read", "week", "读取本周可见的周报", "Read visible reports for a week"),
  entry("/v1/platform/entitlements", "login", "platform/account/courses", "read", "", "我的有效课程权益", "My active course entitlements"),
  entry("/v1/platform/instructor/applications/current", "login", "platform/instructor", "read", "", "当前讲师申请状态", "Current instructor application"),
  entry("/v1/platform/instructor/courses/:courseId/lessons/:lessonId/quizzes", "login", "platform/instructor/courses", "read", "", "列出自有测验与可编辑修订", "List owned quizzes and editable revisions"),
  entry("/v1/platform/instructor/courses/:courseId/lessons/:lessonId/quizzes/:quizId", "login", "platform/instructor/courses", "read", "", "读取自有测验编辑数据", "Read owned quiz editor data"),
  entry("/v1/platform/instructor/courses/:id", "login", "platform/instructor/courses", "read", "moderationPage q sort", "讲师课程详情", "Instructor course detail"),
  entry("/v1/platform/instructor/dashboard", "login", "platform/instructor", "read", "view", "讲师课程、学员、月度分成与结算概览", "Instructor courses, learners, monthly revenue shares and payouts"),
  entry("/v1/platform/instructor/earnings", "login", "platform/instructor/earnings", "read", "page", "按订单账本计算讲师收入", "Instructor earnings derived from order ledgers"),
  entry("/v1/platform/instructor/payouts", "login", "platform/instructor/earnings", "read", "", "查看自己的提现及可用余额", "Read owned payouts and available balance"),
  entry("/v1/platform/learning/lessons/:lessonId/state", "login", "platform/account/courses", "read", "", "当前课时进度、笔记和测验历史", "Current lesson progress, notes and quiz attempts"),
  entry("/v1/platform/me/certificates", "login", "platform/account/badges", "read", "", "本人证书及验证链接", "Own certificates and verification links"),
  entry("/v1/platform/me/checkins", "login", "platform/progress", "read", "timezone", "本地日签到与连续天数", "Local-day check-ins and streaks"),
  entry("/v1/platform/me/progress", "login", "platform/progress", "read", "context trialHistory", "我的学习进度，context=lesson 附带课程名称和原课时是否可续学", "My learning progress with optional course titles and resume eligibility via context=lesson"),
  entry("/v1/platform/orders/:id", "login", "platform/orders", "read", "", "读取订单、履约与已付款课程的学习入口", "Read an order, its fulfillment and the lesson entry for paid courses"),
  entry("/v1/platform/orders/:id/refunds", "login", "platform/orders", "read", "", "查询本人订单退款", "Read refunds for an owned order"),
  entry("/v1/teaching/me/learning-contexts", "login", "learn", "read", "", "跨机构列出当前账号可用的学员与监护身份，不返回站内账号标识", "List the signed-in account's learner and guardian contexts across organizations without exposing account identifiers"),
  entry("/v1/teaching/organizations/:orgSlug", "login", "org", "read", "", "读取有成员权限的机构", "Read an organization where the account is a member"),
  entry("/v1/teaching/organizations/:orgSlug/campuses/:campusId", "login", "org", "read", "", "读取有权访问的校区", "Read a campus within the caller's resource scope"),
  entry("/v1/teaching/organizations/:orgSlug/groups/:groupId", "login", "org", "read", "", "读取有权访问的班级", "Read a group within the caller's resource scope"),
  entry("/v1/teaching/organizations/:orgSlug/groups/:groupId/session-roster", "login", "org", "read", "startsAt", "按 startsAt 批量读取班级排课名单和可用课包", "Read the class roster and available packages at startsAt for scheduling."),
  entry("/v1/teaching/organizations/:orgSlug/groups/:groupId/students", "login", "org", "read", "at current page pageSize q", "分页读取班级学员。q 搜索姓名或外部编号，current=1 查当前学员，管理员可改用 at 指定时间", "Search class members with q. Use current=1 for current students or at for an administrator-selected time."),
  entry("/v1/teaching/organizations/:orgSlug/me/students", "login", "learn", "read", "", "列出当前账号在指定机构内可作为学员本人或监护人访问的学员身份", "List student identities accessible to the signed-in account as the learner or a guardian in the specified organization"),
  entry("/v1/teaching/organizations/:orgSlug/me/students/:studentId/lesson-feedback", "login", "learn", "read", "page pageSize", "按当前学员或监护关系分页读取每堂课最新一版可见的已发布对外反馈，不返回内部备注", "List the latest visible published outward feedback per session for the current learner or guardian relationship without internal notes"),
  entry("/v1/teaching/organizations/:orgSlug/me/students/:studentId/sessions", "login", "learn", "read", "page pageSize", "学员本人或有效监护人分页读取课堂、考勤与活动请假", "List paginated sessions, attendance, and active leave for the learner or an active guardian"),
  entry("/v1/teaching/organizations/:orgSlug/me/students/:studentId/sessions/:sessionId/leave-requests", "login", "learn", "read", "page pageSize", "学员本人或有效监护人分页读取本学员的请假历史", "List the learner's paginated leave history as the learner or an active guardian"),
  entry("/v1/teaching/organizations/:orgSlug/me/students/:studentId/weekly-reports", "login", "learn", "read", "page pageSize", "按当前学员或监护关系分页读取可见的已发布周报，并按身份裁剪反馈聚合", "List visible published weekly reports for the current learner or guardian relationship with role-filtered feedback aggregates"),
  entry("/v1/teaching/organizations/:orgSlug/me/students/:studentId/weekly-reports/:reportId", "login", "learn", "read", "", "读取当前学员或监护关系可见的已发布周报详情，并隐藏内部与账号字段", "Read a published weekly report visible to the current learner or guardian relationship while omitting internal and account fields"),
  entry("/v1/teaching/organizations/:orgSlug/me/training/assignments", "login", "learn", "read", "assignmentId page pageSize", "读取本人在指定机构的作业与进度，assignmentId 可选，用于从通知直达练习", "List assignments and progress for the signed-in learner. Optional assignmentId opens a specific assignment from a notification."),
  entry("/v1/teaching/organizations/:orgSlug/me/training/assignments/:assignmentId/daily", "login", "learn", "read", "date page pageSize rankEvent", "学员按任务时区查看每日完成情况，仅限本人及当前同班任务成员；默认按次数排名，rankEvent 按指定项目最佳成绩排名", "Daily completion for self and current classmates assigned the task, in assignment timezone; rank by attempts, or daily best in rankEvent"),
  entry("/v1/teaching/organizations/:orgSlug/me/training/assignments/:assignmentId/smart-cube", "login", "learn", "read", "", "读取本人智能魔方任务、本轮打乱及达标进度", "Read the signed-in learner’s smart cube task, current scramble and progress."),
  entry("/v1/teaching/organizations/:orgSlug/operations/credit-adjustments", "login", "org", "read", "page pageSize", "分页读取机构退款、撤销、调整与过期流水，要求财务读取权限", "List organization refunds, reversals, adjustments, and expirations; requires finance read access"),
  entry("/v1/teaching/organizations/:orgSlug/session-roster", "login", "org", "read", "after startsAt", "直接排课时按 startsAt 查询机构在读学员和可用课包，用 after 续查", "List active students and available packages for direct scheduling at startsAt. Continue with after."),
  entry("/v1/teaching/organizations/:orgSlug/sessions/:sessionId", "login", "org", "read", "", "读取课次、所属班级和教师快照及含计量单位的考勤明细", "Read a session with class and teacher snapshots, attendance and credit units"),
  entry("/v1/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/:attendanceId/makeups", "login", "org", "read", "page pageSize", "分页读取已批准请假的补课尝试与履约状态", "List paginated makeup attempts and fulfilment states for an approved leave"),
  entry("/v1/teaching/organizations/:orgSlug/sessions/:sessionId/attendance/:attendanceId/makeups/candidates", "login", "org", "read", "page pageSize", "分页读取同学员、相同扣课方式且双方课堂均在负责范围内的未来补课候选", "List future makeup candidates with matching student and billing terms in the assigned scope"),
  entry("/v1/teaching/organizations/:orgSlug/sessions/:sessionId/feedback", "login", "org", "read", "page pageSize", "分页读取已完课课堂的学员反馈修订历史", "List per-student feedback revisions for a completed session"),
  entry("/v1/teaching/organizations/:orgSlug/sessions/:sessionId/leave-requests", "login", "org", "read", "page pageSize", "按负责课堂范围分页读取请假申请与身份快照", "List paginated leave requests and identity snapshots within the assigned session scope"),
  entry("/v1/teaching/organizations/:orgSlug/student-packages/:studentPackageId/ledger", "login", "org", "read", "page pageSize", "分页读取学员课包的不可变课时流水", "List an immutable student-package credit ledger with pagination"),
  entry("/v1/teaching/organizations/:orgSlug/students/:studentId", "login", "org", "read", "", "读取机构管理员可见或老师当前负责范围内的学员", "Read a student visible to tenant administrators or within the teacher's current scope"),
  entry("/v1/teaching/organizations/:orgSlug/students/:studentId/conversations", "login", "org", "read", "page pageSize", "按实时机构成员、任教学员、学员本人或有效监护关系分页读取会话", "List conversations under live organization membership, teaching scope, learner identity, or active guardian authorization"),
  entry("/v1/teaching/organizations/:orgSlug/students/:studentId/conversations/:conversationId", "login", "org", "read", "", "实时重验学员范围后读取会话摘要与当前账号已读游标", "Read a conversation summary and the current account read cursor after rechecking live student scope"),
  entry("/v1/teaching/organizations/:orgSlug/students/:studentId/conversations/:conversationId/messages", "login", "org", "read", "", "按连续 sequence 游标正序读取不可变消息", "Read immutable messages in ascending order using the continuous sequence cursor"),
  entry("/v1/teaching/organizations/:orgSlug/students/:studentId/packages", "login", "org", "read", "page pageSize", "分页读取学员课包和流水汇总余额", "List a student's packages with ledger-derived balances"),
  entry("/v1/teaching/organizations/:orgSlug/teacher-assignments", "login", "org", "read", "groupId page pageSize studentId", "按单个班级或学员分页读取负责人历史", "List teacher-assignment history for exactly one group or student"),
  entry("/v1/teaching/organizations/:orgSlug/training/assignments/:assignmentId", "login", "org", "read", "", "读取当前角色范围内的训练任务详情", "Read a training assignment within the caller's current scope"),
  entry("/v1/teaching/organizations/:orgSlug/training/assignments/:assignmentId/daily", "login", "org", "read", "date page pageSize rankEvent", "教师查看授权学员每日训练和分项目成绩；按 date、rankEvent 选择日期与成绩榜，在权限筛选和排名后分页", "Authorized learner daily training and per-event results; date and rankEvent select the day and result ranking, with pagination after authorization and ranking"),
  entry("/v1/teaching/organizations/:orgSlug/training/assignments/:assignmentId/targets", "login", "org", "read", "page pageSize", "分页读取授权名单及每位学员的完成进度，每日作业按机构时区计算", "List targets and progress within the caller's current scope"),
  entry("/v1/teaching/organizations/:orgSlug/training/assignments/:assignmentId/targets/:studentId/evidence", "login", "org", "read", "page pageSize", "分页读取当前负责学员关联的原始训练证据", "List linked raw evidence for a currently scoped student target"),
  entry("/v1/teaching/organizations/:orgSlug/training/assignments/:assignmentId/targets/:studentId/reviews", "login", "org", "read", "page pageSize", "分页读取当前负责学员的不可变批改版本", "List immutable review revisions for a currently scoped student target"),
  entry("/v1/teaching/organizations/:orgSlug/training/templates/:templateId", "login", "org", "read", "", "读取机构训练模板详情", "Read an organization training template"),
  entry("/v1/teaching/organizations/:orgSlug/training/templates/:templateId/versions", "login", "org", "read", "page pageSize", "分页读取训练模板的不可变版本", "List immutable training-template versions with pagination"),
  entry("/v1/teaching/organizations/:orgSlug/weekly-reports/:reportId", "login", "org", "read", "", "读取当前角色范围内的周报聚合快照", "Read a weekly-report aggregate snapshot within the caller's current student scope"),
  entry("/v1/calendar/competitions/:id", "login", "calendar", "read", "", "按比赛 ID 查询本人保存的日程和实际日期", "Look up your saved event and dates by competition ID"),
  entry("/v1/competitions/weekly/:week/me", "login", "competitions/weekly", "read", "continent country project region", "读取个人名次、进度和未完成打乱", "Read own rank, progress and open scramble"),
  entry("/v1/competitions/weekly/:week/me/attempts/:attemptId/replay", "login", "competitions/weekly", "read", "", "读取本人的逐把复盘", "Read own solve replay"),
  entry("/v1/platform/competitions/:id/disputes", "login", "competitions", "read", "", "读取本人或授权赛事争议", "Read own or authorized competition disputes"),
  entry("/v1/platform/competitions/:id/registrations", "login", "competitions", "read", "mine", "读取本人报名或授权场次名单", "Read own registrations or authorized session roster"),
  entry("/v1/platform/competitions/:id/settlement", "login", "competitions", "read", "", "读取实际收入、退款和主办方结算单", "Read actual receipts, refunds and organizer settlement statement"),
  entry("/v1/platform/competitions/:id/supervision-queue", "login", "competitions", "read", "", "机构裁判查看可领取数量和自己的分配", "Read referee queue counts and the current assignment"),
  entry("/v1/platform/competitions/host/overview", "login", "competitions", "read", "", "统计可管理赛事的报名与收款", "Registration and payment totals for managed competitions"),
  entry("/v1/platform/competitions/manage", "login", "competitions", "read", "", "本人可管理的赛事", "List managed competitions"),
  entry("/v1/platform/competitions/matches/:id", "login", "competitions", "read", "", "读取对战候场、计时和成绩，检录后获取实况凭证", "Read match lobby, timing and results, with live credentials after check-in"),
  entry("/v1/platform/competitions/matches/:id/games/:number/telemetry", "login", "competitions", "read", "", "读取对局双方已结束的复盘。", "Read the completed game replays for both sides."),
  entry("/v1/platform/competitions/me/entries", "login", "competitions", "read", "", "读取本人参赛安排、锁位到期时间及检录与入场入口", "Read your schedule, reservation expiry, and check-in and entry actions"),
  entry("/v1/platform/competitions/me/supervised", "login", "competitions", "read", "", "本人排班的执场赛事", "List assigned competitions"),
  entry("/v1/platform/competitions/organizers/:id/supervisors", "login", "competitions", "read", "", "读取主办组织可排班成员", "List eligible supervisors in the host organization"),
  entry("/v1/platform/competitions/registrations/:id/arena", "login", "competitions", "read", "", "读取候场就绪名单，开赛后读取本轮打乱与实时成绩。", "Read lobby readiness, then the scramble and standings once released."),
  entry("/v1/platform/competitions/registrations/:id/attempts", "login", "competitions", "read", "", "双方读取已发打乱和逐把成绩", "Entrant and supervisor read issued attempts"),
  entry("/v1/platform/competitions/registrations/:id/evidence", "login", "competitions", "read", "", "授权人员读取私密录像列表", "Authorized viewers list private evidence videos"),
  entry("/v1/platform/organizer-applications/me", "login", "competitions", "read", "v", "读取本人申请与获准办赛组织，v=2 返回组织名称", "Read own applications and eligible organizers, including organization names with v=2"),
  entry("/v1/dev-preview/requests", "login", "account", "read", "", "开发网址申请与负责人审批列表", "Preview enrollment list"),
  entry("/v1/platform/competitions/test/options", "login", "competitions", "read", "organizationId", "办赛人员查看有权使用的主办机构和监督员", "List authorized test organizers and referees for a host"),
  entry("/v1/platform/instructor/payout-profile", "login", "platform/instructor/profile", "read", "", "读取自己的加密结算资料状态", "Read owned encrypted payout-profile status"),
  entry("/v1/platform/me/privacy/consents", "login", "platform/account/privacy", "read", "", "读取自己的隐私授权状态", "Read owned privacy consent state"),
  entry("/v1/remote-access/requests", "login", "account", "read", "", "远程申请与负责人审核列表", "Own remote requests and host-owner review"),
  entry("/v1/timer/backup", "login", "timer", "read", "meta", "取计时器云备份", "Fetch timer backup"),
  entry("/v1/vault/availability", "login", "vault", "read", "", "检查本人是否可以管理资料库或已有可访问的资料", "Check whether the signed-in user can manage their vault or has accessible items"),
  entry("/v1/feedback", "admin", "feedback/admin", "read", "status", "全部反馈", "All feedback"),
  entry("/v1/membership/admin/list", "admin", "admin/users", "read", "", "会员列表", "Member list"),
  entry("/v1/membership/gallery/review", "admin", "admin/users", "read", "", "照片公开申请队列", "Photo publication review queue"),
  entry("/v1/sponsor-claims", "admin", "admin", "read", "status", "赞助认领审核列表", "Supporter claim review queue"),
  entry("/v1/article/reports", "admin", "admin", "read", "", "举报列表", "Report queue"),
  entry("/v1/forum/reports", "admin", "forum/review", "read", "all", "举报列表默认仅含待处理项，?all=1 返回全部。reports[i].aiGenerated 取被举报帖的声明。同层的 aiDetected 表示附件是否检出 AI 标识。", "List open reports or use ?all=1 for all reports. reports[i].aiGenerated reflects the reported post’s disclosure. The corresponding aiDetected flag indicates a detected attachment marker."),
  entry("/v1/forum/review", "admin", "forum/review", "read", "", "新用户主题和回复的待审队列。items[i].aiGenerated 取待审首帖或回复的声明。同层的 aiDetected 表示附件是否检出 AI 标识。", "Review new users’ threads and replies. items[i].aiGenerated reflects the first post or reply under review. The corresponding aiDetected flag indicates a detected attachment marker."),
  entry("/v1/music/admin/tracks", "admin", "music/manage", "read", "", "管理员查看全部音乐投稿", "List every music submission for review"),
  entry("/v1/page-notices/manage", "admin", "admin", "read", "", "全部通知(含停用)", "All notices incl. disabled"),
  entry("/v1/teachers/admin/:id", "admin", "admin", "read", "", "管理员查看指定名录资料", "Administrator reads a directory profile"),
  entry("/v1/quiz/admin/questions", "admin", "quiz/manage", "read", "", "全部社区题(含已下架)", "All community questions, taken-down included"),
  entry("/v1/quiz/admin/reports", "admin", "quiz/manage", "read", "all", "举报列表(默认只看待处理)", "Reports (open ones by default)"),
  entry("/v1/workspace/announcement", "admin", "admin/team", "read", "", "管理员读取共享团队公告及版本", "Administrators read shared team announcements and their version"),
  entry("/v1/workspace/member-requests", "admin", "admin/team", "read", "", "超级管理员查看待审批的员工权限申请", "Super administrators list pending employee access requests"),
  entry("/v1/workspace/members", "admin", "admin/team", "read", "", "超级管理员读取已登记的工作台成员", "List registered workspace members for super administrators"),
  entry("/v1/workspace/work-calendar", "admin", "admin/team", "read", "from to", "管理员共同查看工作日历；from/to 日期窗口最多 64 天，不包含私人日历", "Shared administrator working hours; from/to window up to 64 days, excludes private calendars"),
  entry("/v1/platform/admin/activities", "admin", "platform/admin", "read", "q", "办赛工作台普通活动列表", "General events in the competition workspace"),
  entry("/v1/platform/admin/activities/:id", "admin", "platform/admin", "read", "q", "办赛工作台普通活动详情", "General event details in the competition workspace"),
  entry("/v1/platform/admin/analytics", "admin", "platform/admin/analytics", "read", "days", "经营概览与全量运营待办统计", "Business overview and outstanding operations counts"),
  entry("/v1/platform/admin/courses/:courseId/lessons/:lessonId/quizzes", "admin", "platform/admin/courses", "read", "", "后台列出测验", "Administratively list quizzes"),
  entry("/v1/platform/admin/courses/:courseId/lessons/:lessonId/quizzes/:quizId", "admin", "platform/admin/courses", "read", "", "读取测验候选及线上版本，包含题目和解析", "Read the candidate and live quiz versions with questions and explanations"),
  entry("/v1/platform/admin/courses/:id", "admin", "platform/admin/courses", "read", "moderationPage q sort", "管理课程、课时与学员评价", "Manage course details, lessons and learner reviews"),
  entry("/v1/platform/admin/events/:id", "admin", "platform/admin/events", "read", "q", "活动管理详情", "Event administrative detail"),
  entry("/v1/platform/admin/homepage", "admin", "platform/admin/homepage", "read", "", "读取首页推荐配置与可选公开内容", "Read homepage recommendation settings and eligible public content"),
  entry("/v1/platform/admin/instructor-applications/:id", "admin", "platform/admin/teacher-applications", "read", "category q", "讲师申请详情与承诺书签署记录", "Read instructor application details and pledge acceptance"),
  entry("/v1/platform/admin/instructors/:id", "admin", "platform/admin/teachers", "read", "", "讲师详情", "Instructor detail"),
  entry("/v1/platform/admin/news/:id", "admin", "platform/admin/news", "read", "q", "资讯管理详情", "News administrative detail"),
  entry("/v1/platform/admin/orders/:id", "admin", "platform/admin/orders", "read", "", "订单、支付与履约详情", "Order, payment, and fulfillment detail"),
  entry("/v1/platform/admin/paths/:id", "admin", "platform/admin/paths", "read", "q sort", "学习路径管理详情", "Learning-path administrative detail"),
  entry("/v1/platform/admin/products/:id", "admin", "platform/admin/products", "read", "q", "商品管理详情", "Product administrative detail"),
  entry("/v1/platform/admin/qr", "admin", "platform/admin/qr", "read", "owned q status", "二维码列表", "QR administration"),
  entry("/v1/platform/admin/qr/:collection{prompts|cards}", "admin", "platform/admin/qr", "read", "includeArchived", "提示模板或卡面模板列表", "Prompt or card-template list"),
  entry("/v1/platform/admin/qr/:id", "admin", "platform/admin/qr", "read", "", "二维码详情与版本", "QR detail and revisions"),
  entry("/v1/platform/admin/qr/stats", "admin", "platform/admin/qr/stats", "read", "days", "二维码扫描统计", "QR scan statistics"),
  entry("/v1/platform/admin/reconciliation", "admin", "platform/admin/reconcile", "read", "pending q", "支付与退款对账记录，支持 pending=1 筛选未解决差异", "Payment and refund reconciliation with pending=1 for unresolved differences"),
  entry("/v1/competitions/weekly/reviews", "admin", "competitions/weekly", "read", "", "读取待复核的周赛成绩和动作记录", "Read weekly solves and move records awaiting review"),
  entry("/v1/platform/competitions/review-queue", "admin", "competitions", "read", "", "读取待审核赛事及平台监督员", "Read pending competitions and platform supervisors"),
  entry("/v1/platform/organizer-applications/review-queue", "admin", "competitions", "read", "", "读取待审核主办方申请", "Read pending organizer applications"),
  entry("/v1/admin/app-releases", "admin", "admin", "read", "", "读取发布配置状态、当前提交、待处理请求和构建结果", "Read release configuration status, current commit, pending request and build results"),
  entry("/v1/admin/assistant/billing", "admin", "admin", "read", "", "DeepSeek 官方余额与按供应商拆分的缓存优惠费用估算；days=7/30/90", "Official DeepSeek balance and provider cost estimates with cache discounts; days=7/30/90"),
  entry("/v1/admin/assistant/health", "admin", "admin", "read", "", "监控后台心跳及活动告警", "Monitoring heartbeat and active alerts"),
  entry("/v1/admin/assistant/insights", "admin", "admin", "read", "", "评价、检索、费用、告警、匿名汇总与访问审计", "Feedback, retrieval, cost, alerts, anonymous totals and access audit"),
  entry("/v1/admin/assistant/latency", "admin", "admin", "read", "days v", "按版本与查询路径统计首答和完整耗时，附慢请求 ID；days=7/30/90", "First-answer and end-to-end timings by release and route, including slow request IDs; days=7/30/90"),
  entry("/v1/admin/assistant/requests", "admin", "admin", "read", "conversation days feedback page q status user", "按状态与问答正文搜索，每页 25 条；仅记录通过身份校验的请求", "Search authenticated requests by status and content, 25 per page"),
  entry("/v1/admin/assistant/requests/:id", "admin", "admin", "read", "", "问答详情与指标；正文 30 天，记录 90 天，不记录图片及思考原文", "Chat details and metrics; 30-day content, 90-day records, no images or reasoning text"),
  entry("/v1/admin/assistant/summary", "admin", "admin", "read", "conversation days feedback page q status user", "聊天每日指标、模型与工具用量、记录健康状态；北京时间，days=7/30/90", "Daily chat metrics, model/tool usage and recording health; Beijing time, days=7/30/90"),
  entry("/v1/admin/dashboard", "admin", "admin", "read", "days", "只读汇总待办、分币种收款与退款、累计赞助和最近小时流量快照；days=7/30/90，UTC", "Read-only pending counts, receipts/refunds by currency, lifetime sponsorship and latest hourly traffic snapshot; days=7/30/90, UTC"),
  entry("/v1/admin/disk", "admin", "admin/disk", "read", "", "根磁盘容量与目录占用；path 选择目录，refresh=1 请求后台刷新", "Root disk capacity and directory usage; path selects a directory, refresh=1 requests a background scan"),
  entry("/v1/admin/downloads", "admin", "admin/product-analytics?tab=downloads", "read", "v", "查看商店下载、官网传输与小程序访问汇总", "Read store downloads, package transfers and mini program usage"),
  entry("/v1/alg/submissions/admin/recent", "admin", "admin", "read", "limit", "最近投稿", "Recent submissions"),
  entry("/v1/alg/submissions/admin/unread", "admin", "admin", "read", "", "未读投稿", "Unread submissions"),
  entry("/v1/app/boot-diagnostics", "admin", "admin", "read", "limit", "管理员查看最近 90 天的启动错误，可选按诊断编号筛选；管理后台展示最近记录", "Admin lookup of startup errors from the last 90 days, optionally filtered by diagnostic code; recent reports appear in Administration"),
  entry("/v1/auth/admin/users", "admin", "admin/users", "read", "direction from page pageSize provider q sort to", "用户注册统计、绑定方式与分页明细", "User registration stats, linked methods, and paginated records"),
  entry("/v1/auth/admin/users/:userId", "admin", "admin/users", "read", "", "读取指定 CubeRoot 用户资料", "Read a CubeRoot user profile"),
  entry("/v1/career-applications", "admin", "admin/careers", "read", "offset", "管理员读取招聘申请", "Administrator reads career applications"),
  entry("/v1/dev-preview/host/:id", "admin", "admin", "config", "", "工作服务核对中断申请的实际状态", "Worker reconciles an interrupted request"),
  entry("/v1/enterprise-verification/admin/applications", "admin", "admin", "read", "offset", "认证审核列表", "List verification applications"),
  entry("/v1/enterprise-verification/admin/applications/:id", "admin", "admin", "read", "", "审阅私密材料并记录访问", "Read private materials with access audit"),
  entry("/v1/enterprise-verification/admin/settings", "admin", "admin", "read", "", "读取收款设置", "Read recipient settings"),
  entry("/v1/membership/admin/renewal-readiness", "admin", "admin", "read", "", "代扣接入预检：仅返回配置是否存在，不返回密钥、不调用微信、不证明审核或交易成功", "Renewal configuration diagnostics only; no secrets, provider calls or claims of approval or successful transactions"),
  entry("/v1/platform/admin/product-analytics", "admin", "admin/product-analytics", "read", "audience days v", "读取最近一次成功的产品使用统计，首次生成时返回待处理状态", "Read the last successful product analytics report or its initial pending status"),
  entry("/v1/platform/admin/qr/card-jobs", "admin", "platform/admin/qr", "read", "", "卡面生成任务", "QR card jobs"),
  entry("/v1/platform/admin/qr/card-jobs/:id", "admin", "platform/admin/qr", "read", "", "卡面生成任务详情", "QR card-job detail"),
  entry("/v1/platform/admin/retention-jobs", "admin", "platform/admin", "read", "", "数据保留任务记录", "Data-retention job history"),
  entry("/v1/platform/competitions/:id/supervision-reviews", "admin", "competitions", "read", "", "读取暂挂或疑似作弊的双败席位", "Read held duel seats and integrity reviews"),
  entry("/v1/recon-video-runs", "admin", "recon", "config", "", "查看视频识别状态，按复盘编号读取运行历史", "List video recognition results or read one reconstruction’s history"),
  entry("/v1/recon-captures", "admin", "admin", "read", "limit offset sourceSolveId status", "读取采集样本队列，支持 AI 只读密钥", "Read video capture queue, including read-only AI key access"),
  entry("/v1/recon-captures/:id", "admin", "admin", "read", "", "读取原始记录、上传进度、完整性及对齐状态", "Read original recording, upload progress, integrity and alignment"),
  entry("/v1/recon-captures/status", "admin", "admin", "read", "", "上传前核对采集服务、同库 Drive 及当前身份", "Check capture service, same-database Drive and identity before upload"),
  entry("/v1/recon-ground-truth/:reconId", "admin", "recon/ground-truth", "read", "", "候选完整性检查与规范化预览", "Candidate completeness check and normalized preview"),
  entry("/v1/recon-ground-truth/candidates", "admin", "recon/ground-truth", "read", "limit page q status", "管理员复盘测试候选池", "Admin recon-test candidate pool"),
  entry("/v1/recon-ground-truth/runs", "admin", "recon/ground-truth", "read", "offset", "分页读取自动复盘测试历史", "Read paginated reconstruction test history"),
  entry("/v1/recon-intake", "admin", "admin", "read", "offset status summary", "读取复盘待办队列", "List reconstruction intake"),
  entry("/v1/recon-intake/:id", "admin", "admin", "read", "", "样本与测试历史", "Case and test history"),
  entry("/v1/recon-intake/sources", "admin", "admin", "read", "collectorId offset personId status", "按选手、收录者及收录状态筛选来源复盘", "List source reconstructions by solver, collector and intake status"),
  entry("/v1/recon-intake/sources/filters", "admin", "admin", "read", "", "列出来源复盘可用的选手和收录者筛选项", "List available solver and collector filters for source reconstructions"),
  entry("/v1/timer/boot-stats", "admin", "admin", "read", "days view", "管理员读取启动统计，view=trace 查看每日趋势、分位数与失败时间线", "Admin startup statistics with daily trends, percentiles and failures via view=trace"),
  entry("/v1/timer/presence", "admin", "admin", "read", "", "管理员读取当前计时人数、账号、成绩、IP 城市与智能魔方设备", "Admin live timer users, accounts, results, IP cities, and smart-cube devices"),
  entry("/v1/recon-captures/:id/video", "admin", "recon", "media", "", "鉴权读取已校验的私有原片，支持 Range", "Authenticated byte-range access to verified private original video"),
  entry("/v1/career-applications/:id/:file", "admin", "admin/careers", "file", "", "管理员下载申请附件", "Administrator downloads application attachments"),
  entry("/v1/site-assistant/shares/:id", "public", "chat", "share", "", "读取公开消息，不返回用户或请求身份；不缓存、不索引", "Read shared text without owner/request identity; no caching or indexing"),
  entry("/v1/smart-cube/macs", "login", "timer", "pair", "", "读取我的智能魔方地址和上次连接的设备 ID", "Read my smart cube addresses and last connected device ID"),
  entry("/v1/shared-html/:id", "public", "admin/team", "share", "", "通过分享链接查看已发布的网页", "View a published HTML page by its share token"),
  entry("/v1/workspace/application-link", "login", "admin/team", "invite", "", "超级管理员查找可绑定记录和当前绑定", "Super administrators find current and available applications"),
  entry("/v1/workspace/contract-file", "login", "admin/team", "file", "", "本人或超级管理员下载指定合同版本的私有文件", "Private file bytes for the owner or a super administrator"),
  entry("/v1/workspace/post-image", "login", "admin/team", "media", "", "按顺序读取团队消息或回复中的图片", "Read an image from a team message or reply by index"),
  entry("/v1/workspace/session", "login", "admin/team", "session", "", "读取当前工作台身份、员工资料和目录", "Read the current workspace identity, employee information and directory"),
  entry("/v1/trail-films/:job/video", "proof", "gallery", "media", "", "短时凭证播放或下载成片，复查会员和绑定", "Stream with a short-lived grant and recheck membership and binding"),
  entry("/v1/trail-films/relay", "proof", "gallery", "relay", "", "节点凭一次性凭证建立影片转发连接", "Open the WebSocket with a single-use node grant"),
  entry("/v1/site-assistant/speech/options", "login", "chat", "config", "", "当前语音模型可选音色及默认音色", "Available voices and the default voice for the configured speech model"),
  entry("/v1/site-assistant/providers", "public", "chat", "config", "", "按访客 IP 地区与服务配置返回阿里云／OpenAI 选项；发送时服务端再次校验", "Provider options based on visitor IP region and server configuration; checked again on every send"),
  entry("/.well-known/oauth-protected-resource/v1/mcp", "public", "account", "discovery", "", "MCP 资源与授权服务器发现", "MCP resource and authorization-server discovery"),
  entry("/.well-known/oauth-authorization-server", "public", "account", "discovery", "", "OAuth 发现与 S256 PKCE 能力", "OAuth discovery and S256 PKCE capabilities"),
  entry("/v1/mcp/oauth/authorize", "public", "account", "authorize", "", "验证 OAuth 请求并进入管理员授权页", "Validate OAuth requests and open administrator consent"),
  entry("/v1/mcp/oauth/connections", "admin", "account", "session", "", "本人有效的 MCP 授权", "Own active MCP grants"),
  entry("/v1/site-assistant/competition-count", "login", "chat", "config", "", "按年份和举办地统计 WCA 比赛场数", "Count WCA competitions by year and host region"),
  entry("/v1/site-assistant/attachments/:id", "login", "chat", "file", "", "仅附件所有者读取图片", "Read an image owned by the signed-in account"),
  entry("/v1/site-assistant/conversations/:conversation", "login", "chat", "conversation", "", "读取本人持久消息及进度；不返回工具检查点", "Read owned durable messages and progress without tool checkpoints"),
  entry("/v1/site-assistant/runs/:id", "login", "chat", "conversation", "", "读取本人执行的服务端确认状态", "Read the server-confirmed state of an owned run"),
  entry("/v1/platform/competitions/registrations/:id/attempts/:number/telemetry", "public", "competitions", "evidence", "", "定稿后公开脱敏复盘，定稿前须赛事授权", "Read redacted finalized replays or authorized private telemetry before finalization"),
  entry("/v1/auth/face", "login", "account", "authorize", "", "本人实名认证状态", "Own identity verification status"),
  entry("/v1/auth/providers", "public", "account", "config", "", "已配置的登录方式(前端隐藏未开放 tab)", "Configured login methods (client hides unavailable tabs)"),
  entry("/v1/auth/apple/authorize", "public", "account", "authorize", "", "生成绑定浏览器 PKCE challenge 的授权 URL、签名 state 与规范站点 origin；link 模式要求 Bearer 并绑定当前 uid", "Create a browser-PKCE-bound authorization URL, signed state and canonical origin; link intent requires Bearer and binds the current uid"),
  entry("/v1/auth/social/authorize", "public", "account", "authorize", "", "生成第三方授权 URL。绑定时要求登录，并将当前账号纳入 state 签名", "Create a provider authorization URL. Linking requires sign-in and binds the signed state to the current account"),
  entry("/v1/wca/person-avatar", "public", "wca", "media", "", "头像 URL(懒回源 + 入库缓存)", "Avatar URL (lazily fetched, cached)"),
  entry("/v1/wca-proxy/*", "admin", "wca", "proxy", "", "WCA 官方 API 代理(密钥门 + SSRF 白名单)", "WCA API proxy (key-gated + SSRF allowlist)"),
  entry("/v1/wca/scrambles/random", "public", "scramble", "random", "", "随机真题打乱", "Random real scramble"),
  entry("/v1/fmc/solve", "public", "solver", "job", "", "三阶最少步（FMC）分阶段求解，返回 JSON", "Run the staged fewest-moves (FMC) solver and return JSON"),
  entry("/v1/fmc/solve_stream", "public", "solver", "stream", "", "以 NDJSON 逐行返回三阶最少步求解进度和解法", "Stream fewest-moves solver progress and solutions as NDJSON"),
  entry("/v1/wca/scrambles/by-difficulty", "public", "scramble", "random", "", "按难度抽真题打乱", "Scrambles by difficulty"),
  entry("/v1/scramble/555-rs", "public", "scramble", "random", "", "5x5 打乱(原生 daemon)", "5x5 scramble (native daemon)"),
  entry("/v1/scramble/555-rs/ready", "public", "scramble", "config", "", "5x5 daemon 是否就绪", "5x5 daemon readiness"),
  entry("/v1/scramble/555-rs/batch", "public", "scramble", "job", "", "批量 5x5 打乱", "Batch 5x5 scrambles"),
  entry("/v1/scramble/optimal-solve/ready", "public", "solver", "config", "", "云端最优求解器是否就绪", "Optimal-solver readiness"),
  entry("/v1/recon/check-duplicate", "public", "recon", "check", "", "查重", "Duplicate check"),
  entry("/v1/recon/video/:id", "public", "recon", "media", "", "流式读取复盘视频", "Stream recon video"),
  entry("/v1/recon/bili-cover", "public", "recon", "media", "", "B 站封面代理", "Bilibili cover proxy"),
  entry("/v1/recon/douyin-cover", "public", "recon", "media", "", "抖音封面代理", "Douyin cover proxy"),
  entry("/v1/recon/resolve-shorturl", "public", "recon", "proxy", "", "短链解析", "Resolve short URL"),
  entry("/v1/recon-ground-truth/export", "public", "recon/ground-truth", "export", "", "已确认复盘测试样本的确定性导出", "Deterministic export of confirmed recon test cases"),
  entry("/v1/nemesizer/whatif", "public", "nemesizer", "job", "", "假设推演", "What-if"),
  entry("/v1/competition-access/challenge", "public", "competition-verify", "proof", "", "获取图片验证码。v=2 时优先返回 Turnstile 验证参数", "Get an image challenge or request Turnstile when available with v=2"),
  entry("/v1/competition-access/check", "public", "competition-verify", "proof", "", "检查比赛访问凭证及当前访问保护范围", "Competition access proof check (mainland China IP exemption)"),
  entry("/v1/cubing-live/:slug", "proof", "competitions", "proof", "", "比赛实时成绩(L2 缓存)", "Live comp results (L2 cache)"),
  entry("/v1/cubing-live/:slug/wca-round/:roundId", "proof", "competitions", "proof", "", "WCA Live 单轮成绩刷新", "WCA Live round refresh"),
  entry("/v1/cubing-live/:slug/round/:event/:round", "proof", "competitions", "proof", "", "粗饼单轮成绩刷新", "Cubing China round refresh"),
  entry("/v1/cubing-live/:slug/stream", "proof", "competitions", "stream", "", "粗饼成绩更新事件", "Cubing China live result events"),
  entry("/v1/cubing-live-stream/:slug", "proof", "competitions", "stream", "", "实时成绩流(SSE)", "Live result stream (SSE)"),
  entry("/v1/trainer/rooms/:code", "public", "algTrainer", "room", "", "房间状态(合并进度 / 当前轮)", "Room status (combined progress / current round)"),
  entry("/v1/teaching/organizations/:orgSlug/students/:studentId/account-binding-invite", "login", "org", "invite", "", "机构管理员查看学员当前仍有效的待绑定邀请；没有时返回空值", "Read the student's current unexpired pending account-binding invite, or null when none is available"),
  entry("/v1/teaching/organizations/:orgSlug/students/:studentId/guardian-links/:guardianLinkId/account-binding-invite", "login", "org", "invite", "", "机构管理员查看监护关系当前仍有效的待绑定邀请；没有时返回空值", "Read the guardian relationship's current unexpired pending account-binding invite, or null when none is available"),
  entry("/v1/teaching/organizations/:orgSlug/groups/:groupId/invite", "login", "org", "invite", "", "读取当前班级邀请的编号和到期时间", "Read the current class invitation ID and expiry."),
  entry("/v1/platform/competitions/:id/supervision-cameras", "login", "competitions", "evidence", "", "读取已分配桌台的摄像头状态", "Read camera status for assigned tables"),
  entry("/v1/platform/competitions/evidence/:id/playback", "login", "competitions", "evidence", "", "生成短时授权的私密录像播放链接", "Issue short-lived authorized playback for private evidence"),
  entry("/v1/platform/competitions/evidence/:id/content", "login", "competitions", "evidence", "", "授权下载私密争议录像", "Authenticated private dispute video download"),
  entry("/v1/platform/certificates/:code/image", "public", "platform/account/badges", "media", "", "读取已验证的证书图片", "Read a validated certificate image"),
  entry("/v1/platform/qr/:code", "public", "platform", "redirect", "", "二维码公开落地信息", "Public QR landing data"),
  entry("/v1/platform/qr/:code/redirect", "public", "platform", "redirect", "", "记录扫描并安全跳转", "Record a scan and redirect safely"),
  entry("/v1/platform/qr/:code/svg", "public", "platform", "media", "", "二维码 SVG", "QR SVG"),
  entry("/v1/platform/qr/:code/card", "public", "platform", "media", "", "二维码卡面", "QR card"),
  entry("/v1/platform/lessons/:lessonId/media", "login", "platform/courses", "lesson", "", "校验权益后签发 45 分钟播放地址，提供续期时间", "Authorize playback and issue a 45-minute URL with an expiry for renewal"),
  entry("/v1/platform/lessons/:lessonId/cover", "public", "platform/courses", "lesson", "", "公开读取已发布课时的封面，预览未发布版本需签名", "View a published lesson cover publicly. Unpublished previews require a signed URL."),
  entry("/v1/platform/me/invites", "login", "platform/account/invites", "invite", "", "我的邀请记录", "My invite history"),
  entry("/v1/platform/instructor/courses/:courseId/lesson-images/:imageId", "login", "platform/instructor/courses", "lesson", "", "讲师或管理员预览课程插图", "Read a lesson image as an editor"),
  entry("/v1/platform/courses/:courseId/lessons/:lessonId/images/:imageId", "public", "platform/courses", "lesson", "", "按课时观看权限读取已发布正文插图", "Read a published lesson image with lesson access"),
  entry("/v1/platform/instructor/courses/:courseId/lesson-uploads/:id/preview", "login", "platform/instructor/courses", "lesson", "", "获取已上传的课时视频预览地址或通过签名读取视频", "Request a draft video preview or stream the signed upload"),
  entry("/v1/platform/instructor/courses/:courseId/lessons/:lessonId/media", "login", "platform/instructor/courses", "lesson", "", "读取自有课时的媒体与封面编辑信息", "Read media and cover editing data for an owned lesson"),
  entry("/v1/platform/admin/courses/:courseId/lessons/:lessonId/media", "admin", "platform/admin/courses", "lesson", "", "后台读取课时媒体与封面编辑信息", "Administratively read lesson media and cover editing data"),
  entry("/v1/platform/admin/qr/:id/card", "admin", "platform/admin/qr", "media", "", "二维码卡片设计", "QR card design"),
  entry("/v1/membership/subscriptions/availability", "public", "membership", "config", "", "自动续费开放状态及协议版本；审核中保持关闭", "Renewal availability and consent version; closed during review"),
  entry("/v1/membership/subscriptions/checkout/:orderNo", "login", "membership", "payment", "", "查询本人首期付款及自动续费签约的独立结果", "Check the owner’s first payment and separate renewal authorization status"),
  entry("/v1/music/tracks/:id/cover", "public", "music", "media", "", "读取已发布封面；投稿者和管理员也可预览待审核封面", "Read a published cover; owners and admins may also preview pending covers"),
  entry("/v1/music/tracks/:id/audio", "public", "music", "media", "", "公开 Range 播放已发布音频", "Public Range streaming for published audio"),
  entry("/v1/music/tracks/:id/download", "login", "music", "file", "", "会员或管理员以 attachment 下载已发布音频", "Download published audio as an attachment (members or admins)"),
  entry("/v1/music/static-tracks/:id/download", "login", "music", "file", "", "会员或管理员下载未下架的静态曲库音频", "Download an available static-library track (members or admins)"),
  entry("/v1/feedback/media/:id", "public", "feedback", "media", "", "取公开媒体附件", "Fetch public media"),
  entry("/v1/notifications/push/config", "login", "notifications", "config", "", "当前 App 包名的系统推送就绪状态", "System push readiness for the requested app package"),
  entry("/v1/notifications/unsubscribe", "public", "notifications", "confirm", "", "邮件退订(签名令牌,免登录,回确认页)", "Unsubscribe via signed token (no login, HTML page)"),
  entry("/v1/chat/stickers/:id/image", "login", "friends", "media", "", "仅上传者、收藏者与相关会话参与者可读取图片原文件", "Read original images as owner, favorites holder or conversation participant only"),
  entry("/v1/vault", "login", "vault", "vault", "", "读取本人密钥包、管理权限、可访问的资料密文及本人回收站内的密文", "Read the user key envelope, management entitlement, accessible ciphertext, and owned ciphertext in Trash"),
  entry("/v1/vault/backup-revision", "login", "vault", "vault", "", "检查本人资料是否有变动，供本机备份自动同步", "Check whether owned vault items have changed for automatic local backups"),
  entry("/v1/vault/users", "login", "vault", "vault", "", "会员或管理员列出或搜索已接受的好友及其资料库公钥", "Members or administrators list or search accepted friends and their vault public keys"),
  entry("/v1/drive/content/:id", "public", "drive", "file", "", "凭签名票据下载或 Range 读取文件", "Download or range-stream a file with a signed ticket"),
  entry("/v1/drive/shared/:id", "public", "drive", "share", "", "凭不可枚举分享链接下载或 Range 读取文件", "Download or range-stream a file through an unlisted share link"),
  entry("/v1/forum/video/:token", "public", "forum", "media", "", "播放已绑定且可见的论坛视频，按声明或源标识写入传播信息，支持 Range", "Stream a visible attached forum video with Range support and propagation metadata for declared or marked content"),
  entry("/v1/documents/:id", "public", "sheets", "share", "", "按共享范围验证后返回文档、权限与成员", "Document metadata, my role, and members"),
  entry("/v1/documents/realtime", "public", "sheets", "stream", "", "Yjs 实时协作 WebSocket", "Yjs real-time collaboration WebSocket"),
  entry("/v1/wechat/jssdk-signature", "public", "account", "authorize", "", "微信 JS-SDK wx.config 签名(朋友圈/会话分享卡片;未配公众号返回 disabled)", "WeChat JS-SDK wx.config signature (Moments/chat share card; returns disabled when the MP account is unconfigured)"),
  entry("/v1/teachers/:id/mcp-tokens", "login", "teachers", "session", "", "列出本人主页密钥元数据", "List key metadata for the instructor’s own profile"),
  entry("/v1/article/img/:id", "public", "docs", "media", "", "文章配图，公开图片按源标识或经核实的 crPost 声明写入传播信息。图库照片按可见性鉴权且不缓存", "Public images carry propagation metadata for source labels or verified crPost declarations. Gallery access is checked and never cached"),
  entry("/v1/article/img/:id/thumb/:width", "public", "docs", "media", "", "缩略图（512/1024，v=1），沿用原图权限、源标识与 crPost 声明核验", "Thumbnail (512/1024, v=1) with original access checks, source labels and crPost verification"),
  entry("/v1/dev-preview/host/next", "admin", "account", "relay", "", "专用工作服务读取批准队列", "Provisioning worker reads approved queue"),
  entry("/v1/dev-preview/host/health-next", "admin", "account", "relay", "", "工作服务轮询待验收的已配置电脑", "Worker rotates provisioned devices for connectivity checks"),
  entry("/v1/remote-access/host/keys", "admin", "account", "session", "", "专用主机令牌读取已批准公钥", "Host credential: read approved keys"),
  entry("/v1/paint/drawings/:id", "public", "paint", "media", "", "单个画作", "Single drawing"),
  entry("/v1/smart-cube/relay", "public", "timer", "relay", "", "蓝牙、对战、比赛和只读观赛的 WebSocket 中继", "WebSocket relay for BLE, battles, competitions and read-only spectating"),
  entry("/v1/timer/live-shares/socket", "public", "timer", "stream", "", "凭证鉴权的 WebSocket；只读观看、快照/增量与成绩详情", "Capability-authenticated WebSocket for read-only viewing, snapshot/deltas and solve details"),
  entry("/v1/timer/video-shares/:id", "public", "timer", "share", "", "读取已分享的视频复盘", "Read a shared video reconstruction"),
  entry("/v1/timer/video-shares/:id/movie", "public", "timer", "media", "", "播放分享的录像", "Stream the shared recording"),
  entry("/v1/timer/replay-shares/:id", "public", "timer", "share", "", "凭分享 ID 读取单次还原回放快照", "Read a solve replay snapshot by share ID"),
  entry("/v1/calc/live", "public", "calc", "stream", "", "成绩计算器主播与只读观看者之间的临时 WebSocket 直播", "Ephemeral WebSocket relay between a score-calculator host and read-only viewers"),
  entry("/v1/battle/rooms/:code", "public", "competitions", "room", "", "公开读取房态；带 pid 刷心跳时必须同时带 X-Battle-Token", "Read public room state; a pid heartbeat also requires X-Battle-Token"),
  entry("/v1/video/config", "public", "account", "config", "", "本站是否启用视频通话 + 单房人数/码率上限", "Whether video calling is enabled, plus per-room participant and bitrate caps"),
  entry("/v1/calendar/export", "login", "calendar", "export", "", "导出自己的全部日程为 .ics", "Export all my events as .ics"),
  entry("/v1/calendar/public/:token", "public", "calendar", "share", "", "公开读取日程与状态。仅显示时段时，服务端清除标题、说明、地点和参与者", "Read public events and their status. Time-only mode strips titles, notes, locations, and guests on the server"),
  entry("/v1/calendar/public/:token/ics", "public", "calendar", "export", "", "公开订阅源,Google / Apple 日历可直接订阅", "Public subscription feed for Google / Apple Calendar"),
  entry("/v1/health", "public", "admin", "config", "", "健康检查", "Health check"),
  entry("/v1/geo/country", "public", "account", "location", "", "当前访客的 IP 国家代码；本地数据库查询，仅返回国家，失败返回 null，禁止共享缓存", "Visitor IP country code from the local database; returns only the country, or null when unavailable; never shared-cached"),
  entry("/v1/geo/city", "public", "account", "location", "", "用本地 IP 库估算访客所在城市，无法定位到城市时返回 null，禁止共享缓存", "Approximate visitor city from the local IP database. Returns null without city-level data. Never shared-cached."),
  entry("/v1/visualcube.svg", "public", "sim", "media", "", "服务端渲染魔方 SVG", "Server-rendered cube SVG"),
  entry("/v1/scramble/generate", "public", "scramble", "random", "", "按项目生成标准随机打乱（覆盖 WCA 与常见非 WCA 项目）", "Generate standard random scrambles for WCA and popular non-WCA events"),
  entry("/v1/solve/substep", "public", "solver", "job", "", "轻量求解器：二阶、金字塔、斜转、魔表、枫叶及三阶分阶段求解", "Lightweight solver for 2x2, Pyraminx, Skewb, Clock, Ivy and 3x3 substeps"),
  entry("/v1/alg/analyze", "public", "alg/progress", "job", "", "公式解析、求逆、镜像、旋转、化简与 HTM/QTM/STM/ETM 计步", "Parse, invert, mirror, rotate, simplify and count HTM/QTM/STM/ETM moves"),
];
export const reservedResourcePaths:readonly string[] = [
  '/v1/alg/marks',
  '/v1/alg/sets',
  '/v1/alg/srs',
  '/v1/auth/profile',
  '/v1/calendar/events',
  '/v1/calendar/imports',
  '/v1/comp/follows',
  '/v1/drive',
  '/v1/feedback/mine',
  '/v1/feedback/mine/unread',
  '/v1/forum/mine',
  '/v1/forum/search',
  '/v1/friends',
  '/v1/group-awards/persons/:id',
  '/v1/membership/me',
  '/v1/music/me/tracks',
  '/v1/notifications',
  '/v1/notifications/prefs',
  '/v1/notifications/unread',
  '/v1/pb/me',
  '/v1/pets/mine',
  '/v1/platform/admin/coupons',
  '/v1/platform/admin/courses',
  '/v1/platform/admin/events',
  '/v1/platform/admin/instructor-applications',
  '/v1/platform/admin/instructor-payouts',
  '/v1/platform/admin/instructors',
  '/v1/platform/admin/invites',
  '/v1/platform/admin/logs',
  '/v1/platform/admin/news',
  '/v1/platform/admin/orders',
  '/v1/platform/admin/paths',
  '/v1/platform/admin/products',
  '/v1/platform/instructor/courses',
  '/v1/platform/instructor/students',
  '/v1/platform/me/badges',
  '/v1/platform/me/courses',
  '/v1/platform/me/favorites',
  '/v1/platform/me/memberships',
  '/v1/platform/me/notes',
  '/v1/platform/me/shipping-addresses',
  '/v1/platform/me/wishlist',
  '/v1/platform/orders',
  '/v1/quiz/mine',
  '/v1/recon/favorites',
  '/v1/recon/list',
  '/v1/teaching/organizations',
  '/v1/teaching/organizations/:orgSlug/audit-events',
  '/v1/teaching/organizations/:orgSlug/campuses',
  '/v1/teaching/organizations/:orgSlug/dashboard',
  '/v1/teaching/organizations/:orgSlug/groups',
  '/v1/teaching/organizations/:orgSlug/members',
  '/v1/teaching/organizations/:orgSlug/operations/overview',
  '/v1/teaching/organizations/:orgSlug/package-products',
  '/v1/teaching/organizations/:orgSlug/sessions',
  '/v1/teaching/organizations/:orgSlug/students',
  '/v1/teaching/organizations/:orgSlug/summary',
  '/v1/teaching/organizations/:orgSlug/training/assignments',
  '/v1/teaching/organizations/:orgSlug/training/templates',
  '/v1/teaching/organizations/:orgSlug/weekly-reports',
  '/v1/video/meet/plans',
  '/v1/wca/all-results',
  '/v1/wca/fun/best-podiums',
  '/v1/wca/fun/country-sor',
  '/v1/wca/fun/medals',
  '/v1/wca/fun/most-comps-person',
  '/v1/wca/fun/most-persons-comp',
  '/v1/wca/fun/most-solves-comp',
  '/v1/wca/fun/most-solves-person',
  '/v1/wca/fun/most-solves-person-comp',
  '/v1/wca/fun/most-solves-person-year',
  '/v1/wca/fun/oldest-records',
  '/v1/wca/fun/placements',
  '/v1/wca/fun/podium-missers',
  '/v1/wca/fun/record-missers',
  '/v1/wca/fun/records-comp',
  '/v1/wca/fun/records-person',
  '/v1/wca/fun/top100-appearances',
  '/v1/wca/fun/uncrowned-kings',
  '/v1/wca/historical-ranks',
  '/v1/wca/historical-ranks/meta',
  '/v1/wca/person-aka',
  '/v1/wca/person-best-ranks',
  '/v1/wca/person-championship-podiums',
  '/v1/wca/person-live-results',
  '/v1/wca/person-misc',
  '/v1/wca/person-page',
  '/v1/wca/person-rank-history',
  '/v1/wca/scrambles',
  '/v1/wca/sum-of-ranks/person',
  '/v1/wca/sum-of-ranks/person-subset',
  '/v1/wca/sum-of-ranks/player-best',
  '/v1/wca/teams',
  '/v1/wiki/terms',
];

// Authorize no request based on a question. This only selects options to present locally.
const catalogue = /^(?:请|帮我)?(?:查看|查查|查询|读取|核对|对账|查找|打开)?(?:本站|站内|平台)?(?:业务数据|数据目录|数据对账|接口数据|页面字段|专用数据)|^(?:(?:show|check|read|inspect) )?(?:site data|data catalog|page fields)\b/i;
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\s？?。:：,，]/g,'');
const hints: Record<string,string[]> = {
  '/v1/platform/me/checkins':['签到记录','签到天数','连续签到','签到连续天数','今日签到状态','check-in streak'],
  '/v1/platform/me/certificates':['我的证书','我的学习证书','my certificates'],
  '/v1/platform/me/lesson-tasks':['我的课时任务','我的课程任务','my lesson tasks'],
  '/v1/platform/instructor/earnings':['我的讲师收益','我的授课收入','my instructor earnings'],
  '/v1/platform/instructor/dashboard':['讲师工作台','讲师概览','instructor dashboard'],
  '/v1/platform/competitions/me/entries':['我的平台参赛记录','我的平台报名'],
  '/v1/workspace/my-overview':['我的工作概览','我的工作进展'],
  '/v1/workspace/reports':['我的工作报告','我的工作日报'],
  '/v1/competitions/weekly/meta':['本周周赛信息','周赛周次'],
  '/v1/notifications/competitions':['我的赛事提醒','我的比赛提醒'],
  '/v1/calendar/bootstrap':['我的日历数据','我的日历安排'],
  '/v1/alg/preferred-algs/:puzzle/:set':['我的主公式偏好'],
  '/v1/teaching/me/learning-contexts':['我的学习身份'],
};
/** Browser-only execution plan. No resource values, URLs or credentials enter
 * the model context. A subject alone is not permission to fetch an arbitrary
 * catalogue item. Only these read-only intents can run without confirmation. */
export type ResourcePlan = {
  path:string;
  params:Record<string,string>;
  detail?:string;
  projection?: {kind:'certificates'; status?:'issued'|'revoked'; count:boolean}
    | {kind:'column'; field:string};
  // Presentation applies to this turn only. Never persist it as an implicit filter.
  valueOnly?:true;
  // Return to an explicitly requested private view only across a related
  // public view. No arbitrary history, data values or permissions are saved.
  returnToMine?:true;
  focus?:'current'|'longest'|'total'|'balance'|'checkedToday';
};
const subjects:Record<string,string[]>={
  '/v1/alg/:puzzle/:set/submissions':['公式投稿','公式投稿列表','投稿公式','用户投稿公式','algorithm submissions'],
  '/v1/alg/preferred-algs/:puzzle/:set':['主公式偏好','首选公式','preferred algorithms'],
  '/v1/recon/history':['复盘修改历史','复盘编辑历史','复盘历史版本','reconstruction history'],
  '/v1/recon/list-persons':['复盘选手名单','复盘选手列表'],
  '/v1/recon/pinned':['置顶复盘','首页置顶复盘'],
  '/v1/recon/today':['今日复盘','今天的复盘'],
  '/v1/recon/user-stats':['复盘作者统计','作者复盘统计'],
  '/v1/platform/teachers/:id/courses':['讲师课程','讲师的课程','老师课程','老师的课程','instructor courses'],
  '/v1/platform/competitions/:id/results':['平台赛事成绩','平台比赛成绩','平台赛事的成绩','平台比赛的成绩','platform results'],
  '/v1/platform/competitions/:id/brackets':['平台赛事签表','平台比赛签表','平台赛事的签表','平台比赛的签表','platform brackets'],
  '/v1/platform/competitions/:id/registrations':['平台赛事报名名单','平台比赛报名名单'],
  '/v1/platform/competitions/matches/:id':['平台对局详情','平台对局','平台比赛对局'],
  '/v1/platform/learning/lessons/:lessonId/timer-task':['课时计时任务','课时的计时任务','lesson timer task'],
  '/v1/platform/orders/:id':['课程订单详情','平台订单详情','订单详情','order details'],
  '/v1/platform/instructor/dashboard':['讲师工作台概览'],
  '/v1/platform/instructor/earnings':['讲师收入'],
  '/v1/platform/instructor/payouts':['讲师提现记录','讲师可提现余额'],
  '/v1/platform/membership-plans':['会员方案','会员套餐列表'],
  '/v1/news/discoveries':['新闻发现列表','最新资讯列表'],
  '/v1/news/speedsolving':['SpeedSolving动态','SpeedSolving论坛更新'],
  '/v1/sim-masks':['模拟器遮罩','模拟器遮罩列表'],
  '/v1/sim-masks/layout':['模拟器遮罩布局'],
  '/v1/teaching/trial':['试听课列表','试听课目录'],
  '/v1/creator-gallery/captions':['创作者相册说明'],
  '/v1/workspace/contract-drafts':['合同草稿列表'],
  '/v1/calendar/bootstrap':['个人日历安排'],

  '/v1/platform/me/checkins':['连续签到天数','签到','打卡记录','连续打卡','最长签到','最长连续签到','累计签到','累计打卡','总签到','今天签到','今日签到','今天打卡','今日打卡','签到积分','积分余额','剩余积分','积分','checkin streak','longest check-in streak','point balance','points','check-in today','days checked in'],
  '/v1/platform/me/progress':['课程进度','学课进度','学习进度','课程学习进度','课程学习记录','学习记录','course progress','learning progress'],
  '/v1/platform/me/certificates':['证书','课程证书','学习证书','结业证书','已获证书','获得的证书','拿到的证书','course certificates'],
  '/v1/platform/me/lesson-tasks':['课时任务','课程任务','课堂任务','lesson tasks'],
  '/v1/platform/me/learning-stage':['学习阶段','学习等级','learning stage'],
  '/v1/platform/me/privacy/consents':['隐私授权','隐私授权记录','隐私授权状态','privacy consents'],
  '/v1/platform/entitlements':['课程权益','已购课程权益','course entitlements'],
  '/v1/platform/competitions/me/entries':['平台比赛报名记录','平台赛事报名记录','平台比赛报名','平台赛事报名','平台报名记录','平台参赛记录','平台参赛安排','competition entries'],
  '/v1/platform/competitions/me/supervised':['执裁安排','裁判排班','执场赛事'],
  '/v1/platform/organizer-applications/me':['办赛申请','主办方申请','办赛申请进度'],
  '/v1/notifications/competitions':['比赛提醒','赛事提醒','比赛通知设置','赛事提醒设置','competition reminders'],
  '/v1/notifications/records':['纪录提醒','破纪录提醒','record notifications'],
  '/v1/membership/gallery/mine':['会员照片状态','会员照片审核状态','照片公开状态'],
  '/v1/membership/gallery':['会员照片墙','公开会员照片','会员相册'],
  '/v1/membership/benefits':['会员权益','会员福利','membership benefits'],
  '/v1/membership/apple/me':['苹果订阅记录','Apple订阅记录','苹果会员订阅状态','apple subscriptions'],
  '/v1/membership/google/me':['谷歌订阅记录','Google Play订阅记录','谷歌会员订阅状态','google play subscriptions'],
  '/v1/sponsor-claims/mine':['赞助认领','赞助认领进度'],
  '/v1/paint/drawings':['画板作品','画板里的作品','画作','绘画作品','drawings'],
  '/v1/chat/stickers':['收藏的表情包','表情包收藏','saved stickers'],
  '/v1/teachers/mine':['讲师资料','讲师名片'],
  '/v1/teachers/scripts/mine':['讲师话术','直播话术'],
  '/v1/teachers':['讲师名录','公开讲师列表','讲师目录'],
  '/v1/teaching/me/learning-contexts':['学习身份','学员身份','学习机构'],
  '/v1/alg/sweep':['公式扫练进度','公式扫练记录'],
  '/v1/alg/marks/:puzzle/:set':['公式标记','公式学习标记','学习标记','掌握标记','公式掌握情况','标记记录','algorithm marks'],
  '/v1/alg/srs/:puzzle/:set':['间隔复习记录','复习记录','间隔复习','srs记录','复习进度','srs progress'],
  '/v1/progress/:algSetId':['识别训练记录','训练记录','识别训练成绩','识别练习记录','recognition results'],
  '/v1/recon/:id':['复盘详情','单条复盘','复盘','reconstruction'],
  '/v1/recon/comments':['复盘评论','复盘的评论','reconstruction comments'],
  '/v1/recon/:id/same-scramble':['复盘同打乱','同打乱复盘','相同打乱的复盘'],
  '/v1/recon/person/:wcaId':['选手复盘','公开复盘','的公开复盘'],
  '/v1/platform/orders/:id/refunds':['订单退款','退款记录','订单退款记录','订单退款进度','order refunds'],
  '/v1/competitions/weekly/meta':['周赛信息','本周周赛','本周周赛信息','周赛周次'],
  '/v1/workspace/my-overview':['工作概览','工作进展','工作台概览'],
  '/v1/workspace/reports':['工作报告','工作日报','工作日报列表'],
  '/v1/workspace/team-rooms':['项目群聊列表','项目群列表'],
  '/v1/workspace/share-pages':['发布的网页','分享网页列表'],
  '/v1/music/tracks':['会员音乐列表','会员曲库'],
  '/v1/sponsors':['赞助墙','赞助人名单'],
};
const readAliases:Record<string,string[]>={
  '/v1/platform/me/progress':['学到哪里了','学到哪了'],
  '/v1/platform/me/checkins':['签到天数','打卡天数'],
  '/v1/platform/me/privacy/consents':['隐私同意记录'],
  '/v1/platform/orders/:id/refunds':['订单退款申请'],
  '/v1/platform/competitions/:id/results':['平台比赛结果','平台赛事结果'],
  '/v1/alg/marks/:puzzle/:set':['掌握情况'],
  '/v1/progress/:algSetId':['识别记录'],
  '/v1/membership/gallery/mine':['提交的会员照片','会员照片审核'],
  '/v1/membership/gallery':['公开照片墙'],
  '/v1/membership/apple/me':['苹果会员订阅情况','苹果订阅状态'],
  '/v1/membership/google/me':['谷歌订阅状态','谷歌会员订阅情况'],
  '/v1/chat/stickers':['收藏表情','收藏的表情'],
  '/v1/paint/drawings':['画板里有哪些作品','画板作品列表'],
  '/v1/workspace/share-pages':['分享的网页'],
  '/v1/sponsor-claims/mine':['赞助认领记录'],
  '/v1/platform/teachers/:id/courses':['讲师开了哪些课','讲师开设的课程'],
  '/v1/recon/:id':['复盘解法','复盘用时','复盘打乱','复盘还原步骤'],
};
const intentIndex=new Map<string,Set<string>>();
for(const [path,aliases] of Object.entries(subjects)){
  for(const alias of [...aliases,...(readAliases[path]??[]),...(hints[path]??[])]){
    const key=normalize(alias.replace(/^(?:我的|my )/i,''));
    if(!intentIndex.has(key))intentIndex.set(key,new Set());
    intentIndex.get(key)!.add(path);
  }
}
// Normalize conversational wrappers separately from object identifiers. This is
// a closed grammar: unknown filters, multiple requests and unbound references
// must fall through instead of broadening an authenticated query.
// Peel speech acts, not arbitrary words in the middle of an identifier or
// field. Keep filters, negations and unknown nouns for the closed parser.
// Use the same action vocabulary before and after a noun. A trailing
// one-character verb needs a complement so that a noun cannot be truncated.
const readAction=/(?:了解|知道|告诉我|确认|核实|核对|查询|查看|显示|列出|读取|调出|调取|提供|([看查找读说报列])(?:一?\1)?)/u;
const readAspect=/(?:一下子?|下|一眼|一遍|一趟)/u;
const readOperators=[
    // Bind the complete speech act before shorter verbs can eat its subject.
    /^(?:请问|可否|能否|(?:我)?(?:说|指|问)的是)/u,
    /^(?:(?:麻烦|劳烦|请|能不能|可不可以|能否|可以|能)(?:您|你)?(?!的)|帮忙|帮我|替我|给我)/u,
    /^(?:我(?!的)|主要|想要|想|还想|还要|还(?=需要)|(?:需要|还得|得)(?=再|先|知道|看|查|读|核|确|了|知|帮|请|找|调|提供|查看|显示|说))/u,
    // Clause particles belong to the discourse marker only at a clause
    // boundary. Nothing after the boundary has been authorized yet.
    /^(?:接下来|接着|最后(?=[请帮给看查])|然后|顺便|继续|另外|这次|这回|目前(?:为止)?|现在|先|再|那(?![一张栏份回项条场站届次])|就(?=再|看|查|请|改|换|切|只|仅|帮|给|要|想|核|确|麻烦))(?:(?:呢|吧|啊|呀)(?=[,。\s]))?/u,
    /^(?:它的|这项的|该项的|刚才的|上面的)/u,
    /^(?:单独|只|仅)(?:要|需|报|列(?!出)|给(?!我))?/u,
    new RegExp('^'+readAction.source+readAspect.source+'?','u'),
    /^一下子?/u,
  ];

const trailingRead=new RegExp(/(?:[,。]\s*)?(?:也|再|还|请|帮我|给我|麻烦|顺便|单独|只|仅)*/u.source+
  '(?:[列报读]出来?|'+readAction.source+readAspect.source+')$','u');

export function parseReadIntent(input:string,preserveOwner=false){
  let body=input.normalize('NFKC').trim().replace(/[?。!.！]+$/,'').trim();
  if(!body||body.length>180)return {body:'',narrow:false};
  // Separate subject, projection and presentation before binding a path.
  // A verb at the start and a restriction at the end describe the same turn.
  const tail=/(?:就好|即可|就行|就可以了|就够了|就可以|就成|就够)(?:了|啦|吧)?$/u;
  let narrow=tail.test(body);
  body=body.replace(tail,'').trim();
  // Each token has a role. Consume the longest valid prefix from a role,
  // so rearranging courtesy, aspect and focus cannot change the subject.
  // Only peel standalone speech roles. Never search for a known subject
  // inside an unknown owner, a temporal constraint or a negative request.
  // Keep aspect and modality separate from the requested resource. A
  // complement may modify a verb but may never delete a free-standing
  // number, subject, time filter or owner. Bind a complete clause only.
  while(body && !body.startsWith('我的')){
    if(preserveOwner && /^我(?:有|在|现在|目前|已经|已|连续|连着|一共|共|总共|累计|获得|拿到|领到)/u.test(body))break;
    const token=readOperators.map(role=>role.exec(body)?.[0]??'').reduce((a,b)=>a.length>=b.length?a:b);
    if(!token)break;
    narrow ||= /^(只|仅|单独)/.test(token);
    body=body.slice(token.length).replace(/^[,。\s]+/u,'');
  }
  // When the object is topicalised, consume only an entire trailing
  // request clause. Never discard an owner, a filter or a second field.
  const topic=body.replace(/(?:呢|吗|吧|是多少|是什么)+$/u,'').trim();
  const tailMatch=trailingRead.exec(topic);
  if(tailMatch?.index){
    narrow ||= /只|仅|单独/.test(tailMatch[0]);
    return {body:topic.slice(0,tailMatch.index).trim(),narrow};
  }
  return {body:topic,narrow};
}

function projectRead(plan:ResourcePlan,narrow:boolean):ResourcePlan {
  const {valueOnly:_,...scope}=plan;
  if(!scope.detail)return scope;
  const field=propertyIndex[scope.path]?.find(([pattern])=>pattern.test(scope.detail!));
  const result={...scope,detail:field?.[1]??scope.detail};
  return narrow?{...result,valueOnly:true}:result;
}

function readTopic(input:string){
  const text=input.normalize('NFKC').trim().replace(/[?。!.！]+$/,'').trim();
  if(!text||text.length>180||/不要|不用|取消|删除|撤销|翻译|假设|如果|代查|别查|昨天|上周|上月|去年|今年|[“”"'<>;；]/.test(text))return '';
  return text
    .replace(/^(?:(?:能不能|能否|可以|能|请|麻烦|帮忙|帮我|帮|替我|给我|先|接着|再|还想知道|我想知道|想知道|我想|想要|想看|查查|查一下|看一下|确认一下|确认|看看|查询|找一下|读取|读一下|调出|查|找|看|我自己|自己的|自己|我的|我|目前|现在|本站|的|把)\s*)+/,'')
    .replace(/(?:,?帮我读出来|也?查一下|也?找一下|也?看看|能看一下吗|给我看看|单独给我|给我|就好|有消息吗|有哪些|有?多少了?|是多少|是?什么|了?吗|呢|呀|吧|怎样了?|怎么样了?|进展如何|如何|到哪一步了|到哪了|了没)$/,'')
    .trim();
}

function readSubject(input:string){
  const q=readTopic(input);
  if(!q||/申请退款[。!！]?$/u.test(input.trim()))return '';
  // Lesson identity and completion share one owner-scoped snapshot.
  // Match both projections together, leaving foreign owners and filters intact.
  if(/^(?:正在|在|最近在|当前在)(?:学|看)的?(?:那|这)?(?:节|门)?课(?:程)?(?:叫(?:什么|啥)(?:名字)?|是哪(?:节|门)课?)?,?(?:现在|已经)?(?:学|看|播放|完成)(?:了|到)?(?:百分之|进度是?)(?:几|多少)?了?$/.test(q))
    return '学习进度';
  const people=/^(?:在)?(好友|文档协作者|日历联系人)(?:中|里|内|,)?\s*(?:搜(?:索|一下)?|找|关键词)\s*[:：]?\s*([\w-]{2,50}|[\u4e00-\u9fff]{2,8})$/.exec(q);
  if(people)return people[1]+'搜索 '+people[2];
  // Event, user, order and lesson ids are kept intact for parseRequest.
  const s=q.replace(/\s+/g,'').replace(/^(?:在|账号的|个人)/,'')
    .replace(/第?(\d+)号(复盘|老师|讲师)/,'$2 $1 ')
    .replace(/^(课时|订单|平台比赛|平台赛事)号(?=[a-f0-9]{8}-)/i,'$1')
    .replace(/^(\d{4}[a-z]{4}\d{2})(?:这位)?选手(?:有哪些|的)?/i,'$1 ')
    .replace(/的?详细信息$/,'详情')
    .replace(/^(复盘|讲师|老师|课时|平台赛事|平台比赛|订单)(?:编号|#)\s*(?=\d)/,'$1')
    .replace(/^(?:拿到|领到|获得)的(.+证书)$/,'$1')
    .replace(/^(安卓)(?:端)?(?:会员)?订阅/,'谷歌订阅')
    .replace(/^(?:上传的)?会员照片(?:审核(?:进度|情况|状态)?)?$/,'会员照片状态')
    .replace(/^会员公开相册$/,'会员相册')
    .replace(/^赞助认领记录$/,'赞助认领')
    .replace(/^连签天数$/,'连续签到天数')
    .replace(/公开的复盘/,'公开复盘')
    .replace(/分组(?:领奖|得奖)/,'分组获奖')
    .replace(/(?:完赛结果|比赛成绩)$/,'成绩')
    .replace(/的?申请退款$/,'退款')
    .replace(/(老师|讲师)开(?:设|过)?(?:了)?哪些课(?:程)?$/,'$1课程')
    .replace(/(?:课程里|课时|课程)的?计时(?:作业|任务)$/,'课时任务')
    .replace(/(课时[\da-f-]{36})的?计时作业$/i,'$1计时任务')
    .replace(/^课程学到(?:几成|哪一步|多少)了?$/,'课程进度')
    .replace(/^(?:都)?(?:领到|获得|拿到)了?哪些/,'')
    .replace(/^结课证书了?$/,'结业证书')
    .replace(/^各套公式扫练(?:过|了)?几遍了?$/,'公式扫练进度')
    .replace(/(识别(?:练习|训练)记录)在哪$/,'$1')
    .replace(/^(苹果|谷歌|GooglePlay|Apple)(?:端)?(?:买的)?(?:会员)?订阅(?:现在)?(?:什么状态|还有效|状态|情况)?$/i,(_,v)=>(/苹果|Apple/i.test(v)?'苹果':'谷歌')+'订阅记录')
    .replace(/^(?:上传的|提交的)?会员(?:相片|照片)(?:的)?审核得?$/,'会员照片审核')
    .replace(/^公开展示的会员照片$/,'公开会员照片')
    .replace(/^赞助认领申请$/,'赞助认领')
    .replace(/^在?画板(?:里|上)保存的/,'画板')
    .replace(/^(?:一共|总共)?收藏了多少个(?:聊天)?表情包?$/,'收藏表情')
    .replace(/^(?:工作台里)?我?发布了哪些网页$/,'发布的网页')
    .replace(/^(?:当前|目前)?(?:还有多少|剩余)?积分可用$/,'积分余额');
  if(/^(?:今天|今日)(?:有没?有|是否)(?:打卡|签到)$/.test(s))return '今日签到';
  if(/^(?:历史最高|最长|累计|一共|总共|总|连续|当前|现在)?(?:连续)?(?:签到|打卡|连签)(?:了)?(?:多少天|几天|天数)了?$/.test(s))
    return (/最高|最长/.test(s)?'最长连续':/累计|一共|总/.test(s)?'累计':'连续')+'签到';
  return s;
}

type ReadField=[RegExp,string];
const solveDetails:ReadField[]=[
  [/^(?:当时)?(?:使用的|用的|用过的?)?(?:什么|哪个)?(?:魔方|器材)$/,'器材'],
  [/^(?:打乱|还原)(?:序列|步骤|公式)?$/,''],
  [/^(?:单次|还原)?(?:成绩|用时)$/,'成绩'],
  [/^(?:所用|还原)?(?:方法|解法)$/,'解法'],
  [/^复原(?:步骤|公式)$/,'还原公式'],
  [/^(?:同一?|相同)打乱的?(?:其他)?复盘$/,'同打乱复盘'],
  [/^(?:底下|下面)?(?:大家)?(?:留了什么)?(?:评论|留言)$/,'评论'],
];
const lessonDetails:ReadField[]=[
  [/^(?:每把)?(?:最多给几秒|时间上限|限时|时限)$/,'限时'],
  [/^(?:规定|要求|需要)(?:达标|合格)(?:几次|几把)(?:才行)?$/,'目标次数'],
  [/^(?:尝试|试过|试)(?:了)?(?:几把|几次|多少次|次数)$/,'尝试次数'],
  [/^(?:合格|达标)(?:了)?(?:几把|几次|多少次|次数|把数)$/,'达标次数'],
  [/^目标(?:次数|把数)$/,'目标次数'],
  [/^(?:作业|任务)?(?:做完|完成|是否完成)(?:了)?$/,'是否完成'],
];
const billingDetails:ReadField[]=[
  [/^(?:准备|申请)?(?:退款?|认领的?)?(?:金额|多少钱)$/,'金额'],
  [/^(?:是)?(?:退款|认领)?(?:按|用)?(?:哪种|什么)?(?:货币|币种)(?:退|的)?$/,'币种'],
  [/^(?:当前)?(?:(?:审核|处理)(?:进度|状态)?|(?:退款|认领)?(?:进度|状态))$/,'状态'],
];
const subscriptionDetails:ReadField[]=[
  [/^(?:还)?(?:会|是否)?自动续(?:费|订)(?:状态)?$/,'自动续费'],
  [/^(?:(?:到期日|到期时间)(?:是哪天)?|哪天到期)$/,'到期时间'],
  [/^(?:是)?(?:按月还是按年|(?:订阅)?周期)$/,'订阅周期'],
];
const propertyIndex:Record<string,ReadField[]>={
  '/v1/platform/me/lesson-tasks':lessonDetails,
  '/v1/platform/learning/lessons/:lessonId/timer-task':lessonDetails,
  '/v1/platform/orders/:id/refunds':billingDetails,
  '/v1/sponsor-claims/mine':billingDetails,
  '/v1/membership/apple/me':subscriptionDetails,
  '/v1/membership/google/me':subscriptionDetails,
  '/v1/platform/competitions/:id/results':[
    [/^(?:冠军|第一名)(?:是谁)?$/,'冠军'],
    [/^谁(?:是|拿了|得了)(?:第一名?|冠军)$/,'冠军'],
    [/^(?:选手)?(?:排在|排|拿的)?第几名$/,'排名'],
    [/^最(?:快|好)的?(?:一次|一把|那把)$/,'单次'],
    [/^平均(?:用时|成绩)?$/,'平均'],
  ],
  '/v1/group-awards/competitions/:id':[
    [/^获奖(?:项目)$/,'项目'],[/^(?:谁获奖了|获奖人)$/,'获奖者'],[/^获奖名次$/,'排名'],
    [/^(?:是)?哪个项目(?:得奖|获奖)?$/,'项目'],[/^获奖的(?:是谁|是哪位)$/,'获奖者'],[/^(?:拿的|排在)?第几名$/,'排名'],
  ],
  '/v1/platform/me/certificates':[
    [/^(?:写的|证书)?(?:持证人|持有人)(?:是谁)?$/,'持有人'],[/^(?:签发|证书)(?:状态|情况)$/,'证书状态'],[/^(?:证书的?)?(?:名字|名称)$/,'证书名称'],
  ],
  '/v1/platform/me/privacy/consents':[
    [/^(?:对应的?)?(?:哪个)?政策版本$/,'政策版本'],[/^(?:当时)?(?:权限)?(?:是)?同意了?(?:还是拒绝了?)?$/,'授权状态'],[/^(?:授权(?:的|用在(?:什么|哪个))?)?用途上?$/,'授权用途'],
  ],
  '/v1/platform/teachers/:id/courses':[
    [/^(?:课程的?)?(?:名称|名字|课名)$/,'课程名称'],
    [/^(?:课程?的?)?(?:标价|定价|价格)$/,'价格'],[/^上架(?:了?(?:没有)?|状态)$/,'发布状态'],
  ],
  '/v1/membership/gallery/mine':[
    [/^(待审核)(?:的?有几张|照片数)$/,'待审核数量'],[/^(?:已公开照片数|公开了几张)$/,'已公开数量'],
    [/^(?:还有)?几张(?:在排队)?(?:等|待)审核$/,'待审核数量'],[/^(?:已经|已)?公开了?几张$/,'已公开数量'],
  ],
  '/v1/alg/sweep':[[/^整套的?(?:遍数|进度)$/,'整套进度'],[/^(?:分组和整套|整套和分组)(?:一起)?(?:列出)?$/,'全部']],
};

function readFollowup(prior:ResourcePlan,question:string){
  let topic=readTopic(question).replace(/^(?:(?:刚说|切回|回到|换成|换到|改看|改成|(?:又)?改主意了,|单看|只看|只列|只报|说说|那|这|该|同一(?!打乱))(?:条|个|一套|一单|套|场|项|笔|单|份|些)?|个人|比赛的|其中|实际|当时|它|上面|现在|目前|的)+/,'');
  if(!topic)return;
  const {path,params}=prior;
  if(path==='/v1/platform/me/certificates')topic=topic.replace(/^(?:一?张|一?份)(?:证书)?的?/,'');
  const projected=propertyIndex[path]?.find(([pattern])=>pattern.test(topic));
  if(projected)return {...prior,detail:projected[1]};
  if(path==='/v1/platform/me/checkins'){
    if(/^(?:历史最高|(?:历史)?最长)能?(?:连续)?(?:签到|打卡|连签)?(?:天数|几天)?$/.test(topic))return {...prior,focus:'longest' as const};
    if(/^(?:一轮|当前)?(?:连续|连签)(?:天数|几天)?$/.test(topic))return {...prior,focus:'current' as const};
  }
  if(path.startsWith('/v1/recon/')&&(params.id||params.reconId)){
    const field=solveDetails.find(([pattern])=>pattern.test(topic));
    if(field)topic=field[1]||(/打乱/.test(topic)?'打乱':'还原公式');
  }
  if(params.set||params.algSetId){
    topic=topic.replace(/^(?:公式集|公式)?的?/,'').replace(/^(?:我)?有哪些已掌握的标记$/,'学习标记').replace(/^投稿$/,'公式投稿');
  }
  if(params.q){
    topic=topic.replace(/^(?:名字|保留搜索词,|用原来的名字)(?:换到|查)?/,'')
      .replace(/的联系人/,'联系人').replace(/(?:里|那里|那边)(?:也?查|也?搜一遍|搜这个人)?$/,'');
  }
  if(params.wcaId){
    topic=topic.replace(/^(?:位选手|他|她)的?/,'').replace(/公开复盘列表$/,'公开复盘')
      .replace(/用过什么解法/,'解法').replace(/解法和器材$/,'解法和器材记录');
  }
  if(path==='/v1/membership/apple/me'||path==='/v1/membership/google/me')
    topic=topic.replace(/(?:端|那边)的?(?:订阅)?$/,'');

  if(!topic)return;
  return continueRead(prior,topic);
}

export function planResourceRead(question:string):ResourcePlan|undefined{
  if(requestsIssuance(question))return;
  const projected=projectedRead(question);
  if(projected)return projected;
  const intent=parseReadIntent(question);
  const plan=bindRead(question,intent.body);
  if(plan)return projectRead(plan,intent.narrow);
}

function bindRead(question:string,body:string):ResourcePlan|undefined{
  if(question.length>180||catalogue.test(question.trim()))return;
  // A request to check a known subject has the same permissions and required
  // identifiers as a direct read. Never strip an unknown scope or field.
  const subject=question.trim().match(/^(?:请|帮我)?(?:读取|核对|对账|检查)(?:站内|原页|本站)(.{1,35}?)(?:的)?(?:表格|页面数据|页面|数据|列表)[。?？]?$/)?.[1];
  const plan=parseRequest(question)??parseRequest(subjectText(question))??parseRequest(readSubject(question))??
    (body&&body!==question?parseRequest(body)??parseRequest(readSubject(body)):undefined)??
    (subject?parseRequest(subjectText(subject))??parseRequest(readSubject(subject)):undefined);
  if(!plan)return;
  const entry=assistantResources.find(r=>r.path===plan.path);
  if(!entry||entry.mode!=='read'||!['public','login'].includes(entry.access))return;
  const slots=Array.from(entry.path.matchAll(/:(\w+)/g),m=>m[1]);
  if(slots.some(k=>!plan.params[k])||Object.keys(plan.params).some(k=>!slots.includes(k)&&!entry.filters.includes(k)))return;
  if(plan.path==='/v1/recon/:id'){
    const detail=subjectText(question).match(/(?:解法|用的魔方|器材|打乱|还原步骤|还原公式|用时|成绩)$/)?.[0];
    if(detail)return {...plan,detail};
  }
  return plan;
}
function parseRequest(question:string):ResourcePlan|undefined{
  if(question.length>180||catalogue.test(question.trim()))return;
  const q=question.normalize('NFKC').trim().replace(/[?。!.！]+$/,'').trim();
  // Consume the whole utterance. An unparsed owner, filter, second task,
  // negation or quoted instruction must not become an unfiltered read.
  let topic=q.replace(/^(?:(?:麻烦|请|帮我|给我|能否|能不能|可以|我想|帮忙|替我|一下|告诉我|看下|查看|查一下|看一下|查询|查查|查下|读取|列出|列一下|显示|看看|核对|查|目前|现在|本站|站内|我的|我|有多少|还有多少|有哪些|有几张|获得了哪些|拿到了哪些|有|还剩多少|的)\s*)+/,'')
    .replace(/^(?:(?:please|show|list|check|read|tell|me|what is|what are|how many|my|current|the)\s+)+/i,'')
    .replace(/(?:do i have|是多少|还有多少|有多少|了多少天|多少天了?|了几天|几天了?|几张|有哪些|是什么|了吗|了没|没有|怎么样了?|如何了?|到哪了|吗|呢|多少|吧)$/i,'').trim();
  const params:Record<string,string>={};
  // Preserve compound keys. Resolving just one slot would silently widen the query.
  topic=topic.replace(/^(?:在)?(好友|日历联系人|文档协作者)(?:里|中)(?:搜索|查找|找)/,'$1搜索')
    .replace(/^(\d+)\s*号(复盘|讲师|老师)/,'$2 $1 ')
    .replace(/^选手\s*(?=\d{4}[a-z]{4}\d{2})/i,'')
    .replace(/(?:有几个|有多少个)$/,'');
  const person=/^(好友|日历联系人|文档协作者|复盘作者)(?:搜索|查找|姓名|名字|叫|名为)\s*[:：]?\s*([a-zA-Z0-9_-]{2,50}|[\u4e00-\u9fff]{2,8})$/i.exec(topic);
  if(person){
    const path=({'好友':'/v1/friends/search','日历联系人':'/v1/calendar/people',
      '文档协作者':'/v1/documents/people','复盘作者':'/v1/recon/search-solvers'} as Record<string,string>)[person[1]];
    return {path,params:{q:person[2]}};
  }
  const attempts=/^(?:WCA\s*)?([a-z][a-z0-9_-]*\d{4})\s*(?:中|的|选手|\s)*([0-9]{4}[a-z]{4}\d{2})\s*(?:的)?(?:逐把成绩|单次明细|各轮单次成绩)$/i.exec(topic);
  if(attempts)return {path:'/v1/recon/wca-attempts',params:{compId:attempts[1],personId:attempts[2].toUpperCase()}};
  const competition=/^(?:比赛|赛事|WCA)?\s*([a-z][a-z0-9_-]*\d{4})\s*的?(分组奖项|分组获奖名单|赛事详情|比赛详情|赛事信息|比赛信息)$/i.exec(topic);
  if(competition)return competition[2].startsWith('分组')?
    {path:'/v1/group-awards/competitions/:id',params:{id:competition[1]}}:
    {path:'/v1/competition-info/:slug',params:{slug:competition[1]}};
  const history=/^(\d{4}[a-z]{4}\d{2})\s*的?(二阶|三阶|四阶|五阶|2x2|3x3|4x4|5x5)(?:复盘)?(?:解法(?:和|及|与)(?:用魔方|器材)(?:历史|记录))$/i.exec(topic);
  if(history){
    const n='二三四五'.indexOf(history[2].charAt(0));
    return {path:'/v1/recon/method-cube-history',params:{wcaId:history[1].toUpperCase(),event:n<0?history[2].toLowerCase():String(n+2)+'x'+String(n+2)}};
  }
  if(topic==='签到'&&!/(?:几天|多少天|了吗|了没|记录|状态)/.test(q))return;
  let kind='';
  const id=/(?:编号(?:为)?|ID(?:为)?|#)?\s*(\d{4}[a-z]{4}\d{2}|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}|\d{1,12})(?![\w-])/i.exec(topic);
  const alg=/(?:(三阶|二阶|2x2(?:x2)?|3x3(?:x3)?)\s*)?(OLL|PLL|F2L|ZBLL|CMLL|EG1|EG2)\b/i.exec(topic);
  if(alg){
    topic=topic.replace(alg[0],'').replace(/^\s*的/,'');
    kind='alg';
  }else if(id){
    topic=topic.replace(id[0],'').replace(/\s*的/,'');
    kind='id';
  }
  const hits=intentIndex.get(normalize(topic))??intentIndex.get(normalize(topic.replace(/(?:明细|列表|情况)$/,'')));
  if(!hits||hits.size!==1)return;
  const path=[...hits][0];

  if(kind==='alg'&&alg){
    if(!path.startsWith('/v1/alg/')&&path!=='/v1/progress/:algSetId')return;
    const set=alg[2].toLowerCase();
    if(alg[1]&&/^(?:三|3)/.test(alg[1])&&set.startsWith('eg'))return;
    const puzzle=/^(?:二|2)/.test(alg[1]??'')||(!alg[1]&&set.startsWith('eg'))?'2x2':'3x3';
    if(path.includes(':algSetId')){
      if(alg[1]&&puzzle==='2x2'&&!set.startsWith('eg'))return;
      params.algSetId=set;
    }
    else if(path.includes(':set'))Object.assign(params,{puzzle,set});
    else return;
  }else if(kind==='id'&&id){
    if(path==='/v1/recon/person/:wcaId'&&/^\d{4}[a-z]{4}\d{2}$/i.test(id[1]))params.wcaId=id[1].toUpperCase();
    else if(path==='/v1/recon/user-stats'&&/^\d{4}[a-z]{4}\d{2}$/i.test(id[1]))params.wcaId=id[1].toUpperCase();
    else if(path==='/v1/platform/learning/lessons/:lessonId/timer-task'&&id[1].length===36)Object.assign(params,{lessonId:id[1],all:'1'});
    else if(path.startsWith('/v1/platform/')&&path.includes('/:id')&&id[1].length===36)params.id=id[1];
    else if(path==='/v1/platform/teachers/:id/courses'&&/^\d+$/.test(id[1]))params.id=id[1];
    else if(path.startsWith('/v1/recon/')&&/^\d+$/.test(id[1])) {
      if(path==='/v1/recon/comments')params.reconId=id[1];
      else if(path.includes('/:id')||path==='/v1/recon/history')params.id=id[1];
      else return;
    }else return;
  }else if(path.includes('/:')||['/v1/recon/comments','/v1/recon/history','/v1/recon/user-stats'].includes(path))return;
  if(path!=='/v1/platform/me/checkins')return {path,params};
  const focus=/积分|points?|balance/i.test(q)?'balance':/最长|longest/i.test(q)?'longest':/累计|总签到|days checked/i.test(q)?'total':
    /今天|今日|today/i.test(q)?'checkedToday':/连续|streak/i.test(q)?'current':undefined;
  return {path,params,focus};
}

const names=assistantResources.map(r=>[r.zh,r.en,...(hints[r.path]??[])].map(normalize));
export function resourceIntent(question:string):string|undefined {
  const q=question.trim();
  if(catalogue.test(q))return q.replace(catalogue,'').replace(/^[\s:：]+|[?？。]+$/g,'');
  const plan=planResourceRead(q);
  if(plan)return plan.path;
  const needle=normalize(q.replace(/^(?:请|帮我)?(?:查看|查一下|查查|查询|读取|核对|列出|显示|看看|查|show |check |read )?/i,'')
    .replace(/(?:是多少|有几天|有多少天|几天了|怎么样了|了吗)[?？。]?$/,''));
  if(needle.length<4)return;
  const subject=needle.replace(/^我的/,'');
  if(subject.length>=4&&/^(?:查询|查看|读取|核对|查|我)/.test(q)){
    const candidates=names.flatMap((terms,i)=>terms.some(term=>term.includes(subject))?[i]:[]);
    if(candidates.length===1)return subject;
    const alias=Object.values(hints).flat().map(normalize).filter(t=>subject.startsWith(t)&&/^(?:数|记录|情况|天数|统计|数据)$/.test(subject.slice(t.length)));
    if(alias.length===1)return alias[0];
  }
  if(names.some((terms,i)=>terms.some(t=>t===needle||('我的'+t===needle))||assistantResources[i].path===q))return needle;
}
export function matchingResources(text:string,admin:boolean){
  const exact=assistantResources.find(r=>r.path===text);
  if(exact)return admin||exact.access!=='admin'?[exact]:[];
  const needle=normalize(text);
  return assistantResources.filter((r,i)=>(admin||r.access!=='admin')&&(!needle||
    names[i].some(t=>t.includes(needle)||('我的'+t===needle))||r.path.toLowerCase().includes(needle)));
}

/** Resolve reads only from adjacent user turns. Never use assistant prose, values
 * returned by the browser, or a prior tool call as input or authorization. */
/** Transition one user turn. Only a confirmed prior task can supply implicit slots. */
// Structured first-party reads share a small language of measure, property,
// and owner. Bind at most one known subject and projection. No arbitrary
// identifier, path, filter, or model-generated text can select a resource.
const ownedReads=[
  {key:'certificates',subject:/课程证书|学习证书|结业证书|证书/,fields:{
    持有人:/(?:那(?:一)?个人(?:的)?(?:姓名|名字)|持证人?|持有人|获证人|(?:写|发|签发|颁发)给谁)(?:的?(?:姓名|名字|叫什么名?字?))?/,证书状态:/签发状态|状态|是否(?:已经|已)?签发|签发了?没(?:有)?/,证书名称:/课程名称|全称|叫什么名?字?|名字|名称|哪一个|名(?!下)/,
  }},
  {key:'lesson-tasks',subject:/(?:课时|课程)(?:练习)?任务/,fields:{
    未完成任务:/没达成|未完成|没完成/,完成情况:/完成情况(?:是什么样的)?|完成到哪|(?:完成|学习)?进度|进展/,限时:/时间限制|限时|时限|(?:几|多少)秒(?:的?限制)?/,
    尝试次数:/(?:尝试|试过|试(?=了|几)|挑战(?=了|过|几|次数))(?:次数|过)?/,达标次数:/达到(?:标准|要求)|达标次数|达标|成功达标|通过(?=了|的|几|次数)/,目标次数:/目标次数|(?:需要|需|要)(?:完成|做|练习)(?:多少|几)[次回](?:才算|才能|才|算)?达标/,
  }},
  {key:'privacy/consents',subject:/隐私授权(?:记录)?/,fields:{
    政策版本:/政策(?:的?版本号?)?|版本号|哪一?版政策/,授权状态:/授权状态|授权了?没有|同意还是拒绝|选择|点的?是(?:同意|拒绝)(?:了)?吗?|同意(?:了)?吗|(?:同意|拒绝)?状态/,授权用途:/(?:授权)?(?:是)?(?:做什么)?用途|做什么用|用来(?:做|干)(?:什么|啥)/,
  }},
  {key:'checkins',subject:/签到记录|签到|打卡记录|连签/,fields:{
    current:/当前连续|连续|连签/,longest:/连续(?:的)?最长|(?:历史)?最高(?:记|纪)录|历史最高|最长(?:一段)?的?(?:连续)?|最高连续/,total:/(?:算上|包括|包含)(?:不连续|断签|断掉)(?:的)?(?:累计)?|累计|总共|一共|共签?/,
    balance:/签到积分|积分余额|积分/,
  }},
] as const;
// Use the same read-only speech acts on either side of a selected noun.
// Never delete an unrecognised word in the middle of a clause. In particular,
// a different owner, a filter, or a write verb cannot be treated as an edit.
const readRoles=/^(?:我(?:个人|账号|账户|名下)?|本人|账号|账户|的|个人|在这里|本站|站内|上面|里面|里的|里|把|从开始|做|发|报一下|秒数|下|也|签|其中|具体|实际|当时|当前|现在|之前|学习|学完|参与课程后|获得|拿到|拿过|领到|领|对应|显示|属于|设成|写|填|给|查|看看|能|告诉我|想知道|要知道|是多少|多少|什么|哪些|哪一?个|叫|怎么|有|是|它|这个|这|该|那一?栏|一栏|项|记录|回|次|天数|天|秒|每次|总的|几|都|了|过|的|来着|呢|啥|么|吗|吧|还剩|[,?。!])/;
// Owner, property and read modifiers may occur on either side of
// the noun. Keep these separate from condition/value and mutation verbs.
const readGrammar=[
  ...readOperators,readRoles,
  /^(?:是否|已经|有没有|没有|怎么(?:样)?|如何|哪一?张|[那这上]一?[张回条次]|哪位|谁|登记了|登记的|写的|属于谁|哪一?栏|这次|当前|眼下|现有|历史|多久|当初|涉及|能花|还(?=能)|剩下|课程里|做完|做得|挑战|纪录|已|每回|一回|一次|多少|有几|几[分次天回]|每一?[回次]|一次|几分|看[到得]|目前为止|到今天|还想|能否|现在|那张|这一?张|想要|可以|啊|呀|啦|嘛|呗|哪种|那一?份)/u,
  /^(?:读|念|说|报|列|给|查|看|核对|确认)(?:给我|一遍|一眼|一下|下|出来?|清楚)?/u,
  /^(?:帮|一项|历史上|又|要|名下|在这(?:个)?站|那一?[份项条]|这一?[份项条]|一份|份|栏|上|里|内容|情况|操作|当前|已经|最后|其中|对应|适用|单次|总共|一共|累计|统计|每一?[次把]|多长时间|这种|哪种|次数|数|到|每|出来|列出来|看看|多少回|想看|怎么样|进展|完成了|哪一版)/u,
];
function completeRead(rest:string){
  // A shorter valid role can be followed by a longer one. Keep every
  // reachable boundary, but require the whole clause to be consumed.
  const reachable=new Set([0]);
  for(const start of reachable){
    if(start===rest.length)return true;
    for(const role of readGrammar){
      const width=role.exec(rest.slice(start))?.[0].length;
      if(width)reachable.add(start+width);
    }
  }
  return false;
}
function scopedResourceRead(question:string,prior?:ResourcePlan):ResourcePlan|undefined{
  if(question.length>90 || !question.trim() || /[\n\d]/.test(question))return;
  // Only a terminal interrogative about the stored value describes a
  // read. A new value or another action must never cross this boundary.
  const request=question
    .replace(/(?:设置的|设定的)(?=限时|时间限制|时限)/u,'')
    .replace(/(?:设置|设成|设为)(?:了|成|为)*(?:什么|啥|哪一种)[?？。!！]*$/u,'状态是什么');
  const {body,narrow}=parseReadIntent(request);
  if(!body || /撤销|删除|修改|更改|设置|设成|写入|填入|开通|提交|申请|取消|别[看查]|不要|不想/.test(request))return;
  const plans:ResourcePlan[]=[];
  for(const def of ownedReads){
    const path='/v1/platform/me/'+def.key;
    const entry=assistantResources.find(e=>e.path===path);
    if(entry?.mode!=='read'||entry.access!=='login')continue;
    const subject=def.subject.exec(body);
    const streak=def.key==='checkins' && /连续签(?:了|几|多少)/.test(body);
    if(!subject && !streak && prior?.path!==path)continue;
    let rest=subject?body.replace(def.subject,''):body;
    if(def.key==='lesson-tasks' && prior?.path===path)rest=rest.replace(/^(?:这些|之前的)?尝试里(?=.*达标)/,'').replace(/^(?:这项|该项|那项)任务/,'');
    // An abbreviated subject is valid only inside its already bound branch.
    if(prior?.path===path){
      if(def.key==='lesson-tasks')rest=rest.replace(/^任务/,'');
      if(def.key==='privacy/consents' && !/授权了?没有/.test(rest))rest=rest.replace('授权','');
    }
    // Match a complete property phrase first. An interrogative such as
    // “叫什么” within an owner query is not a request for a second column.
    // Keep offsets intact for overlap checks. Only the current streak must
    // ignore occurrences of 连续 that qualify a different check-in metric.
    const fieldText=(name:string)=>def.key==='checkins' && name==='current'
      ? rest.replace(/(最长|一段|最高|不)连续/g,'$1  ')
      : rest;
    const projections=Object.entries(def.fields)
      .map(([name,re])=>[name,re.exec(fieldText(name))] as const)
      .filter((pair):pair is readonly [string,RegExpExecArray]=>!!pair[1])
      .filter(([,m],_,all)=>!all.some(([,other])=>other!==m && other.index<=m.index &&
        other.index+other[0].length>=m.index+m[0].length && other[0].length>m[0].length));
    if(projections.length>1 || (!subject && !projections.length))continue;
    const [property,selector]=projections[0]??[];
    if(selector){
      const field=Object.entries(def.fields).find(([name])=>name===property)![1];
      rest=fieldText(property).replace(new RegExp(field.source,'g'),'');
    }
    // A duration in a question about a limit is a hypothesis, not a
    // user-supplied filter, and cannot supply the answer. Read the bound
    // task's actual limit only when the user asks for that field too.
    if(property==='限时' && prior?.path===path)
      rest=rest.replace(/^(?:每次)?[一二三四五六七八九十两]+(?:分钟|秒)(?:之|以)内(?:要|需|需要)?(?:做完|完成)吗[,?]/,'');
    if(def.key==='checkins' && property==='total')rest=rest.replace(/^(?:我的?)?所有的?/,'');
    if(!completeRead(rest))continue;
    if(prior?.path!==path && !(/我|本人|个人|^(?:账号|账户)的|当前(?:账号|账户)的|^课程里的?(?=课时任务.*(?:完成|做完))/.test(question) && /进展|怎么样|如何|查|核对|发|看|列|确认|记录|多少|几|什么|哪些|哪|进度|状态|到哪|有啥/.test(request)))continue;
    if(def.key==='checkins'){
      const focus=property==='longest'||property==='total'||property==='balance'||property==='current'
        ?property:subject?.[0]==='连签'?'current':undefined;
      if(focus)plans.push({path,params:{},focus});
    }else if(property || !narrow){
      const detail=property==='完成情况' && subject && !narrow ? undefined : property;
      plans.push(projectRead({path,params:{},detail},narrow));
    }
  }
  if(plans.length===1)return plans[0];
}

// Issuing or revoking an entitlement is never an implicit self lookup.
function requestsIssuance(question:string){
  return /(?:签发|颁发|补发|发放|吊销|作废)(?:给我|一[份张]|我的?|新的?)*(?:课程|结业|学习)?证书|(?:把|将).{0,12}证书(?:给我)?(?:吊销|作废|补发|签发)/u.test(question);
}

export function advanceResourceRead(question:string, prior?:ResourcePlan):ResourcePlan|undefined{
  if(requestsIssuance(question))return;
  const projected=projectedRead(question,prior);
  if(projected)return projected;
  const {body,narrow}=parseReadIntent(question);
  const bound=bindRead(question,body);
  const direct=bound && projectRead(bound,narrow);
  if(!prior||question.length>180)return direct??scopedResourceRead(question);
  const gallery='/v1/membership/gallery';
  const personal='/v1/membership/gallery/mine';
  const returning=prior.path===gallery && prior.returnToMine;
  if(direct){
    if(direct.path===gallery && (prior.path===personal || returning))
      return {...direct,returnToMine:true};
    return direct;
  }
  // Strip polite suffixes before parsing the subject as well as the speech act.
  // Composing a prefix-only and suffix-only parser loses compound requests.
  const clean=question.normalize('NFKC').trim().replace(/(?:就好|即可|就行|就可以了|就够了)+[?。!]*$/u,'');
  // Prefer a complete typed column binding before trying to rebuild the
  // full subject. A broad read can otherwise hide a failed projection.
  const candidates=new Set([body,clean,question].filter(Boolean));
  for(const candidate of candidates){
    const next=continueRead(prior,candidate)??readFollowup(prior,candidate);
    if(next){
      if(next.path===prior.path && prior.projection?.kind==='certificates')
        return projectRead({...next,projection:{...prior.projection,count:false}},narrow);
      if(prior.projection?.kind==='column'&&(next.detail||next.focus))
        return projectRead({...next,projection:undefined},narrow);
      return projectRead(next,narrow);
    }
    if(returning){
      const target={path:personal,params:{}};
      const projected=readFollowup(target,candidate);
      if(projected?.detail)return projectRead(projected,narrow);
    }
  }
  const scoped=scopedResourceRead(question,prior);
  if(scoped && scoped.path===prior.path && prior.projection?.kind==='certificates')
    return {...scoped,projection:{...prior.projection,count:false}};
  return scoped;
}

export function resolveResourceRead(question:string, previous:readonly string[]=[]):ResourcePlan|undefined{
  if(!previous.length)return advanceResourceRead(question);
  let prior:ResourcePlan|undefined;
  for(const turn of previous.slice(-32))prior=advanceResourceRead(turn,prior);
  return advanceResourceRead(question,prior);
}

export function explicitResourceCatalogue(question:string){return catalogue.test(question.trim());}

function subjectText(question:string){
  return question.normalize('NFKC').trim().replace(/[?。!.！]+$/,'').trim()
    .replace(/^(?:(?:顺便问下|还有|接着|然后|那|还想知道|我还想知道|我想了解一下|我想知道|能否|麻烦|可以|请|再|也|帮忙|帮我|我想|看看|看一下|查一下|看下|查下|核对|查看|看|查|换到|换回|改看|改查|换成|本人的|我的|我拿到的|我获得的|列一下|给我)\s*)+/,'')
    .replace(/^(今日|今天)我/,'$1')
    .replace(/(?:呢|吧)$/,'').trim();
}

function continueRead(prior:ResourcePlan,question:string):ResourcePlan|undefined{
  if(question.length>180)return;
  const topic=subjectText(question).replace(/\s+的$/,'的');
  if(!topic)return;
  const {path,params}=prior;
  if(/^(?:刷新|重新读取|重查|再来一次|refresh|check again)$/i.test(topic))return prior;
  // A scoped identifier is only portable between views of the same object.
  const set=params.set??params.algSetId;
  if(set){
    const replacement=/^(?:改成|改为)?(OLL|PLL|F2L|ZBLL|CMLL|EG1|EG2)$/i.exec(topic);
    if(replacement){
      const puzzle=prior.params.puzzle==='2x2'&&!/^EG/i.test(set)?'2x2 ':'';
      return planResourceRead(puzzle+replacement[1]+' '+subjects[path][0]);
    }
    const plan=planResourceRead((params.puzzle??'')+' '+set+' '+topic);
    if(plan&&(plan.params.set||plan.params.algSetId))return plan;
  }
  if(params.q&&/^\/v1\/(?:friends\/search|calendar\/people|documents\/people)$/.test(path)){
    if(/^(好友|文档协作者|日历联系人)(?:搜索)?$/.test(topic))
      return planResourceRead(topic.replace(/搜索$/,'')+'搜索 '+params.q);
    const name=/^(?:关键词|名字|姓名)(?:改成|改为|换成|为)?\s*([\w-]{2,50}|[\u4e00-\u9fff]{2,8})$/.exec(topic);
    if(name)return {...prior,params:{q:name[1]}};
  }
  // Bind only explicitly typed replacements. A race, a solve and a payment
  // can use the same numeric identifier without referring to the same object.
  const person=/^(?:选手\s*)?(\d{4}[a-z]{4}\d{2})$/i.exec(topic)?.[1].toUpperCase();
  const comp=/^(?:比赛|赛事|WCA)?\s*([a-z][a-z0-9_-]*\d{4})$/i.exec(topic)?.[1];
  if(path==='/v1/recon/wca-attempts'){
    if(person)return {...prior,params:{...params,personId:person}};
    if(comp)return {...prior,params:{...params,compId:comp}};
  }
  if(path==='/v1/group-awards/competitions/:id'||path==='/v1/competition-info/:slug'){
    const race=params.id??params.slug;
    if(comp)return {...prior,params:path.endsWith('/:id')?{id:comp}:{slug:comp}};
    const next=planResourceRead(race+' 的'+topic);
    if(next?.params.slug===race||next?.params.id===race)return next;
  }
  if(params.wcaId&&path.startsWith('/v1/recon/')){
    if(person)return {...prior,params:{...params,wcaId:person}};
    const plan=planResourceRead(params.wcaId+' 的'+topic);
    if(plan?.params.wcaId)return plan;
  }
  if(path.startsWith('/v1/recon/')&&(params.reconId||params.id)){
    const id=params.reconId??params.id;
    const replacement=/^(?:复盘\s*#?\s*|#)(\d{1,12})$/.exec(topic);
    if(replacement)return {...prior,params:params.reconId?{reconId:replacement[1]}:{id:replacement[1]}};
    if(/^(?:解法|用的魔方|器材|打乱|还原步骤|还原公式|用时|成绩)$/.test(topic)){
      const base=planResourceRead('复盘 '+id);
      return base&&{...base,detail:topic};
    }
    const plan=planResourceRead('复盘 '+id+' '+topic.replace(/同打乱复盘/,'同打乱'));
    if(plan?.path.startsWith('/v1/recon/') && (plan.path!==path || plan.detail))return plan;
  }
  if(/^\/v1\/platform\/competitions\/:id\//.test(path)){
    const next=planResourceRead('平台赛事 '+params.id+' '+topic);
    if(next?.path.startsWith('/v1/platform/competitions/:id/'))return next;
  }
  if(/^\/v1\/membership\/(apple|google)\/me$/.test(path)&&/^(?:苹果|谷歌|Apple|Google(?: Play)?)(?:的)?$/i.test(topic))
    return planResourceRead((/苹果|apple/i.test(topic)?'苹果':'谷歌')+'订阅记录');
  if(path==='/v1/platform/me/checkins'){
    const focus=/^最长(?:连续)?(?:纪录|记录|天数|几天)?$/.test(topic)?'longest':
      /^累计(?:天数|几天)?$/.test(topic)?'total':/^(?:当前)?连续(?:天数|几天)$/.test(topic)?'current':undefined;
    if(focus)return {...prior,focus};
  }
  if(followFields[path]?.test(topic))return {...prior,detail:topic};
}

const taskFields=/^(?:(?:达标|尝试|目标|合格)次数|限时(?:要求)?|是否完成|完成情况|需要达标几次|任务要求)$/;
const subscriptionFields=/^(?:自动续费(?:状态|开了吗)?|到期时间|续费状态|订阅周期)$/;
const followFields:Record<string,RegExp>={
  '/v1/platform/me/lesson-tasks':taskFields,
  '/v1/platform/learning/lessons/:lessonId/timer-task':taskFields,
  '/v1/platform/competitions/:id/results':/^(?:冠军(?:是谁)?|名次|排名|项目|平均(?:用时|成绩)?|最[好快]单次|单次(?:成绩)?)$/,
  '/v1/group-awards/competitions/:id':/^(?:名次|排名|获奖者|项目|获奖名单)$/,
  '/v1/platform/me/certificates':/^(?:获证人|证书(?:状态|名称)|持有人)$/,
  '/v1/platform/me/privacy/consents':/^(?:政策版本|授权状态|授权用途|版本号)$/,
  '/v1/platform/teachers/:id/courses':/^(?:课程名称|原价|价格|发布状态|课名)$/,
  '/v1/platform/orders/:id/refunds':/^(?:退款|审核)?(?:金额|状态|进度|币种)$/,
  '/v1/sponsor-claims/mine':/^(?:认领|赞助)?(?:状态|金额|币种)$/,
  '/v1/membership/apple/me':subscriptionFields,
  '/v1/membership/google/me':subscriptionFields,
  '/v1/membership/gallery/mine':/^(?:待审核|已公开|待审)(?:的)?(?:有几张|数量|照片)$/,
  '/v1/alg/sweep':/^(?:整套|扫练)(?:进度|遍数|练了几遍|几次)$/,
};

const inspectSourcePage=/^(?:请|帮我)?(?:读取|核对|对账|检查)(?:站内|原页|页面|本站).{0,35}(?:表格|页面数据|页面|数据|详情|字段|正文|列表)[。?？]?$|^(?:inspect|read|check) (?:site|source) (?:page|table)\b/i;
export function explicitPageInspection(question:string){
  return explicitResourceCatalogue(question)||inspectSourcePage.test(question.trim());
}

// The catalogue defines names and selectors. A user can select a registered
// display name and column, never supply an endpoint, header or arbitrary URL.
const businessField=new Map([
  ['名称','name'],['姓名','name'],['标题','title'],['中文名称','nameZh'],['英文名称','nameEn'],
  ['中文标题','titleZh'],['英文标题','titleEn'],['状态','status'],['总数','total'],['总条数','total'],
  ['页码','page'],['每页条数','pageSize'],['创建时间','createdAt'],['更新时间','updatedAt'],
  ['发布时间','publishedAt'],['开始时间','startsAt'],['结束时间','endsAt'],['币种','currency'],
  ['版本','version'],['排名','rank'],['作者','authorName'],['类型','type'],['日期','date'],
  ['中文简介','descriptionZh'],['英文简介','descriptionEn'],['中文摘要','summaryZh'],['英文摘要','summaryEn'],
  ['中文','zh'],['英文','en'],['项目','event'],['项目编号','eventId'],['国家','country'],['时区','timezone'],
  ['轮次','round'],['名次','rank'],['平均','average'],['单次','best'],['计时毫秒数','durationMs'],
  ['打乱','scramble'],['动作序列','moves'],['解法','solution'],['数量','count'],['类别','category'],
  ['是否公开','isPublic'],['是否可见','isVisible'],['是否完成','completed'],['还有下一页吗','hasMore'],
  ['正文','body'],['说明','description'],['备注','note'],['作者姓名','authorName'],['方法','method'],
  ['修订号','revision'],['显示顺序','sortOrder'],['是否启用','enabled'],
  ['课程数量','courseCount'],['课程数','courseCount'],['学员人数','studentCount'],['学员数','studentCount'],
  ['语言','lang'],['语种','lang'],['服务模式','mode'],['总记录数','total'],['套餐币种','currency'],
  ['回复数','replyCount'],['来源','source'],['显示名称','displayName'],['可用状态','available'],
]);
const resourceByLabel=new Map<string,AssistantResource|null>();
for(const resource of assistantResources){
  if(resource.mode!=='read'||resource.access==='proof')continue;
  for(const label of [resource.zh,resource.en]){
    const key=normalize(label);
    const existing=resourceByLabel.get(key);
    resourceByLabel.set(key,existing===undefined||existing===resource?resource:null);
  }
}
// Preserve exact catalogue labels separately. An alias shared by two
// resources cannot identify either one, even if only one has rows today.
const readNames=new Map(resourceByLabel);
for(const r of assistantResources){
  if(r.mode!=='read'||r.access==='admin'||r.access==='proof')continue;
  for(const source of [subjects,hints,readAliases]){
    for(const label of source[r.path]??[]){
      const key=normalize(label),bound=readNames.get(key);
      readNames.set(key,bound===undefined||bound===r?r:null);
    }
  }
}
function projectedRead(input:string,prior?:ResourcePlan):ResourcePlan|undefined{
  const q=input.normalize('NFKC').trim().replace(/[?。!]+$/u,'');
  if(!q||q.length>450||/[\r\n]/.test(q))return;
  const recordQuery=q.replace(/^(?:请帮我|请|帮我|帮忙|我想|麻烦)?\s*(?:查询|查看|查一下|搜索|搜一下|列出|查一查|查查|查|找一下|找找)\s*(?:本站|站内)?\s*/,'');
  if(recordQuery!==q){
    const unofficial=/^(?:非官方世界纪录|UWR)\s*(?:中|里)?\s*(?:的|:)?\s*([\w\-×. ]{2,96})$/i.exec(recordQuery)
      ?? /^([\w\-×. ]{2,96}?)\s*的?\s*(?:非官方世界纪录|UWR)$/i.exec(recordQuery);
    if(unofficial?.[1].trim())return {path:'/v1/wca/world-bests',params:{q:unofficial[1].trim()}};
  }
  const own=readTopic(q);
  // Scope existence and list requests to the current account. Filters and
  // other names cannot be discarded just to obtain a resource match.
  if(/我|本人|自己/.test(q)){
    const list=/^(?:当前的?)?(平台(?:比赛|赛事)?报名记录|课时任务|课程任务)(?:列表)?(?:目前|现在|当前)?(?:有内容|有记录|有数据|为空|有些什么)?$/.exec(own);
    if(list)return {path:list[1].startsWith('平台')?'/v1/platform/competitions/me/entries':'/v1/platform/me/lesson-tasks',params:{}};
  }
  if(/^(?:学的|在学的|正在学的)?课程(?:学习)?进度(?:现在|目前)?(?:到|有|是)?(?:百分之几|几成|几|多少)?了?$/.test(own))
    return {path:'/v1/platform/me/progress',params:{}};
  if(prior?.path==='/v1/platform/me/progress'){
    // Carry only the previously selected lesson context. Do not reinterpret
    // a title from another course, or a different learner, as the owner.
    const field=/^(?:这节课的?|这门课的?|目前|当前|正在学的|在学的)?(课时|课程|课)(?:的)?(?:名称|名字|标题|名)(?:是什么|叫什么|是啥)?$/.exec(subjectText(q));
    if(field)return {path:prior.path,params:prior.params,detail:field[1]==='课程'?'课程名称':'课时名称'};
    if(/^(?:(?:这节课|目前|当前|现在)的?)?(?:进度|完成比例|完成百分比)(?:是多少|多少)?$/.test(subjectText(q)))
      return {path:prior.path,params:prior.params,detail:'学习进度'};
  }
  if(/^(?:讲师后台|讲师工作台|讲师概览)(?:里|上|中)?的?(?:有效学员)(?:数|人数|数量)$/.test(own))
    return {path:'/v1/platform/instructor/dashboard',params:{},projection:{kind:'column',field:'studentCount'}};
  const named=/^(?:请|请帮我|帮我)?(?:查询|读取|列出|查看|看看|查一下)(?:站内|本站)?(管理后台)?(.{2,65})的([\u4e00-\u9fff]{2,12})(?:是什么|是多少|有哪些)?$/u.exec(q);
  if(named){
    const resource=readNames.get(normalize(named[2]));
    const field=businessField.get(named[3].replace(/(?:是什么|是多少|有哪些)$/,''));
    if(resource&&field&&!resource.path.startsWith('/v1/platform/me/')&&!!named[1]===(resource.access==='admin')&&
       !resource.path.includes(':')&&!resource.filters.includes('admin')){
      return {path:resource.path,params:{},projection:{kind:'column',field}};
    }
  }
  // An explicitly named local account can select the instructor's
  // aggregate counts. Never infer another instructor from a free text name.
  const instructor=/^(?:请|帮我|请帮我)?(?:看看|查询|读取|查看|查一下|打开)?我(?:的|在)?(?:讲师工作台|讲师概览)(?:里|中|上)?的?(?:查看|查询|看看)?(?:一共)?(?:有多少|有几|有)?(?:个|名|门)?(课程|学员)(?:总数|数|数量|人数)?(?:有多少|是多少)?$/u.exec(q);
  if(instructor&&/查看|读取|看看|查询|查一下|多少|有几/.test(q))return {path:'/v1/platform/instructor/dashboard',params:{},
    projection:{kind:'column',field:instructor[1]==='课程'?'courseCount':'studentCount'}};
  const match=/^(?:(?:请)?(?:查询|读取|查看)(?:站内)?(管理后台)?|(?:read|show) (admin )?)[「"](.+)[」"](?: *\(([^()]+)\))? *(?:的|字段 |field )((?:\[\]\.)?[a-zA-Z_$][\w.$\[\]]*|\[\])$/iu.exec(q);
  if(match){
    const resource=resourceByLabel.get(normalize(match[3]));
    if(!resource||!!(match[1]||match[2])!==(resource.access==='admin'))return;
    const params:Record<string,string>={};
    const slots=Array.from(resource.path.matchAll(/:(\w+)/g),m=>m[1]);
    for(const arg of match[4]?.split(',')??[]){
      const kv=/^\s*(\w+)\s*=\s*([\p{L}\p{N}_. -]{1,160})$/u.exec(arg);
      if(!kv||(!slots.includes(kv[1])&&!resource.filters.includes(kv[1]))||
        Object.hasOwn(params,kv[1])||!kv[2].trim())return;
      params[kv[1]]=kv[2].trim();
    }
    if(slots.some(key=>!Object.hasOwn(params,key)))return;
    return {path:resource.path,params,projection:{kind:'column',field:match[5]}};
  }
  if(prior?.projection?.kind==='column'){
    // Keep the same resource and filters. Only an actual page parameter
    // supports relative navigation, never reinterpret a cursor or offset.
    const page=/^(?:看|再看|查看)?(?:第([1-9]\d{0,4})页|([上下])一页|(?:next|previous) page)$/i.exec(q);
    if(page){
      const source=assistantResources.find(r=>r.path===prior.path);
      if(!source?.filters.includes('page')||prior.params.cursor||prior.params.offset)return;
      const current=Number(prior.params.page??1);
      const next=page[1]?Number(page[1]):current+(/上|previous/i.test(q)?-1:1);
      if(!Number.isSafeInteger(next)||next<1||next>99999)return;
      return {...prior,params:{...prior.params,page:String(next)}};
    }
    // Strip the final particle independently of the question predicate.
    const subject=q.replace(/^(?:继续|再|只)?(?:查看|看|查|换成|改看|列出|那)/,'')
      .replace(/(?:呢|呀|啊)$/,'').replace(/(?:是多少|是什么|有哪些)$/,'');
    const detail=businessField.get(subject);
    if(detail)return {...prior,projection:{kind:'column',field:detail}};
    const column=/^(?:再看|只看|换成|show |field )((?:\[\]\.)?[a-zA-Z_$][\w.$\[\]]*|\[\])(?:呢)?$/i.exec(q);
    if(column)return {...prior,projection:{kind:'column',field:column[1]}};
  }
  const path='/v1/platform/me/certificates';
  const parsed=parseReadIntent(q,true);
  const body=parsed.body.replace(/(?:啦|呀|了|啊|呢|吗)+$/u,'');
  if(!body)return;
  const checkins='/v1/platform/me/checkins';
  if(prior?.path===checkins||/^(?:今天|今日)?(?:我|本人).*(?:签到|打卡)/.test(body)){
    if(/没|吗|[?？]/.test(input)&&/^(?:我|本人)?(?:今天|今日)(?:我|本人)?(?:签到|打卡)了?(?:没(?:有)?|了)$/.test(parsed.body.replace(/(?:啦|呀|啊|呢|吗)+$/u,'')))
      return {path:checkins,params:{},focus:'checkedToday'};
    const metric=body.replace(/^(?:我|本人)的?/,'').replace(/^(?:历史上|历史|以前)/,'')
      .replace(/(?:连着|连续)(?:签到|打卡)/,'连续').replace(/(?:是|有|为)?(?:多少|几)天$/,'');
    if(/^(?:连续最长|最长连续|最高连续|连续的?最高记录)$/.test(metric))
      return {path:checkins,params:{},focus:'longest'};
  }
  const streak=/^(?:我|本人)(?:在这里|在本站|在站里)?(?:现在|目前)?(?:已经|已)?(连续|连着|一共|总共|累计)(?:打了?(?:多少|几)天卡|打卡了?(?:多少|几)天|签了?(?:多少|几)天到|签到了?(?:多少|几)天)$/u.exec(body);
  if(streak)return {path:'/v1/platform/me/checkins',params:{},focus:/^连/.test(streak[1])?'current':'total'};
  const certificate=/^(我(?:的|在这里|在本站|在站里)?|本人(?:的)?|我的账号里)?(?:修完课以后,?)?(?:目前|现在)?(?:一共|总共|共)?(?:已经|已)?(?:有|拿到了?|获得了?|领到了?)?(多少张?|几张|哪些)?((?:已经|已)?(?:签发|发放|撤销|吊销)的)?(?:课程|结业|学习)?证书(?:,?(?:只看|只算|仅看|仅统计)?((?:已经|已)?(?:签发|撤销|吊销)的?|已经发下来|已发下来)|(?:一共|总共)?有?(几张|多少张?))?$/u.exec(body);
  const english=/^(?:how many (issued |revoked )?(?:course )?certificates do i have|(?:show|list) my (issued |revoked )(?:course )?certificates)$/i.exec(q);
  const statusQuestion=/^(?:那|那么)?(?:已经|已)?(?:签发|撤销|吊销)的(?:呢|有哪些|有几张|有多少张)$/.test(q);
  const subset=body.replace(/^那(?:么)?(?=一共|共|总共|有|(?:已经|已)?(?:签发|撤销|吊销)的)/,'').replace(/^在?(?:这些|这批|那批|上述|上面)(?:里面|里|当中|中)?[,]?/,'').replace(/^其中,?/,'');
  const continuation=prior?.path===path && /^(?:只看|只算|仅统计|再看|算|统计)?(?:(?:已|已经)?(?:签发|撤销|吊销)的?)?(?:一共|总共|共)?有?(?:多少张?|几张)?$/u.test(subset);
  if(!english&&!continuation&&(!certificate||(!certificate[1]&&prior?.path!==path)))return;
  const count=/多少|几张|^how many/i.test(q);
  const issued=/签发|发放|发下来|issued/i.test(q);
  const revoked=/撤销|吊销|revoked/i.test(q);
  if(issued&&revoked||!count&&!issued&&!revoked)return;
  if(continuation&&!statusQuestion&&!count&&!parsed.narrow&&!/^(?:只看|只算|仅统计|再看)/u.test(subset)
    && !/^(?:请)?(?:再看|再查|改看|改查|换成|列出|查看)/u.test(q))return;
  const status=issued?'issued':revoked?'revoked':
    continuation&&prior?.projection?.kind==='certificates'?prior.projection.status:undefined;
  return {path,params:{},projection:{kind:'certificates',count,...(status&&{status})}};
}
