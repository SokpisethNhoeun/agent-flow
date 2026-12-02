// Why a run cannot be started from this view right now, or null when it can.
import { useApp, useFlowView } from '../../state/app-context.tsx'

export function useLaunchBlocked(): string | null {
  const { client } = useApp()
  const { state, mode } = useFlowView()
  if (mode === 'replay') return 'You are viewing a saved run. Leave the replay to start a new one.'
  if (client.transport.kind === 'http' && state.capabilities.dashboardControls !== true) return 'This browser dashboard is view-only.'
  const launch = state.capabilities.commands['team.launch']
  return launch?.available ? null : (launch?.reason ?? 'Waiting for Orca…')
}
