// Prompt actions: the parallel-subagents tap, and starting a run with an agent team.
import { sleep } from './browser.mjs'
import type { Recorded } from './fixture-server.ts'

type Browser = ReturnType<typeof import('./browser.mjs').createBrowser>
type Sent = (kind: string, test?: (c: Recorded) => boolean) => Promise<Recorded[]>

/** Everything in the message toolbar shares one line and fits the box. */
export const ONE_ROW = `(() => { const bar = T.css('.af-chat-toolbar'); const mid = T.all('.af-chat-toolbar button, .af-chat-toolbar .af-chat-pill').map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2 }); return T.all('.af-chat-toolbar .af-prompt-chip').length === 2 && Math.max(...mid) - Math.min(...mid) < 4 && bar.scrollWidth <= bar.clientWidth + 1 })()`

export function promptActionSteps(b: Browser, sent: Sent) {
  const pressed = (label: string) => `T.all('.af-prompt-chip').find((e) => e.getAttribute('aria-label') === '${label}').getAttribute('aria-pressed') === 'true'`
  return [
    { name: 'Type a prompt', act: () => { b.click('textbox', /^Message /); b.type('[Test fixture] audit every page') }, expect: `T.css('.af-chat-input').value.includes('audit every page')` },
    { name: 'Message toolbar is one row', act: () => {}, expect: ONE_ROW },
    { name: 'Tap “Parallel subagents”', act: () => b.click('button', 'Parallel subagents'), expect: `${pressed('Parallel subagents')} && !!T.css('.af-prompt-preview')`, check: async () => (await sent('agent.prompt', (c) => String(c.params.text).includes('audit every page'))).length === 0 },
    { name: 'See the prompt that will be sent', act: () => { b.evaluate(`(document.querySelector('.af-prompt-preview summary').click(), true)`) }, expect: `T.css('.af-prompt-preview').open && T.css('.af-prompt-preview pre').innerText.includes('REQUEST START')` },
    { name: 'Send (instructions added once)', act: () => b.click('button', 'Send message'), expect: `T.css('.af-chat-input').value === '' && !(${pressed('Parallel subagents')})`, check: async () => (await sent('agent.prompt', (c) => String(c.params.text).includes('audit every page') && String(c.params.text).split('REQUEST START').length === 2)).length === 1, settle: 2500 },
    { name: 'Type another prompt', act: () => { b.click('textbox', /^Message /); b.type('[Test fixture] rebuild checkout') }, expect: `T.css('.af-chat-input').value.includes('rebuild checkout')` },
    { name: 'Tap “Agent team…” (prompt carried over)', act: () => b.click('button', /^Agent team/), expect: `T.open('dialog') && T.css('.af-dialog textarea').value.includes('rebuild checkout') && T.all('.af-agent-option').length >= 3`, settle: 2000 },
    { name: 'Add Codex', act: () => b.click('button', /^Codex:/), expect: `T.all('.af-agent-option[aria-pressed=true], .af-agent-option[data-state=on]').length === 2` },
    { name: 'Add Antigravity (agy)', act: () => b.click('button', /^Antigravity/), expect: `T.all('.af-agent-option[data-state=on]').length === 3` },
    { name: 'Open the primary agent list', act: () => b.click('combobox', 'Primary agent'), expect: `T.open('listbox') && T.all('[role=option]').length === 3` },
    { name: 'Make Codex the primary', act: () => b.click('option', /Codex/), expect: `!T.open('listbox') && T.all('.af-dialog .af-ui-select')[0].innerText.includes('Codex')` },
    { name: 'Open the workspace list', act: () => b.click('combobox', 'Workspace'), expect: `T.open('listbox')` },
    { name: 'Pick the workspace', act: () => b.click('option', /Test workspace/), expect: `!T.open('listbox') && T.all('.af-dialog .af-ui-select')[1].innerText.includes('Test workspace')` },
    { name: 'Press Start run (asks first)', act: async () => { b.click('button', 'Start run'); await sleep(400) }, expect: `T.text().includes('Start this agent team?')`, check: async () => (await sent('team.launch')).length === 0 },
    { name: 'Cancel keeps the form', act: () => b.click('button', 'Cancel', 0), expect: `!T.text().includes('Start this agent team?') && T.css('.af-dialog textarea').value.includes('rebuild checkout')` },
    { name: 'Press Start run again', act: async () => { b.click('button', 'Start run'); await sleep(400) }, expect: `T.text().includes('Start this agent team?')` },
    { name: 'Confirm (team launched)', act: () => b.click('button', 'Start run'), expect: `!T.css('.af-dialog') && T.css('.af-chat-input').value === ''`, check: async () => (await sent('team.launch', (c) => c.confirmed && c.params.primary === 'codex' && c.params.workspaceId === 'ws_fx' && JSON.stringify(c.params.workers) === '["claude","antigravity"]')).length === 1, settle: 2500 },
    { name: 'Toolbar “Start a run” remembers the team', act: () => b.click('button', 'Start a run'), expect: `T.open('dialog') && T.all('.af-agent-option[data-state=on]').length === 3 && T.css('.af-dialog textarea').value === ''`, settle: 2000 },
    { name: 'Close it', act: () => b.key('Escape'), expect: `!T.open('dialog')` }
  ]
}
