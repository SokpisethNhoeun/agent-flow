import {
  useApp,
  useFlowView
} from "./chunk-PMFXYHQG.js";

// src/shared/prompt-actions/templates.ts
var PARALLEL_SUBAGENTS_TEMPLATE = `Handle the request below using your own subagents in parallel wherever that genuinely helps.

How to work:
- Read the request first and find the parts that are independent of each other: separate areas of the code, separate questions, separate checks. Give each such part to its own subagent and start them all in one step so they run at the same time.
- A subagent knows only what you write in its brief. Give each one the goal, the relevant files or directories, the constraints from the request, what it may and may not edit, and what to hand back (findings with file paths, or the change plus how it was checked).
- No two subagents edit the same files. If two parts touch the same files, do them one after the other or do them yourself.
- Use as many subagents as there are independent parts, usually two to five. If the work is small or strictly sequential, do it yourself and say so in one line; a forced split helps nobody.
- When they return, read what they actually produced before relying on it, resolve any conflicts between their results, and run the relevant checks (build, types, tests) on the combined result.
- The request's own scope and constraints win over these instructions. Do not push, open a pull request, merge, or delete anything unless the request asks for it.
- Finish with a short report: what was done, which parts ran in parallel, what you verified and how, and anything that failed or is still open.

=== REQUEST START ===
{{prompt}}
=== REQUEST END ===
`;
var AGENT_TEAM_TEMPLATE = `You are the lead of an Orca agent team for the request at the end of this message. You run as the Orca agent {{primary}}. You coordinate real Orca worker agents through the Orca CLI; your built-in subagents are not team members.

Workers you may start (Orca agent ids, one per line):
{{workers}}

Use only these ids. If your own id is listed, it means further instances of your agent as workers. Use each listed agent at least once when the work allows it, and start at most 6 workers in total.

Setup
1. The CLI is called orca. If that command is missing (Linux outside an Orca terminal), use orca-ide for every command instead.
2. Run: orca skills get orchestration
   That guide is the authoritative protocol. Follow it wherever it differs from this message, and load the references it names when you need them.

Plan
3. Read the request and enough of the repository to split it well. Find the parts that can proceed independently. If the work is not parallel (small, or strictly sequential), do not force a split: hand out only what truly stands alone, such as an independent review, do the rest yourself, and say so in the report.
4. Decide file ownership so that no two agents edit the same files.

Run
5. Create the run: orca orchestration run-create --objective "<one-line goal>"
6. Start each worker with a self-contained spec. Write the spec to a file to avoid shell quoting problems, then:
   orca orchestration worker-start --spec-file <path> --task-title "<short title>" --agent <id> --worktree new-child --name <short-name>
   A spec states: the goal, the context the worker needs, the exact files or directories it owns and may edit, what it must not touch, the constraints from the request, the acceptance criteria, and the evidence to return (commands run and their results, branch and commit).
   Every worker that edits files gets its own worktree through --worktree new-child, and you do not edit in a checkout a worker is using. Only read-only workers (review, research) may use --worktree current. Let worker-start create the worktrees; do not create checkouts yourself. Tell each writer to commit on its own branch and not to push.
   For work that depends on other work, use task-create with --deps, then worker-start --task <task_id>, as the coordinator loop reference describes.
7. Start all independent workers, then end your turn. Orca wakes you when a worker reports. Do not poll or run watch scripts. When a wake names a check command, run it. Answer a worker question with orca orchestration reply --id <message_id> --body "<answer>" when the request already settles it; otherwise ask the user.

When workers fail
8. If worker-start fails or an agent is not available, do not rerun it blindly and do not quietly swap in another agent. Read the failure, follow the recovery reference, and either retry the same agent once, reassign the part to another listed agent, or take it over yourself, and state which of these you did in the report. Never mark a failed task as completed.

Finish
9. When every worker has settled, review each result yourself: read the diff, compare it with the acceptance criteria, and send fixes back with orca orchestration send --to dispatch:<dispatch_id> --subject "<topic>" --body "<message>".
10. Merge the accepted worker branches into the branch of your own worktree, resolve conflicts, and run the project checks (build, types, tests) on the combined result.
11. Report to the user: what each worker did (agent id, task, outcome), what you did yourself, what you verified and how, what failed, was skipped or is still open, and where the work now lives (branch, worktrees). Report only what actually happened.

Limits
- The request's own scope and constraints win over everything above.
- Do not push, open a pull request, merge into the default branch, delete branches or worktrees, or take any other destructive action unless the request asks for it.

=== REQUEST START ===
{{prompt}}
=== REQUEST END ===
`;

// src/shared/prompt-actions/build.ts
var MAX_PROMPT = 2e4;
function fill(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (whole, key) => Object.hasOwn(values, key) ? values[key] : whole).trim();
}
function buildParallelPrompt(prompt) {
  return fill(PARALLEL_SUBAGENTS_TEMPLATE, { prompt: prompt.trim() });
}
function teamWorkers(plan) {
  const workers = [...new Set(plan.workers)];
  return workers.length ? workers : [plan.primary];
}
function buildTeamPrompt(plan) {
  return fill(AGENT_TEAM_TEMPLATE, { prompt: plan.prompt.trim(), primary: plan.primary, workers: teamWorkers(plan).map((id) => `- ${id}`).join("\n") });
}

// src/ui/dialogs/launch-run/use-launch-blocked.ts
function useLaunchBlocked() {
  const { client } = useApp();
  const { state, mode } = useFlowView();
  if (mode === "replay") return "You are viewing a saved run. Leave the replay to start a new one.";
  if (client.transport.kind === "http" && state.capabilities.dashboardControls !== true) return "This browser dashboard is view-only.";
  const launch = state.capabilities.commands["team.launch"];
  return launch?.available ? null : launch?.reason ?? "Waiting for Orca\u2026";
}

export {
  MAX_PROMPT,
  buildParallelPrompt,
  teamWorkers,
  buildTeamPrompt,
  useLaunchBlocked
};
