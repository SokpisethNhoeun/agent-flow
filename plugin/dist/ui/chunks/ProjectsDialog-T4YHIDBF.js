import {
  globToRegExp,
  useProjectList
} from "./chunk-IOKB2KA6.js";
import "./chunk-QZXKV5LH.js";
import "./chunk-QBEC5Q5F.js";
import {
  Button,
  Dialog,
  Field,
  __toESM,
  require_jsx_runtime,
  require_react,
  useApp,
  useFlowView
} from "./chunk-PMFXYHQG.js";

// src/ui/dialogs/ProjectsDialog.tsx
var import_react = __toESM(require_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function ProjectsDialog({ onClose }) {
  const { runCommand } = useApp();
  const { state } = useFlowView();
  const projects = useProjectList();
  const [names, setNames] = (0, import_react.useState)(() => ({ ...state.labels.projectNames ?? {} }));
  const [colors, setColors] = (0, import_react.useState)(() => ({ ...state.labels.projectColors ?? {} }));
  const [rules, setRules] = (0, import_react.useState)(() => Object.entries(state.labels.projectRules ?? {}).map(([pattern, name]) => ({ pattern, name })));
  const home = state.capabilities.homeDir;
  const knownPaths = [...new Set(Object.values(state.agents).map((a) => a.worktreePath).filter((p) => Boolean(p)))];
  const matches = (pattern) => {
    if (!pattern.trim()) return 0;
    try {
      const re = globToRegExp(pattern, home);
      return knownPaths.filter((p) => re.test(p)).length;
    } catch {
      return 0;
    }
  };
  const save = async () => {
    const projectRules = Object.fromEntries(rules.filter((r) => r.pattern.trim() && r.name.trim()).map((r) => [r.pattern.trim(), r.name.trim()]));
    const projectNames = Object.fromEntries(Object.entries(names).filter(([, v]) => v.trim()).map(([k, v]) => [k, v.trim()]));
    const response = await runCommand("labels.update", { projectNames, projectColors: colors, projectRules });
    if (response?.ok) onClose();
  };
  const ruleKeys = rules.filter((r) => r.name.trim()).map((r) => `rule:${r.name.trim()}`);
  const rows = [...projects.filter((p) => !p.key.startsWith("rule:")), ...ruleKeys.map((key) => ({ key, name: key.slice(5), live: 0, total: 0 }))];
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    Dialog,
    {
      title: "Project boxes",
      onClose,
      footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { onClick: onClose, children: "Cancel" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "primary", onClick: () => void save(), children: "Save" })
      ] }),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-note", children: "Agents are grouped by the project Orca reports for their worktree. Removed worktrees are matched by folder. Your path rules below win over that." }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "grid", gap: 8 }, children: rows.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-project-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "color", value: colors[p.key] ?? "#6366f1", onChange: (e) => setColors({ ...colors, [p.key]: e.target.value }), "aria-label": `Color for ${p.name}` }),
          p.key.startsWith("rule:") ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "af-project-row-name", children: [
            p.name,
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-chip", children: "rule" })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "af-input", value: names[p.key] ?? "", placeholder: p.name, maxLength: 60, onChange: (e) => setNames({ ...names, [p.key]: e.target.value }), "aria-label": `Name for ${p.name}` }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-muted", style: { fontSize: 11, whiteSpace: "nowrap" }, children: p.total ? `${p.total} agents` : "" })
        ] }, p.key)) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, { label: "Path rules: a folder or glob (~, *, **) \u2192 box name. Rules are checked top to bottom.", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "grid", gap: 6 }, children: [
          rules.map((rule, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-rule-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "af-input af-mono", placeholder: "~/Code/acme/**", value: rule.pattern, maxLength: 300, onChange: (e) => setRules(rules.map((r, j) => j === i ? { ...r, pattern: e.target.value } : r)), "aria-label": "Path pattern" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-muted", children: "\u2192" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "af-input", placeholder: "Box name", value: rule.name, maxLength: 60, onChange: (e) => setRules(rules.map((r, j) => j === i ? { ...r, name: e.target.value } : r)), "aria-label": "Box name" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-muted", style: { fontSize: 11, minWidth: 62 }, children: rule.pattern.trim() ? `${matches(rule.pattern)} match` : "" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { size: "sm", iconOnly: true, variant: "ghost", icon: "close", "aria-label": "Remove rule", onClick: () => setRules(rules.filter((_, j) => j !== i)) })
          ] }, i)),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { size: "sm", icon: "plus", onClick: () => setRules([...rules, { pattern: "", name: "" }]), children: "Add rule" }) })
        ] }) })
      ]
    }
  );
}
export {
  ProjectsDialog
};
