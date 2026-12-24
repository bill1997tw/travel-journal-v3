// Runs every verify check and writes logs, screenshots and summary.md outside the repository.
//   node .claude/skills/verify/verify.cjs [--only unit,static,browser,e2e,api,prod]
// Environment: VERIFY_OUT (output folder), VERIFY_JOBS (parallel jobs, default 4).
// Exit code: 0 only when nothing is FAIL or BLOCKED.
"use strict";
const { spawn, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");

const PROD = "https://travel-journal-v3.vercel.app";
const JOB_TIMEOUT = 240000;
const root = path.resolve(__dirname, "../../..");
process.chdir(root);

const GROUPS = ["unit", "static", "browser", "e2e", "api", "prod"];
const onlyAt = process.argv.indexOf("--only");
const only = onlyAt < 0 ? GROUPS : (process.argv[onlyAt + 1] || "").split(",");
if (only.some(group => !GROUPS.includes(group))) {
  console.error("--only accepts: " + GROUPS.join(","));
  process.exit(2);
}
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const out = path.resolve(process.env.VERIFY_OUT || path.join(os.tmpdir(), "voyage-verify", stamp));
fs.mkdirSync(out, { recursive: true });

const rows = [];
const add = (id, name, status, evidence, file = "") => {
  rows.push({ id, name, status, evidence, file });
  console.log(`${status.padEnd(10)} ${id}  ${evidence}`);
};

function run(id, command, args, options = {}) {
  return new Promise(resolve => {
    const log = path.join(out, id + ".log");
    const child = spawn(command, args, { cwd: root, ...options });
    let text = "";
    let timedOut = false;
    child.stdout.on("data", data => { text += data; });
    child.stderr.on("data", data => { text += data; });
    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"]);
      else child.kill("SIGKILL");
    }, JOB_TIMEOUT);
    child.on("error", error => { text += error.message; });
    child.on("close", code => {
      clearTimeout(timer);
      fs.writeFileSync(log, text);
      resolve({ code, text, timedOut, log: path.basename(log) });
    });
  });
}

const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" }).stdout.trim();
const shellVersion = text => /voyage-book-shell-(v\d+)/.exec(text)?.[1] || "unknown";
// Missing tools are an environment problem, not a product failure.
const missingTool = text => /Cannot find module '(playwright-core|jsdom|@|postgres|ajv)|distribution 'chrome' is not found|Executable doesn't exist/i.test(text);

async function unit() {
  const result = await run("unit", "npm test", [], { shell: true });
  const count = key => Number(new RegExp(`^ℹ ${key} (\\d+)`, "m").exec(result.text)?.[1] ?? NaN);
  const [tests, pass, fail, skipped] = ["tests", "pass", "fail", "skipped"].map(count);
  const ok = result.code === 0 && tests > 0 && fail === 0;
  const failures = [...new Set([...result.text.matchAll(/^\s*✖ (.+?)(?: \([\d.]+ms\))?$/gm)].map(m => m[1]))]
    .filter(name => !name.startsWith("failing tests"));
  const status = ok ? "PASS" : missingTool(result.text) ? "BLOCKED" : "FAIL";
  add("unit", "npm test", status,
    `${pass}/${tests} 通過，fail ${fail}，skipped ${skipped}，exit ${result.code}` +
    (failures.length ? `；失敗：${failures.join("、")}` : ""), result.log);
}

async function staticChecks() {
  const files = git("ls-files", "-co", "--exclude-standard", "*.js", "*.cjs", "*.mjs").split("\n")
    .filter(file => file && fs.existsSync(file));
  const bad = [];
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < files.length) {
      const file = files[next++];
      const code = await new Promise(resolve =>
        spawn(process.execPath, ["--check", file], { cwd: root, stdio: "ignore" }).on("close", resolve));
      if (code !== 0) bad.push(file);
    }
  }));
  add("syntax", "JS 語法", files.length && !bad.length ? "PASS" : "FAIL",
    `檢查 ${files.length} 個檔案` + (bad.length ? `；失敗：${bad.join("、")}` : ""));
  const diff = await run("diff-check", "git", ["diff", "HEAD", "--check"]);
  add("diff-check", "git diff --check", diff.code === 0 ? "PASS" : "FAIL", `exit ${diff.code}`, diff.log);
}

async function browserScript(file) {
  const id = path.basename(file, ".cjs");
  const started = Date.now();
  const result = await run(id, process.execPath, [file]);
  const last = result.text.trim().split("\n").pop()?.slice(0, 160) || "";
  const status = result.code === 0 ? "PASS" : missingTool(result.text) ? "BLOCKED" : "FAIL";
  add(id, "瀏覽器回歸", status, result.timedOut ? "逾時中止"
    : `exit ${result.code}，${Math.round((Date.now() - started) / 1000)}s` +
      (status === "PASS" ? "" : `；${/(?:Assertion)?Error[^\n]*/.exec(result.text)?.[0] || last}`), result.log);
}

const freePort = () => new Promise((resolve, reject) => {
  const server = net.createServer().on("error", reject);
  server.listen(0, "127.0.0.1", () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});

async function e2e(target, base) {
  const result = await run(`e2e-${target}`, process.execPath,
    [path.join(__dirname, "e2e.cjs"), "--target", target, "--base", base, "--out", out]);
  const results = [...result.text.matchAll(/^RESULT (.+)$/gm)].map(match => JSON.parse(match[1]));
  for (const row of results) add(row.id, row.name, row.status, row.evidence, row.shot || result.log);
  const blocked = /^BLOCKED (.+)$/m.exec(result.text)?.[1];
  if (blocked || !results.length || result.timedOut) {
    add(`e2e-${target}`, "端到端檢查未完成", "BLOCKED", blocked || `exit ${result.code}`, result.log);
  }
}

async function localE2e() {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ["local-server.js"], {
    cwd: root, env: { ...process.env, PORT: String(port) }, stdio: "ignore"
  });
  try {
    let served;
    for (let i = 0; i < 40 && served === undefined; i++) {
      served = await fetch(base + "/sw.js").then(r => r.text()).catch(() => undefined);
      if (served === undefined) await new Promise(resolve => setTimeout(resolve, 250));
    }
    if (served === undefined) return add("local-server", "本機站啟動", "BLOCKED", "10 秒內沒有回應");
    if (served !== fs.readFileSync("sw.js", "utf8")) {
      return add("local-server", "本機站啟動", "BLOCKED", "服務內容和工作目錄不同");
    }
    add("local-server", "本機站啟動", "PASS", `shell ${shellVersion(served)}，內容和工作目錄一致`);
    await e2e("local", base);
  } finally {
    server.kill(); // only the server started above
  }
}

// GET only, no credentials. A bare 401 can come from a hosting login wall, so bodies are checked too.
async function api() {
  const get = async route => {
    const response = await fetch(PROD + route, { redirect: "manual", signal: AbortSignal.timeout(15000) });
    const text = await response.text();
    let json;
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: response.status, json, text };
  };
  const expect = async (id, name, route, test) => {
    try {
      const response = await get(route);
      const { ok, detail } = await test(response);
      add(id, name, ok ? "PASS" : "FAIL", `GET ${route} → ${response.status}${detail ? "，" + detail : ""}`);
      return response;
    } catch (error) {
      add(id, name, "BLOCKED", `GET ${route}：${error.cause?.code || error.message}`);
    }
  };
  const spec = await expect("api-openapi", "OpenAPI 端點", "/api/v2/openapi.json", async ({ status, json }) => {
    const paths = Object.keys(json?.paths || {});
    let valid = true;
    try {
      const parser = require("@apidevtools/swagger-parser");
      await (parser.validate || parser.default.validate)(structuredClone(json));
    } catch (error) { valid = false; console.error("openapi:", error.message.split("\n")[0]); }
    const internal = paths.filter(route => /management|maintenance/.test(route));
    return { ok: status === 200 && valid && paths.length > 0 && !internal.length,
      detail: `${paths.length} 條路徑，規格${valid ? "有效" : "無效"}，內部路徑 ${internal.length} 條` };
  });
  const paths = spec?.json?.paths || { "/favorites": { get: 1 }, "/trips": { get: 1 } };
  for (const route of Object.keys(paths).filter(p => paths[p].get && !p.includes("{"))) {
    await expect("api-no-key" + route.replace(/\W/g, "-"), "無 key 拒絕", "/api/v2" + route, ({ status, json }) =>
      ({ ok: status === 401 && json?.error === "UNAUTHORIZED", detail: json?.error || "回應不是 API 的 JSON" }));
  }
  await expect("api-v1-off", "v1 在正式站保持停用", "/api/v1/trips", ({ status, json }) =>
    ({ ok: status === 503 && json?.error === "DISABLED", detail: `${json?.error}（設計如此）` }));
  await expect("api-share-card", "無效分享預覽", "/s/invalid", ({ status, text }) =>
    ({ ok: status === 200 && /og:title" content="悠遊小本本 Voyage Book"/.test(text), detail: "通用站名卡片" }));
}

async function main() {
  const started = Date.now();
  const has = group => only.includes(group);
  const jobs = [];
  if (has("browser")) {
    const scripts = fs.readdirSync("scripts").filter(file => /^test-.+\.cjs$|^connector-browser\.cjs$/.test(file));
    // Slowest first so the parallel lanes finish together.
    const slow = ["test-theme-system.cjs", "test-checklists.cjs", "test-mobile-layout.cjs"];
    scripts.sort((a, b) => slow.includes(b) - slow.includes(a));
    jobs.push(...scripts.map(file => () => browserScript("scripts/" + file)));
  }
  const early = [];
  if (has("unit")) early.push(unit);
  if (has("e2e")) early.push(localE2e);
  if (has("prod")) early.push(() => e2e("prod", PROD));
  jobs.splice(3, 0, ...early);
  const lanes = Math.max(1, Number(process.env.VERIFY_JOBS) || 4);
  const light = [];
  if (has("static")) light.push(staticChecks());
  if (has("api")) light.push(api());
  let next = 0;
  await Promise.all([...light, ...Array.from({ length: lanes }, async () => {
    while (next < jobs.length) await jobs[next++]();
  })]);

  const prodShell = await fetch(PROD + "/sw.js").then(r => r.text()).then(shellVersion).catch(() => "無法讀取");
  const dirty = git("status", "--porcelain").split("\n").filter(Boolean).length;
  for (const group of GROUPS.filter(group => !has(group))) add(group, "本次略過的群組", "NOT TESTED", "使用了 --only");
  add("prod-share-valid", "正式站有效分享連結", "NOT TESTED", "需要負責人提供測試用連結，不自行建立");
  add("account-sync", "登入、雲端同步、有效金鑰的 API", "NOT TESTED", "需要測試帳號或金鑰，不使用正式資料");
  add("ios-device", "iPhone 實機", "NOT TESTED", "只在桌面 Chrome 執行");

  const count = status => rows.filter(row => row.status === status).length;
  const order = ["FAIL", "BLOCKED", "NOT TESTED", "PASS"];
  const cell = text => String(text).replace(/\|/g, "\\|").replace(/\s+/g, " ");
  const lines = [
    `# verify 結果 ${new Date().toISOString()}`, "",
    `- 版本：${git("rev-parse", "--short", "HEAD")}（${git("branch", "--show-current")}），未提交項目 ${dirty} 個`,
    `- shell：本機 ${shellVersion(fs.readFileSync("sw.js", "utf8"))}，正式站 ${prodShell}`,
    `- 統計：${["PASS", "FAIL", "BLOCKED", "NOT TESTED"].map(s => `${s} ${count(s)}`).join("｜")}`,
    `- 耗時：${Math.round((Date.now() - started) / 1000)} 秒`, ""
  ];
  for (const status of order.filter(count)) {
    lines.push(`## ${status}（${count(status)}）`, "", "| 項目 | 說明 | 證據 | 檔案 |", "| --- | --- | --- | --- |",
      ...rows.filter(row => row.status === status)
        .map(row => `| ${[row.id, row.name, row.evidence, row.file].map(cell).join(" | ")} |`), "");
  }
  fs.writeFileSync(path.join(out, "summary.md"), lines.join("\n"));
  console.log("\n" + lines.slice(2, 6).join("\n") + `\n- 證據資料夾：${out}`);
  process.exitCode = count("FAIL") || count("BLOCKED") ? 1 : 0;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
