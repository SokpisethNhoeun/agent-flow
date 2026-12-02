// Asks the worker what a blocked or waiting agent needs, again whenever its status changes and every
// few seconds while it still waits.
import { useCallback, useEffect, useRef, useState } from 'react'
import { newRequestId } from '../../../shared/commands.ts'
import type { AgentRecord } from '../../../shared/model.ts'
import type { PendingRequest } from '../../../shared/pending.ts'
import { useApp } from '../../state/app-context.tsx'

const POLL_MS = 3000

export function usePendingRequest(agent: AgentRecord): { pending: PendingRequest | null; reload: () => void } {
  const { client } = useApp()
  const [pending, setPending] = useState<PendingRequest | null>(null)
  const waiting = agent.live && (agent.state === 'blocked' || agent.state === 'waiting')
  const current = useRef(agent.id)
  current.current = agent.id

  const load = useCallback(async () => {
    const forAgent = agent.id
    const response = await client.transport.command({ requestId: newRequestId(), kind: 'agent.pending', params: { agentId: forAgent } }).catch(() => null)
    if (current.current !== forAgent) return
    setPending(response?.ok ? ((response.result as { pending: PendingRequest | null }).pending ?? null) : null)
  }, [client, agent.id])

  useEffect(() => {
    setPending(null)
    if (!waiting) return
    void load()
    const timer = setInterval(() => {
      if (!document.hidden) void load()
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [waiting, load, agent.version])

  return { pending: waiting ? pending : null, reload: () => void load() }
}
