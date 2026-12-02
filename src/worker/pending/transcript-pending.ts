// The tool call a Claude transcript ends with, when its result is not written yet: the agent is
// running it, or waiting for the person to allow it or answer it.
import { open } from 'node:fs/promises'

const TAIL_BYTES = 64 * 1024

export type OpenToolUse = { name: string; input: Record<string, unknown> }

export async function lastOpenToolUse(path: string): Promise<OpenToolUse | null> {
  let handle
  try {
    handle = await open(path, 'r')
  } catch {
    return null
  }
  try {
    const { size } = await handle.stat()
    const start = Math.max(0, size - TAIL_BYTES)
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(size - start), 0, size - start, start)
    const lines = buffer.subarray(0, bytesRead).toString('utf8').trimEnd().split('\n')
    for (let i = lines.length - 1; i >= 0; i--) {
      let entry: { type?: string; message?: { content?: unknown } }
      try {
        entry = JSON.parse(lines[i])
      } catch {
        continue // a partial first line of the tail
      }
      if (entry.type !== 'assistant' && entry.type !== 'user') continue
      const content = entry.message?.content
      if (entry.type !== 'assistant' || !Array.isArray(content)) return null
      const uses = content.filter((block) => (block as { type?: string })?.type === 'tool_use') as { name?: unknown; input?: unknown }[]
      const last = uses[uses.length - 1]
      if (!last) return null
      return { name: typeof last.name === 'string' ? last.name : 'tool', input: last.input && typeof last.input === 'object' ? (last.input as Record<string, unknown>) : {} }
    }
    return null
  } catch {
    return null
  } finally {
    await handle.close()
  }
}
