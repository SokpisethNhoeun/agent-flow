// The toolbar's icon actions, shown as buttons or as entries of the More menu.
import type { IconName } from '../../components/Icon.tsx'
import { LabelsDialog, ProjectsDialog } from '../../lazy.tsx'
import { useApp, useViewState } from '../../state/app-context.tsx'

export type ToolbarAction = { title: string; icon: IconName; onClick: () => void; pressed?: boolean }

export function useToolbarActions(onFit?: () => void): ToolbarAction[] {
  const { viewStore, surface, openDialog, client, runCommand, toast } = useApp()
  const { panels } = useViewState()

  const openDashboard = async () => {
    const response = await runCommand('dashboard.info', {})
    let info = response?.ok ? (response.result as { enabled: boolean; url: string | null }) : null
    if (!info?.url) {
      const turnOn = await runCommand('dashboard.enable', { enabled: true }, {
        title: 'Turn on the browser dashboard?',
        message: 'Agent Flow will serve this live canvas on 127.0.0.1 (this computer only), protected by a secret token. Controls from the browser follow the “Allow controls from the browser dashboard” setting. You can turn it off under Agent Flow in Orca Settings.',
        label: 'Turn on'
      })
      info = turnOn?.ok ? (turnOn.result as { enabled: boolean; url: string | null }) : null
      if (!info?.url) {
        if (turnOn?.ok) toast('The dashboard could not start; see `orca plugin logs`.', 'failed')
        return
      }
    }
    if (client.transport.openExternal) await client.transport.openExternal(info.url)
  }

  const actions: ToolbarAction[] = [{ title: 'Auto-layout (l)', icon: 'layout', onClick: () => viewStore.resetLayout() }]
  if (onFit) actions.push({ title: 'Fit to view (f)', icon: 'fit', onClick: onFit })
  if (surface !== 'panel') {
    actions.push({ title: 'Toggle timeline', icon: 'bottom', onClick: () => viewStore.setPanels({ bottom: !panels.bottom }), pressed: panels.bottom })
    actions.push({ title: 'Toggle inspector', icon: 'right', onClick: () => viewStore.setPanels({ right: !panels.right }), pressed: panels.right })
  }
  actions.push({ title: 'Project boxes: names, colors and path rules', icon: 'folder', onClick: () => openDialog((close) => <ProjectsDialog onClose={close} />) })
  actions.push({ title: 'Team and role labels', icon: 'users', onClick: () => openDialog((close) => <LabelsDialog onClose={close} />) })
  if (surface !== 'dashboard') actions.push({ title: 'Open the browser dashboard', icon: 'external', onClick: () => void openDashboard() })
  return actions
}
