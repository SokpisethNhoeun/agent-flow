// The toolbar controls that did not fit on the row.
import { forwardRef, type ComponentPropsWithoutRef } from 'react'
import { Icon } from '../../components/Icon.tsx'
import { Menu, type MenuEntry } from '../../components/ui/Menu.tsx'
import { useApp, useViewState } from '../../state/app-context.tsx'
import { useProjectList } from '../ProjectPicker.tsx'
import type { ToolbarAction } from './use-toolbar-actions.tsx'

export function MoreMenu({ level, actions }: { level: number; actions: ToolbarAction[] }) {
  const { viewStore } = useApp()
  const view = useViewState()
  const projects = useProjectList()
  const choice = (label: string, on: boolean, onSelect: () => void): MenuEntry => ({ label, icon: on ? 'check' : undefined, onSelect })
  const groups: MenuEntry[][] = []
  if (level >= 5)
    groups.push([
      choice('Active agents only', view.filters.activeOnly, () => viewStore.setFilters({ activeOnly: true })),
      choice('All agents', !view.filters.activeOnly, () => viewStore.setFilters({ activeOnly: false }))
    ])
  if (level >= 3) {
    groups.push([
      choice('Hierarchy view', view.mode === 'hierarchy', () => viewStore.set({ mode: 'hierarchy' })),
      choice('Workflow view', view.mode === 'workflow', () => viewStore.set({ mode: 'workflow' }))
    ])
    groups.push([
      choice('Project boxes', view.groupByProject, () => viewStore.set({ groupByProject: true })),
      choice('Flat canvas', !view.groupByProject, () => viewStore.set({ groupByProject: false }))
    ])
  }
  if (level >= 4)
    groups.push([
      choice('All projects', view.filters.projectKey === 'all', () => viewStore.setFilters({ projectKey: 'all' })),
      ...projects.map((p) => choice(p.name, view.filters.projectKey === p.key, () => viewStore.setFilters({ projectKey: p.key })))
    ])
  groups.push(actions.map(({ title, icon, onClick, pressed }) => ({ label: title, icon: pressed ? ('check' as const) : icon, onSelect: onClick })))
  return <Menu wide align="end" trigger={<MoreTrigger />} items={groups.flatMap((group, i) => (i ? ['separator' as const, ...group] : group))} />
}

const MoreTrigger = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'>>(function MoreTrigger(props, ref) {
  return (
    <button ref={ref} type="button" className="af-btn icon sm" aria-label="More controls" title="More controls" {...props}>
      <Icon name="more" size={15} />
    </button>
  )
})
