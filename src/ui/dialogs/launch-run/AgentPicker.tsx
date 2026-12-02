// Agents for a combined run: tap to include one. Unusable agents stay visible with the reason.
import * as RToggle from '@radix-ui/react-toggle-group'
import { TEAM_AGENTS, type TeamAgentStatus } from '../../../shared/prompt-actions/agents.ts'
import { AgentLogo } from '../../components/AgentLogo.tsx'

export function AgentPicker({ statuses, values, onChange }: { statuses: TeamAgentStatus[]; values: string[]; onChange: (values: string[]) => void }) {
  return (
    <RToggle.Root type="multiple" className="af-agent-picker" aria-label="Agents in this run" value={values} onValueChange={onChange}>
      {TEAM_AGENTS.map(({ id, label }) => {
        const status = statuses.find((s) => s.id === id)
        return (
          <RToggle.Item key={id} value={id} className="af-agent-option" disabled={!status?.available} aria-label={`${label}: ${status?.note ?? 'unknown'}`}>
            <AgentLogo agent={id} size={18} />
            <span>
              <b>{label}</b>
              <small>{status?.note}</small>
            </span>
          </RToggle.Item>
        )
      })}
    </RToggle.Root>
  )
}
