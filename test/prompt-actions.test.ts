import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildParallelPrompt, buildTeamPrompt } from '../src/shared/prompt-actions/build.ts'
import { AGENT_TEAM_TEMPLATE, PARALLEL_SUBAGENTS_TEMPLATE } from '../src/shared/prompt-actions/templates.ts'
import { terminalText } from '../src/worker/commands/terminal-paste.ts'
import { initialTeam } from '../src/ui/dialogs/launch-run/last-team.ts'

test('templates use each placeholder exactly once and no line starts like an agent command', () => {
  const marks = (t: string) => [...t.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort()
  assert.deepEqual(marks(PARALLEL_SUBAGENTS_TEMPLATE), ['prompt'])
  assert.deepEqual(marks(AGENT_TEAM_TEMPLATE), ['primary', 'prompt', 'workers'])
  for (const t of [PARALLEL_SUBAGENTS_TEMPLATE, AGENT_TEAM_TEMPLATE]) assert.doesNotMatch(t, /^[/!#]/m)
})

test('what the person typed is kept as is, even when it looks like a placeholder', () => {
  const typed = 'fix {{workers}} and $& and $1\n\n  indented'
  assert.ok(buildParallelPrompt(typed).includes(typed))
  const team = buildTeamPrompt({ prompt: typed, primary: 'codex', workers: ['claude', 'antigravity', 'claude'] })
  assert.ok(team.includes(typed))
  assert.match(team, /Orca agent codex/)
  assert.ok(team.includes('- claude\n- antigravity\n\n'), 'listed once each')
})

test('a primary alone gets workers of its own kind', () => {
  assert.ok(buildTeamPrompt({ prompt: 'x', primary: 'claude', workers: [] }).includes('\n- claude\n'))
})

test('multi-line terminal text is one paste and cannot end it early', () => {
  assert.equal(terminalText('one line'), 'one line')
  assert.equal(terminalText('a\r\nb\x1b[201~c'), '\x1b[200~a\rb␛[201~c\x1b[201~')
})

test('the remembered team drops agents that are no longer available', () => {
  assert.deepEqual(initialTeam(['claude', 'codex'], { agents: ['codex', 'cursor'], primary: 'cursor' }), { agents: ['codex'], primary: 'codex' })
  assert.deepEqual(initialTeam(['codex', 'claude'], null), { agents: ['claude'], primary: 'claude' })
  assert.deepEqual(initialTeam([], null), { agents: [], primary: '' })
})
