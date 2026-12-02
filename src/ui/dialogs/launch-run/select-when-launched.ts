// Selects the lead's card once Orca reports it (a launch returns before the agent shows up).
import { requestFocus } from '../../state/focus.ts'
import type { FlowClient } from '../../state/flow-client.ts'
import type { ViewStore } from '../../state/view-store.ts'

const GIVE_UP_MS = 60_000

export function selectWhenLaunched(client: FlowClient, viewStore: ViewStore, terminalId: string): void {
  if (!terminalId) return
  const before = viewStore.get().selectedId
  let done = false
  let unsubscribe = () => {}
  const stop = () => {
    done = true
    clearTimeout(timer)
    unsubscribe()
  }
  const timer = setTimeout(stop, GIVE_UP_MS)
  const look = () => {
    if (done) return
    // The person moved on to another card: leave their selection alone.
    if (viewStore.get().selectedId !== before) return stop()
    const agent = Object.values(client.getView().state.agents).find((a) => a.terminalId === terminalId)
    if (!agent) return
    stop()
    viewStore.set({ selectedId: agent.id })
    requestFocus(agent.id)
  }
  unsubscribe = client.subscribe(look)
  look()
  if (done) unsubscribe()
}
