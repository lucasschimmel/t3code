import readline from "node:readline"; import crypto from "node:crypto"; import fs from "node:fs";
const file = process.argv[2]; const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
const models = ["reply-1", "chart"].map((id) => ({ modelId: id, name: id })); const sessions = new Map();
const CHART = `<!doctype html><html><head><style>.card { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; } svg { width: 100%; height: 222px; display: block; }</style></head><body><div class="card"><svg viewBox="0 0 680 222" preserveAspectRatio="none"><text x="60" y="24" fill="var(--foreground)" font-size="12" font-weight="600">Feb 8 · First commit</text><rect x="60" y="60" width="12" height="140" rx="2" fill="var(--chart-2)" /><rect x="260" y="100" width="12" height="100" rx="2" fill="var(--chart-1)" /></svg></div></body></html>`;
const FIXED = CHART.replace(' preserveAspectRatio="none"', "");
const NONE = 'viewBox="0 0 100 100" preserveAspectRatio="none"', T = '<text y="20" fill="white">Label</text>';
const svg = (attrs, body) => `<!doctype html><html><body style="margin:0;background:#000"><svg width="400" height="100" ${attrs} style="display:block">${body}</svg></body></html>`;
const PAGES = { chart728: { html: CHART }, chart1138: { html: CHART, width: 1138 }, fixed728: { html: FIXED }, usedPattern: { html: svg("", `<pattern id="p" ${NONE} width="400" height="100" patternUnits="userSpaceOnUse">${T}</pattern><rect width="400" height="100" fill="url(#p)"/>`) }, unusedSymbol: { html: svg("", `<symbol id="c" ${NONE}>${T}</symbol><rect width="40" height="40" fill="teal"/>`) }, noText: { html: svg(NONE, '<rect width="40" height="40" fill="teal"/>') } };
async function mcp(server, tool, args) {
  const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" }; for (const h of server.headers ?? []) headers[h.name] = h.value; let sid = null;
  const post = async (body) => { const r = await fetch(server.url, { method: "POST", headers: sid ? { ...headers, "mcp-session-id": sid } : headers, body: JSON.stringify(body) }); sid = r.headers.get("mcp-session-id") ?? sid; const t = (await r.text()).trim(); if (!t) return; return JSON.parse(t.startsWith("{") ? t : t.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5)).pop()); };
  await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "e2e", version: "0" } } }); await post({ jsonrpc: "2.0", method: "notifications/initialized" });
  const res = await post({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: tool, arguments: args } }); if (res?.error) throw new Error(JSON.stringify(res.error)); return res.result;
}
const payload = (r) => r?.structuredContent ?? (() => { try { return JSON.parse(r.content.find((c) => c.type === "text").text); } catch { return r; } })();
async function chart(sessionId, s) {
  const server = s.mcp.find((x) => /t3/i.test(String(x.name)) && x.url) ?? s.mcp.find((x) => x.url); const update = (u) => send({ method: "session/update", params: { sessionId, update: u } });
  const call = async (tool, args) => { const toolCallId = crypto.randomUUID(), rawInput = { server: server.name, tool, arguments: args }, meta = { toolCallId, rawInput, _meta: { is_mcp_tool_call: true } }; update({ sessionUpdate: "tool_call", title: `${server.name}: ${tool}`, kind: "other", status: "in_progress", ...meta }); const r = await mcp(server, tool, args); update({ sessionUpdate: "tool_call_update", status: "completed", rawOutput: r, ...meta }); return payload(r); };
  const out = {}; try { const matrix = {}; for (const [n, a] of Object.entries(PAGES)) { const p = await call("html_preview", a); matrix[n] = { contentHeight: p.contentHeight, warnings: (p.consoleMessages ?? []).map((m) => m.text ?? m), error: p.contentHeight ? undefined : JSON.stringify(p).slice(0, 400) }; } out.matrix = matrix; const warned = matrix.chart728.warnings.some((t) => /preserveAspectRatio/.test(String(t))); out.warned = warned; out.rendered = await call("html_render", { html: warned ? FIXED : CHART, title: "Commits", height: matrix.chart728.contentHeight ?? 300 }); } catch (e) { out.error = String(e.stack); }
  fs.writeFileSync(file, JSON.stringify(out)); update({ sessionUpdate: "agent_message_chunk", messageId: crypto.randomUUID(), content: { type: "text", text: "Here is the chart." } });
}
async function handle({ method, params = {} }) {
  switch (method) {
    case "initialize": return { protocolVersion: 1, agentCapabilities: { loadSession: true, promptCapabilities: { audio: true, image: true, embeddedContext: true }, mcpCapabilities: { http: true, sse: false } }, authMethods: [], agentInfo: { name: "e2e", version: "1" } };
    case "session/new": case "session/load": case "session/resume": { const sessionId = method === "session/new" ? crypto.randomUUID() : String(params.sessionId); sessions.set(sessionId, { model: "reply-1", mcp: params.mcpServers ?? [] }); return { ...(method === "session/new" ? { sessionId } : {}), models: { currentModelId: "reply-1", availableModels: models } }; }
    case "session/set_model": sessions.get(params.sessionId).model = params.modelId; return {};
    case "session/prompt": { const s = sessions.get(params.sessionId); if (s.model === "chart") await chart(params.sessionId, s); else send({ method: "session/update", params: { sessionId: params.sessionId, update: { sessionUpdate: "agent_message_chunk", messageId: crypto.randomUUID(), content: { type: "text", text: file && fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "Done." } } } }); return { stopReason: "end_turn" }; }
    default: return {};
  }
}
readline.createInterface({ input: process.stdin }).on("line", (line) => { let m; try { m = JSON.parse(line); } catch { return; } if (m.method === undefined || m.id === undefined) return; handle(m).then((result) => send({ id: m.id, result }), (e) => send({ id: m.id, error: { code: -32603, message: String(e) } })); });
