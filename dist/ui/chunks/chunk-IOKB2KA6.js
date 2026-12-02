import {
  Select
} from "./chunk-QZXKV5LH.js";
import {
  Segmented,
  __toESM,
  require_jsx_runtime,
  require_react,
  useApp,
  useFlowView,
  useViewState
} from "./chunk-PMFXYHQG.js";

// src/ui/graph/projects.ts
var OTHER_PROJECT = "project:other";
function globToRegExp(pattern, home) {
  let p = pattern.trim();
  if (p.startsWith("~") && home) p = home.replace(/\/$/, "") + p.slice(1);
  const escaped = p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\0").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]").replace(/\u0000/g, ".*");
  return new RegExp(`^${escaped}(/.*)?$`);
}
function parent(path) {
  const i = path.replace(/\/+$/, "").lastIndexOf("/");
  return i > 0 ? path.slice(0, i) : path;
}
var ProjectResolver = class {
  constructor(state) {
    this.state = state;
    const home = state.capabilities.homeDir;
    this.rules = Object.entries(state.labels.projectRules ?? {}).filter(([pattern, name]) => pattern.trim() && name.trim()).map(([pattern, name]) => ({ re: globToRegExp(pattern, home), name: name.trim() }));
    const projects = Object.values(state.projects ?? {});
    const byName = new Map(projects.map((p) => [p.name, p.id]));
    for (const w of Object.values(state.worktrees)) {
      const id = (w.projectId && state.projects?.[w.projectId] ? w.projectId : null) ?? (w.project ? byName.get(w.project) ?? null : null);
      if (!id) continue;
      this.worktreeProject.set(w.path, id);
      if (w.path !== state.projects?.[id]?.path) {
        this.worktreeParents.set(parent(w.path), id);
        const name = state.projects?.[id]?.name;
        if (name && parent(w.path).endsWith("/" + name)) this.workspaceRoots.add(parent(parent(w.path)));
      }
    }
    const homeRoot = (home ?? "").replace(/\/+$/, "");
    for (const p of projects) this.projectByName.set(p.name, p.id);
    this.roots = projects.map((p) => {
      const path = p.path.replace(/\/+$/, "");
      return { path, id: p.id, catchAll: path === "" || path === homeRoot };
    }).sort((a, b) => b.path.length - a.path.length);
  }
  rules;
  worktreeProject = /* @__PURE__ */ new Map();
  roots;
  worktreeParents = /* @__PURE__ */ new Map();
  cache = /* @__PURE__ */ new Map();
  /** Folders that hold Orca's worktrees as `<root>/<project name>/<worktree>`. */
  workspaceRoots = /* @__PURE__ */ new Set();
  projectByName = /* @__PURE__ */ new Map();
  /** `repoRoot` (from the worktree's .git pointer) gives an exact match when known. */
  resolve(path, repoRoot, projectId) {
    const key = `${path ?? ""}\0${repoRoot ?? ""}\0${projectId ?? ""}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    const info = this.compute(path ?? null, repoRoot ?? null, projectId ?? null);
    this.cache.set(key, info);
    return info;
  }
  /** `<workspaces root>/<project name>/<worktree>` still names the project after the worktree is removed. */
  byWorkspacesConvention(path) {
    for (const root of this.workspaceRoots) {
      if (!path.startsWith(root + "/")) continue;
      const name = path.slice(root.length + 1).split("/")[0];
      const id = this.projectByName.get(name);
      if (id) return id;
    }
    return void 0;
  }
  compute(path, repoRoot, projectId) {
    const labels = this.state.labels;
    const decorate = (info) => ({ ...info, name: labels.projectNames?.[info.key] || info.name, color: safeColor(labels.projectColors?.[info.key]) });
    if (!path && projectId && this.state.projects?.[projectId]) {
      const p = this.state.projects[projectId];
      return decorate({ key: `project:${projectId}`, name: p.name, path: p.path, color: null, source: "orca" });
    }
    if (path) {
      for (const rule of this.rules) if (rule.re.test(path)) return decorate({ key: `rule:${rule.name}`, name: rule.name, path: null, color: null, source: "rule" });
      const id = (projectId && this.state.projects?.[projectId] ? projectId : void 0) ?? this.worktreeProject.get(path) ?? (repoRoot ? this.roots.find((r) => r.path === repoRoot.replace(/\/+$/, ""))?.id : void 0) ?? this.roots.find((r) => path === r.path || !r.catchAll && path.startsWith(r.path + "/"))?.id ?? this.worktreeParents.get(parent(path)) ?? this.byWorkspacesConvention(path);
      if (id) {
        const p = this.state.projects[id];
        return decorate({ key: `project:${id}`, name: p?.name ?? id, path: p?.path ?? null, color: null, source: this.worktreeProject.has(path) ? "orca" : "path" });
      }
    }
    return decorate({ key: OTHER_PROJECT, name: "Other", path: null, color: null, source: "other" });
  }
};
function safeColor(value) {
  return value && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : null;
}

// src/ui/panels/ProjectPicker.tsx
var import_react = __toESM(require_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function useProjectList() {
  const { state } = useFlowView();
  return (0, import_react.useMemo)(() => {
    const resolver = new ProjectResolver(state);
    const map = /* @__PURE__ */ new Map();
    for (const agent of Object.values(state.agents)) {
      if (agent.role === "lead") continue;
      const place = agent.worktreePath || agent.projectId ? agent : agent.parentId ? state.agents[agent.parentId] : void 0;
      const info = resolver.resolve(place?.worktreePath, place?.repoRoot, place?.projectId);
      const row = map.get(info.key) ?? { key: info.key, name: info.name, live: 0, total: 0 };
      row.total++;
      if (agent.live) row.live++;
      map.set(info.key, row);
    }
    for (const project of Object.values(state.projects ?? {})) {
      const info = resolver.resolve(project.path);
      if (!map.has(info.key)) map.set(info.key, { key: info.key, name: info.name, live: 0, total: 0 });
    }
    return [...map.values()].sort((a, b) => Number(a.key === OTHER_PROJECT) - Number(b.key === OTHER_PROJECT) || b.live - a.live || a.name.localeCompare(b.name));
  }, [state]);
}
function ProjectSelect() {
  const { viewStore } = useApp();
  const view = useViewState();
  const projects = useProjectList();
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    Select,
    {
      ariaLabel: "Project",
      value: view.filters.projectKey,
      onChange: (projectKey) => viewStore.setFilters({ projectKey }),
      style: { maxWidth: 180 },
      options: [
        { value: "all", label: "All projects" },
        ...projects.map((p) => ({ value: p.key, label: p.name, hint: p.total ? p.live ? `${p.live} live of ${p.total}` : `${p.total} agent${p.total === 1 ? "" : "s"}` : "No agents yet", dot: p.live ? "live" : "muted" }))
      ]
    }
  );
}
function GroupingToggle() {
  const { viewStore } = useApp();
  const view = useViewState();
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    Segmented,
    {
      ariaLabel: "Grouping",
      value: view.groupByProject ? "boxes" : "flat",
      onChange: (v) => viewStore.set({ groupByProject: v === "boxes" }),
      options: [
        { value: "boxes", label: "Boxes", title: "One box per project" },
        { value: "flat", label: "Flat", title: "One graph without project boxes" }
      ]
    }
  );
}

export {
  OTHER_PROJECT,
  globToRegExp,
  ProjectResolver,
  useProjectList,
  ProjectSelect,
  GroupingToggle
};
