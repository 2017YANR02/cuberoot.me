import assert from "node:assert/strict";
import { test } from "node:test";
import { TrafficAccumulator, apiRouteGroup, parseNginxLine, parseVercelLine, routeGroup, referrerDomain, formatTrafficNotification } from "./traffic-monitor.ts";

test("normalizes nginx requests without keeping query values or personal paths", () => {
  const line = '1.2.3.4 - - [23/Sep/2026:18:57:00 +0800] "GET /zh/calc?name0=Private HTTP/2.0" 200 123 "https://example.com/link?token=Secret" "Mozilla/5.0"';
  const sample = parseNginxLine(line);
  assert.equal(sample?.clientAddress, "1.2.3.4");
  assert.equal(sample?.timestamp, Date.parse("2026-09-23T10:57:00Z"));
  assert.equal(routeGroup(sample.path), "/zh/calc");
  assert.equal(referrerDomain(sample.referrer), "example.com");
  assert.equal(routeGroup("/wca/persons/2021PRIVATE01"), "/wca/persons/:id");
  assert.equal(routeGroup("/zh/recon/private-name/case"), "/zh/recon/:detail");
});

test("deduplicates Vercel request records and detects a same-hour spike", () => {
  const now = Date.parse("2026-09-23T12:07:00Z");
  const accumulator = new TrafficAccumulator(now);
  accumulator.addInput("vercel");
  const earlier = Date.parse("2026-09-23T11:15:00Z");
  for (let day = 1; day <= 7; day++) {
    for (let i = 0; i < 20; i++) accumulator.add({ source: "vercel", timestamp: earlier - day * 86_400_000, id: `past-${day}-${i}`, method: "GET", path: "/zh/calc", status: 200, referrer: "", userAgent: "Mozilla/5.0" });
  }
  for (let i = 0; i < 120; i++) {
    const record = parseVercelLine(JSON.stringify({ id: `event-${i}`, environment: "production", proxy: { timestamp: earlier, host: "cuberoot.me", path: "/zh/calc?name0=Private", method: "GET", statusCode: 200, userAgent: ["Reflectionbot/1.0"], referer: "", vercelId: `request-${i}` } }));
    assert.ok(record);
    accumulator.add(record);
    accumulator.add(record);
  }
  const [nginx, vercel] = accumulator.report().sources;
  assert.equal(nginx.coverage, "not_connected");
  assert.equal(vercel.requests, 120);
  assert.equal(vercel.baselinePageCandidates, 20);
  assert.deepEqual(vercel.alerts, ["page_candidates_spike"]);
  assert.equal(formatTrafficNotification(accumulator.report()), null);
  assert.deepEqual(vercel.topRoutes, [{ name: "/zh/calc", count: 120 }]);
  assert.deepEqual(vercel.agentClasses, [{ name: "declared automation", count: 120 }]);
});

test("attributes a page spike without publishing addresses or query values", () => {
  const now = Date.parse("2026-09-23T12:07:00Z");
  const accumulator = new TrafficAccumulator(now);
  accumulator.addInput("nginx");
  const current = Date.parse("2026-09-23T11:15:00Z");
  for (let day = 1; day <= 7; day++) {
    for (let i = 0; i < 20; i++) accumulator.add({ source: "nginx", clientAddress: "baseline-private-address", timestamp: current - day * 86_400_000, method: "GET", path: "/zh/calc", status: 200, referrer: "-", userAgent: "Mozilla/5.0" });
  }
  for (let i = 0; i < 120; i++) accumulator.add({ source: "nginx", clientAddress: "private-address-a", timestamp: current + (i % 60) * 1000, method: "GET", path: `/zh/calc?name0=private-${i}`, status: 200, referrer: "https://example.com/private/path?secret=1", userAgent: "Lightpanda/1.0" });
  for (let i = 0; i < 10; i++) accumulator.add({ source: "nginx", clientAddress: "private-address-b", timestamp: current, method: "GET", path: "/zh/wca/comp/private", status: 200, referrer: "-", userAgent: "Mozilla/5.0 Chrome/100" });
  const nginx = accumulator.report().sources[0];
  assert.deepEqual(nginx.alerts, ["page_candidates_spike"]);
  assert.equal(nginx.attribution.loggedSourceAddresses, 2);
  assert.equal(nginx.attribution.leadingSourceShareOfPageCandidates, 0.923);
  assert.deepEqual(nginx.attribution.topSources[0], {
    source: "source-1", requests: 120, pageCandidates: 120,
    distinctRouteGroups: 1, peakPageCandidatesPerMinute: 120, signal: "declared_automation",
    declaredAutomationPageCandidates: 120,
    topRoutes: [{ name: "/zh/calc", count: 120 }],
    topReferrers: [{ name: "example.com", count: 120 }],
    browserClaims: [{ name: "Lightpanda", count: 120 }],
  });
  const json = JSON.stringify(nginx);
  assert.doesNotMatch(json, /private-address|private-|secret|\/private\/path/);
});

test("reads sanitized drain records without restoring removed values", () => {
  const sample = parseVercelLine(JSON.stringify({ schema: "cuberoot.traffic.v1", id: "one", timestamp: 1,
    method: "GET", status: 200, path: "/zh/calc", referrer: "https://example.com/", userAgent: "self-declared bot" }));
  assert.equal(sample?.path, "/zh/calc");
  assert.equal(sample?.referrer, "https://example.com/");
});

test("keeps independent API coverage and alerts separate from page traffic", () => {
  const now = Date.parse("2026-09-25T12:07:00Z");
  const current = Date.parse("2026-09-25T11:15:00Z");
  const accumulator = new TrafficAccumulator(now);
  accumulator.addInput("api");
  const raw = '1.2.3.4 - - [25/Sep/2026:19:15:00 +0800] "GET /v1/cubing-live/PrivateComp?v=4 HTTP/2.0" 429 123 "-" "PrivateAgent"';
  const parsed = parseNginxLine(raw, "api");
  assert.equal(parsed?.source, "api");
  assert.equal(apiRouteGroup(parsed.path), "/v1/cubing-live/:id");
  for (let day = 1; day <= 7; day++) {
    for (let i = 0; i < 100; i++) accumulator.add({ ...parsed, status: 200, timestamp: current - day * 86_400_000 });
  }
  for (let i = 0; i < 600; i++) accumulator.add({ ...parsed, status: i < 10 ? 429 : 200, timestamp: current });
  const api = accumulator.report().sources.find((source) => source.source === "api");
  assert.equal(api.coverage, "observed");
  assert.equal(api.requests, 600);
  assert.equal(api.rateLimited429, 10);
  assert.equal(api.baselineRequests, 100);
  assert.deepEqual(api.alerts, ["api_requests_spike", "rate_limited_high"]);
  assert.equal(formatTrafficNotification(accumulator.report()), null);
  assert.deepEqual(api.topRoutes, [{ name: "/v1/cubing-live/:id", count: 600 }]);
  assert.doesNotMatch(JSON.stringify(api), /PrivateComp|PrivateAgent|1\.2\.3\.4/);
});

test("reports the public Next alias as its own source", () => {
  const now = Date.parse("2026-09-25T12:07:00Z");
  const accumulator = new TrafficAccumulator(now);
  accumulator.addInput("next");
  const sample = parseNginxLine('1.2.3.4 - - [25/Sep/2026:19:15:00 +0800] "GET /zh/wca/comp/PrivateComp HTTP/2.0" 200 123 "-" "Mozilla/5.0"', "next");
  accumulator.add(sample);
  const next = accumulator.report().sources.find((source) => source.source === "next");
  assert.equal(next.coverage, "observed");
  assert.equal(next.pageCandidates, 1);
  assert.deepEqual(next.topRoutes, [{ name: "/zh/wca/comp/:id", count: 1 }]);
  assert.doesNotMatch(JSON.stringify(next), /PrivateComp|1\.2\.3\.4/);
});

const maintenanceLine = (status, suffix = "", ua = "test") =>
  `1.2.3.4 - - [25/Sep/2026:21:15:00 +0000] "GET /v1/cubing-live/PrivateComp HTTP/2.0" ${status} 592 "-" "${ua}"${suffix}`;

test("maintenance marker comes only from the server-owned log suffix", () => {
  assert.equal(parseNginxLine(maintenanceLine(503, " maintenance=1"), "api").maintenance, true);
  assert.equal(parseNginxLine(maintenanceLine(503, " maintenance=0"), "api").maintenance, false);
  assert.equal(parseNginxLine(maintenanceLine(503), "api").maintenance, undefined);
  assert.equal(parseNginxLine(maintenanceLine(503, "", "maintenance=1"), "api").maintenance, undefined);
});

test("only server-recorded automation status distinguishes independent jobs and retains rejection reasons", () => {
  const line = maintenanceLine(429, " maintenance=0 cn_exempt=1 automation=verified crawl=shared-limit");
  const sample = parseNginxLine(line);
  assert.equal(sample.automation, "verified");
  assert.equal(sample.crawl, "shared-limit");
  assert.equal(sample.cnExempt, true);
  assert.equal(parseNginxLine(maintenanceLine(200, " maintenance=0", "automation=verified")).automation, undefined);
  assert.equal(parseNginxLine(maintenanceLine(200, " maintenance=0 automation=unsigned")).automation, "unsigned");
});

test("only a matching server decision explains a rejection", () => {
  const suffix = " maintenance=0 cn_exempt=1 crawl=wave";
  const sample = parseNginxLine(maintenanceLine(429, suffix));
  assert.equal(sample.crawl, "wave");
  assert.equal(sample.cnExempt, true);
  assert.equal(sample.maintenance, false);
  assert.equal(parseNginxLine(maintenanceLine(403, suffix)).crawl, undefined);
  assert.equal(parseNginxLine(maintenanceLine(429, "", suffix)).crawl, undefined);
  assert.equal(parseNginxLine(maintenanceLine(403, " maintenance=0 cn_exempt=0 crawl=pool")).crawl, "pool");
});

test("confirmed maintenance is blocked traffic, not a service failure, even after reopening", () => {
  const accumulator = new TrafficAccumulator(Date.parse("2026-09-25T22:16:00Z"), false);
  accumulator.addInput("api");
  for (let i = 0; i < 41384; i++) accumulator.add(parseNginxLine(maintenanceLine(503, " maintenance=1"), "api"));
  const report = accumulator.report();
  const api = report.sources.find(s => s.source === "api");
  assert.equal(api.requests, 41384);
  assert.equal(api.blockedRequests, 41384);
  assert.equal(api.maintenanceBlocked503, 41384);
  assert.equal(api.successfulResponses, 0);
  assert.equal(api.unexpected5xx, 0);
  assert.deepEqual(api.alerts, ["maintenance_traffic"]);
  assert.equal(formatTrafficNotification(report), null);
});

test("legacy 503s stay unclassified, never silently assigned to current maintenance", () => {
  const accumulator = new TrafficAccumulator(Date.parse("2026-09-25T22:16:00Z"), true);
  accumulator.addInput("api");
  for (let i = 0; i < 100; i++) accumulator.add(parseNginxLine(maintenanceLine(503), "api"));
  const report = accumulator.report();
  const api = report.sources.find(s => s.source === "api");
  assert.equal(api.blockedRequests, 0);
  assert.equal(api.unclassified503, 100);
  assert.deepEqual(api.alerts, ["unclassified_503_high"]);
  const notification = formatTrafficNotification(report);
  assert.equal(notification.title, "CubeRoot 访问情况待核对");
  assert.match(notification.body, /100 次旧日志 503 缺少维护标记/);
});

test("mixed outcomes reconcile and real errors remain visible during maintenance", () => {
  const accumulator = new TrafficAccumulator(Date.parse("2026-09-25T22:16:00Z"), true);
  accumulator.addInput("api");
  for (const [count, status, marker] of [[100,503,"1"],[100,503,"0"],[100,502,"1"],[100,429,"0"],[100,403,"0"],[100,200,"0"],[100,404,"0"]]) {
    for(let i=0;i<count;i++) accumulator.add(parseNginxLine(maintenanceLine(status, ` maintenance=${marker}`), "api"));
  }
  const report = accumulator.report();
  const api = report.sources.find(s=>s.source==="api");
  assert.equal(api.requests, 700);
  assert.equal(api.blockedRequests, 300);
  assert.equal(api.successfulResponses, 100);
  assert.equal(api.unexpected5xx, 200);
  assert.equal(api.unclassified503, 0);
  assert.equal(formatTrafficNotification(report).title, "CubeRoot 服务异常");
  assert.match(formatTrafficNotification(report).body, /其他响应 100 次/);
  assert.match(formatTrafficNotification(report).body, /09-26 05:00 至 09-26 06:00（北京时间，整小时，非实时）/);
  assert.match(formatTrafficNotification(report).body, /已达到异常阈值，需要排查/);
  assert.deepEqual(api.alerts, ["rate_limited_high", "server_errors_high", "maintenance_traffic"]);
});

test("quiet reports do not send notifications", () => {
  assert.equal(formatTrafficNotification(new TrafficAccumulator().report()), null);
});

test("page growth with sparse errors stays quiet; a service failure reports only its source", () => {
  const accumulator = new TrafficAccumulator(Date.parse("2026-10-20T05:58:00Z"), false);
  const timestamp = Date.parse("2026-10-20T04:15:00Z");
  const sample = { source: "nginx", timestamp, method: "GET", path: "/zh/timer", status: 200, referrer: "", userAgent: "test" };
  accumulator.addInput("nginx");
  accumulator.addInput("api");
  for (let i = 0; i < 100; i++) accumulator.add({ ...sample, timestamp: timestamp - 86_400_000 });
  for (let i = 0; i < 40526; i++) accumulator.add({ ...sample, status: i < 2 ? 502 : 200 });
  for (let i = 0; i < 52904; i++) accumulator.add({ ...sample, source: "api", path: "/v1/timer", status: i < 21 ? 502 : 200 });
  assert.deepEqual(accumulator.report().sources[0].alerts, ["page_candidates_spike"]);
  assert.equal(formatTrafficNotification(accumulator.report()), null);
  accumulator.addInput("next");
  for (let i = 0; i < 100; i++) accumulator.add({ ...sample, source: "next", status: i < 5 ? 502 : 200 });
  const notification = formatTrafficNotification(accumulator.report());
  assert.equal(notification.title, "CubeRoot 服务异常");
  assert.match(notification.body, /预览入口：/);
  assert.doesNotMatch(notification.body, /阿里云主站：|数据接口：/);
});
