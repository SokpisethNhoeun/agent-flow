import {
  MAX_PROMPT,
  buildParallelPrompt,
  useLaunchBlocked
} from "./chunk-V4Q2FQH5.js";
import {
  Button,
  Icon,
  Tip,
  ToggleGroup,
  ToggleGroupItem,
  __toESM,
  agentKindLabel,
  newRequestId,
  require_jsx_runtime,
  require_react,
  shortModel,
  useApp
} from "./chunk-PMFXYHQG.js";

// src/ui/chat/ChatComposer.tsx
var import_react7 = __toESM(require_react(), 1);

// src/ui/chat/pending/PendingRequestCard.tsx
var import_react2 = __toESM(require_react(), 1);

// src/ui/chat/pending/QuestionPicker.tsx
var import_react = __toESM(require_react(), 1);
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function QuestionPicker({ questions, disabled, resetKey, onSubmit }) {
  const [picked, setPicked] = (0, import_react.useState)({});
  (0, import_react.useEffect)(() => setPicked({}), [resetKey]);
  const oneTap = questions.length === 1 && !questions[0].multiSelect;
  const keyOf = (q, i) => q.id ?? `q${i}`;
  const labelOf = (id) => questions.flatMap((q) => q.options).find((o) => o.id === id)?.label ?? id;
  const complete = questions.every((q, i) => (picked[keyOf(q, i)] ?? []).length > 0);
  const toggle = (q, i, optionId) => {
    if (oneTap) return onSubmit([optionId], [labelOf(optionId)]);
    const key = keyOf(q, i);
    const current = picked[key] ?? [];
    const next = q.multiSelect ? current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId] : [optionId];
    setPicked({ ...picked, [key]: next });
  };
  const all = Object.values(picked).flat();
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-pending-questions", children: [
    questions.map((q, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", { className: "af-pending-question", disabled, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("legend", { children: [
        q.header ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-chip", children: q.header }) : null,
        " ",
        q.question,
        q.multiSelect ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-muted", children: " (choose any)" }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "af-pending-options", role: q.multiSelect ? "group" : "radiogroup", "aria-label": q.question, children: q.options.map(
        (o) => o.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: "af-pending-option",
            role: q.multiSelect ? "checkbox" : "radio",
            "aria-checked": (picked[keyOf(q, i)] ?? []).includes(o.id),
            onClick: () => toggle(q, i, o.id),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-pending-mark", "aria-hidden": true, children: (picked[keyOf(q, i)] ?? []).includes(o.id) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "check", size: 12 }) : null }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: o.label }),
                o.description ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: o.description }) : null
              ] })
            ]
          },
          o.id
        ) : null
      ) })
    ] }, keyOf(q, i))),
    oneTap ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "af-pending-choices", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { size: "sm", variant: "primary", icon: "send", disabled: disabled || !complete, onClick: () => onSubmit(all, all.map(labelOf)), children: "Send answer" }),
      complete ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-muted", children: "Answer every question to send." })
    ] })
  ] });
}

// src/ui/chat/pending/PendingRequestCard.tsx
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
function PendingRequestCard({ agent, pending, onAnswered }) {
  const { runCommand, toast } = useApp();
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const target = pending.target;
  const targetKey = target ? target.kind === "chat" ? `${target.itemId}@${target.revision}` : target.fingerprint : "";
  (0, import_react2.useEffect)(() => setBusy(false), [targetKey]);
  const send = async (answer, label, risky) => {
    if (!target) return;
    setBusy(true);
    try {
      const where = target.kind === "chat" ? { itemId: target.itemId, revision: String(target.revision), optionIds: answer.optionIds } : { key: answer.key, fingerprint: target.fingerprint };
      const confirm = risky ? { title: "Allow from now on?", message: `\u201C${label}\u201D keeps allowing similar actions for ${agent.title ?? "this agent"} without asking you again.`, label: "Choose it", danger: true } : void 0;
      const response = await runCommand("agent.answer", { agentId: agent.id, ...where }, confirm);
      if (response?.ok) {
        const result = response.result;
        if (!result.answered) toast(result.message, "blocked");
      }
      onAnswered();
    } finally {
      setBusy(false);
    }
  };
  const choose = (choice) => send(target?.kind === "chat" ? { optionIds: [choice.key] } : { key: choice.key }, choice.label, choice.risky);
  const canAnswer = pending.answer.can && Boolean(target);
  const pickQuestions = target?.kind === "chat" && pending.questions.length > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "af-pending", "aria-label": "Needs your answer", role: "region", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: "alert", size: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: pending.title }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "af-pending-tag", children: "Needs your answer" })
    ] }),
    pending.detail ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("pre", { className: "af-pre af-pending-detail", children: pending.detail }) : null,
    pickQuestions ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(QuestionPicker, { questions: pending.questions, disabled: !canAnswer || busy, resetKey: targetKey, onSubmit: (optionIds, labels) => void send({ optionIds }, labels.join(", "), false) }) : pending.questions.map((q, i) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-pending-question", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
        q.header ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "af-chip", children: q.header }) : null,
        " ",
        q.question
      ] }),
      pending.choices.length ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { children: q.options.map((o) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: o.label }),
        o.description ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
          " \u2014 ",
          o.description
        ] }) : null
      ] }, o.label)) })
    ] }, i)),
    pending.choices.length ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "af-pending-choices", role: "group", "aria-label": "Choices", children: pending.choices.map((choice, i) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Button, { size: "sm", variant: i === 0 ? "primary" : choice.risky ? "ghost" : "default", disabled: !canAnswer || busy, title: target?.kind === "terminal" ? `Presses ${choice.key} in the agent\u2019s terminal` : void 0, onClick: () => void choose(choice), children: [
      target?.kind === "terminal" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "af-pending-key", children: choice.key }) : null,
      choice.label
    ] }, choice.key)) }) : null,
    pending.answer.can ? null : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "af-pending-note", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: pending.answer.why }),
      agent.terminalId ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { size: "sm", icon: "terminal", onClick: () => void runCommand("terminal.focus", { terminalId: agent.terminalId }), children: "Open terminal" }) : null
    ] })
  ] });
}

// src/ui/chat/pending/use-pending-request.ts
var import_react3 = __toESM(require_react(), 1);
var POLL_MS = 3e3;
function usePendingRequest(agent) {
  const { client } = useApp();
  const [pending, setPending] = (0, import_react3.useState)(null);
  const waiting = agent.live && (agent.state === "blocked" || agent.state === "waiting");
  const current = (0, import_react3.useRef)(agent.id);
  current.current = agent.id;
  const load = (0, import_react3.useCallback)(async () => {
    const forAgent = agent.id;
    const response = await client.transport.command({ requestId: newRequestId(), kind: "agent.pending", params: { agentId: forAgent } }).catch(() => null);
    if (current.current !== forAgent) return;
    setPending(response?.ok ? response.result.pending ?? null : null);
  }, [client, agent.id]);
  (0, import_react3.useEffect)(() => {
    setPending(null);
    if (!waiting) return;
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [waiting, load, agent.version]);
  return { pending: waiting ? pending : null, reload: () => void load() };
}

// src/ui/chat/PromptActions.tsx
var import_react5 = __toESM(require_react(), 1);

// src/ui/lazy.tsx
var import_react4 = __toESM(require_react(), 1);
var import_jsx_runtime3 = __toESM(require_jsx_runtime(), 1);
function lazyNamed(load, name) {
  const Inner = (0, import_react4.lazy)(async () => ({ default: (await load())[name] }));
  function Lazy(props) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_react4.Suspense, { fallback: null, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Inner, { ...props }) });
  }
  Lazy.displayName = `Lazy(${name})`;
  return Lazy;
}
var dialogs = () => import("./ActionDialogs-T4VACUAZ.js");
var RetryDialog = lazyNamed(dialogs, "RetryDialog");
var TaskDialog = lazyNamed(dialogs, "TaskDialog");
var LaunchDialog = lazyNamed(dialogs, "LaunchDialog");
var MessageDialog = lazyNamed(dialogs, "MessageDialog");
var GateDialog = lazyNamed(dialogs, "GateDialog");
var LabelsDialog = lazyNamed(dialogs, "LabelsDialog");
var ProjectsDialog = lazyNamed(() => import("./ProjectsDialog-T4YHIDBF.js"), "ProjectsDialog");
var LaunchRunDialog = lazyNamed(() => import("./LaunchRunDialog-3JB6XL6W.js"), "LaunchRunDialog");
var GitPanel = lazyNamed(() => import("./GitPanel-UTPWKG5Y.js"), "GitPanel");
var BottomPanel = lazyNamed(() => import("./BottomPanel-CNFGPRVV.js"), "BottomPanel");

// src/ui/chat/PromptActions.tsx
var import_jsx_runtime4 = __toESM(require_jsx_runtime(), 1);
function usePromptAction(agent) {
  const [on, setOn] = (0, import_react5.useState)(false);
  const reset = (0, import_react5.useCallback)(() => setOn(false), []);
  const parallelBlocked = agent.agent === "claude" ? null : `${agentKindLabel(agent.agent)} is not known to have subagents. Use an agent team instead.`;
  return { parallel: on && !parallelBlocked, parallelBlocked, setParallel: setOn, reset };
}
function PromptActions({ agent, action, text, hasImages, onTeamLaunched }) {
  const { openDialog } = useApp();
  const launchBlocked = useLaunchBlocked();
  const teamBlocked = launchBlocked ?? (hasImages ? "An agent team cannot take attached images yet. Remove them first." : null);
  const openTeam = () => openDialog((close) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(LaunchRunDialog, { prompt: text, workspaceId: agent.workspaceId, onClose: close, onLaunched: onTeamLaunched }));
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "af-prompt-chips", role: "group", "aria-label": "Improve this prompt", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ToggleGroup, { className: "af-prompt-toggle", type: "multiple", value: action.parallel ? ["parallel"] : [], onValueChange: (values) => action.setParallel(values.includes("parallel")), children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Tip, { side: "top", content: `Parallel subagents: ${action.parallelBlocked ?? "adds instructions to split the work and run its parts as subagents at the same time"}`, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(ToggleGroupItem, { value: "parallel", className: "af-prompt-chip", "aria-label": "Parallel subagents", "aria-disabled": Boolean(action.parallelBlocked), onClick: (e) => action.parallelBlocked && e.preventDefault(), children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "parallel", size: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: "Parallel subagents" })
    ] }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Tip, { side: "top", content: `Agent team: ${teamBlocked ?? "start a new run, choose agents and which one leads"}`, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "af-prompt-chip", "aria-label": "Agent team\u2026", "aria-disabled": Boolean(teamBlocked), onClick: () => !teamBlocked && openTeam(), children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "users", size: 13 }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: "Agent team\u2026" })
    ] }) })
  ] });
}
function PromptPreview({ preview }) {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("details", { className: "af-prompt-preview", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("summary", { children: "See the prompt that will be sent" }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("pre", { className: "af-pre", children: preview })
  ] });
}

// src/ui/chat/use-image-attachments.ts
var import_react6 = __toESM(require_react(), 1);
var IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
var MAX_IMAGE_BYTES = 10 * 1024 * 1024;
var MAX_IMAGES = 5;
var CHUNK = 48e3;
function readBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the image."));
    reader.readAsDataURL(file);
  });
}
function useImageAttachments() {
  const { client } = useApp();
  const [items, setItems] = (0, import_react6.useState)([]);
  const urls = (0, import_react6.useRef)(/* @__PURE__ */ new Set());
  const patch = (key, change) => setItems((list) => list.map((item) => item.key === key ? { ...item, ...change } : item));
  const upload = (0, import_react6.useCallback)(
    async (key, file) => {
      try {
        const data = await readBase64(file);
        const uploadId = crypto.randomUUID();
        for (let offset = 0; ; offset += CHUNK) {
          const chunk = data.slice(offset, offset + CHUNK);
          const done = offset + CHUNK >= data.length;
          const response = await client.transport.command({ requestId: newRequestId(), kind: "agent.attach", params: { uploadId, mediaType: file.type, chunk, offset: String(offset), done } });
          if (!response.ok) throw new Error(response.error.message);
          if (done) {
            patch(key, { state: "ready", attachmentId: response.result.attachmentId });
            return;
          }
        }
      } catch (error) {
        patch(key, { state: "error", error: error.message });
      }
    },
    [client]
  );
  const add = (0, import_react6.useCallback)(
    (files) => {
      const problems = [];
      const accepted = [];
      let room = MAX_IMAGES - items.length;
      for (const file of files) {
        if (!IMAGE_TYPES.includes(file.type)) problems.push(`${file.name || "That file"} is not a PNG, JPEG, WebP or GIF image.`);
        else if (file.size > MAX_IMAGE_BYTES) problems.push(`${file.name || "That image"} is larger than 10 MB.`);
        else if (room <= 0) problems.push(`At most ${MAX_IMAGES} images per message.`);
        else {
          room--;
          const url = URL.createObjectURL(file);
          urls.current.add(url);
          const item = { key: crypto.randomUUID(), name: file.name || "Pasted image", url, state: "uploading" };
          accepted.push(item);
          void upload(item.key, file);
        }
      }
      if (accepted.length) setItems((list) => [...list, ...accepted]);
      return problems.length ? [...new Set(problems)].join(" ") : null;
    },
    [items.length, upload]
  );
  const remove = (0, import_react6.useCallback)((key) => {
    setItems((list) => {
      const item = list.find((i) => i.key === key);
      if (item) {
        URL.revokeObjectURL(item.url);
        urls.current.delete(item.url);
      }
      return list.filter((i) => i.key !== key);
    });
  }, []);
  const clear = (0, import_react6.useCallback)(() => {
    setItems((list) => {
      for (const item of list) {
        URL.revokeObjectURL(item.url);
        urls.current.delete(item.url);
      }
      return [];
    });
  }, []);
  (0, import_react6.useEffect)(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  return {
    items,
    add,
    remove,
    clear,
    readyIds: items.filter((i) => i.state === "ready").map((i) => i.attachmentId),
    uploading: items.some((i) => i.state === "uploading"),
    failed: items.some((i) => i.state === "error")
  };
}

// src/ui/chat/ChatComposer.tsx
var import_jsx_runtime5 = __toESM(require_jsx_runtime(), 1);
function routeLabel(agent) {
  if (agent.terminalId) return "Terminal";
  if (agent.paneKey?.startsWith("structured-agent-session-")) return "Chat session";
  if (agent.dispatchId) return "Orchestration";
  return "No route";
}
var imagesOf = (list) => [...list ?? []].filter((file) => file.type.startsWith("image/"));
function ChatComposer({ agent, send, note }) {
  const [text, setText] = (0, import_react7.useState)("");
  const [state, setState] = (0, import_react7.useState)({ sending: false, error: null });
  const [dragging, setDragging] = (0, import_react7.useState)(false);
  const images = useImageAttachments();
  const fileInput = (0, import_react7.useRef)(null);
  const action = usePromptAction(agent);
  const request = usePendingRequest(agent);
  const outgoing = action.parallel && text.trim() ? buildParallelPrompt(text) : text.trim();
  const name = agent.title ?? "this agent";
  const resetAction = action.reset;
  (0, import_react7.useEffect)(() => resetAction(), [agent.id, resetAction]);
  const canSend = Boolean(send) && !state.sending && !images.uploading && !images.failed && Boolean(text.trim() || images.readyIds.length);
  const addImages = (files) => {
    const problem = images.add(files);
    setState((s) => ({ ...s, error: problem }));
  };
  const submit = async () => {
    if (!send || !canSend) return;
    if (outgoing.length > MAX_PROMPT) return setState({ sending: false, error: `Too long by ${outgoing.length - MAX_PROMPT} characters once the parallel instructions are added.` });
    setState({ sending: true, error: null });
    try {
      const ok = await send(outgoing, images.readyIds);
      if (ok) {
        setText("");
        images.clear();
        action.reset();
      }
      setState({ sending: false, error: ok ? null : "Not sent. The reason is in the notification; your message is kept." });
    } catch (error) {
      setState({ sending: false, error: error.message });
    }
  };
  const onDrop = (event) => {
    setDragging(false);
    const files = imagesOf(event.dataTransfer?.files);
    if (!send || !files.length) return;
    event.preventDefault();
    addImages(files);
  };
  const model = shortModel(agent.model);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "af-chat-composer", children: [
    request.pending ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PendingRequestCard, { agent, pending: request.pending, onAnswered: request.reload }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
      "div",
      {
        className: `af-chat-composer-card ${send ? "" : "disabled"} ${state.sending ? "sending" : ""} ${dragging ? "dragging" : ""}`,
        onDragOver: (e) => {
          if (!send || ![...e.dataTransfer?.types ?? []].includes("Files")) return;
          e.preventDefault();
          setDragging(true);
        },
        onDragLeave: () => setDragging(false),
        onDrop,
        children: [
          images.items.length ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "af-chat-attachments", "aria-label": "Attached images", children: images.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: `af-chat-attachment ${item.state}`, title: item.state === "error" ? `Not attached: ${item.error}` : item.name, children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("img", { src: item.url, alt: item.name }),
            item.state === "uploading" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "af-chat-attachment-busy", "aria-label": "Uploading", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "af-chat-spinner dark" }) }) : null,
            item.state === "error" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "af-chat-attachment-busy", "aria-hidden": true, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "alert", size: 16 }) }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "af-chat-attachment-remove", "aria-label": `Remove ${item.name}`, onClick: () => images.remove(item.key), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "close", size: 11 }) })
          ] }, item.key)) }) : null,
          send ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "textarea",
            {
              className: "af-chat-input",
              rows: 2,
              maxLength: 2e4,
              value: text,
              placeholder: `Message ${name}`,
              onChange: (e) => setText(e.target.value),
              onPaste: (e) => {
                const files = imagesOf(e.clipboardData?.files);
                if (!files.length) return;
                e.preventDefault();
                addImages(files);
              },
              onKeyDown: (e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void submit();
                }
              },
              "aria-label": `Message ${name}`
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "af-chat-input af-chat-cannot", role: "note", children: note }),
          send && action.parallel && text.trim() ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PromptPreview, { preview: outgoing }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "af-chat-toolbar", children: [
            send ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Tip, { content: "Attach images (or paste / drop them): PNG, JPEG, WebP, GIF, up to 10 MB, 5 per message", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "af-chat-icon-btn big", "aria-label": "Attach images", onClick: () => fileInput.current?.click(), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "paperclip", size: 16 }) }) }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "input",
                {
                  ref: fileInput,
                  type: "file",
                  accept: IMAGE_TYPES.join(","),
                  multiple: true,
                  hidden: true,
                  onChange: (e) => {
                    addImages(imagesOf(e.currentTarget.files));
                    e.currentTarget.value = "";
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PromptActions, { agent, action, text, hasImages: images.items.length > 0, onTeamLaunched: () => setText("") })
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Tip, { content: note, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "af-chat-pill", tabIndex: 0, "aria-label": `Delivery: ${routeLabel(agent)}. ${note}`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: agent.terminalId ? "terminal" : "message", size: 13 }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "af-chat-route", children: routeLabel(agent) })
            ] }) }),
            model ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Tip, { content: "The agent's model and effort, as its session reports them. Orca has no API to change them from here.", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "af-chat-pill model", tabIndex: 0, children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("b", { children: model }),
              agent.effort ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: agent.effort }) : null
            ] }) }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "af-chat-toolbar-end", children: send ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Tip, { content: images.uploading ? "Waiting for images to upload\u2026" : "Enter to send \xB7 Shift+Enter for a new line", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "af-chat-send", onClick: () => void submit(), disabled: !canSend, "aria-label": "Send message", children: state.sending ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "af-chat-spinner", "aria-hidden": "true" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "arrowUp", size: 16 }) }) }) : null })
          ] })
        ]
      }
    ),
    state.error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "af-chat-composer-error", role: "alert", children: state.error }) : null,
    images.items.filter((item) => item.state === "error").map((item) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "af-chat-composer-error", role: "alert", children: [
      item.name,
      " could not be attached: ",
      item.error,
      " Remove it to send the rest."
    ] }, item.key))
  ] });
}

export {
  RetryDialog,
  TaskDialog,
  LaunchDialog,
  MessageDialog,
  GateDialog,
  LabelsDialog,
  ProjectsDialog,
  LaunchRunDialog,
  GitPanel,
  BottomPanel,
  ChatComposer
};
