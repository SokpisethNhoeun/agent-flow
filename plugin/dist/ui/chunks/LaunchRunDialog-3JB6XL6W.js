import {
  requestFocus
} from "./chunk-DJAI4ORW.js";
import {
  AgentLogo
} from "./chunk-LB6CDZZ4.js";
import {
  Select
} from "./chunk-QZXKV5LH.js";
import {
  MAX_PROMPT,
  buildTeamPrompt,
  teamWorkers,
  useLaunchBlocked
} from "./chunk-V4Q2FQH5.js";
import "./chunk-QBEC5Q5F.js";
import {
  Button,
  Dialog,
  Field,
  TEAM_AGENTS,
  ToggleGroup,
  ToggleGroupItem,
  __toESM,
  isLocalHost,
  newRequestId,
  require_jsx_runtime,
  require_react,
  useApp,
  useFlowView
} from "./chunk-PMFXYHQG.js";

// src/ui/dialogs/launch-run/LaunchRunDialog.tsx
var import_react = __toESM(require_react(), 1);

// src/ui/dialogs/launch-run/AgentPicker.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function AgentPicker({ statuses, values, onChange }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToggleGroup, { type: "multiple", className: "af-agent-picker", "aria-label": "Agents in this run", value: values, onValueChange: onChange, children: TEAM_AGENTS.map(({ id, label }) => {
    const status = statuses.find((s) => s.id === id);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ToggleGroupItem, { value: id, className: "af-agent-option", disabled: !status?.available, "aria-label": `${label}: ${status?.note ?? "unknown"}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentLogo, { agent: id, size: 18 }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: label }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: status?.note })
      ] })
    ] }, id);
  }) });
}

// src/ui/dialogs/launch-run/last-team.ts
var KEY = "agent-flow:last-team";
function loadTeam() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw || typeof raw.primary !== "string" || !Array.isArray(raw.agents)) return null;
    return { primary: raw.primary, agents: raw.agents.filter((id) => typeof id === "string") };
  } catch {
    return null;
  }
}
function saveTeam(team) {
  try {
    localStorage.setItem(KEY, JSON.stringify(team));
  } catch {
  }
}
function initialTeam(available, saved) {
  const agents = (saved?.agents ?? []).filter((id) => available.includes(id));
  if (agents.length) return { agents, primary: agents.includes(saved.primary) ? saved.primary : agents[0] };
  const first = available.includes("claude") ? "claude" : available[0];
  return first ? { agents: [first], primary: first } : { agents: [], primary: "" };
}

// src/ui/dialogs/launch-run/select-when-launched.ts
var GIVE_UP_MS = 6e4;
function selectWhenLaunched(client, viewStore, terminalId) {
  if (!terminalId) return;
  const before = viewStore.get().selectedId;
  let done = false;
  let unsubscribe = () => {
  };
  const stop = () => {
    done = true;
    clearTimeout(timer);
    unsubscribe();
  };
  const timer = setTimeout(stop, GIVE_UP_MS);
  const look = () => {
    if (done) return;
    if (viewStore.get().selectedId !== before) return stop();
    const agent = Object.values(client.getView().state.agents).find((a) => a.terminalId === terminalId);
    if (!agent) return;
    stop();
    viewStore.set({ selectedId: agent.id });
    requestFocus(agent.id);
  };
  unsubscribe = client.subscribe(look);
  look();
  if (done) unsubscribe();
}

// src/ui/dialogs/launch-run/LaunchRunDialog.tsx
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
var labelOf = (id) => TEAM_AGENTS.find((agent) => agent.id === id)?.label ?? id;
function LaunchRunDialog({ prompt: initialPrompt = "", workspaceId: initialWorkspace, onClose, onLaunched }) {
  const { client, viewStore, runCommand } = useApp();
  const { state } = useFlowView();
  const blocked = useLaunchBlocked();
  const [statuses, setStatuses] = (0, import_react.useState)(null);
  const [loadError, setLoadError] = (0, import_react.useState)(null);
  const [team, setTeam] = (0, import_react.useState)({ agents: [], primary: "" });
  const [prompt, setPrompt] = (0, import_react.useState)(initialPrompt);
  const [chosenWorkspace, setWorkspace] = (0, import_react.useState)(initialWorkspace ?? "");
  const [busy, setBusy] = (0, import_react.useState)(false);
  (0, import_react.useEffect)(() => {
    let alive = true;
    void client.transport.command({ requestId: newRequestId(), kind: "team.agents", params: {} }).then(
      (response) => {
        if (!alive) return;
        if (!response.ok) return setLoadError(response.error.message);
        const agents = response.result.agents;
        setStatuses(agents);
        setTeam(initialTeam(agents.filter((a) => a.available).map((a) => a.id), loadTeam()));
      },
      (error) => alive && setLoadError(error.message)
    );
    return () => {
      alive = false;
    };
  }, [client]);
  const worktrees = Object.values(state.worktrees).filter((w) => isLocalHost(w.hostId)).sort((a, b) => (b.lastActivityAt ?? 0) - (a.lastActivityAt ?? 0));
  const workspaceId = worktrees.some((w) => w.id === chosenWorkspace) ? chosenWorkspace : "";
  const workers = team.agents.filter((id) => id !== team.primary);
  const plan = { prompt, primary: team.primary, workers };
  const built = buildTeamPrompt(plan);
  const tooLong = built.length - MAX_PROMPT;
  const ready = !blocked && !busy && Boolean(prompt.trim() && workspaceId && team.primary) && tooLong <= 0;
  const pick = (agents) => setTeam({ agents, primary: agents.includes(team.primary) ? team.primary : agents[0] ?? "" });
  const launch = async () => {
    setBusy(true);
    try {
      const response = await runCommand("team.launch", { workspaceId, ...plan }, {
        title: "Start this agent team?",
        message: `${labelOf(team.primary)} starts in \u201C${state.worktrees[workspaceId].name}\u201D as the lead and may start up to 6 workers (${teamWorkers(plan).map(labelOf).join(", ")}) in their own worktrees. This uses your accounts\u2019 quota.`,
        label: "Start run",
        danger: false
      });
      if (!response?.ok) return;
      saveTeam(team);
      selectWhenLaunched(client, viewStore, response.result.terminalId);
      onLaunched?.();
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    Dialog,
    {
      wide: true,
      title: "Start a run with an agent team",
      onClose,
      footer: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { onClick: onClose, children: "Cancel" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "primary", icon: "play", disabled: !ready, onClick: () => void launch(), children: "Start run" })
      ] }),
      children: [
        blocked ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "af-note warn", children: blocked }) : null,
        loadError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-note warn", role: "alert", children: [
          "Could not check which agents are available: ",
          loadError
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "What should the team do?", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { className: "af-textarea", "aria-label": "What should the team do?", rows: 5, maxLength: MAX_PROMPT, value: prompt, onChange: (e) => setPrompt(e.target.value) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Agents" }),
          statuses ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AgentPicker, { statuses, values: team.agents, onChange: pick }) : loadError ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "af-muted", children: "Checking which agents are available\u2026" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Primary agent (leads, splits the work and merges)", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Select, { ariaLabel: "Primary agent", value: team.primary, disabled: !team.agents.length, onChange: (primary) => setTeam({ ...team, primary }), options: team.agents.map((id) => ({ value: id, label: labelOf(id), icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AgentLogo, { agent: id, size: 14 }) })) }) }),
        team.primary && !workers.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-note", children: [
          "Only ",
          labelOf(team.primary),
          " is chosen, so its workers are more ",
          labelOf(team.primary),
          " agents."
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Field, { label: "Workspace the lead starts in", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Select, { ariaLabel: "Workspace", value: workspaceId, onChange: setWorkspace, placeholder: worktrees.length ? "Choose a workspace\u2026" : "No workspaces reported by Orca", options: worktrees.map((w) => ({ value: w.id, label: w.name, hint: [w.project, w.branch].filter(Boolean).join(" \xB7 ") || w.path })) }) }),
        state.worktrees[workspaceId]?.kind === "folder" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "af-note warn", children: "This is a plain folder, not a Git project, so workers cannot get their own worktrees. Expect a read-only or lead-only run; choose a Git workspace for code changes." }) : null,
        tooLong > 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-note warn", role: "alert", children: [
          "Too long by ",
          tooLong,
          " characters once the team instructions are added."
        ] }) : null,
        team.primary && prompt.trim() ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "af-prompt-preview", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("summary", { children: [
            "See the prompt ",
            labelOf(team.primary),
            " will get"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("pre", { className: "af-pre", children: built })
        ] }) : null
      ]
    }
  );
}
export {
  LaunchRunDialog
};
