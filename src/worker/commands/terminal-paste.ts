// Orca types plugin text into a terminal as is, so a newline could submit a half-finished prompt.
// Multi-line text goes in as one bracketed paste, the way Orca pastes its own launch prompts.
const ESC = '\x1b'

export function terminalText(text: string): string {
  if (!/[\r\n]/.test(text)) return text
  // An escape inside the text could end the paste early; show it as a symbol instead.
  const safe = text.replaceAll(ESC, '␛').replace(/\r?\n/g, '\r')
  return `${ESC}[200~${safe}${ESC}[201~`
}
