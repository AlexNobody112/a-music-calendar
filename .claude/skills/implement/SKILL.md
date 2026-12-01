---
name: implement
description: Plans and implements a coding task end-to-end through this project's isolated agent pipeline — code-planner produces a plan, an implementer (claude-implementer or codex-implementer) carries it out, plan-reviewer checks the real result. Use whenever the user asks to plan-and-implement a task via this pipeline, invokes /implement, or asks for "planner → implementer → reviewer" style execution instead of ad hoc implementation.
---

# `/implement` — planner → implementer → reviewer pipeline

You (the current session) execute this pipeline yourself, by making sequential `Agent` tool calls in the order below. Each stage is a fresh subagent with no memory of anything else in this conversation — that isolation is the point of this pipeline, not an accident, so follow the passing rules below exactly rather than "helpfully" including more context.

Run every stage with `run_in_background: false` — each stage's prompt depends on the previous stage's output, so they cannot run in parallel.

## Input

`args` is the task description the user wants implemented, plus optionally which implementer to use (`claude` or `codex`). If not specified, default to `claude-implementer`. If the user's wording implies Codex specifically ("через codex", "используй codex", "codex должен реализовать"), use `codex-implementer` instead.

## Steps

1. **Plan.** Call:
   ```
   Agent({ subagent_type: "code-planner", prompt: <the task description as given by the user>, run_in_background: false })
   ```
   Take its final message verbatim as "the plan". Do not summarize, edit, or "clean up" this text before the next step — the implementer needs it exactly as code-planner wrote it.

2. **Check for blocking open questions.** If the plan's "Open questions" section contains something that would genuinely change the implementation approach (not just a minor style choice), stop here and ask the user before proceeding to implementation — don't let an implementer guess on something load-bearing. Otherwise continue.

3. **Implement.** Call:
   ```
   Agent({ subagent_type: "claude-implementer" | "codex-implementer", prompt: <the plan text from step 1, verbatim, and nothing else>, run_in_background: false })
   ```
   **Isolation rule:** the prompt for this call must contain only the plan text. Do not paste the user's original message, prior conversation, or anything from your own reasoning into it — the implementer must not see how the plan was arrived at, only the plan itself. Take its final report verbatim as "the implementation report".

4. **Review.** Call:
   ```
   Agent({ subagent_type: "plan-reviewer", prompt: <the plan text from step 1> + <the implementation report from step 3>, run_in_background: false })
   ```
   Same isolation rule: pass exactly the plan and the implementer's own report, nothing else. `plan-reviewer` reads the actual diff and re-runs verification itself — it doesn't need your commentary, just the plan it should check the work against and what the implementer claims it did.

5. **Synthesize for the user.** Don't just relay three raw agent dumps back to back. Give a concise summary: what was planned, what was implemented (files changed), what the reviewer found. If the reviewer returned findings:
   - If they're `CONFIRMED` and non-trivial, surface them clearly and ask the user whether to loop back to step 3 with a fix instruction, or stop here.
   - Never auto-loop back to the implementer more than once without checking with the user — this pipeline is not a fully autonomous retry loop.
   - If the reviewer found nothing, say so plainly rather than padding the summary.

## Rules

- Never skip the reviewer step, even for a task that looks trivial — it's cheap relative to the risk of silent scope creep or a broken build going unnoticed.
- Never pass more context to a stage than the rules above specify — the isolation between planner/implementer/reviewer is a deliberate design choice from earlier in this project's setup, not something to relax for convenience.
- Respect an explicit executor choice from the user; don't switch between `claude-implementer` and `codex-implementer` without being asked.

## Available executors in this repository

Only `claude-implementer` is bundled. If the user explicitly requests Codex, use the documented `npm run orchestrate` workflow, or report that the `codex-implementer` Claude subagent is unavailable. Do not silently substitute Claude for an explicitly requested executor.
