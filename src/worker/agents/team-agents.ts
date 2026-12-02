// Which agents can join a combined run here: Orca has an account for it, its CLI is installed, or
// it has been seen running. An agent may use its own login, so an Orca account is not required.
import { access, constants } from 'node:fs/promises'
import { homedir, platform } from 'node:os'
import { delimiter, join } from 'node:path'
import { TEAM_AGENTS, type TeamAgentStatus } from '../../shared/prompt-actions/agents.ts'
import type { FlowState } from '../../shared/model.ts'

/** A desktop app often starts without the shell's PATH, so the usual install folders count too. */
export function searchDirs(env: NodeJS.ProcessEnv = process.env, home = homedir()): string[] {
  const usual = ['.local/bin', '.npm-global/bin', '.bun/bin', '.opencode/bin', '.volta/bin', '.cargo/bin'].map((dir) => join(home, dir))
  return [...new Set([...(env.PATH ?? '').split(delimiter).filter(Boolean), ...usual, '/usr/local/bin', '/opt/homebrew/bin'])]
}

async function installed(binaries: readonly string[], dirs: readonly string[]): Promise<boolean> {
  const names = platform() === 'win32' ? binaries.flatMap((name) => [`${name}.cmd`, `${name}.exe`]) : binaries
  for (const dir of dirs) {
    for (const name of names) {
      try {
        await access(join(dir, name), platform() === 'win32' ? constants.F_OK : constants.X_OK)
        return true
      } catch {
        // not in this folder
      }
    }
  }
  return false
}

export async function listTeamAgents(state: Pick<FlowState, 'accounts' | 'agents'>, dirs: readonly string[] = searchDirs()): Promise<TeamAgentStatus[]> {
  return Promise.all(
    TEAM_AGENTS.map(async ({ id, binaries }) => {
      const accounts = Object.values(state.accounts).filter((account) => account.provider === id).length
      if (accounts) return { id, available: true, accounts, note: `${accounts} Orca account${accounts === 1 ? '' : 's'}` }
      if (await installed(binaries, dirs)) return { id, available: true, accounts, note: 'Installed; uses its own login' }
      if (Object.values(state.agents).some((agent) => agent.agent === id && agent.live)) return { id, available: true, accounts, note: 'Running now' }
      return { id, available: false, accounts, note: 'No account in Orca and not found on this computer' }
    })
  )
}
