// Starts a combined run: launches the primary agent in a workspace with the team prompt. The primary
// creates the Orca run and its workers itself, because Orca binds a run to the agent that creates it.
import { buildTeamPrompt, MAX_PROMPT, type TeamPlan } from '../../shared/prompt-actions/build.ts'
import type { CommandResponse } from '../../shared/commands.ts'
import { listTeamAgents, searchDirs } from '../agents/team-agents.ts'
import { isLocalHost } from '../../shared/prompt-actions/agents.ts'
import { launchFailureReason } from './launch-reason.ts'
import type { WorkerContext } from '../context.ts'

type Deps = { ctx: WorkerContext; ownTerminals: Set<string>; agentDirs?: () => string[]; pluginKey?: string }

export function teamAgents({ ctx, agentDirs }: Deps) {
  return listTeamAgents(ctx.store.read(), (agentDirs ?? searchDirs)())
}

export async function launchTeam(deps: Deps, plan: TeamPlan & { workspaceId: string }): Promise<CommandResponse> {
  const { ctx } = deps
  if (!plan.prompt.trim()) return refuse('invalid_params', 'Write what the team should do first.')
  if (!Object.hasOwn(ctx.store.read().worktrees, plan.workspaceId)) return refuse('not_found', 'That workspace is no longer known to Orca.')
  if (!isLocalHost(ctx.store.read().worktrees[plan.workspaceId].hostId)) return refuse('unsupported', 'Agent teams start in workspaces on this computer only.')
  const statuses = await teamAgents(deps)
  for (const id of new Set([plan.primary, ...plan.workers])) {
    const status = statuses.find((s) => s.id === id)
    if (!status?.available) return refuse('unavailable', `${id} cannot be used: ${status?.note ?? 'unknown agent'}.`)
  }
  const prompt = buildTeamPrompt(plan)
  if (prompt.length > MAX_PROMPT) return refuse('invalid_params', `The prompt is ${prompt.length - MAX_PROMPT} characters too long with the team instructions.`)
  const startedAt = ctx.now()
  let result: { terminalId: string }
  try {
    result = (await ctx.orca.host.call('agent.launch', { workspaceId: plan.workspaceId, agent: plan.primary, prompt })) as { terminalId: string }
  } catch (error) {
    const reason = deps.pluginKey ? await launchFailureReason(ctx.cli, deps.pluginKey, startedAt) : null
    if (!reason) throw error
    ctx.log(`command team.launch failed: ${reason}`)
    return refuse('action_failed', reason)
  }
  deps.ownTerminals.add(result.terminalId)
  return { ok: true, result }
}

function refuse(code: string, message: string): CommandResponse {
  return { ok: false, error: { code, message } }
}
