// @ts-nocheck -- throwaway e2e proof: what this runner lets us do
import * as CP from "node:child_process"; import * as FS from "node:fs"; import * as P from "node:path"; import { it } from "vite-plus/test";
import { out, sleep } from "./e2eSrv.ts"; import * as D from "./e2eDesk.ts";
const run = (name, cmd, args, opt = {}) => { const r = CP.spawnSync(cmd, args, { encoding: "utf8", timeout: 60_000, ...opt }); out(`probe ${name}: ${r.status} ${`${r.stdout ?? ""} ${r.stderr ?? ""} ${r.error ?? ""}`.replace(/\s+/g, " ").slice(0, 500)}`); return r; };
it("runner probe", async () => {
  const d = D.tmp("probe"); run("sudo", "sudo", ["-n", "true"]); run("display", "system_profiler", ["SPDisplaysDataType"]);
  if (run("screencapture", "screencapture", ["-x", P.join(d, "s.png")]).status === 0) { run("sips", "sips", ["-Z", "900", P.join(d, "s.png")]); await D.file("probe-screen", P.join(d, "s.png")); }
  run("mouse", "osascript", ["-l", "JavaScript", "-e", `ObjC.import("CoreGraphics"); const p=$.CGPointMake(321,222); $.CGEventPost($.kCGHIDEventTap, $.CGEventCreateMouseEvent($(), $.kCGEventMouseMoved, p, 0)); delay(0.3); const l=$.CGEventGetLocation($.CGEventCreate($())); JSON.stringify({x:l.x,y:l.y})`]);
  run("safari enable", "sudo", ["-n", "safaridriver", "--enable"]); const sd = CP.spawn("safaridriver", ["-p", "4455"], { stdio: "ignore" }); await sleep(2000);
  try { const w = async (m, p, b) => (await (await fetch(`http://127.0.0.1:4455${p}`, { method: m, headers: { "content-type": "application/json" }, body: b && JSON.stringify(b) })).json()).value; const s = await w("POST", "/session", { capabilities: { alwaysMatch: { browserName: "safari" } } }); out(`probe safari ${JSON.stringify(s).slice(0, 400)}`); if (s.sessionId) { await w("POST", `/session/${s.sessionId}/url`, { url: "data:text/html,<h1>Real Safari</h1>" }); out(`probe safari ua ${await w("POST", `/session/${s.sessionId}/execute/sync`, { script: "return navigator.userAgent", args: [] })}`); await w("DELETE", `/session/${s.sessionId}`); } } catch (e) { out(`probe safari failed ${e}`); } finally { sd.kill(); }
}, 300_000);
