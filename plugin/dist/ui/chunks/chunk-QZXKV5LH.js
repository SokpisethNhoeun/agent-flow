import {
  Select,
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectTrigger,
  SelectValue,
  SelectViewport
} from "./chunk-QBEC5Q5F.js";
import {
  Icon,
  __toESM,
  require_jsx_runtime
} from "./chunk-PMFXYHQG.js";

// src/ui/components/ui/Select.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
var EMPTY = "__af_empty__";
var encode = (value) => value === "" ? EMPTY : value;
var decode = (value) => value === EMPTY ? "" : value;
function Select2({ value, onChange, options, ariaLabel, disabled, style, placeholder }) {
  const current = options.find((o) => o.value === value);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Select, { value: encode(value), onValueChange: (v) => onChange(decode(v)), disabled, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectTrigger, { className: "af-ui-select", "aria-label": ariaLabel, style, title: current?.label, children: [
      current?.dot ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `af-ui-dot ${current.dot}` }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-ui-select-value", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectValue, { placeholder: placeholder ?? "Choose\u2026", children: current?.label }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectIcon, { className: "af-ui-select-chevron", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "down", size: 14 }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectPortal, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectContent, { className: "af-ui-popover af-ui-select-content", position: "popper", sideOffset: 4, collisionPadding: 8, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectScrollUpButton, { className: "af-ui-scroll", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "down", size: 12, style: { transform: "rotate(180deg)" } }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectViewport, { className: "af-ui-select-viewport", children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SelectItem, { value: encode(option.value), className: "af-ui-item", textValue: option.label, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-ui-item-lead", children: option.dot ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `af-ui-dot ${option.dot}` }) : option.icon ?? null }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "af-ui-item-text", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItemText, { children: option.label }),
          option.hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "af-ui-item-hint", children: option.hint }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectItemIndicator, { className: "af-ui-item-check", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "task", size: 13 }) })
      ] }, option.value)) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SelectScrollDownButton, { className: "af-ui-scroll", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "down", size: 12 }) })
    ] }) })
  ] });
}

export {
  Select2 as Select
};
