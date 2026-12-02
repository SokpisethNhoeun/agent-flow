// A chat question's options as buttons. One single-choice question is answered with one tap;
// several questions, or multiple choice, are picked first and sent together.
import { useEffect, useState } from 'react'
import type { PendingQuestion } from '../../../shared/pending.ts'
import { Icon } from '../../components/Icon.tsx'
import { Button } from '../../components/primitives.tsx'

type Props = { questions: PendingQuestion[]; disabled: boolean; resetKey: string; onSubmit: (optionIds: string[], labels: string[]) => void }

export function QuestionPicker({ questions, disabled, resetKey, onSubmit }: Props) {
  const [picked, setPicked] = useState<Record<string, string[]>>({})
  useEffect(() => setPicked({}), [resetKey])
  const oneTap = questions.length === 1 && !questions[0].multiSelect
  const keyOf = (q: PendingQuestion, i: number) => q.id ?? `q${i}`
  const labelOf = (id: string) => questions.flatMap((q) => q.options).find((o) => o.id === id)?.label ?? id
  const complete = questions.every((q, i) => (picked[keyOf(q, i)] ?? []).length > 0)

  const toggle = (q: PendingQuestion, i: number, optionId: string) => {
    if (oneTap) return onSubmit([optionId], [labelOf(optionId)])
    const key = keyOf(q, i)
    const current = picked[key] ?? []
    const next = q.multiSelect ? (current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId]) : [optionId]
    setPicked({ ...picked, [key]: next })
  }
  const all = Object.values(picked).flat()

  return (
    <div className="af-pending-questions">
      {questions.map((q, i) => (
        <fieldset key={keyOf(q, i)} className="af-pending-question" disabled={disabled}>
          <legend>
            {q.header ? <span className="af-chip">{q.header}</span> : null} {q.question}
            {q.multiSelect ? <span className="af-muted"> (choose any)</span> : null}
          </legend>
          <div className="af-pending-options" role={q.multiSelect ? 'group' : 'radiogroup'} aria-label={q.question}>
            {q.options.map((o) =>
              o.id ? (
                <button
                  key={o.id}
                  type="button"
                  className="af-pending-option"
                  role={q.multiSelect ? 'checkbox' : 'radio'}
                  aria-checked={(picked[keyOf(q, i)] ?? []).includes(o.id)}
                  onClick={() => toggle(q, i, o.id!)}
                >
                  <span className="af-pending-mark" aria-hidden>
                    {(picked[keyOf(q, i)] ?? []).includes(o.id) ? <Icon name="check" size={12} /> : null}
                  </span>
                  <span>
                    <b>{o.label}</b>
                    {o.description ? <small>{o.description}</small> : null}
                  </span>
                </button>
              ) : null
            )}
          </div>
        </fieldset>
      ))}
      {oneTap ? null : (
        <div className="af-pending-choices">
          <Button size="sm" variant="primary" icon="send" disabled={disabled || !complete} onClick={() => onSubmit(all, all.map(labelOf))}>
            Send answer
          </Button>
          {complete ? null : <span className="af-muted">Answer every question to send.</span>}
        </div>
      )}
    </div>
  )
}
