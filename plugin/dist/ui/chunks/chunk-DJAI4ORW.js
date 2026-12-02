// src/ui/state/focus.ts
var EVENT = "agent-flow:focus-node";
function requestFocus(nodeId) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: nodeId }));
}
function onFocusRequest(listener) {
  const handler = (event) => listener(event.detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

export {
  requestFocus,
  onFocusRequest
};
