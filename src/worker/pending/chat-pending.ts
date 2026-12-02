// Questions and approvals waiting in an Orca chat session, read and answered the way Orca's own
// chat does (agentSession.history, then agentSession.respondToQuestion / respondToApproval).
// EXPERIMENTAL: Orca's local runtime methods, not its plugin API; see runtime-rpc/.
import { RISKY_CHOICE, type PendingOption, type PendingQuestion, type PendingRequest } from '../../shared/pending.ts'
import { redactAndTruncate } from '../../shared/redact.ts'
import { operationId, payloadFingerprint } from '../runtime-rpc/chat-send.ts'

type RawOption = { id?: unknown; label?: unknown; description?: unknown }
type RawQuestion = { id?: unknown; question?: unknown; header?: unknown; multiSelect?: unknown; options?: RawOption[] }
type RawItem = { itemId?: unknown; revision?: unknown; body?: { kind?: unknown; title?: unknown; description?: unknown; detail?: unknown; question?: unknown; options?: RawOption[]; questions?: RawQuestion[]; freeTextQuestionId?: unknown; resolution?: unknown } }
type Page = { fence?: number; items?: RawItem[]; actionablePromptIds?: string[] }

export type Rpc = <T>(method: string, params: unknown) => Promise<T>

const HISTORY_LIMIT = 80
/** Orca's desktop chat sends grouped answers as one option id: this prefix, then the answers as JSON. */
const QUESTION_GROUP = 'question-group:'

/** The option id Orca's own chat sends for a question item with `questions`. */
export function groupedOptionId(answers: { questionId: string; optionIds: string[] }[]): string {
  return QUESTION_GROUP + JSON.stringify(answers).replaceAll('%', '%25')
}
const text = (value: unknown, max: number) => (typeof value === 'string' && value.trim() ? redactAndTruncate(value, max) : null)

async function readPage(rpc: Rpc, sessionId: string): Promise<Page> {
  const history = await rpc<{ page?: Page }>('agentSession.history', { sessionId, direction: 'tail', limit: HISTORY_LIMIT })
  return history.page ?? {}
}

/** The newest prompt Orca says is waiting for the person. */
function waitingItem(page: Page): RawItem | null {
  const waiting = new Set(page.actionablePromptIds ?? [])
  const items = (page.items ?? []).filter((item) => typeof item.itemId === 'string' && waiting.has(item.itemId) && (item.body?.kind === 'question' || item.body?.kind === 'approval'))
  return items[items.length - 1] ?? null
}

const option = (o: RawOption): PendingOption => ({ id: typeof o.id === 'string' ? o.id : null, label: text(o.label, 160) ?? '', description: text(o.description, 300) })

/** A question item's questions; an item without `questions` is one single-choice question. */
function questionsOf(body: NonNullable<RawItem['body']>): PendingQuestion[] {
  const list: RawQuestion[] = body.questions?.length ? body.questions : [{ id: body.freeTextQuestionId ?? 'q1', question: body.question, options: body.options ?? [] }]
  return list.slice(0, 4).map((q) => ({ id: typeof q.id === 'string' ? q.id : null, question: text(q.question, 600) ?? '', header: text(q.header, 40), multiSelect: q.multiSelect === true, options: (q.options ?? []).slice(0, 8).map(option) }))
}

export async function readChatPending(rpc: Rpc, sessionId: string): Promise<PendingRequest | null> {
  const item = waitingItem(await readPage(rpc, sessionId))
  if (!item?.body || typeof item.itemId !== 'string' || typeof item.revision !== 'number') return null
  const target = { kind: 'chat' as const, itemId: item.itemId, revision: item.revision }
  if (item.body.kind === 'approval') {
    const options = (item.body.options ?? []).map(option).filter((o) => o.id)
    return {
      kind: 'permission',
      title: text(item.body.title, 200) ?? 'Wants your approval',
      detail: text(item.body.detail, 600) ?? text(item.body.description, 600),
      questions: [],
      choices: options.map((o) => ({ key: o.id!, label: o.label, risky: RISKY_CHOICE.test(o.label) })),
      target,
      answer: { can: true }
    }
  }
  return { kind: 'question', title: 'Asks you a question', detail: null, questions: questionsOf(item.body), choices: [], target, answer: { can: true } }
}

export type ChatAnswer = { ok: true; answered: boolean; message: string } | { ok: false; code: string; message: string }

/** Answers the waiting prompt `itemId` with the chosen option ids, if it is still the same revision. */
export async function answerChatPending(rpc: Rpc, sessionId: string, itemId: string, revision: number, optionIds: string[], confirmed: boolean, log: (line: string) => void = () => {}, wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))): Promise<ChatAnswer> {
  const page = await readPage(rpc, sessionId)
  const item = waitingItem(page)
  if (!item?.body || item.itemId !== itemId || item.revision !== revision) return { ok: false, code: 'stale', message: 'This question changed or was already answered. Look again before choosing.' }
  if (typeof page.fence !== 'number') return { ok: false, code: 'unavailable', message: 'Orca did not report this chat session’s state.' }
  let method: string
  /** Orca fingerprints the operation (respondTo:approval / respondTo:question), not the method. */
  let operation: string
  let fields: Record<string, unknown>
  let chosen: string[]
  if (item.body.kind === 'approval') {
    const picked = (item.body.options ?? []).map(option).find((o) => o.id === optionIds[0])
    if (optionIds.length !== 1 || !picked) return { ok: false, code: 'invalid_params', message: 'Choose one of the approval’s options.' }
    if (RISKY_CHOICE.test(picked.label) && !confirmed) return { ok: false, code: 'confirmation_required', message: 'Confirm this choice first: it keeps allowing similar actions.' }
    method = 'agentSession.respondToApproval'
    operation = 'agentSession.respondTo:approval'
    fields = { itemId, expectedRevision: revision, optionId: picked.id }
    chosen = [picked.label]
  } else {
    const questions = questionsOf(item.body)
    const answers: { questionId: string; optionIds: string[] }[] = []
    chosen = []
    for (const q of questions) {
      const ids = q.options.filter((o) => o.id && optionIds.includes(o.id))
      if (!ids.length) return { ok: false, code: 'invalid_params', message: `Answer every question first (“${q.question.slice(0, 60)}”).` }
      if (!q.multiSelect && ids.length > 1) return { ok: false, code: 'invalid_params', message: 'That question takes one answer.' }
      answers.push({ questionId: q.id ?? 'q1', optionIds: ids.map((o) => o.id!) })
      chosen.push(...ids.map((o) => o.label))
    }
    if (optionIds.some((id) => !questions.some((q) => q.options.some((o) => o.id === id)))) return { ok: false, code: 'invalid_params', message: 'An answer is not one of the question’s options.' }
    method = 'agentSession.respondToQuestion'
    operation = 'agentSession.respondTo:question'
    // As Orca's desktop chat does: items with `questions` take the grouped answers as one option id.
    fields = { itemId, expectedRevision: revision, optionId: item.body.questions?.length ? groupedOptionId(answers) : answers[0].optionIds[0] }
  }
  const reply = await rpc<{ ok?: unknown; refusal?: { code?: unknown; message?: unknown }; status?: unknown; reason?: unknown } | null>(method, { envelope: { sessionId, clientOperationId: operationId(), expectedRuntimeFence: page.fence, payloadFingerprint: payloadFingerprint(operation, sessionId, fields) }, ...fields })
  log(`agent.answer: ${method} replied ${redactAndTruncate(JSON.stringify(reply ?? null), 400)}`)
  if (reply?.ok === false) return { ok: false, code: typeof reply.refusal?.code === 'string' ? reply.refusal.code : 'refused', message: `Orca did not take the answer: ${redactAndTruncate(String(reply.refusal?.message ?? 'refused'), 200)}` }
  const status = typeof reply?.status === 'string' ? reply.status : null
  if (status && status !== 'accepted') return { ok: false, code: status === 'unknown' ? 'unconfirmed' : 'refused', message: status === 'unknown' ? 'Orca could not confirm the answer. Check the chat in Orca before answering again.' : `Orca did not take the answer (${redactAndTruncate(String(reply?.reason ?? status), 120)}).` }
  // Orca applies the answer to the agent asynchronously: look a few times before calling it stuck.
  let answered = false
  for (let attempt = 0; attempt < 4 && !answered; attempt++) {
    if (attempt) await wait(500)
    const after = waitingItem(await readPage(rpc, sessionId))
    answered = after?.itemId !== itemId
  }
  if (!answered) log(`agent.answer: ${itemId} still waiting after the answer`)
  return { ok: true, answered, message: answered ? `Answered: ${redactAndTruncate(chosen.join(', '), 120)}` : 'Sent, but Orca still shows the question. Check the chat in Orca.' }
}
