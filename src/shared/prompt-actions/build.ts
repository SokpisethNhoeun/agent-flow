// Turns what the person typed into the prompt that is sent. Pure, so the UI previews exactly the
// text the worker builds.
import { AGENT_TEAM_TEMPLATE, PARALLEL_SUBAGENTS_TEMPLATE } from './templates.ts'

/** The longest text Agent Flow sends to an agent, after a template is added. */
export const MAX_PROMPT = 20_000

export type TeamPlan = { prompt: string; primary: string; workers: readonly string[] }

/** Fills placeholders in one pass, so `{{…}}` or `$&` typed by the person stays as typed. */
function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (whole, key: string) => (Object.hasOwn(values, key) ? values[key] : whole)).trim()
}

export function buildParallelPrompt(prompt: string): string {
  return fill(PARALLEL_SUBAGENTS_TEMPLATE, { prompt: prompt.trim() })
}

/** A primary chosen alone gets more instances of its own agent as workers. */
export function teamWorkers(plan: Pick<TeamPlan, 'primary' | 'workers'>): string[] {
  const workers = [...new Set(plan.workers)]
  return workers.length ? workers : [plan.primary]
}

export function buildTeamPrompt(plan: TeamPlan): string {
  return fill(AGENT_TEAM_TEMPLATE, { prompt: plan.prompt.trim(), primary: plan.primary, workers: teamWorkers(plan).map((id) => `- ${id}`).join('\n') })
}
