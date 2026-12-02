// Finds the numbered menu an agent CLI shows at the bottom of its terminal while it waits
// ("Do you want to proceed?  ❯ 1. Yes  2. Yes, and don't ask again  3. No").
import { createHash } from 'node:crypto'
import { stripAnsi } from '../../shared/redact.ts'

export type ScreenMenu = { question: string | null; choices: { key: string; label: string }[]; fingerprint: string }

const OPTION = /^(?:[❯›>▶●○◉◯]\s*)?(?:\[[ x✓]\]\s*)?([1-9])[.)]\s+(.+?)$/
/** Hints may follow the menu (e.g. "Esc to cancel"); anything longer means the menu is old output. */
const MAX_LINES_AFTER = 6
const MAX_QUESTION_LINES = 3

/** Box-drawing borders and padding removed, so a line can be read as text. */
function clean(line: string): string {
  return stripAnsi(line).replace(/[│┃║╭╮╰╯─━═┌┐└┘├┤]/g, ' ').trim()
}

export function parseScreenMenu(rawLines: string[]): ScreenMenu | null {
  const lines = rawLines.map(clean)
  let end = lines.length - 1
  while (end >= 0 && !lines[end]) end--
  // The last option line must be close to the bottom of the screen.
  let last = -1
  for (let i = end, seen = 0; i >= 0 && seen <= MAX_LINES_AFTER; i--) {
    if (!lines[i]) continue
    if (OPTION.test(lines[i])) {
      last = i
      break
    }
    seen++
  }
  if (last < 0) return null
  // Walk up through the options; lines that are not options (wrapped text, descriptions) are skipped.
  const found: { key: number; label: string }[] = []
  let first = last
  for (let i = last; i >= 0 && i >= last - 40; i--) {
    const match = OPTION.exec(lines[i])
    if (!match) continue
    const key = Number(match[1])
    if (found.length && key !== found[0].key - 1) break
    found.unshift({ key, label: match[2].trim() })
    first = i
    if (key === 1) break
  }
  if (found.length < 2 || found[0].key !== 1) return null
  const questionLines: string[] = []
  for (let i = first - 1; i >= 0 && questionLines.length < MAX_QUESTION_LINES; i--) {
    if (!lines[i]) {
      if (questionLines.length) break
      continue
    }
    questionLines.unshift(lines[i])
  }
  const question = questionLines.join(' ').trim() || null
  const choices = found.map((option) => ({ key: String(option.key), label: option.label }))
  const fingerprint = createHash('sha1').update(JSON.stringify([question, choices])).digest('hex').slice(0, 16)
  return { question, choices, fingerprint }
}
