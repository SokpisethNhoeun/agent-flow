// Orca answers plugins "could not complete this action" and writes the actual reason to the plugin's
// own log. After a failed launch, this reads that line so the person can act on it.
import { redactAndTruncate } from '../../shared/redact.ts'
import type { CliRunner } from '../cli/orca-cli.ts'

const PREFIX = 'agent.launch: '

export async function launchFailureReason(cli: CliRunner, pluginKey: string, since: number): Promise<string | null> {
  const result = await cli.run<{ lines?: { ts?: unknown; line?: unknown }[] }>(['plugin', 'logs', pluginKey], { timeoutMs: 5000 })
  if (!result.ok || !Array.isArray(result.result?.lines)) return null
  const entry = result.result.lines.findLast((l) => typeof l.line === 'string' && l.line.startsWith(PREFIX) && typeof l.ts === 'number' && l.ts >= since)
  // A prompt that did not arrive is another launch's late notice, not why this one failed.
  if (!entry || String(entry.line).includes('the prompt did not reach')) return null
  return redactAndTruncate(String(entry.line).slice(PREFIX.length), 300)
}
