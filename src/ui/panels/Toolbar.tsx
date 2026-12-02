// The top bar: always one row. What does not fit moves into the More menu (see use-toolbar-fit).
import { Icon } from '../components/Icon.tsx'
import { Button } from '../components/primitives.tsx'
import { Segmented } from '../components/ui/Controls.tsx'
import { Select } from '../components/ui/Select.tsx'
import { useLaunchBlocked } from '../dialogs/launch-run/use-launch-blocked.ts'
import { attentionItems } from '../graph/attention.ts'
import { summarizeRun } from '../graph/run-summary.ts'
import { LaunchRunDialog } from '../lazy.tsx'
import { useApp, useFlowView, useViewState } from '../state/app-context.tsx'
import { AttentionButton } from './AttentionButton.tsx'
import { GroupingToggle, ProjectSelect } from './ProjectPicker.tsx'
import { runHint, RunSummaryChip } from './RunSummaryChip.tsx'
import { MoreMenu } from './toolbar/MoreMenu.tsx'
import { ToolbarSearch } from './toolbar/ToolbarSearch.tsx'
import { useToolbarActions } from './toolbar/use-toolbar-actions.tsx'
import { useToolbarFit } from './toolbar/use-toolbar-fit.ts'

export function Toolbar({ onFit }: { onFit?: () => void }) {
  const { viewStore, surface, openDialog } = useApp()
  const flow = useFlowView()
  const view = useViewState()
  const launchBlocked = useLaunchBlocked()
  const actions = useToolbarActions(onFit)
  const runs = Object.values(flow.state.runs).sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0))
  const running = Object.values(flow.state.agents).filter((a) => a.live && a.state === 'working').length
  const showSummary = surface !== 'panel' && view.filters.runId !== 'all'
  const connection = flow.mode === 'replay' ? 'Replay' : flow.status === 'live' ? (running ? `${running} running` : 'Live') : flow.status === 'offline' ? 'Offline' : 'Connecting…'
  const attention = flow.mode === 'live' ? attentionItems(flow.state, Date.now()).length : 0
  const { ref, level } = useToolbarFit([view.filters.runId, view.filters.projectKey, connection.length, attention, showSummary].join('|'))

  return (
    <div ref={ref} className="af-toolbar" data-fit={level} role="toolbar" aria-label="Agent Flow">
      <div className="af-brand" title="Agent Flow">
        <Icon name="flow" size={18} />
        {level < 1 ? <span>Agent Flow</span> : null}
      </div>
      {level < 3 ? (
        <Segmented
          ariaLabel="View"
          value={view.mode}
          onChange={(mode) => viewStore.set({ mode })}
          options={[
            { value: 'hierarchy', label: 'Hierarchy', title: 'Agent hierarchy (1)' },
            { value: 'workflow', label: 'Workflow', title: 'Workflow execution (2)' }
          ]}
        />
      ) : null}
      <Select
        ariaLabel="Orchestration run"
        value={view.filters.runId}
        onChange={(runId) => viewStore.setFilters({ runId })}
        style={{ maxWidth: level ? 190 : 260 }}
        options={[
          { value: 'all', label: 'All runs and agents' },
          ...runs.map((run) => ({ value: run.id, label: run.objective.slice(0, 90), hint: runHint(run.state, summarizeRun(flow.state, run.id, Date.now())), dot: run.state === 'active' ? ('live' as const) : ('muted' as const) }))
        ]}
      />
      {showSummary && level < 4 ? <RunSummaryChip runId={view.filters.runId} /> : null}
      {level < 4 ? <ProjectSelect /> : null}
      {level < 3 ? <GroupingToggle /> : null}
      <ToolbarSearch collapsed={level >= 4} />
      {level < 5 ? (
        <Segmented
          ariaLabel="Which agents"
          value={view.filters.activeOnly ? 'active' : 'all'}
          onChange={(v) => viewStore.setFilters({ activeOnly: v === 'active' })}
          options={[
            { value: 'active', label: 'Active', title: 'Only agents Orca reports as working, waiting or blocked right now' },
            { value: 'all', label: 'All', title: 'Everything, including finished runs and agents' }
          ]}
        />
      ) : null}
      <AttentionButton />
      <span className="grow" />
      <Button size="sm" variant="primary" icon="play" iconOnly={level >= 1} disabled={Boolean(launchBlocked)} title={launchBlocked ?? 'Start a run with several agents'} aria-label="Start a run" onClick={() => openDialog((close) => <LaunchRunDialog onClose={close} />)}>
        Start a run
      </Button>
      <span className="af-conn" title={flow.error ?? connection}>
        <span className={`af-dot ${flow.status === 'live' && running ? 'pulse' : ''}`} data-status={flow.status === 'live' ? (running ? 'running' : 'done') : flow.status === 'offline' ? 'failed' : 'blocked'} />
        <span className={level >= 3 ? 'af-sr-only' : undefined}>{connection}</span>
      </span>
      {level >= 2 ? <MoreMenu level={level} actions={actions} /> : actions.map((a) => <Button key={a.title} size="sm" iconOnly icon={a.icon} title={a.title} aria-pressed={a.pressed} onClick={a.onClick} />)}
    </div>
  )
}
