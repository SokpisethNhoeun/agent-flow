// Taps above the message toolbar: run this prompt with parallel subagents, or hand it to an agent
// team. Nothing is sent by a tap; the exact text can be read first.
import * as RToggle from '@radix-ui/react-toggle-group'
import { useCallback, useState } from 'react'
import type { AgentRecord } from '../../shared/model.ts'
import { Icon } from '../components/Icon.tsx'
import { Tip } from '../components/ui/Controls.tsx'
import { useLaunchBlocked } from '../dialogs/launch-run/use-launch-blocked.ts'
import { agentKindLabel } from '../graph/status.ts'
import { LaunchRunDialog } from '../lazy.tsx'
import { useApp } from '../state/app-context.tsx'

export type PromptAction = { parallel: boolean; parallelBlocked: string | null; setParallel: (on: boolean) => void; reset: () => void }

export function usePromptAction(agent: AgentRecord): PromptAction {
  const [on, setOn] = useState(false)
  const reset = useCallback(() => setOn(false), [])
  // A worker's agent kind can be unknown; only a known Claude agent is promised subagents.
  const parallelBlocked = agent.agent === 'claude' ? null : `${agentKindLabel(agent.agent)} is not known to have subagents. Use an agent team instead.`
  return { parallel: on && !parallelBlocked, parallelBlocked, setParallel: setOn, reset }
}

type Props = { agent: AgentRecord; action: PromptAction; text: string; hasImages: boolean; onTeamLaunched: () => void }

/** The taps, as part of the message toolbar. Narrow boxes show their icons only (chat.css). */
export function PromptActions({ agent, action, text, hasImages, onTeamLaunched }: Props) {
  const { openDialog } = useApp()
  const launchBlocked = useLaunchBlocked()
  const teamBlocked = launchBlocked ?? (hasImages ? 'An agent team cannot take attached images yet. Remove them first.' : null)
  const openTeam = () => openDialog((close) => <LaunchRunDialog prompt={text} workspaceId={agent.workspaceId} onClose={close} onLaunched={onTeamLaunched} />)
  return (
    <span className="af-prompt-chips" role="group" aria-label="Improve this prompt">
      <RToggle.Root className="af-prompt-toggle" type="multiple" value={action.parallel ? ['parallel'] : []} onValueChange={(values) => action.setParallel(values.includes('parallel'))}>
        <Tip side="top" content={`Parallel subagents: ${action.parallelBlocked ?? 'adds instructions to split the work and run its parts as subagents at the same time'}`}>
          {/* aria-disabled keeps the reason reachable by hover and keyboard. */}
          <RToggle.Item value="parallel" className="af-prompt-chip" aria-label="Parallel subagents" aria-disabled={Boolean(action.parallelBlocked)} onClick={(e) => action.parallelBlocked && e.preventDefault()}>
            <Icon name="parallel" size={14} />
            <span>Parallel subagents</span>
          </RToggle.Item>
        </Tip>
      </RToggle.Root>
      <Tip side="top" content={`Agent team: ${teamBlocked ?? 'start a new run, choose agents and which one leads'}`}>
        <button type="button" className="af-prompt-chip" aria-label="Agent team…" aria-disabled={Boolean(teamBlocked)} onClick={() => !teamBlocked && openTeam()}>
          <Icon name="users" size={13} />
          <span>Agent team…</span>
        </button>
      </Tip>
    </span>
  )
}

/** The exact text a tap will send; shown only while one is on. */
export function PromptPreview({ preview }: { preview: string }) {
  return (
    <details className="af-prompt-preview">
      <summary>See the prompt that will be sent</summary>
      <pre className="af-pre">{preview}</pre>
    </details>
  )
}
