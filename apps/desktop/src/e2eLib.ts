// @ts-nocheck -- throwaway e2e proof, never merged
import * as CP from "node:child_process"; import * as FS from "node:fs"; import * as Module from "node:module"; import * as OS from "node:os"; import * as P from "node:path"; import { DatabaseSync } from "node:sqlite";
const T0 = Date.now();
export const DESK = P.resolve(import.meta.dirname, ".."), ROOT = P.resolve(DESK, "../.."), SRV = P.join(ROOT, "apps/server");
const req = Module.createRequire(P.join(DESK, "package.json"));
export const log = (...a) => FS.writeSync(1, `E2E +${((Date.now() - T0) / 1000).toFixed(0)}s ${a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ")}\n`);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (what, read, ms = 60_000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { try { const v = await read(); if (v !== undefined && v !== false && v !== null) return v; } catch (e) { last = e; } await sleep(200); } throw new Error(`Timed out waiting for ${what}${last ? `: ${String(last).slice(0, 300)}` : ""}`); };
export const emit = async (name, buf) => { const s = buf.toString("base64"), n = Math.ceil(s.length / 6000); for (let i = 0; i < n; i++) { FS.writeSync(1, `@@IMG ${name} ${i + 1}/${n} ${s.slice(i * 6000, (i + 1) * 6000)}\n`); if (i % 20 === 19) await sleep(15); } };
export const sh = (cmd, timeout = 60_000, opt = {}) => { const r = CP.spawnSync("bash", ["-c", cmd], { encoding: "utf8", timeout, maxBuffer: 1 << 28, ...opt }); return { code: r.status, out: `${r.stdout ?? ""}`.trim(), err: `${r.stderr ?? ""}`.trim() }; };
export const cleanEnv = (extra = {}) => { const e = {}; for (const [k, v] of Object.entries(process.env)) if (v !== undefined && !/^(T3CODE_|VITEST|VITE_|NODE_OPTIONS|NODE_ENV|GITHUB_|ACTIONS_|ELECTRON_|CI$)/.test(k)) e[k] = v; return { ...e, T3CODE_TELEMETRY_ENABLED: "false", DO_NOT_TRACK: "1", T3CODE_NO_BROWSER: "true", ...extra }; };
/** Whole macOS screen, as a person sees it. */
export const screen = async (name) => { const f = P.join(OS.tmpdir(), `${name}.jpg`); const r = sh(`screencapture -x -t jpg '${f}' && sips -Z 1600 -s formatOptions 70 '${f}' >/dev/null`); if (FS.existsSync(f)) await emit(name, FS.readFileSync(f)); else log("no screen capture", name, r.err); };
export const build = (label) => { const t = Date.now(); const r = CP.spawnSync("vp", ["run", "build:desktop"], { cwd: ROOT, encoding: "utf8", env: cleanEnv(), maxBuffer: 1 << 28, timeout: 900_000 }); log(`build ${label}`, r.status, `${Math.round((Date.now() - t) / 1000)} s`); if (r.status !== 0) { log(r.stdout.slice(-3000), r.stderr.slice(-3000)); throw new Error(`build ${label} failed`); } };
/** e2eBase/<path with __ for /> holds the merge base's copy of each source file the pull request changed. */
const baseDir = P.join(import.meta.dirname, "e2eBase"); const heads = new Map();
export const source = (label) => { for (const f of FS.existsSync(baseDir) ? FS.readdirSync(baseDir) : []) { const t = P.join(ROOT, f.replaceAll("__", "/").replace(/\.txt$/, "")); if (!heads.has(t)) heads.set(t, FS.readFileSync(t)); FS.writeFileSync(t, label === "base" ? FS.readFileSync(P.join(baseDir, f)) : heads.get(t)); } log("source", label, sh("git diff --stat | cat", 20_000, { cwd: ROOT }).out); };
export const pack = (label, version) => { const t = Date.now(), o = P.join(OS.tmpdir(), `e2e-pack-${label}`); const r = CP.spawnSync(process.execPath, ["scripts/build-desktop-artifact.ts", "--platform", "mac", "--target", "dir", "--arch", "arm64", "--skip-build", "--keep-stage", "--output-dir", o, ...(version ? ["--build-version", version] : [])], { cwd: ROOT, encoding: "utf8", env: cleanEnv(), maxBuffer: 1 << 28, timeout: 900_000 });
  const found = sh(`find '${o}' "$TMPDIR" /tmp -maxdepth 8 -name 'T3 Code*.app' -type d -newermt '-${Math.ceil((Date.now() - t) / 1000) + 5} seconds' -not -path '*/Frameworks/*' 2>/dev/null | head -5`).out.split("\n").filter(Boolean); log(`pack ${label}`, r.status, `${Math.round((Date.now() - t) / 1000)} s`, found); if (!found[0]) { log(r.stdout.slice(-2500), r.stderr.slice(-2500)); throw new Error("no packaged app"); }
  const app = P.join(OS.tmpdir(), `e2e-app-${label}`, P.basename(found[0])); FS.mkdirSync(P.dirname(app), { recursive: true }); sh(`rm -rf '${app}'; ditto '${found[0]}' '${app}'`, 120_000); const bin = P.join(app, "Contents/MacOS"); return P.join(bin, FS.readdirSync(bin).find((x) => x.startsWith("T3 Code"))); };
const SWIFT = `import Cocoa
import ApplicationServices
setvbuf(stdout, nil, _IONBF, 0)
let src = CGEventSource(stateID: .hidSystemState)
let mods: [String: (CGKeyCode, CGEventFlags)] = ["cmd": (55, .maskCommand), "shift": (56, .maskShift), "alt": (58, .maskAlternate), "ctrl": (59, .maskControl)]
func key(_ spec: String, _ n: Int) {
  let parts = spec.split(separator: "+").map(String.init); let code = CGKeyCode(parts.last!)!
  var flags: CGEventFlags = []; for p in parts.dropLast() { flags.insert(mods[p]!.1); let e = CGEvent(keyboardEventSource: src, virtualKey: mods[p]!.0, keyDown: true)!; e.flags = flags; e.post(tap: .cghidEventTap); usleep(15000) }
  var f = flags; if [103,99,118,96,97,98,100,101,109,111,122,120,123,124,125,126,115,119].contains(Int(code)) { f.insert(.maskSecondaryFn) }
  for i in 0..<n { let e = CGEvent(keyboardEventSource: src, virtualKey: code, keyDown: true)!; e.flags = f; if i > 0 { e.setIntegerValueField(.keyboardEventAutorepeat, value: 1) }; e.post(tap: .cghidEventTap); usleep(35000) }
  let u = CGEvent(keyboardEventSource: src, virtualKey: code, keyDown: false)!; u.flags = f; u.post(tap: .cghidEventTap)
  for p in parts.dropLast().reversed() { flags.remove(mods[p]!.1); let e = CGEvent(keyboardEventSource: src, virtualKey: mods[p]!.0, keyDown: false)!; e.flags = flags; e.post(tap: .cghidEventTap); usleep(10000) }
}
func mouse(_ t: CGEventType, _ p: CGPoint) { CGEvent(mouseEventSource: src, mouseType: t, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap) }
print("ready ax=\\(AXIsProcessTrusted()) post=\\(CGPreflightPostEventAccess())")
while let l = readLine() { let a = l.split(separator: " ").map(String.init)
  switch a[0] {
  case "key": key(a[1], a.count > 2 ? Int(a[2])! : 1)
  case "click": let p = CGPoint(x: Double(a[1])!, y: Double(a[2])!); mouse(.mouseMoved, p); usleep(60000); mouse(.leftMouseDown, p); usleep(40000); mouse(.leftMouseUp, p)
  case "move": mouse(.mouseMoved, CGPoint(x: Double(a[1])!, y: Double(a[2])!))
  case "front": NSRunningApplication(processIdentifier: pid_t(a[1])!)?.activate(options: [.activateAllWindows])
  default: break }
  usleep(60000); RunLoop.current.run(until: Date().addingTimeInterval(0.02))
  print("ok front=\\(NSWorkspace.shared.frontmostApplication?.localizedName ?? "none")")
}
`;
/** Real macOS key and mouse events. */
export const input = async () => { const s = P.join(OS.tmpdir(), "e2ein.swift"), b = P.join(OS.tmpdir(), "e2ein"); if (!FS.existsSync(b)) { FS.writeFileSync(s, SWIFT); const r = sh(`swiftc -O '${s}' -o '${b}'`, 180_000); if (r.code) throw new Error(r.err.slice(0, 1500)); }
  const c = CP.spawn(b, [], { stdio: ["pipe", "pipe", "inherit"] }); let buf = ""; const waits = [], got = []; c.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); const w = waits.shift(); w ? w(l) : got.push(l); } }); const line = () => new Promise((r) => { const g = got.shift(); g !== undefined ? r(g) : waits.push(r); });
  log("input", await line()); return { send: async (l) => { c.stdin.write(l + "\n"); return line(); }, stop: () => { c.stdin.end(); c.kill(); } }; };
export const profile = (name, o = {}) => { const dir = FS.realpathSync(FS.mkdtempSync(P.join(OS.tmpdir(), `e2e-${name}-`))), ud = P.join(dir, "t3/userdata"); FS.mkdirSync(ud, { recursive: true }); FS.writeFileSync(P.join(ud, "client-settings.json"), JSON.stringify({ onboardingCompletedAt: new Date().toISOString(), ...o.client })); if (o.settings) FS.writeFileSync(P.join(ud, "settings.json"), JSON.stringify(o.settings)); if (o.desktop) FS.writeFileSync(P.join(ud, "desktop-settings.json"), JSON.stringify(o.desktop)); return dir; };
export const pw = () => req("playwright-core");
export const launch = async (dir, { exe, args = [], env = {}, size } = {}) => { const c = CP.spawn(exe ?? req("electron"), [...(exe ? [] : ["dist-electron/main.cjs"]), "--use-mock-keychain", "--remote-debugging-port=0", ...args], { cwd: exe ? P.dirname(exe) : DESK, detached: true, env: cleanEnv({ T3CODE_HOME: P.join(dir, "t3"), T3CODE_DESKTOP_USER_DATA_DIR: P.join(dir, "ud"), T3CODE_DISABLE_AUTO_UPDATE: "true", ...env }) });
  let err = ""; c.stderr.on("data", (d) => (err += d)); c.stdout.on("data", (d) => (err += d)); const stop = async () => { try { process.kill(-c.pid, "SIGTERM"); } catch {} await sleep(2500); try { process.kill(-c.pid, "SIGKILL"); } catch {} };
  try { const ws = await until("DevTools", () => /DevTools listening on (ws:\/\/\S+)/.exec(err)?.[1], 90_000); const b = await pw().chromium.connectOverCDP(ws); const page = await until("a window", () => b.contexts()[0]?.pages().find((p) => !p.url().startsWith("devtools:")), 90_000); await page.waitForFunction(() => !!window.desktopBridge, undefined, { timeout: 90_000 });
    page.on("pageerror", (e) => log("page error", String(e).slice(0, 200))); const rt = P.join(dir, "t3/userdata/server-runtime.json"); await until("the app's server", () => FS.existsSync(rt), 90_000); const origin = JSON.parse(FS.readFileSync(rt, "utf8")).origin; const { environmentId } = await until("environment", async () => (await fetch(`${origin}/.well-known/t3/environment`)).json()); await sleep(1500);
    return { c, page, b, origin, environmentId, err: () => err, stop: async () => { await b.close().catch(() => {}); await stop(); }, go: async (r) => { await page.evaluate((h) => { location.hash = h; }, `#${r}`); await sleep(1500); } };
  } catch (e) { log("launch output", err.slice(-3000)); await screen("launch-error"); await stop(); throw e; } };
export const AGENT = P.join(import.meta.dirname, "e2eAgent.mjs");
export const acp = (id, commandArgs) => ({ [id]: { driver: "acpRegistry", displayName: id, enabled: true, config: { source: "local", commandPath: process.execPath, commandArgs } } });
export const cli = (dir, args, timeout = 120_000) => CP.spawnSync(process.execPath, [P.join(SRV, "src/bin.ts"), ...args, "--base-dir", P.join(dir, "t3")], { encoding: "utf8", env: cleanEnv(), cwd: dir, timeout });
export const project = (dir) => { const proj = P.join(dir, "acme"); FS.mkdirSync(proj, { recursive: true }); sh("git init -q", 10_000, { cwd: proj }); const r = cli(dir, ["project", "add", proj]); if (r.status) throw new Error(r.stdout + r.stderr); return proj; };
export const thread = async (dir, proj, title, provider, model, { text = "hello", wait = true } = {}) => { let r; for (let i = 0; i < 20; i++) { r = cli(dir, ["thread", "start", proj, text, "--title", title, "--provider", provider, "--model", model, ...(wait ? ["--wait"] : []), "--json"]); if (r.status === 0) { const j = JSON.parse(r.stdout); return j.threadId ?? j.thread?.id ?? j.id; } await sleep(1000); } throw new Error(`thread ${title}: ${r.stdout}${r.stderr}`.slice(0, 1500)); };
export const at = async (page, sel, fx = 0.5, fy = 0.5) => { const b = await (typeof sel === "string" ? page.locator(sel).first() : sel).boundingBox(); if (!b) throw new Error(`no box for ${sel}`); const w = await page.evaluate(() => ({ x: screenX, y: screenY, top: outerHeight - innerHeight })); return `${Math.round(w.x + b.x + b.width * fx)} ${Math.round(w.y + w.top + b.y + b.height * fy)}`; };
export const db = (dir, q, ...a) => { const ud = P.join(dir, "t3/userdata"), f = FS.readdirSync(ud).filter((x) => /^state.*\.sqlite$/.test(x)).sort().at(-1); const d = new DatabaseSync(P.join(ud, f), { readOnly: true }); try { return d.prepare(q).all(...a); } finally { d.close(); } };
export const dispatch = async (dir, origin, commands) => { const token = cli(dir, ["auth", "session", "issue", "--token-only", "--ttl", "30m", "--label", "seed"]).stdout.split("\n").find((l) => l.startsWith("ey")); const t = await (await fetch(`${origin}/api/auth/websocket-ticket`, { method: "POST", headers: { authorization: `Bearer ${token}` } })).json(); const ticket = t.ticket ?? t.token ?? Object.values(t).find((v) => typeof v === "string");
  const ws = new WebSocket(`${origin.replace("http", "ws")}/ws?orchestrationProtocol=2&wsTicket=${encodeURIComponent(ticket)}`), waits = new Map(); let id = 0; await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error("ws")); }); ws.onmessage = (e) => { for (const m of [JSON.parse(e.data)].flat()) if (m._tag === "Exit") waits.get(String(m.requestId))?.(m.exit); };
  for (const p of commands) await new Promise((ok, no) => { const i = String(id++); waits.set(i, (x) => (x._tag === "Success" ? ok() : no(new Error(`${p.type} ${JSON.stringify(x).slice(0, 500)}`)))); ws.send(JSON.stringify({ _tag: "Request", id: i, tag: "orchestration.dispatchCommand", payload: { commandId: `seed-${Date.now()}-${i}`, ...p }, headers: [] })); }); ws.close(); };
export const osInfo = () => log("os", sh("sw_vers -productVersion; sw_vers -buildVersion; uname -m").out.replaceAll("\n", " "), "node", process.version);
