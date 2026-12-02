// "Needs your answer": what the agent asks, answered right here. Terminal menus are answered by
// pressing the choice's key; Orca chat sessions get Orca's own answer to the prompt.
import { useEffect, useState } from 'react'
import type { AgentRecord } from '../../../shared/model.ts'
import type { PendingChoice, PendingRequest } from '../../../shared/pending.ts'
import { Icon } from '../../components/Icon.tsx'
import { Button } from '../../components/primitives.tsx'
import { useApp } from '../../state/app-context.tsx'
import { QuestionPicker } from './QuestionPicker.tsx'

type Props = { agent: AgentRecord; pending: PendingRequest; onAnswered: () => void }

export function PendingRequestCard({ agent, pending, onAnswered }: Props) {
  const { runCommand, toast } = useApp()
  const [busy, setBusy] = useState(false)
  const target = pending.target
  const targetKey = target ? (target.kind === 'chat' ? `${target.itemId}@${target.revision}` : target.fingerprint) : ''
  useEffect(() => setBusy(false), [targetKey])

  const send = async (answer: { key?: string; optionIds?: string[] }, label: string, risky: boolean) => {
    if (!target) return
    setBusy(true)
    try {
      const where = target.kind === 'chat' ? { itemId: target.itemId, revision: String(target.revision), optionIds: answer.optionIds } : { key: answer.key, fingerprint: target.fingerprint }
      const confirm = risky ? { title: 'Allow from now on?', message: `“${label}” keeps allowing similar actions for ${agent.title ?? 'this agent'} without asking you again.`, label: 'Choose it', danger: true } : undefined
      const response = await runCommand('agent.answer', { agentId: agent.id, ...where }, confirm)
      if (response?.ok) {
        const result = response.result as { answered: boolean; message: string }
        if (!result.answered) toast(result.message, 'blocked')
      }
      onAnswered()
    } finally {
      setBusy(false)
    }
  }
  const choose = (choice: PendingChoice) => send(target?.kind === 'chat' ? { optionIds: [choice.key] } : { key: choice.key }, choice.label, choice.risky)
  const canAnswer = pending.answer.can && Boolean(target)
  // Chat questions are answered by their option ids; a terminal shows its own numbered choices.
  const pickQuestions = target?.kind === 'chat' && pending.questions.length > 0

  return (
    <section className="af-pending" aria-label="Needs your answer" role="region">
      <header>
        <Icon name="alert" size={14} />
        <b>{pending.title}</b>
        <span className="af-pending-tag">Needs your answer</span>
      </header>
      {pending.detail ? <pre className="af-pre af-pending-detail">{pending.detail}</pre> : null}
      {pickQuestions ? (
        <QuestionPicker questions={pending.questions} disabled={!canAnswer || busy} resetKey={targetKey} onSubmit={(optionIds, labels) => void send({ optionIds }, labels.join(', '), false)} />
      ) : (
        pending.questions.map((q, i) => (
          <div key={i} className="af-pending-question">
            <p>{q.header ? <span className="af-chip">{q.header}</span> : null} {q.question}</p>
            {pending.choices.length ? null : (
              <ul>
                {q.options.map((o) => (
                  <li key={o.label}>
                    <b>{o.label}</b>
                    {o.description ? <span> — {o.description}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))
      )}
      {pending.choices.length ? (
        <div className="af-pending-choices" role="group" aria-label="Choices">
          {pending.choices.map((choice, i) => (
            <Button key={choice.key} size="sm" variant={i === 0 ? 'primary' : choice.risky ? 'ghost' : 'default'} disabled={!canAnswer || busy} title={target?.kind === 'terminal' ? `Presses ${choice.key} in the agent’s terminal` : undefined} onClick={() => void choose(choice)}>
              {target?.kind === 'terminal' ? <span className="af-pending-key">{choice.key}</span> : null}
              {choice.label}
            </Button>
          ))}
        </div>
      ) : null}
      {pending.answer.can ? null : (
        <div className="af-pending-note">
          <span>{pending.answer.why}</span>
          {agent.terminalId ? (
            <Button size="sm" icon="terminal" onClick={() => void runCommand('terminal.focus', { terminalId: agent.terminalId })}>
              Open terminal
            </Button>
          ) : null}
        </div>
      )}
    </section>
  )
}
