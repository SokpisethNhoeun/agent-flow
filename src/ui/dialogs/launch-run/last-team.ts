// Remembers the last team picked in this browser. A convenience only: storage may be blocked.
const KEY = 'agent-flow:last-team'

export type Team = { agents: string[]; primary: string }

export function loadTeam(): Team | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Team> | null
    if (!raw || typeof raw.primary !== 'string' || !Array.isArray(raw.agents)) return null
    return { primary: raw.primary, agents: raw.agents.filter((id): id is string => typeof id === 'string') }
  } catch {
    return null
  }
}

export function saveTeam(team: Team): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(team))
  } catch {
    // storage blocked: the next dialog starts from the default
  }
}

/** The team to start with: the last one if still possible, else Claude (or the first usable agent). */
export function initialTeam(available: readonly string[], saved: Team | null): Team {
  const agents = (saved?.agents ?? []).filter((id) => available.includes(id))
  if (agents.length) return { agents, primary: agents.includes(saved!.primary) ? saved!.primary : agents[0] }
  const first = available.includes('claude') ? 'claude' : available[0]
  return first ? { agents: [first], primary: first } : { agents: [], primary: '' }
}
