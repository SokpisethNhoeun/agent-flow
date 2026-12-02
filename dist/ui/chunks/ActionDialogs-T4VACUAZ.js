import {
  AgentLogo
} from "./chunk-LB6CDZZ4.js";
import {
  Select
} from "./chunk-QZXKV5LH.js";
import "./chunk-QBEC5Q5F.js";
import {
  Button,
  Dialog,
  Field,
  MultiSelect,
  __toESM,
  agentKindLabel,
  require_jsx_runtime,
  require_react,
  useApp,
  useFlowView
} from "./chunk-PMFXYHQG.js";

// src/ui/dialogs/ActionDialogs.tsx
var import_react = __toESM(require_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var agentOptions = (agents) => agents.map((a) => ({ value: a, label: agentKindLabel(a), icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentLogo, { agent: a, size: 14 }) }));
var AGENTS = ["claude", "codex", "antigravity", "gemini", "opencode", "cursor"];
var EFFORTS = ["low", "medium", "high", "xhigh", "max"];
function CoordinatorNote({ kind }) {
  const { state } = useFlowView();
  const cap = state.capabilities.commands[kind];
  if (!cap || cap.mode !== "coordinator") return null;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-note warn", children: cap.reason });
}
function Footer({ onClose, onSubmit, label, disabled }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { onClick: onClose, children: "Cancel" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "primary", onClick: onSubmit, disabled, children: label })
  ] });
}
function RetryDialog({ taskId, runId, mode, onClose }) {
  const { runCommand } = useApp();
  const { state } = useFlowView();
  const task = state.tasks[taskId];
  const last = task?.assigneeAgentId ? state.agents[task.assigneeAgentId] : void 0;
  const [agent, setAgent] = (0, import_react.useState)(last?.agent ?? "claude");
  const [model, setModel] = (0, import_react.useState)(last?.model ?? "");
  const [effort, setEffort] = (0, import_react.useState)(last?.effort ?? "");
  const [worktree, setWorktree] = (0, import_react.useState)("new-child");
  const kind = mode === "retry" ? "task.retry" : "task.dispatch";
  const submit = async () => {
    const response = await runCommand(kind, { taskId, runId, agent, ...model ? { model } : {}, ...model && effort ? { effort } : {}, worktree });
    if (response) onClose();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { title: `${mode === "retry" ? "Retry" : "Dispatch"}: ${task?.displayName ?? task?.title ?? taskId}`, onClose, footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, { onClose, onSubmit: submit, label: mode === "retry" ? "Retry" : "Dispatch" }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CoordinatorNote, { kind }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Agent", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { ariaLabel: "Agent", value: agent, onChange: setAgent, options: agentOptions([.../* @__PURE__ */ new Set([agent, ...AGENTS])]) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Model id (optional, e.g. claude-opus-5-5). Orca checks it is available.", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "af-input", value: model, onChange: (e) => setModel(e.target.value.trim()), placeholder: "Agent default" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Effort (needs a model)", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { ariaLabel: "Effort", value: effort, onChange: setEffort, disabled: !model, options: [{ value: "", label: "Default" }, ...EFFORTS.map((e) => ({ value: e, label: e }))] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Worktree", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      Select,
      {
        ariaLabel: "Worktree",
        value: worktree,
        onChange: setWorktree,
        options: [
          { value: "new-child", label: "New child worktree", hint: "Isolated branch for this attempt" },
          { value: "current", label: "Coordinator\u2019s worktree", hint: "Works in the same checkout" }
        ]
      }
    ) })
  ] });
}
function TaskDialog({ runId, deps, onClose }) {
  const { runCommand } = useApp();
  const { state } = useFlowView();
  const [title, setTitle] = (0, import_react.useState)("");
  const [spec, setSpec] = (0, import_react.useState)("");
  const [selectedDeps, setSelectedDeps] = (0, import_react.useState)(deps);
  const runTasks = Object.values(state.tasks).filter((task) => task.runId === runId);
  const submit = async () => {
    const response = await runCommand("task.create", { runId, title, spec, deps: selectedDeps });
    if (response) onClose();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { title: "New task", onClose, footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, { onClose, onSubmit: submit, label: "Create task", disabled: !title.trim() || !spec.trim() }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CoordinatorNote, { kind: "task.create" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Title", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "af-input", value: title, maxLength: 200, onChange: (e) => setTitle(e.target.value) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Spec and acceptance criteria", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: "af-textarea", rows: 8, value: spec, maxLength: 6e4, onChange: (e) => setSpec(e.target.value) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Depends on", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MultiSelect, { ariaLabel: "Depends on", placeholder: "No dependencies", values: selectedDeps, onChange: setSelectedDeps, options: runTasks.map((task) => ({ value: task.id, label: task.displayName ?? task.title })) }) })
  ] });
}
function LaunchDialog({ workspaceId, onClose }) {
  const { runCommand } = useApp();
  const [agent, setAgent] = (0, import_react.useState)("claude");
  const [prompt, setPrompt] = (0, import_react.useState)("");
  const submit = async () => {
    const response = await runCommand("agent.launch", { workspaceId, agent, ...prompt.trim() ? { prompt } : {} });
    if (response?.ok) onClose();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { title: "Launch agent", onClose, footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, { onClose, onSubmit: submit, label: "Launch" }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-note", children: "Orca starts the agent with your usual settings and the account Orca has selected for it." }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Agent", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { ariaLabel: "Agent", value: agent, onChange: setAgent, options: agentOptions(AGENTS) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "First prompt (optional)", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: "af-textarea", rows: 5, value: prompt, onChange: (e) => setPrompt(e.target.value) }) })
  ] });
}
function MessageDialog({ runId, to, onClose }) {
  const { runCommand } = useApp();
  const [subject, setSubject] = (0, import_react.useState)("");
  const [body, setBody] = (0, import_react.useState)("");
  const submit = async () => {
    const response = await runCommand("message.send", { runId, to, subject, body });
    if (response) onClose();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { title: `Message ${to}`, onClose, footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, { onClose, onSubmit: submit, label: "Send", disabled: !subject.trim() || !body.trim() }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CoordinatorNote, { kind: "message.send" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Subject", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "af-input", value: subject, maxLength: 200, onChange: (e) => setSubject(e.target.value) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Message", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: "af-textarea", rows: 6, value: body, onChange: (e) => setBody(e.target.value) }) })
  ] });
}
function GateDialog({ gateId, runId, onClose }) {
  const { runCommand } = useApp();
  const { state } = useFlowView();
  const gate = state.gates[gateId];
  const [resolution, setResolution] = (0, import_react.useState)("");
  const submit = async () => {
    const response = await runCommand("gate.resolve", { gateId, runId, resolution });
    if (response) onClose();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { title: "Resolve decision gate", onClose, footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, { onClose, onSubmit: submit, label: "Resolve", disabled: !resolution.trim() }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CoordinatorNote, { kind: "gate.resolve" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-pre", children: gate?.question ?? gateId }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Resolution", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: "af-textarea", rows: 4, value: resolution, onChange: (e) => setResolution(e.target.value) }) })
  ] });
}
function LabelsDialog({ onClose }) {
  const { runCommand } = useApp();
  const { state } = useFlowView();
  const [teams, setTeams] = (0, import_react.useState)(() => ({ ...state.labels.accountTeams }));
  const [roles, setRoles] = (0, import_react.useState)(() => Object.entries(state.labels.agentRoles).map(([k, v]) => `${k} = ${v}`).join("\n"));
  const accounts = Object.values(state.accounts);
  const submit = async () => {
    const agentRoles = {};
    for (const line of roles.split("\n")) {
      const [key, ...rest] = line.split("=");
      if (key?.trim() && rest.join("=").trim()) agentRoles[key.trim()] = rest.join("=").trim();
    }
    const accountTeams = Object.fromEntries(Object.entries(teams).filter(([, v]) => v.trim()).map(([k, v]) => [k, v.trim()]));
    const response = await runCommand("labels.update", { accountTeams, agentRoles });
    if (response?.ok) onClose();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { title: "Team and role labels", onClose, footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Footer, { onClose, onSubmit: submit, label: "Save" }), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-note", children: "Optional names shown on the graph. Accounts come from Orca\u2019s account list; nothing is required for the graph to work." }),
    accounts.length ? accounts.map((account) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: `${account.provider} \xB7 ${account.email ?? account.id}${account.active ? " (active)" : ""}`, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "af-input", placeholder: "Team name, e.g. Team A", value: teams[account.id] ?? "", maxLength: 60, onChange: (e) => setTeams({ ...teams, [account.id]: e.target.value }) }) }, account.id)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-muted", children: "No managed accounts reported by Orca." }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Role labels: one per line, \u201Cmodel id, agent kind or worker name = label\u201D (e.g. gpt-6.1-sol = Plan reviewer)", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: "af-textarea", rows: 4, value: roles, onChange: (e) => setRoles(e.target.value) }) })
  ] });
}
export {
  GateDialog,
  LabelsDialog,
  LaunchDialog,
  MessageDialog,
  RetryDialog,
  TaskDialog
};
