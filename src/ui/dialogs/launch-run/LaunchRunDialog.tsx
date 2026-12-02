// Start a run with several agents: the primary leads, splits the work, starts the others as parallel
// Orca workers and merges their results.
import { useEffect, useState } from 'react'
import { newRequestId } from '../../../shared/commands.ts'
import { isLocalHost, TEAM_AGENTS, type TeamAgentStatus } from '../../../shared/prompt-actions/agents.ts'
import { buildTeamPrompt, MAX_PROMPT, teamWorkers } from '../../../shared/prompt-actions/build.ts'
import { AgentLogo } from '../../components/AgentLogo.tsx'
import { Dialog } from '../../components/overlays.tsx'
import { Button, Field } from '../../components/primitives.tsx'
import { Select } from '../../components/ui/Select.tsx'
import { useApp, useFlowView } from '../../state/app-context.tsx'
import { AgentPicker } from './AgentPicker.tsx'
import { initialTeam, loadTeam, saveTeam } from './last-team.ts'
import { selectWhenLaunched } from './select-when-launched.ts'
import { useLaunchBlocked } from './use-launch-blocked.ts'

const labelOf = (id: string) => TEAM_AGENTS.find((agent) => agent.id === id)?.label ?? id

type Props = { prompt?: string; workspaceId?: string | null; onClose: () => void; onLaunched?: () => void }

export function LaunchRunDialog({ prompt: initialPrompt = '', workspaceId: initialWorkspace, onClose, onLaunched }: Props) {
  const { client, viewStore, runCommand } = useApp()
  const { state } = useFlowView()
  const blocked = useLaunchBlocked()
  const [statuses, setStatuses] = useState<TeamAgentStatus[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [team, setTeam] = useState({ agents: [] as string[], primary: '' })
  const [prompt, setPrompt] = useState(initialPrompt)
  const [chosenWorkspace, setWorkspace] = useState(initialWorkspace ?? '')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    void client.transport.command({ requestId: newRequestId(), kind: 'team.agents', params: {} }).then(
      (response) => {
        if (!alive) return
        if (!response.ok) return setLoadError(response.error.message)
        const agents = (response.result as { agents: TeamAgentStatus[] }).agents
        setStatuses(agents)
        setTeam(initialTeam(agents.filter((a) => a.available).map((a) => a.id), loadTeam()))
      },
      (error: Error) => alive && setLoadError(error.message)
    )
    return () => {
      alive = false
    }
  }, [client])

  const worktrees = Object.values(state.worktrees).filter((w) => isLocalHost(w.hostId)).sort((a, b) => (b.lastActivityAt ?? 0) - (a.lastActivityAt ?? 0))
  const workspaceId = worktrees.some((w) => w.id === chosenWorkspace) ? chosenWorkspace : ''
  const workers = team.agents.filter((id) => id !== team.primary)
  const plan = { prompt, primary: team.primary, workers }
  const built = buildTeamPrompt(plan)
  const tooLong = built.length - MAX_PROMPT
  const ready = !blocked && !busy && Boolean(prompt.trim() && workspaceId && team.primary) && tooLong <= 0

  const pick = (agents: string[]) => setTeam({ agents, primary: agents.includes(team.primary) ? team.primary : (agents[0] ?? '') })
  const launch = async () => {
    setBusy(true)
    try {
      const response = await runCommand('team.launch', { workspaceId, ...plan }, {
        title: 'Start this agent team?',
        message: `${labelOf(team.primary)} starts in “${state.worktrees[workspaceId].name}” as the lead and may start up to 6 workers (${teamWorkers(plan).map(labelOf).join(', ')}) in their own worktrees. This uses your accounts’ quota.`,
        label: 'Start run',
        danger: false
      })
      if (!response?.ok) return
      saveTeam(team)
      selectWhenLaunched(client, viewStore, (response.result as { terminalId: string }).terminalId)
      onLaunched?.()
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      wide
      title="Start a run with an agent team"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="play" disabled={!ready} onClick={() => void launch()}>
            Start run
          </Button>
        </>
      }
    >
      {blocked ? <div className="af-note warn">{blocked}</div> : null}
      {loadError ? <div className="af-note warn" role="alert">Could not check which agents are available: {loadError}</div> : null}
      <Field label="What should the team do?">
        <textarea className="af-textarea" aria-label="What should the team do?" rows={5} maxLength={MAX_PROMPT} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      </Field>
      <div className="af-field">
        <span>Agents</span>
        {statuses ? <AgentPicker statuses={statuses} values={team.agents} onChange={pick} /> : loadError ? null : <div className="af-muted">Checking which agents are available…</div>}
      </div>
      <Field label="Primary agent (leads, splits the work and merges)">
        <Select ariaLabel="Primary agent" value={team.primary} disabled={!team.agents.length} onChange={(primary) => setTeam({ ...team, primary })} options={team.agents.map((id) => ({ value: id, label: labelOf(id), icon: <AgentLogo agent={id} size={14} /> }))} />
      </Field>
      {team.primary && !workers.length ? <div className="af-note">Only {labelOf(team.primary)} is chosen, so its workers are more {labelOf(team.primary)} agents.</div> : null}
      <Field label="Workspace the lead starts in">
        <Select ariaLabel="Workspace" value={workspaceId} onChange={setWorkspace} placeholder={worktrees.length ? 'Choose a workspace…' : 'No workspaces reported by Orca'} options={worktrees.map((w) => ({ value: w.id, label: w.name, hint: [w.project, w.branch].filter(Boolean).join(' · ') || w.path }))} />
      </Field>
      {state.worktrees[workspaceId]?.kind === 'folder' ? <div className="af-note warn">This is a plain folder, not a Git project, so workers cannot get their own worktrees. Expect a read-only or lead-only run; choose a Git workspace for code changes.</div> : null}
      {tooLong > 0 ? <div className="af-note warn" role="alert">Too long by {tooLong} characters once the team instructions are added.</div> : null}
      {team.primary && prompt.trim() ? (
        <details className="af-prompt-preview">
          <summary>See the prompt {labelOf(team.primary)} will get</summary>
          <pre className="af-pre">{built}</pre>
        </details>
      ) : null}
    </Dialog>
  )
}
