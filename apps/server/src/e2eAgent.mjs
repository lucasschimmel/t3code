import readline from "node:readline"; import crypto from "node:crypto"; import fs from "node:fs"; import http from "node:http";
const [, , md, ctl] = process.argv; const text = md ? fs.readFileSync(md, "utf8") : null;
const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\n");
const models = ["reply-1", "work-600"].map((id) => ({ modelId: id, name: id })); const sessions = new Map();
const mcp = async (srv, method, params, id) => {
  const headers = { "content-type": "application/json", accept: "application/json, text/event-stream", ...Object.fromEntries((srv.headers ?? []).map((h) => [h.name, h.value])), ...(srv.sid ? { "mcp-session-id": srv.sid } : {}) };
  const r = await fetch(srv.url, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", method, params, ...(id ? { id } : {}) }) });
  srv.sid ??= r.headers.get("mcp-session-id") ?? undefined; const body = await r.text(); if (!id) return null; if (!r.ok) return { error: `${r.status} ${body.slice(0, 500)}` };
  const all = /^\s*[{[]/.test(body) ? [JSON.parse(body)].flat() : body.split("\n").filter((l) => l.startsWith("data:")).map((l) => JSON.parse(l.slice(5))); return all.find((m) => m.id === id) ?? { error: body.slice(0, 500) };
};
async function hold(s) {
  const srv = s.mcp.find((x) => x.url); if (srv) { await mcp(srv, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "e2e", version: "1" } }, "init"); await mcp(srv, "notifications/initialized", {}); }
  await new Promise((done) => { let n = 0; const h = http.createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)).on("end", async () => { const { tool, args } = JSON.parse(b); let o; try { o = tool === "END" ? {} : tool === "LIST" ? await mcp(srv, "tools/list", {}, `l${++n}`) : srv ? await mcp(srv, "tools/call", { name: tool, arguments: args }, `c${++n}`) : { error: `no http server in ${JSON.stringify(s.mcp).slice(0, 300)}` }; } catch (e) { o = { error: String(e) }; } r.end(JSON.stringify(o)); if (tool === "END") { h.close(); done(); } }); }); h.listen(0, "127.0.0.1", () => fs.writeFileSync(ctl, String(h.address().port))); });
}
async function handle({ method, params = {} }) {
  switch (method) {
    case "initialize": return { protocolVersion: 1, agentCapabilities: { loadSession: true, promptCapabilities: {}, mcpCapabilities: { http: true } }, authMethods: [], agentInfo: { name: "e2e", version: "1" } };
    case "session/new": case "session/load": case "session/resume": { const sessionId = method === "session/new" ? crypto.randomUUID() : String(params.sessionId); sessions.set(sessionId, { model: "reply-1", mcp: params.mcpServers ?? [] }); return { ...(method === "session/new" ? { sessionId } : {}), models: { currentModelId: "reply-1", availableModels: models } }; }
    case "session/set_model": sessions.get(params.sessionId).model = params.modelId; return {};
    case "session/prompt": { const s = sessions.get(params.sessionId); s.cancelled = false; const messageId = crypto.randomUUID(); const n = Number(s.model.split("-")[1]);
      if (ctl && JSON.stringify(params.prompt).includes("HOLD")) await hold(s);
      for (let i = 1; i <= n && !s.cancelled; i++) { send({ method: "session/update", params: { sessionId: params.sessionId, update: { sessionUpdate: "agent_message_chunk", messageId, content: { type: "text", text: text && n === 1 ? text : `Step ${i} of ${n}. ` } } } }); if (n > 1) await new Promise((r) => setTimeout(r, 250)); }
      return { stopReason: s.cancelled ? "cancelled" : "end_turn" }; }
    default: return {};
  }
}
readline.createInterface({ input: process.stdin }).on("line", (line) => { let m; try { m = JSON.parse(line); } catch { return; } if (m.method === undefined) return; if (m.id === undefined) { if (m.method === "session/cancel") { const s = sessions.get(m.params?.sessionId); if (s) s.cancelled = true; } return; } handle(m).then((result) => send({ id: m.id, result }), (e) => send({ id: m.id, error: { code: -32603, message: String(e) } })); });
