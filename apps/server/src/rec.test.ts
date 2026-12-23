// @ts-nocheck -- throwaway e2e proof
import * as FS from "node:fs"; import * as Http from "node:http"; import * as P from "node:path"; import { it } from "vite-plus/test";
import { out, sleep } from "./e2eSrv.ts"; import * as D from "./e2eDesk.ts";
const L = D.LABEL;
it("preview recording in the macOS desktop app", async () => {
  D.os(); D.build(L); const root = D.tmp("rec"), ctl = P.join(root, "ctl"), proj = D.gitRepo(P.join(root, "acme"));
  const site = Http.createServer((q, r) => { r.setHeader("content-type", "text/html"); r.end(`<title>Moving box</title><body style="margin:0;background:#123"><canvas id=c width=900 height=600></canvas><script>const x=c.getContext("2d");let n=0;(function f(){n++;x.fillStyle="#123";x.fillRect(0,0,900,600);x.fillStyle="#fc3";x.fillRect((n*4)%850,250,80,80);x.fillStyle="#fff";x.font="60px sans-serif";x.fillText("frame "+n,40,100);requestAnimationFrame(f)})()</script>`); });
  await new Promise((r) => site.listen(0, "127.0.0.1", r)); const url = `http://127.0.0.1:${site.address().port}/`;
  const a = await D.launch(root, { providerInstances: D.acp(null, ctl) });
  try {
    out(`${L} electron ${JSON.stringify(await a.app.evaluate(({ app }) => ({ electron: process.versions.electron, chrome: process.versions.chrome, platform: process.platform, arch: process.arch, name: app.getName() })))}`);
    await a.onboarded(); const add = D.deskCli(a.home, ["project", "add", proj]); if (add.status) throw new Error(add.stdout + add.stderr);
    let id; for (let i = 0; i < 25 && !id; i++) { const r = D.deskCli(a.home, ["thread", "start", proj, "HOLD please", "--title", "Record the page", "--provider", "e2e", "--model", "reply-1", "--json"]); id = r.stdout.match(/"threadId":\s*"([^"]+)/)?.[1]; if (!id) { if (i === 24) throw new Error(r.stdout + r.stderr); await sleep(1000); } }
    await a.go(`#/${a.environmentId}/${id}`); const call = await D.agentCtl(ctl); const say = (n, r) => { out(`${L} ${n}: ${r.ms} ms ${JSON.stringify(r.result ?? r.error).slice(0, 700)}`); return r; };
    say("preview_open", await call("preview_open", { url, open: true })); await sleep(3000); await D.shot(a.page, "open");
    const wc = await a.app.evaluate(({ webContents }, u) => webContents.getAllWebContents().map((w) => ({ type: w.getType(), pid: w.getOSProcessId(), mine: w.getURL().startsWith(u) })), url); out(`${L} web contents ${JSON.stringify(wc)}`);
    const saved = (r) => { const p = JSON.stringify(r).match(/(\/[^"\\]+\.(?:mp4|webm))/)?.[1]; return p && FS.existsSync(p) ? { p, size: FS.statSync(p).size, inAttachments: p.includes("/attachments/") } : null; };
    const rec = async (name, ms, freeze) => {
      say(`${name} start`, await call("preview_recording_start")); await sleep(ms); let back;
      if (freeze) { const pid = wc.find((w) => w.mine).pid; process.kill(pid, "SIGSTOP"); back = sleep(9000).then(() => process.kill(pid, "SIGCONT")); }
      const r = say(`${name} stop`, await call("preview_recording_stop")); const f = saved(r); out(`${L} ${name} file ${JSON.stringify(f && { ...f, p: P.basename(f.p) })}`); await back; if (f) await D.file(`${L}-${name}.${f.p.split(".").pop()}`, f.p); await sleep(1500);
    };
    await rec("normal", 3000, false); await rec("stalled", 5000, true); await rec("after", 3000, false);
    const logs = P.join(a.home, "userdata", "logs"); const hits = FS.existsSync(logs) ? FS.readdirSync(logs, { recursive: true }).map(String).filter((f) => FS.statSync(P.join(logs, f)).isFile()).flatMap((f) => FS.readFileSync(P.join(logs, f), "utf8").split("\n").filter((l) => /screencast stop timed out/.test(l)).map((l) => `${f}: ${l.slice(0, 200)}`)) : []; out(`${L} log lines ${JSON.stringify(hits.slice(0, 4))}`);
    await call("END"); await sleep(1500); await D.shot(a.page, "end");
  } catch (e) { out(`${L} ERROR ${String(e.stack ?? e).slice(0, 1500)}`); await D.shot(a.page, "error").catch(() => {}); throw e; } finally { await a.close(); site.close(); }
}, 1_500_000);
