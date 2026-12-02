import {
  Button,
  Chip,
  EmptyState,
  __toESM,
  newRequestId,
  require_jsx_runtime,
  require_react,
  timeAgo,
  useApp
} from "./chunk-PMFXYHQG.js";

// src/ui/panels/inspector/GitPanel.tsx
var import_react = __toESM(require_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function GitPanel({ path }) {
  const { client } = useApp();
  const [data, setData] = (0, import_react.useState)(null);
  const [error, setError] = (0, import_react.useState)(null);
  const current = (0, import_react.useRef)(path);
  current.current = path;
  const load = (0, import_react.useCallback)(async () => {
    setError(null);
    const response = await client.transport.command({ requestId: newRequestId(), kind: "worktree.inspect", params: { path } });
    if (current.current !== path) return;
    if (response.ok) setData(response.result);
    else setError(response.error.message);
  }, [client, path]);
  (0, import_react.useEffect)(() => {
    setData(null);
    void load();
  }, [load]);
  if (error) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, { icon: "branch", title: "Could not inspect", children: error });
  if (!data) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-empty", children: "Reading git\u2026" });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", { className: "af-kv", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Path" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { className: "af-mono", children: data.path }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Branch" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { className: "af-mono", children: [
          data.branch ?? "\u2014",
          " ",
          data.head ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "af-muted", children: [
            "@ ",
            data.head
          ] }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Upstream" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: data.ahead === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-unavailable", children: "No upstream" }) : `${data.ahead} ahead \xB7 ${data.behind} behind` })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { marginTop: 8 }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { size: "sm", icon: "retry", onClick: () => void load(), children: "Refresh" }) })
    ] }),
    data.conflicts.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { style: { color: "var(--af-failed)" }, children: "Merge conflicts" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-pre", children: data.conflicts.join("\n") })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", { children: [
        "Changed files ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-chip", children: data.changedFiles.length })
      ] }),
      data.changedFiles.length ? data.changedFiles.slice(0, 200).map((file) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", gap: 6, fontSize: 12 }, className: "af-mono", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, { tone: file.status.includes("D") ? "danger" : file.status === "??" || file.status.includes("A") ? "success" : "warning", children: file.status }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, title: file.path, children: file.path })
      ] }, file.path)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-muted", children: "Working tree clean." }),
      data.diffStat ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "af-pre", style: { marginTop: 8 }, children: data.diffStat }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { children: "Recent commits" }),
      data.commits.map((commit) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 12, padding: "2px 0", display: "flex", gap: 6 }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-mono af-muted", children: commit.hash }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, title: commit.subject, children: commit.subject }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-muted", children: timeAgo(commit.at) })
      ] }, commit.hash))
    ] })
  ] });
}
export {
  GitPanel
};
