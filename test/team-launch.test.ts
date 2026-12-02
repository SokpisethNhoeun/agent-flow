import assert from 'node:assert/strict'
import { chmod, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { READ_ONLY_COMMANDS } from '../src/shared/commands.ts'
import { listTeamAgents } from '../src/worker/agents/team-agents.ts'
import { launchTeam } from '../src/worker/commands/team-launch.ts'
import { makeContext } from './helpers/fake-context.ts'
import { tempDir } from './helpers/fixtures.ts'
import { command, makeRouter } from './helpers/router-setup.ts'

const worktree = (hostId: string | null) => ({ id: 'ws 1', name: 'wt', path: '/r', branch: 'b', project: null, projectId: null, hostId, kind: 'worktree' as const, status: null, terminalCount: null, lastActivityAt: null, version: 1 })

async function setup(hostId: string | null = 'local') {
  const tmp = await tempDir()
  for (const name of ['claude', 'agy']) {
    await writeFile(join(tmp.dir, name), '')
    await chmod(join(tmp.dir, name), 0o755)
  }
  const fake = makeContext({ host: { 'agent.launch': () => ({ terminalId: 't9' }) } })
  fake.ctx.store.put({ entity: 'worktree', id: 'ws 1', value: worktree(hostId) })
  const ownTerminals = new Set<string>()
  const launch = (plan: { primary?: string; workers?: string[]; prompt?: string; workspaceId?: string }) =>
    launchTeam({ ctx: fake.ctx, ownTerminals, agentDirs: () => [tmp.dir] }, { workspaceId: 'ws 1', primary: 'claude', workers: ['antigravity'], prompt: 'Build it', ...plan })
  return { ...fake, tmp, ownTerminals, launch }
}

test('launches the primary with the team prompt and remembers its terminal', async () => {
  const s = await setup()
  try {
    assert.deepEqual(await s.launch({}), { ok: true, result: { terminalId: 't9' } })
    const [call] = s.host.callsTo('agent.launch') as { agent: string; workspaceId: string; prompt: string }[]
    assert.equal(call.agent, 'claude')
    assert.ok(call.prompt.includes('- antigravity') && call.prompt.includes('Build it'))
    assert.ok(s.ownTerminals.has('t9'))
  } finally {
    await s.tmp.cleanup()
  }
})

test('refuses unavailable agents, unknown or remote workspaces, blank and over-long prompts', async () => {
  const s = await setup()
  const remote = await setup('ssh:box')
  try {
    for (const response of [await s.launch({ primary: 'copilot' }), await s.launch({ workers: ['made-up'] }), await s.launch({ workspaceId: 'nope' }), await s.launch({ prompt: '  ' }), await s.launch({ prompt: 'x'.repeat(19_900) }), await remote.launch({})]) assert.equal(response.ok, false)
    assert.equal(s.host.callsTo('agent.launch').length + remote.host.callsTo('agent.launch').length, 0)
  } finally {
    await s.tmp.cleanup()
    await remote.tmp.cleanup()
  }
})

test('an Orca account or an installed CLI makes an agent available', async () => {
  const s = await setup()
  try {
    const accounts = { a: { id: 'a', provider: 'codex', email: null, label: null, active: true } }
    const list = await listTeamAgents({ accounts, agents: {} }, [s.tmp.dir])
    const by = (id: string) => list.find((x) => x.id === id)!
    assert.equal(by('codex').accounts, 1)
    assert.equal(by('antigravity').available, true, 'agy is Antigravity')
    assert.equal(by('cursor').available, false)
  } finally {
    await s.tmp.cleanup()
  }
})

test('the router needs confirmation, and view-only dashboards cannot launch', async () => {
  const s = makeRouter({ host: { 'agent.launch': () => ({ terminalId: 't' }) } })
  const params = { workspaceId: 'ws', primary: 'claude', prompt: 'x' }
  const unconfirmed = await s.router.handle(command('team.launch', params))
  assert.equal(!unconfirmed.ok && unconfirmed.error.code, 'confirmation_required')
  const bad = await s.router.handle(command('team.launch', { ...params, primary: 'bash' }, { confirmed: true }))
  assert.equal(!bad.ok && bad.error.code, 'invalid_params')
  assert.equal(READ_ONLY_COMMANDS.has('team.launch'), false)
  assert.equal(READ_ONLY_COMMANDS.has('team.agents'), true)
})

test('a failed launch shows the reason from the plugin log, never an older one', async () => {
  const s = await setup()
  try {
    const deps = { ctx: s.ctx, ownTerminals: s.ownTerminals, agentDirs: () => [s.tmp.dir], pluginKey: 'local.agent-flow' }
    const plan = { workspaceId: 'ws 1', primary: 'claude', workers: [], prompt: 'x' }
    s.ctx.now = () => 100
    s.ctx.orca.host.call = (async () => {
      throw new Error('Orca could not complete this action')
    }) as never
    const logs = (ts: number) => ({ lines: [{ ts, line: 'agent.launch: Select the account again.' }, { ts: ts + 1, line: '[agent-flow] other' }] })
    s.cli.set('plugin logs', logs(150))
    const response = await launchTeam(deps, plan)
    assert.equal(!response.ok && response.error.message, 'Select the account again.')
    s.cli.set('plugin logs', logs(50))
    await assert.rejects(launchTeam(deps, plan), /could not complete/)
  } finally {
    await s.tmp.cleanup()
  }
})
