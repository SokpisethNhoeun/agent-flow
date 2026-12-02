// What a blocked or waiting agent is asking, from its transcript (the pending tool call) and its
// terminal screen (the menu to answer). Answering presses the choice's key, after checking the same
// menu is still on screen.
import type { AgentRecord } from '../../shared/model.ts'
import { RISKY_CHOICE, type PendingQuestion, type PendingRequest } from '../../shared/pending.ts'
import { redactAndTruncate } from '../../shared/redact.ts'
import type { WorkerContext } from '../context.ts'
import { chatSessionIdFromPaneKey } from '../runtime-rpc/chat-send.ts'
import { answerChatPending, readChatPending, type Rpc } from './chat-pending.ts'
import { parseScreenMenu, type ScreenMenu } from './screen-choices.ts'
import { lastOpenToolUse, type OpenToolUse } from './transcript-pending.ts'

const SCREEN_LINES = 60
const VERIFY_AFTER_MS = 700

type Deps = {
  ctx: WorkerContext
  transcriptPath: (agent: AgentRecord) => Promise<string | null>
  sleep?: (ms: number) => Promise<void>
  /** Orca's local runtime (chat sessions); absent when chat sending is turned off. */
  rpc?: Rpc | null
}

const isChat = (agent: AgentRecord) => Boolean(agent.paneKey?.startsWith('structured-agent-session-')) && !agent.terminalId

async function readScreen(ctx: WorkerContext, agent: AgentRecord): Promise<{ menu: ScreenMenu | null; error: string | null }> {
  if (!agent.terminalId || !ctx.orca.host.has('terminal.read')) return { menu: null, error: null }
  try {
    const result = await ctx.orca.host.call('terminal.read', { terminalId: agent.terminalId, maxLines: SCREEN_LINES })
    return { menu: parseScreenMenu(result.lines), error: null }
  } catch (error) {
    return { menu: null, error: (error as Error).message }
  }
}

/** One line saying what the tool would do: the command, the file, the address… */
export function describeTool(tool: OpenToolUse): string | null {
  const input = tool.input
  const pick = ['command', 'file_path', 'path', 'url', 'pattern', 'query', 'description', 'prompt'].map((key) => input[key]).find((v) => typeof v === 'string' && v.trim())
  return typeof pick === 'string' ? redactAndTruncate(pick, 600) : null
}

function questionsOf(tool: OpenToolUse): PendingQuestion[] {
  const list = Array.isArray(tool.input.questions) ? (tool.input.questions as Record<string, unknown>[]) : []
  return list.slice(0, 4).map((q) => ({
    id: null,
    question: redactAndTruncate(String(q.question ?? ''), 600),
    header: typeof q.header === 'string' ? redactAndTruncate(q.header, 40) : null,
    multiSelect: q.multiSelect === true,
    options: (Array.isArray(q.options) ? (q.options as Record<string, unknown>[]) : []).slice(0, 6).map((o) => ({ id: null, label: redactAndTruncate(String(o.label ?? ''), 120), description: typeof o.description === 'string' ? redactAndTruncate(o.description, 300) : null }))
  }))
}

export async function readPending(deps: Deps, agent: AgentRecord): Promise<PendingRequest | null> {
  const { ctx } = deps
  if (!agent.live || (agent.state !== 'blocked' && agent.state !== 'waiting')) return null
  const chatSession = isChat(agent) ? chatSessionIdFromPaneKey(agent.paneKey) : null
  if (chatSession && deps.rpc) {
    try {
      const fromChat = await readChatPending(deps.rpc, chatSession)
      if (fromChat) return fromChat
    } catch (error) {
      ctx.log(`agent.pending: chat session not readable: ${(error as Error).message}`)
    }
  }
  const path = await deps.transcriptPath(agent)
  const tool = path ? await lastOpenToolUse(path) : null
  const screen = await readScreen(ctx, agent)
  // Waiting with no open tool call and no menu: the agent simply waits for the next message.
  if (!tool && !screen.menu) return null
  const kind = tool?.name === 'AskUserQuestion' ? 'question' : tool ? 'permission' : 'menu'
  const choices = (screen.menu?.choices ?? []).map((choice) => ({ ...choice, label: redactAndTruncate(choice.label, 160), risky: RISKY_CHOICE.test(choice.label) }))
  const title = kind === 'question' ? 'Asks you a question' : kind === 'permission' ? `Wants to use ${tool!.name}` : redactAndTruncate(screen.menu?.question ?? 'Waiting for your choice', 200)
  let answer: PendingRequest['answer'] = { can: true }
  if (!choices.length) {
    answer = isChat(agent)
      ? { can: false, why: deps.rpc ? 'Orca did not report this question as waiting in the chat yet. Answer it in Orca if it stays.' : 'Answering chat sessions is turned off in Agent Flow settings (“Send prompts into chat sessions”). Answer it in Orca.' }
      : !agent.terminalId
        ? { can: false, why: 'Orca reports no terminal for this agent, so the choices cannot be read here.' }
        : { can: false, why: screen.error ? `Orca did not let Agent Flow read the terminal: ${redactAndTruncate(screen.error, 160)}` : 'The choices are not on the agent’s screen. Answer it in its terminal.' }
  } else if (!ctx.orca.host.has('terminal.sendText')) answer = { can: false, why: 'This Orca does not let plugins type into terminals.' }
  return {
    kind,
    title,
    detail: tool && kind === 'permission' ? describeTool(tool) : null,
    questions: tool && kind === 'question' ? questionsOf(tool) : [],
    choices,
    target: screen.menu ? { kind: 'terminal', fingerprint: screen.menu.fingerprint } : null,
    answer
  }
}

export type AnswerResult = { answered: boolean; message: string }

/** Presses `key` if the menu with `fingerprint` is still on screen, then checks it went away. */
type Answered = { ok: true; result: AnswerResult } | { ok: false; code: string; message: string }

/** Answers a chat session's waiting question or approval with option ids. */
export async function answerChat(deps: Deps, agent: AgentRecord, itemId: string, revision: number, optionIds: string[], confirmed: boolean): Promise<Answered> {
  const sessionId = chatSessionIdFromPaneKey(agent.paneKey)
  if (!sessionId) return { ok: false, code: 'unsupported', message: 'This agent is not an Orca chat session.' }
  if (!deps.rpc) return { ok: false, code: 'unsupported', message: 'Answering chat sessions is turned off in Agent Flow settings.' }
  try {
    const result = await answerChatPending(deps.rpc, sessionId, itemId, revision, optionIds, confirmed, (line) => deps.ctx.log(line), deps.sleep)
    return result.ok ? { ok: true, result: { answered: result.answered, message: result.message } } : result
  } catch (error) {
    return { ok: false, code: (error as { code?: string }).code ?? 'action_failed', message: `Orca did not take the answer: ${redactAndTruncate((error as Error).message, 200)}` }
  }
}

export async function answerPending(deps: Deps, agent: AgentRecord, key: string, fingerprint: string, confirmed: boolean): Promise<Answered> {
  const { ctx } = deps
  if (!agent.terminalId || !ctx.orca.host.has('terminal.sendText')) return { ok: false, code: 'unsupported', message: 'Agent Flow can answer only agents running in a terminal.' }
  const before = await readScreen(ctx, agent)
  if (!before.menu || before.menu.fingerprint !== fingerprint) return { ok: false, code: 'stale', message: 'The agent’s question changed or was already answered. Look again before choosing.' }
  const choice = before.menu.choices.find((c) => c.key === key)
  if (!choice) return { ok: false, code: 'invalid_params', message: 'That choice is not on the agent’s screen.' }
  if (RISKY_CHOICE.test(choice.label) && !confirmed) return { ok: false, code: 'confirmation_required', message: 'Confirm this choice first: it keeps allowing similar actions.' }
  const sent = await ctx.orca.host.call('terminal.sendText', { terminalId: agent.terminalId, text: key, enter: false })
  if (!sent.accepted) return { ok: false, code: 'action_failed', message: 'Orca did not accept the key for that terminal.' }
  await (deps.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms))))(VERIFY_AFTER_MS)
  const after = await readScreen(ctx, agent)
  const gone = after.menu?.fingerprint !== fingerprint
  return { ok: true, result: { answered: gone, message: gone ? `Answered: ${redactAndTruncate(choice.label, 80)}` : 'Key sent, but the question is still on screen. Check the agent’s terminal.' } }
}
