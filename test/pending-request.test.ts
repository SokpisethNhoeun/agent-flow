import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { answerPending, readPending } from '../src/worker/pending/pending-request.ts'
import { answerChatPending, readChatPending } from '../src/worker/pending/chat-pending.ts'
import { parseScreenMenu } from '../src/worker/pending/screen-choices.ts'
import { lastOpenToolUse } from '../src/worker/pending/transcript-pending.ts'
import { makeContext } from './helpers/fake-context.ts'
import { makeAgent, tempDir } from './helpers/fixtures.ts'

const CLAUDE_SCREEN = [
  '⏺ Bash(npm test)',
  '╭──────────────────────────────────────────╮',
  '│ Bash command                             │',
  '│   npm test                               │',
  '│ Do you want to proceed?                  │',
  "│ ❯ 1. Yes                                 │",
  "│   2. Yes, and don't ask again for npm    │",
  '│   3. No, and tell Claude what to do (esc)│',
  '╰──────────────────────────────────────────╯',
  ''
]

test('reads the menu at the bottom of the screen', () => {
  const menu = parseScreenMenu(CLAUDE_SCREEN)!
  assert.equal(menu.question, 'Bash command npm test Do you want to proceed?')
  assert.deepEqual(menu.choices.map((c) => c.key + ' ' + c.label), ['1 Yes', "2 Yes, and don't ask again for npm", '3 No, and tell Claude what to do (esc)'])
  assert.match(menu.fingerprint, /^[a-f0-9]{16}$/)
})

test('ignores an old list further up, plain numbered text, and single items', () => {
  assert.equal(parseScreenMenu([...CLAUDE_SCREEN.slice(0, 9), 'ok', 'a', 'b', 'c', 'd', 'e', 'f', 'g', '> ']), null)
  assert.equal(parseScreenMenu(['Steps:', '2. build', '3. test']), null)
  assert.equal(parseScreenMenu(['Continue?', '1. Yes']), null)
})

async function setup(lines: object[], screen: string[] | (() => string[]), agentExtra = {}) {
  const tmp = await tempDir()
  const path = join(tmp.dir, 's.jsonl')
  await writeFile(path, lines.map((l) => JSON.stringify(l)).join('\n') + '\n')
  const sent: unknown[] = []
  const fake = makeContext({
    host: {
      'terminal.read': () => ({ lines: typeof screen === 'function' ? screen() : screen, truncated: false }),
      'terminal.sendText': (params) => (sent.push(params), { accepted: true })
    }
  })
  const agent = makeAgent('a', { live: true, state: 'blocked', terminalId: 't1', agent: 'claude', ...agentExtra })
  const deps = { ctx: fake.ctx, transcriptPath: async () => path, sleep: async () => {} }
  return { tmp, path, sent, agent, deps }
}

const toolUse = (name: string, input: object) => ({ type: 'assistant', message: { content: [{ type: 'text', text: 'checking' }, { type: 'tool_use', name, input }] } })

test('a pending permission shows the command and the screen choices', async () => {
  const s = await setup([toolUse('Bash', { command: 'npm test' })], CLAUDE_SCREEN)
  try {
    assert.deepEqual(await lastOpenToolUse(s.path), { name: 'Bash', input: { command: 'npm test' } })
    const pending = (await readPending(s.deps, s.agent))!
    assert.equal(pending.kind, 'permission')
    assert.equal(pending.detail, 'npm test')
    assert.deepEqual(pending.choices.map((c) => c.risky), [false, true, false])
    assert.deepEqual(pending.answer, { can: true })
    assert.equal(pending.target?.kind, 'terminal')
  } finally {
    await s.tmp.cleanup()
  }
})

test('a question shows its options; a chat session cannot be answered from here', async () => {
  const ask = toolUse('AskUserQuestion', { questions: [{ question: 'Which DB?', header: 'DB', options: [{ label: 'Postgres', description: 'Relational' }, { label: 'SQLite' }] }] })
  const s = await setup([ask], [], { terminalId: null, paneKey: 'structured-agent-session-x' })
  try {
    const pending = (await readPending(s.deps, s.agent))!
    assert.equal(pending.kind, 'question')
    assert.equal(pending.questions[0].options[0].description, 'Relational')
    assert.equal(pending.answer.can, false)
  } finally {
    await s.tmp.cleanup()
  }
})

test('nothing pending when the tool already has its result or the agent is working', async () => {
  const s = await setup([toolUse('Bash', { command: 'ls' }), { type: 'user', message: { content: [{ type: 'tool_result', content: 'ok' }] } }], [])
  try {
    assert.equal(await readPending(s.deps, s.agent), null)
    assert.equal(await readPending(s.deps, { ...s.agent, state: 'working' }), null)
  } finally {
    await s.tmp.cleanup()
  }
})

test('answering presses the key only on the same prompt, and asks first for “don’t ask again”', async () => {
  let screen = CLAUDE_SCREEN
  const s = await setup([toolUse('Bash', { command: 'npm test' })], () => screen)
  try {
    const { fingerprint } = parseScreenMenu(CLAUDE_SCREEN)!
    const stale = await answerPending(s.deps, s.agent, '1', 'ffffffffffffffff', false)
    assert.equal(!stale.ok && stale.code, 'stale')
    const risky = await answerPending(s.deps, s.agent, '2', fingerprint, false)
    assert.equal(!risky.ok && risky.code, 'confirmation_required')
    assert.equal(s.sent.length, 0)
    const sendAndClear = s.deps.ctx.orca.host.call.bind(s.deps.ctx.orca.host)
    s.deps.ctx.orca.host.call = (async (method: string, params: unknown) => {
      const result = await sendAndClear(method as never, params as never)
      if (method === 'terminal.sendText') screen = ['⏺ Running…']
      return result
    }) as never
    const done = await answerPending(s.deps, s.agent, '1', fingerprint, false)
    assert.deepEqual(done, { ok: true, result: { answered: true, message: 'Answered: Yes' } })
    assert.deepEqual(s.sent, [{ terminalId: 't1', text: '1', enter: false }])
  } finally {
    await s.tmp.cleanup()
  }
})

function fakeChat(item: object | null) {
  const calls: { method: string; params: any }[] = []
  let waiting = item
  const rpc = (async (method: string, params: any) => {
    calls.push({ method, params })
    if (method === 'agentSession.history') return { page: { fence: 7, items: waiting ? [waiting] : [], actionablePromptIds: waiting ? [(waiting as any).itemId] : [] } }
    waiting = null
    return { status: 'accepted' }
  }) as never
  return { rpc, calls }
}

const QUESTION = { itemId: 'orca:p1', revision: 2, body: { kind: 'question', question: '2 grouped questions', options: [], questions: [
  { id: 'q1', question: 'DB?', multiSelect: false, options: [{ id: 'q1:choice-1', label: 'Postgres' }, { id: 'q1:choice-2', label: 'SQLite' }] },
  { id: 'q2', question: 'Checks?', multiSelect: true, options: [{ id: 'q2:choice-1', label: 'Tests' }, { id: 'q2:choice-2', label: 'Lint' }] }
] } }

test('a chat question is read with its option ids and answered like Orca does', async () => {
  const chat = fakeChat(QUESTION)
  const pending = (await readChatPending(chat.rpc, 's1'))!
  assert.deepEqual(pending.target, { kind: 'chat', itemId: 'orca:p1', revision: 2 })
  assert.equal(pending.questions[1].options[1].id, 'q2:choice-2')
  const incomplete = await answerChatPending(chat.rpc, 's1', 'orca:p1', 2, ['q1:choice-2'], false)
  assert.equal(!incomplete.ok && incomplete.code, 'invalid_params')
  const done = await answerChatPending(chat.rpc, 's1', 'orca:p1', 2, ['q1:choice-2', 'q2:choice-1', 'q2:choice-2'], false)
  assert.deepEqual(done, { ok: true, answered: true, message: 'Answered: SQLite, Tests, Lint' })
  const sent = chat.calls.find((c) => c.method === 'agentSession.respondToQuestion')!.params
  // Exactly what Orca's desktop chat sends for grouped questions.
  assert.equal(sent.optionId, 'question-group:[{"questionId":"q1","optionIds":["q1:choice-2"]},{"questionId":"q2","optionIds":["q2:choice-1","q2:choice-2"]}]')
  assert.equal(sent.answers, undefined)
  assert.equal(sent.envelope.expectedRuntimeFence, 7)
  // Orca checks the fingerprint of the operation name, as its own chat computes it.
  const { payloadFingerprint } = await import('../src/worker/runtime-rpc/chat-send.ts')
  const { envelope, ...fields } = sent
  assert.equal(envelope.payloadFingerprint, payloadFingerprint('agentSession.respondTo:question', 's1', fields))
})

test('one single-choice question sends an option id; approvals confirm “always” first; stale answers are refused', async () => {
  const single = fakeChat({ itemId: 'orca:p2', revision: 1, body: { kind: 'question', question: 'Go?', freeTextQuestionId: 'q1', options: [{ id: 'q1:choice-1', label: 'Yes' }] } })
  await answerChatPending(single.rpc, 's1', 'orca:p2', 1, ['q1:choice-1'], false)
  assert.equal(single.calls.find((c) => c.method === 'agentSession.respondToQuestion')!.params.optionId, 'q1:choice-1')
  const refused = fakeChat({ itemId: 'orca:p3', revision: 1, body: { kind: 'question', question: 'Go?', options: [{ id: 'q1:choice-1', label: 'Yes' }] } })
  ;(refused as any).rpc = (async (method: string) => (method === 'agentSession.history' ? { page: { fence: 1, items: [{ itemId: 'orca:p3', revision: 1, body: { kind: 'question', question: 'Go?', options: [{ id: 'q1:choice-1', label: 'Yes' }] } }], actionablePromptIds: ['orca:p3'] } } : { ok: false, refusal: { code: 'agent_session_operation_conflict', message: 'The payload does not match the fingerprint' } })) as never
  const notTaken = await answerChatPending((refused as any).rpc, 's1', 'orca:p3', 1, ['q1:choice-1'], false)
  assert.equal(!notTaken.ok && notTaken.code, 'agent_session_operation_conflict', 'a refusal is never reported as answered')
  const approval = fakeChat({ itemId: 'orca:a1', revision: 3, body: { kind: 'approval', title: 'Run npm test?', detail: 'npm test', options: [{ id: 'allow', label: 'Allow once' }, { id: 'always', label: 'Always allow' }] } })
  const pending = (await readChatPending(approval.rpc, 's1'))!
  assert.deepEqual(pending.choices.map((c) => [c.key, c.risky]), [['allow', false], ['always', true]])
  const risky = await answerChatPending(approval.rpc, 's1', 'orca:a1', 3, ['always'], false)
  assert.equal(!risky.ok && risky.code, 'confirmation_required')
  const stale = await answerChatPending(approval.rpc, 's1', 'orca:a1', 2, ['allow'], false)
  assert.equal(!stale.ok && stale.code, 'stale')
  const ok = await answerChatPending(approval.rpc, 's1', 'orca:a1', 3, ['allow'], false)
  assert.equal(ok.ok, true)
  assert.equal(approval.calls.find((c) => c.method === 'agentSession.respondToApproval')!.params.optionId, 'allow')
})

test('account addresses are masked for views', async () => {
  const { maskEmail } = await import('../src/shared/mask-email.ts')
  assert.equal(maskEmail('aiservice.kshrd213@kshrd.app'), 'ais*****@k****.a**')
  assert.equal(maskEmail('al@x.io'), 'al*****@x**.i**')
  assert.equal(maskEmail('not-an-email'), 'not-an-email')
})
