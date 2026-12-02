// Agents that can take part in a combined run. Ids are Orca agent ids (Antigravity's CLI is `agy`).
export type TeamAgent = { id: string; label: string; binaries: readonly string[] }

export const TEAM_AGENTS: readonly TeamAgent[] = [
  { id: 'claude', label: 'Claude', binaries: ['claude'] },
  { id: 'codex', label: 'Codex', binaries: ['codex'] },
  { id: 'antigravity', label: 'Antigravity (agy)', binaries: ['agy', 'antigravity'] },
  { id: 'gemini', label: 'Gemini', binaries: ['gemini'] },
  { id: 'cursor', label: 'Cursor', binaries: ['cursor-agent'] },
  { id: 'opencode', label: 'OpenCode', binaries: ['opencode'] },
  { id: 'copilot', label: 'Copilot', binaries: ['copilot'] }
]

export const TEAM_AGENT_IDS: readonly string[] = TEAM_AGENTS.map((agent) => agent.id)

/** Agents are looked up on this computer, so runs start only in its own workspaces. */
export const isLocalHost = (hostId: string | null): boolean => hostId === null || hostId === 'local'

/** What the worker found about one agent on this computer. */
export type TeamAgentStatus = { id: string; available: boolean; accounts: number; note: string }
