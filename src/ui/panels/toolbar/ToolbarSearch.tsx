// Node search: a field, or on a narrow toolbar a button that opens the field over the row.
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon.tsx'
import { Button, isTypingTarget } from '../../components/primitives.tsx'
import { useApp, useViewState } from '../../state/app-context.tsx'

export function ToolbarSearch({ collapsed }: { collapsed: boolean }) {
  const { viewStore } = useApp()
  const { filters } = useViewState()
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const wantFocus = useRef(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || isTypingTarget(event.target)) return
      event.preventDefault()
      wantFocus.current = true
      setOpen(true)
      input.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (!open || !wantFocus.current) return
    wantFocus.current = false
    input.current?.focus()
  }, [open])

  if (collapsed && !open)
    return (
      <Button
        size="sm"
        iconOnly
        icon="search"
        title={filters.search ? `Search nodes: “${filters.search}”` : 'Search nodes (/)'}
        aria-pressed={Boolean(filters.search)}
        onClick={() => {
          wantFocus.current = true
          setOpen(true)
        }}
      />
    )
  return (
    <div className={`af-search ${collapsed ? 'over' : ''}`}>
      <Icon name="search" size={13} />
      <input
        ref={input}
        className="af-input"
        placeholder="Search nodes (/)"
        aria-label="Search nodes"
        value={filters.search}
        onChange={(e) => viewStore.setFilters({ search: e.target.value })}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </div>
  )
}
