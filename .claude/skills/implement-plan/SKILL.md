---
name: implement-plan
description: Implements an already-written plan (e.g. produced earlier by code-planner, or handed in directly by the user) and automatically runs plan-reviewer against the result — no re-planning step. Use when the user already has a plan and wants it implemented and reviewed in one go, as opposed to /implement which also does the planning.
---

# `/implement-plan` — implementer that always triggers the reviewer

You (the current session) execute this yourself via sequential `Agent` tool calls, run with `run_in_background: false` — the reviewer call depends on the implementer's output, so they cannot run in parallel. Each stage is a fresh subagent with no memory of this conversation; only pass what the rules below say to pass.

## Input

`args` is the plan to implement. It's usually the structured output of `code-planner` (Task / Files / Constraints / Plan / Edge cases / Verification), but may also be a plainer task description the user typed directly — either is fine, `claude-implementer` can work from both, it just has less to go on with the latter. If `args` is clearly just a one-line task with no plan structure at all, proceed anyway rather than refusing, but say once in your summary that this ran without a formal plan.

## Steps

1. **Implement.** Call:
   ```
   Agent({ subagent_type: "claude-implementer", prompt: <args, verbatim>, run_in_background: false })
   ```
   Pass only `args` — not the surrounding conversation, not your own commentary on it. Take the final message verbatim as "the implementation report".

2. **Review — always, automatically.** Immediately call, without waiting for the user to ask:
   ```
   Agent({ subagent_type: "plan-reviewer", prompt: <args, verbatim> + <the implementation report from step 1, verbatim>, run_in_background: false })
   ```
   This is the point of this skill: the reviewer runs unconditionally after every implementation, not on request. If `args` had no real plan structure (per the note above), say so explicitly in the reviewer's prompt too, since `plan-reviewer` itself falls back to inferring intent from `git log`/diff in that case.

3. **Synthesize for the user.** Report concisely: what was implemented (files changed, verification results from the implementer's own report), and what the reviewer found. If the reviewer returned findings:
   - `CONFIRMED` and non-trivial → surface them clearly and ask whether to loop back to step 1 with a fix instruction, or stop here. Do this at most once automatically-adjacent (i.e. don't chain a second implement→review round without checking in) — this is not an unattended retry loop.
   - Nothing found → say so plainly, don't pad the summary with invented caveats.

## Rules

- Never skip step 2 — running the reviewer after every implementation is this skill's entire reason to exist, not an optional extra.
- Only pass `args` and the implementer's own report into subsequent stages — never the rest of the conversation.
- Respect an explicit executor choice; follow the available-executors guidance below if that executor is missing.

## Available executors in this repository

Only `claude-implementer` is bundled. If the user explicitly requests Codex, use the documented `npm run orchestrate` workflow, or report that the `codex-implementer` Claude subagent is unavailable. Do not silently substitute Claude for an explicitly requested executor.
