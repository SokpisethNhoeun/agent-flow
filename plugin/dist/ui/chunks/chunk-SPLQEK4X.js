// src/ui/graph/run-summary.ts
var DONE = /* @__PURE__ */ new Set(["DONE", "MERGED", "APPROVED"]);
var FAILED = /* @__PURE__ */ new Set(["FAILED", "CANCELLED"]);
var RUNNING = /* @__PURE__ */ new Set(["RUNNING", "REVIEW", "TESTING", "RETRYING"]);
function summarizeRun(state, runId, now) {
  const run = state.runs[runId];
  if (!run) return null;
  const tasks = Object.values(state.tasks).filter((t) => t.runId === runId);
  const agents = Object.values(state.agents).filter((a) => a.runId === runId);
  let tokens = null;
  let missing = 0;
  const accounts = /* @__PURE__ */ new Set();
  for (const agent of agents) {
    if (agent.tokens == null) missing++;
    else tokens = (tokens ?? 0) + agent.tokens;
    const label = agent.account?.label;
    if (label) accounts.add(label);
  }
  const end = run.endedAt ?? (run.state === "active" ? now : null);
  return {
    elapsedMs: run.startedAt != null && end != null ? Math.max(0, end - run.startedAt) : null,
    total: tasks.length || run.taskCount,
    done: tasks.filter((t) => DONE.has(t.state)).length,
    failed: tasks.filter((t) => FAILED.has(t.state)).length,
    running: tasks.filter((t) => RUNNING.has(t.state)).length,
    agents: agents.length,
    tokens,
    tokensPartial: tokens != null && missing > 0,
    accounts: [...accounts].sort()
  };
}
function formatElapsed(ms) {
  if (ms == null) return null;
  const minutes = Math.floor(ms / 6e4);
  if (minutes < 1) return `${Math.max(1, Math.round(ms / 1e3))}s`;
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

export {
  summarizeRun,
  formatElapsed
};
