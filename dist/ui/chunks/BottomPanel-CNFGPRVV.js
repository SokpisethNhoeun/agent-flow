import {
  formatElapsed
} from "./chunk-SPLQEK4X.js";
import {
  Button,
  Chip,
  Dialog,
  EmptyState,
  ScrollArea,
  Tabs,
  __toESM,
  clock,
  formatTokens,
  newRequestId,
  require_jsx_runtime,
  require_react,
  timeAgo,
  useApp,
  useFlowView,
  useViewState
} from "./chunk-PMFXYHQG.js";

// src/ui/panels/BottomPanel.tsx
var import_react = __toESM(require_react(), 1);

// src/ui/graph/compare-runs.ts
var OK = /* @__PURE__ */ new Set(["DONE", "MERGED", "APPROVED"]);
var BAD = /* @__PURE__ */ new Set(["FAILED", "CANCELLED", "BLOCKED"]);
var SPEED_THRESHOLD = 0.25;
var keyOf = (task) => (task.displayName ?? task.title).trim().toLowerCase().replace(/\s+/g, " ");
function duration(task) {
  return task.createdAt != null && task.completedAt != null ? Math.max(0, task.completedAt - task.createdAt) : null;
}
function side(task) {
  return task ? { state: task.state, durationMs: duration(task), retries: task.retryCount } : null;
}
function changeOf(a, b) {
  if (!a) return "added";
  if (!b) return "removed";
  if (BAD.has(a.state) && OK.has(b.state)) return "fixed";
  if (OK.has(a.state) && BAD.has(b.state)) return "broke";
  if (a.state !== b.state) return "changed";
  if (a.durationMs != null && b.durationMs != null) {
    const diff = b.durationMs - a.durationMs;
    if (Math.abs(diff) >= 3e4 && Math.abs(diff) / Math.max(a.durationMs, 1) >= SPEED_THRESHOLD) return diff > 0 ? "slower" : "faster";
  }
  return "same";
}
function compareRuns(a, b) {
  const byKey = (tasks) => {
    const map = /* @__PURE__ */ new Map();
    for (const task of [...tasks].sort((x, y) => (x.createdAt ?? 0) - (y.createdAt ?? 0))) map.set(keyOf(task), task);
    return map;
  };
  const left = byKey(a.tasks);
  const right = byKey(b.tasks);
  const names = [.../* @__PURE__ */ new Set([...left.keys(), ...right.keys()])];
  const rows = names.map((key) => {
    const ta = left.get(key);
    const tb = right.get(key);
    const sa = side(ta);
    const sb = side(tb);
    return { name: (tb ?? ta).displayName ?? (tb ?? ta).title, a: sa, b: sb, change: changeOf(sa, sb) };
  });
  const order = { broke: 0, fixed: 1, changed: 2, slower: 3, faster: 4, added: 5, removed: 6, same: 7 };
  return rows.sort((x, y) => order[x.change] - order[y.change] || x.name.localeCompare(y.name));
}
function runTotals(record) {
  const { run, tasks, agents } = record;
  const known = agents.filter((agent) => agent.tokens != null);
  const ongoing = run.state === "active" && run.endedAt == null;
  const end = run.endedAt ?? (ongoing ? record.savedAt ?? null : null);
  return {
    tasks: tasks.length,
    done: tasks.filter((t) => OK.has(t.state)).length,
    failed: tasks.filter((t) => BAD.has(t.state)).length,
    durationMs: run.startedAt != null && end != null ? Math.max(0, end - run.startedAt) : null,
    ongoing,
    tokens: known.length ? known.reduce((sum, agent) => sum + (agent.tokens ?? 0), 0) : null
  };
}

// src/ui/dialogs/CompareRunsDialog.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var CHANGE = {
  broke: { label: "Now failing", tone: "danger" },
  fixed: { label: "Fixed", tone: "success" },
  changed: { label: "Changed", tone: "accent" },
  slower: { label: "Slower", tone: "warning" },
  faster: { label: "Faster", tone: "success" },
  added: { label: "New", tone: "accent" },
  removed: { label: "Not in B", tone: "muted" },
  same: { label: "Same", tone: "muted" }
};
function CompareRunsDialog({ a, b, onClose }) {
  const rows = compareRuns(a, b);
  const ta = runTotals(a);
  const tb = runTotals(b);
  const changed = rows.filter((r) => r.change !== "same").length;
  const cell = (side2) => side2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-dot", "data-status": side2.state === "DONE" || side2.state === "MERGED" || side2.state === "APPROVED" ? "done" : side2.state === "FAILED" || side2.state === "CANCELLED" ? "failed" : side2.state === "BLOCKED" ? "blocked" : "running" }),
    " ",
    side2.state.toLowerCase(),
    side2.durationMs != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "af-muted", children: [
      " \xB7 ",
      formatElapsed(side2.durationMs)
    ] }) : null,
    side2.retries ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "af-muted", children: [
      " \xB7 ",
      side2.retries,
      " retr",
      side2.retries === 1 ? "y" : "ies"
    ] }) : null
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-muted", children: "\u2014" });
  const total = (t) => `${t.done}/${t.tasks} done${t.failed ? ` \xB7 ${t.failed} failed` : ""} \xB7 ${t.durationMs != null ? `${formatElapsed(t.durationMs)}${t.ongoing ? " so far" : ""}` : "time not recorded"} \xB7 ${formatTokens(t.tokens) ? `${formatTokens(t.tokens)} tokens` : "tokens not reported"}`;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { title: "Compare runs", onClose, wide: true, footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "primary", onClick: onClose, children: "Close" }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-compare-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, { tone: "accent", children: "A" }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { title: a.run.objective, children: a.run.objective }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-muted", children: total(ta) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, { tone: "accent", children: "B" }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { title: b.run.objective, children: b.run.objective }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-muted", children: total(tb) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-muted", style: { fontSize: 12 }, children: [
      rows.length,
      " tasks matched by name \xB7 ",
      changed,
      " differ"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-compare-table", role: "table", "aria-label": "Tasks in run A and run B", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { role: "row", className: "head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "columnheader", children: "Task" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "columnheader", children: "A" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "columnheader", children: "B" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "columnheader", children: "Change" })
      ] }),
      rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { role: "row", className: row.change === "same" ? "same" : "", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "cell", title: row.name, children: row.name }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "cell", children: cell(row.a) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "cell", children: cell(row.b) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { role: "cell", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, { tone: CHANGE[row.change].tone, children: CHANGE[row.change].label }) })
      ] }, row.name))
    ] })
  ] });
}

// src/ui/panels/BottomPanel.tsx
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
var ROW_LIMIT = 400;
var ERROR_KINDS = /* @__PURE__ */ new Set(["agent.failed", "task.failed", "task.blocked", "command.failed"]);
function BottomPanel() {
  const { viewStore } = useApp();
  const { events, state } = useFlowView();
  const view = useViewState();
  const errors = (0, import_react.useMemo)(() => events.filter((event) => ERROR_KINDS.has(event.kind)), [events]);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      Tabs,
      {
        value: view.bottomTab,
        onChange: (bottomTab) => viewStore.set({ bottomTab }),
        tabs: [
          { id: "timeline", label: "Timeline" },
          { id: "messages", label: "Messages", badge: state.messages.length || void 0 },
          { id: "errors", label: "Errors", badge: errors.length || void 0 },
          { id: "history", label: "History" }
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(ScrollArea, { className: "af-scroll", children: [
      view.bottomTab === "timeline" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Timeline, { events }) : null,
      view.bottomTab === "messages" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Messages, {}) : null,
      view.bottomTab === "errors" ? errors.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Timeline, { events: errors }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(EmptyState, { icon: "alert", title: "No failures or blockers" }) : null,
      view.bottomTab === "history" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(History, {}) : null
    ] })
  ] });
}
function Timeline({ events }) {
  const { viewStore } = useApp();
  const view = useViewState();
  const filtered = view.filters.runId === "all" ? events : events.filter((e) => e.runId === view.filters.runId || !e.runId);
  const rows = [...filtered].sort((a, b) => b.ts - a.ts || b.seq - a.seq).slice(0, ROW_LIMIT);
  if (!rows.length) return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(EmptyState, { icon: "history", title: "No events yet", children: "Status changes, task updates, handoffs and subagent spawns appear here as Orca reports them." });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { role: "list", children: rows.map((event) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { role: "listitem", className: "af-timeline-row", onClick: () => viewStore.set({ selectedId: event.entityId }), title: `${event.summary}
source: ${event.source}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "af-muted", children: clock(event.ts) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "af-dot", "data-status": statusOf(event.kind) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "kind", children: event.kind }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "sum", children: event.summary })
  ] }, event.id)) });
}
function Messages() {
  const { state } = useFlowView();
  const view = useViewState();
  const messages = state.messages.filter((m) => view.filters.runId === "all" || m.runId === view.filters.runId).slice(-200).reverse();
  if (!messages.length) return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(EmptyState, { icon: "message", title: "No agent messages", children: "Orchestration messages between the lead and workers (handoffs, worker_done, questions) appear here." });
  const name = (id, handle) => id ? state.agents[id]?.title ?? id : handle ?? "unknown";
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: messages.map((m) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-section", style: { fontSize: 12 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", gap: 6, alignItems: "center" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Chip, { tone: m.type === "worker_done" ? "success" : m.type === "escalation" || m.type === "question" ? "warning" : "accent", children: m.type }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: name(m.fromAgentId, m.fromHandle) }),
      " \u2192 ",
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: name(m.toAgentId, m.toHandle) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "af-muted", style: { marginLeft: "auto" }, children: timeAgo(m.createdAt) })
    ] }),
    m.subject ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { marginTop: 4 }, children: m.subject }) : null,
    m.body ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "af-muted", style: { marginTop: 2, whiteSpace: "pre-wrap", maxHeight: 80, overflow: "hidden" }, children: m.body }) : null
  ] }, m.id)) });
}
function History() {
  const { client, toast, viewStore, openDialog } = useApp();
  const flow = useFlowView();
  const [runs, setRuns] = (0, import_react.useState)(null);
  const [picked, setPicked] = (0, import_react.useState)([]);
  const togglePick = (id) => setPicked((list) => list.includes(id) ? list.filter((x) => x !== id) : [...list.slice(-1), id]);
  const compare = async () => {
    if (picked.length !== 2) return;
    const [a, b] = await Promise.all(picked.map(load));
    if (a && b) openDialog((close) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(CompareRunsDialog, { a, b, onClose: close }));
  };
  (0, import_react.useEffect)(() => {
    void client.transport.command({ requestId: newRequestId(), kind: "history.list", params: {} }).then((response) => setRuns(response.ok ? response.result : []));
  }, [client]);
  const load = async (runId) => {
    const response = await client.transport.command({ requestId: newRequestId(), kind: "history.load", params: { runId } });
    if (!response.ok) {
      toast(response.error.message, "failed");
      return null;
    }
    return response.result;
  };
  const exportRun = async (runId) => {
    const record = await load(runId);
    if (!record) return;
    const summary = summarize(record);
    const blob = new Blob([summary], { type: "text/markdown" });
    const name = `agent-flow-${runId}.md`;
    const frame = globalThis.orca;
    if (frame?.files) await frame.files.saveAs({ suggestedName: name, mimeType: "text/markdown", data: summary });
    else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
    }
  };
  if (!runs) return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "af-empty", children: "Loading history\u2026" });
  if (!runs.length) return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(EmptyState, { icon: "history", title: "No saved runs yet", children: "Agent Flow saves each orchestration run as it changes, so finished runs can be replayed later." });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-section af-compare-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "af-muted", children: picked.length === 0 ? "Pick two runs to compare them." : picked.length === 1 ? "Pick one more run." : "2 runs picked." }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { size: "sm", variant: picked.length === 2 ? "primary" : void 0, disabled: picked.length !== 2, onClick: () => void compare(), children: "Compare" }),
      picked.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => setPicked([]), children: "Clear" }) : null
    ] }),
    runs.map((run) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-section", style: { display: "flex", gap: 8, alignItems: "center", fontSize: 12 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: "af-compare-pick", title: "Pick for comparison", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { type: "checkbox", checked: picked.includes(run.id), onChange: () => togglePick(run.id), "aria-label": `Compare: ${run.objective}` }),
        picked.includes(run.id) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: picked.indexOf(run.id) === 0 ? "A" : "B" }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "af-dot", "data-status": run.state === "completed" ? "done" : run.state === "failed" ? "failed" : run.state === "active" ? "running" : "idle" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, title: run.objective, children: run.objective }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "af-muted", children: [
        run.taskCount,
        " tasks \xB7 ",
        run.startedAt ? new Date(run.startedAt).toLocaleDateString() : "\u2014"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { size: "sm", icon: "play", disabled: flow.mode === "replay" && flow.replay?.runId === run.id, onClick: async () => {
        const r = await load(run.id);
        if (r) {
          client.enterReplay(r);
          viewStore.setFilters({ runId: run.id });
        }
      }, children: "Replay" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { size: "sm", icon: "download", onClick: () => void exportRun(run.id), children: "Export" })
    ] }, run.id))
  ] });
}
function statusOf(kind) {
  if (kind.endsWith("failed")) return "failed";
  if (kind.endsWith("blocked")) return "blocked";
  if (kind.endsWith("completed") || kind === "command.executed") return "done";
  if (kind.startsWith("review") || kind.startsWith("test")) return "review";
  if (kind === "message.sent" || kind.endsWith("spawned") || kind.endsWith("started") || kind.endsWith("assigned")) return "running";
  return "ready";
}
function summarize(record) {
  const lines = [`# ${record.run.objective}`, "", `Run \`${record.run.id}\` \xB7 ${record.run.state} \xB7 saved ${new Date(record.savedAt).toLocaleString()}`, "", "## Tasks", ""];
  for (const task of record.tasks) lines.push(`- **${task.displayName ?? task.title}** \u2014 ${task.state}${task.result?.outcome ? ` (${task.result.outcome})` : ""}${task.retryCount ? `, ${task.retryCount} retries` : ""}`);
  lines.push("", "## Agents", "");
  for (const agent of record.agents) lines.push(`- ${agent.role}: ${agent.title ?? agent.id}${agent.agent ? ` \xB7 ${agent.agent}` : ""}${agent.model ? ` \xB7 ${agent.model}` : ""}${agent.effort ? ` (${agent.effort})` : ""} \u2014 ${agent.state}`);
  lines.push("", "## Timeline", "");
  for (const event of [...record.events].sort((a, b) => a.ts - b.ts)) lines.push(`- ${new Date(event.ts).toISOString()} \`${event.kind}\` ${event.summary}`);
  return lines.join("\n") + "\n";
}
export {
  BottomPanel
};
