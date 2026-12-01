---
name: commit
description: Creates a git commit through the commit-writer agent - it reads the diff and drafts a message in the project format ([branch] summary + imperative bullets), the developer approves or edits it, then the commit is made and a push (or push --set-upstream) is offered. Use when the user invokes /commit, asks to commit changes, or asks to write a commit message.
---

# `/commit` - drafted, approved, then committed

You (the current session) run this flow. `commit-writer` only drafts; confirmation, commit and push happen here, because only this session can talk to the developer.

## Input

`args` is optional: extra hints for the message (for example "only the cart changes" or "mention the icon"). Pass them to the agent as-is.

## Steps

1. **Draft.** Call:
   ```
   Agent({ subagent_type: "commit-writer", prompt: "Draft a commit message for the current changes." + <args, if any>, run_in_background: false })
   ```
   If the agent reports there is nothing to commit, tell the developer and stop.

2. **Show the draft.** Print to the developer:
   - the branch and scope (staged only / all changes);
   - the list of files that will be committed, and the SUSPICIOUS list separately, if not empty;
   - the full message in a code block.

   **The generated commit text must always be visible in the chat** - every time a draft (or an edited version) is produced, not only the first time. Text printed just before a tool call can be collapsed or hidden in some UIs, so in addition to printing it, put the full message into the `AskUserQuestion` itself: into the `preview` of the `Commit` option, and a short form (branch + summary line) into the question text. Never ask for approval of a message the developer has not been shown verbatim.

3. **Get approval.** Ask with `AskUserQuestion` (header `Commit`), options:
   - `Commit` - commit with this message and file list;
   - `Edit message` - the developer writes corrections (via Other / notes);
   - `Change files` - the developer says what to add or drop;
   - `Cancel`.

   On edits, apply them yourself (or re-run `commit-writer` with the correction if the change is substantial), re-check the sanitization rules below, show the new version and ask again. **Never commit without an explicit `Commit` answer for the exact text and file list shown last.** If `AskUserQuestion` is unavailable, ask in plain text and end the turn - wait for the reply.

4. **Stage.** Only if scope was `all` (nothing was staged before): `git add -- <each approved file>`. Never `git add -A` / `git add .`, never stage SUSPICIOUS files unless the developer explicitly included them. If scope was `staged`, do not touch the index.

5. **Commit.** Before running, re-check that the message contains none of `"` `` ` `` `$` `\` `!` `'`. Then run exactly:
   ```
   git commit -m "<approved message>"
   ```
   The message is multi-line; pass it inside the double quotes with real line breaks. Do not add trailers or co-author lines - the project template does not have them.
   - If the repo has a `pre-commit` hook and it fails, show its output and stop - do not retry with `--no-verify`, do not amend. Offer to fix the reported problem and then rerun `/commit`.
   - After success, show `git log -1 --stat --format=%B` briefly (hash + message).

6. **Offer a push.** Determine the branch state:
   ```
   git rev-parse --abbrev-ref --symbolic-full-name @{u}      # upstream configured?
   git ls-remote --exit-code --heads origin <branch>         # branch exists on remote?
   ```
   - Upstream exists: ask whether to run `git push`.
   - Branch exists on `origin` but no upstream: ask whether to run `git push --set-upstream origin <branch>`.
   - Branch not on remote: say the branch is local only and ask whether to run `git push --set-upstream origin <branch>`.

   Push only on an explicit yes. Never force-push. If the push is rejected (non-fast-forward), report it and suggest `git pull --rebase` - do not run it without being asked.

## Rules

- One approval covers one commit and one push question; approval for an earlier commit in the session does not carry over.
- Do not amend, rebase, reset or stash as part of this flow.
- Never commit to `main` or `release-candidate/*` directly without warning the developer first and getting a separate confirmation.
