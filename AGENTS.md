## Rule 0s
**Rule 0s are actions you (the agent) is not supposed to do unless the user explicitly asks for it.**

- COMMIT CODE WITHOUT PERMISSION FROM THE USER.
- READ OR WRITE INTO *.env* FILES.

## Commit messages
- Format: `type: subject` (e.g. `feat: users list & user detail endpoint`, `fix: ...`, `agents: ...`, `chore: ...`).
- **No `Co-Authored-By` or any other attribution trailer.**
- Length is situational:
  - **Straightforward changes** (defining models, serializers, views, routine additions, frontend components) that the diff explains on its own: subject line only.
  - **Changes that need context** (a gnarly bug, a non-obvious decision or trade-off, anything someone debugging later would need the reasoning for): add a concise but thorough body explaining the *why*: what was wrong or what was decided, and why this approach.
- One commit per logical change; make separate commits when asked.

## Branches
- Name new branches `<agent>/<title-of-the-task>`, in lowercase with hyphens (e.g. `claude/upgrade-expo-to-v58`).

## Pull requests
- **No "Generated with Claude Code" line, session link, or any other agent attribution footer** in PR descriptions or comments.
- **UI changes must be shown in the PR description:**
  - Static changes (e.g. a color, text, or spacing): a screenshot is enough.
  - Interactive changes (e.g. animations, gestures, pop-ups, multi-step flows): a screen recording of the whole flow.
- Update the screenshot or recording when a later push changes what it shows.

## Code comments
- Add comments and docstrings only when really necessary, i.e. when the code can't explain the *why* on its own.
- Prefer a single line: `# Example comment`.
- Multi-line docstrings and comment blocks are fine where the explanation genuinely needs them (e.g. a non-obvious constraint, a data shape stored in a JSONField, a planned change).
- No section banners or dividers (e.g. `# ---- Helpers ----`).

## Learnings log
The user documents what they learn in `learnings.md`.

- Whenever an interaction teaches the user something new, append an entry to `learnings.md`. This covers the project's tech stack, general software engineering, or anything technical or non-technical. It includes topics the user knew only partially or lacked depth in.
- Add the entry in the same session, once the discussion has concluded. Append new entries at the bottom and don't rewrite past entries unless asked.
- Use the format below. **The format will change over time**: this section is the source of truth, and older entries don't need migrating unless the user asks.

```markdown
### <Short title>
**Date:** <YYYY-MM-DD>, taken from the system clock (`date`)
**What?** What the interaction was about: the issue, topic, or what led to it.
**About?** The reasoning or summary of what was learned.
**Harness:** <the agent harness used for the session: Claude Code or OpenCode>
**Session:** <session id of the conversation>
```

- Code examples in **About?** are your call: include them only when they make the lesson clearer. If you're unsure whether a code example from the conversation is needed, ask the user.
- Diagrams are welcome where they help, such as flows, architecture, or state transitions. Use Mermaid or ASCII so they render in or read cleanly from the markdown.

## AI change log
Agents record the changes they make in `AI_CHANGE_LOG.md`.

- Log **every significant change** you make: new or reworked screens, components, routes, or hooks; behaviour, layout, or design changes; bug fixes; reverts; and dependency, config (`app.json`, `package.json`), or asset changes.
- Skip trivial edits that change nothing for the user or the next developer (typos, formatting, lint-only fixes) and edits to agent rules files like this one.
- Log each change in the same session, once it's made and verified. If the change is committed, include the log update in the same commit.
- Append at the bottom. Don't rewrite past entries unless asked; a later revert or rework gets its own entry that points back to the earlier one.
- Use the format below. **The format will change over time**: this section is the source of truth, and older entries don't need migrating unless the user asks.

Start each session with a session block, the first time you log something in it:

```markdown
---

## Session: <YYYY-MM-DD>, taken from the system clock (`date`)

### Summary

<One short paragraph covering everything this session changed. Update it as more changes are logged.>
```

Add one section per significant change:

```markdown
---

## <Change type>: <Short title>

<Change type is one of: Feature, Change, Fix, Revert, Refactor, Chore. Add a line of context if the title doesn't explain itself, e.g. the user feedback being addressed.>

### Files Created

| File | Purpose |
| ---- | ------- |
| `path/to/file.tsx` | What it is for. |

### Files Modified

#### `path/to/file.tsx`

- What changed and, where it isn't obvious, why.
- Include old → new values for tweaks (e.g. `paddingBottom` from `spacing.md` to `spacing.sm`).

### Files Deleted

- `path/to/file.png`: why it was removed.
```

- Leave out any **Files** subsection that has nothing in it.
- For fixes, open the section with `### Problem` (what was wrong and why), then `### Fix`, then `### Verification` (how you confirmed it works, or that it wasn't verified and why), before the Files subsections.
- Code snippets are your call: include them only for key logic, config, or a non-obvious pattern, not for whole files.
- Close each session with these sections, and update them as the session goes on:

```markdown
---

## Decisions Made

1. **<Decision.>** Why it was made, and any trade-off.

---

## Known Issues Left

1. **<Issue.>** What is missing or broken, and anything deferred on purpose.

---

_Last updated: <YYYY-MM-DD>_
```

- Decisions and known issues carry over: repeat the ones from earlier sessions that still hold, drop the ones that were resolved, and keep exactly one `_Last updated_` line at the very bottom of the file.
