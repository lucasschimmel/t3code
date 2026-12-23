// @ts-nocheck -- throwaway e2e proof
import * as CP from "node:child_process"; import * as FS from "node:fs"; import * as Http from "node:http"; import * as OS from "node:os"; import * as P from "node:path"; import { it } from "vite-plus/test";
import { out, sleep } from "./e2eSrv.ts"; import * as D from "./e2eDesk.ts"; import * as K from "./e2eKit.ts"; import { input } from "./e2eInput.ts";
const L = K.LABEL;
it("grouped rows in the Windows desktop app", async () => {
  D.os(); const [exe] = await Promise.all([K.claudeExe(), Promise.resolve().then(() => D.build(L))]);
  const root = K.tmp("group"), proj = K.repo(P.join(root, "storefront")); const group = { id: "e2e-checkout", name: "Checkout work" };
  const api = await K.api({ plan: (said, res, tools) => { const tool = (n) => tools.find((t) => t.name.endsWith(n))?.name ?? `mcp__t3-code__${n}`; const n = res.length;
    if (/count slowly/i.test(said)) return n === 0 ? ["Bash", { command: "ping -n 45 127.0.0.1 > /dev/null; echo counted", description: "Count slowly", timeout: 90000 }] : null;
    const steps = []; if (/join the group/i.test(said)) steps.push([tool("t3_thread_group"), { action: "group", group }]); if (/link the pull request/i.test(said)) steps.push([tool("link_pull_request"), { url: "https://github.com/pingdotgg/t3code/pull/1" }]); if (/start a subagent/i.test(said)) steps.push(["Agent", { description: "Count slowly", prompt: "count slowly", subagent_type: "general-purpose", run_in_background: false }]);
    if (n > 0) out(`${L} tool answer ${JSON.stringify(res[n - 1]).slice(0, 200)}`); return steps[n] ?? null; } });
  const a = await K.launch(root, { threadGroupsEnabled: true, providerInstances: K.claudeSettings(exe) }, api.env(root)); const { page } = a;
  const rows = () => page.evaluate(() => [...document.querySelectorAll('[data-testid="sidebar-row-outline"]')].map((e) => `${Math.round(e.getBoundingClientRect().height)}px ${e.innerText.replace(/\s+/g, " ").slice(0, 60)} [${[...e.querySelectorAll("[aria-label]")].map((x) => x.getAttribute("aria-label")).filter((x) => /subagent|pull request|#\d|claude/i.test(x)).join(";")}]`));
  const layout = async (n, v) => { await page.evaluate(async (v) => { const now = (await window.desktopBridge.getClientSettings()) ?? {}; await window.desktopBridge.setClientSettings({ ...now, sidebarRowLayout: v, sidebarRowLayoutSetAt: new Date().toISOString() }); }, v); await page.reload(); await sleep(3000); out(`${L} ${n}: ${JSON.stringify(await rows())}`); await K.shot(page, n.replace(/\W+/g, "-")); };
  const hidden = { top: ["projectIcon", "projectName", "spacer", "time"], middle: ["title"], bottom: ["spacer", "terminals", "subagents", "pullRequest", "issues"], hidden: ["environment:wide", "agents", "branch:wide"] };
  try {
    K.must(a.home, ["project", "add", proj]); await a.onboarded(); await K.size(a, 1300, 850); const go = async (title, msg) => { const id = await K.start(a.home, proj, msg, "claudeAgent", "claude-haiku-5-5", "--title", title); return id; };
    const ids = [await go("Rename the cart button", "join the group"), await go("Fix the coupon field", "join the group"), await go("Ship the new receipt", "join the group and link the pull request")]; await go("Loose thread", "hello"); const sub = await go("Check the tax rules", "join the group"); await a.go(`#/${a.environmentId}/${sub}`); await K.until(async () => (await rows()).length >= 4, 60_000); await sleep(2500);
    await layout("stock", {}); await layout("hidden fit", hidden); await a.go(`#/${a.environmentId}/${sub}`);
    await K.part(page, "subagent", async () => { await K.say(page, "start a subagent"); const on = await K.until(async () => (await rows()).some((r) => /subagent/i.test(r)), 40_000); out(`${L} subagent running (${on}), hidden fit: ${JSON.stringify(await rows())}`); await K.shot(page, "subagent-running"); await layout("subagent running stock", {}); await layout("subagent running hidden fit", hidden); await K.until(async () => !(await rows()).some((r) => /subagent/i.test(r)), 90_000, "subagent end"); await sleep(1500); out(`${L} subagent finished: ${JSON.stringify(await rows())}`); await K.shot(page, "subagent-finished"); });
    await layout("same height", { ...hidden, keep: ["middle", "bottom"] }); await layout("provider shown again", { ...hidden, bottom: [...hidden.bottom, "agents"], hidden: ["environment:wide", "branch:wide"] });
    await layout("hidden fit again", hidden); await page.locator('[data-testid="sidebar-row-outline"]').first().hover(); await sleep(700); out(`${L} hover: ${JSON.stringify(await rows())}`); await K.shot(page, "hover");
  } finally { await a.close(); api.close(); }
}, 1_200_000);
