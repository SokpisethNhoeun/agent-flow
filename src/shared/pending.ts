// A request an agent is waiting on: a permission prompt or a question, from a terminal menu or an
// Orca chat session.
export type PendingChoice = { key: string; label: string; risky: boolean }

export type PendingOption = { id: string | null; label: string; description: string | null }

export type PendingQuestion = { id: string | null; question: string; header: string | null; multiSelect: boolean; options: PendingOption[] }

/** Where the answer goes: keys typed into a terminal, or Orca's own answer to a chat prompt. */
export type PendingTarget = { kind: 'terminal'; fingerprint: string } | { kind: 'chat'; itemId: string; revision: number }

export type PendingRequest = {
  kind: 'permission' | 'question' | 'menu'
  title: string
  /** What the tool wants to do (a command, a file…), when known. */
  detail: string | null
  questions: PendingQuestion[]
  /** One-tap answers: a terminal menu's keys, or a chat approval's option ids. */
  choices: PendingChoice[]
  target: PendingTarget | null
  answer: { can: true } | { can: false; why: string }
}

/** Choices that keep allowing things after this one; the person confirms these first. */
export const RISKY_CHOICE = /don.?t ask again|always|for (this|the) session|all edits|allow all|auto-accept|bypass|yolo/i
