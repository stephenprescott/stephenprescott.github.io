---
name: stage-handoff
description: Use in Website to write the hand-over file when a work session ends, when Stephen says "hand over", or when the context nears 150K tokens; and to load it on the FIRST message of a new session that picks up site, page or case-study work. Replaces pasting kickoff briefs. Not for "continue" or "go" inside a running session.
---

# Stage hand-over

The hand-over is one file: `working/handoff/NEXT.md` in this project (`C:\Documents\AI\Website`). NEXT.md is always the current one; the archive is history only. Before writing a new one, move the old copy to `working/handoff/archive/NEXT-<YYYY-MM-DD-HHMM>.md`, named from the old file's "written" line (create `archive/` if missing). Paths in NEXT.md are relative to the project root; memory files live in `~/.claude/projects/C--Documents-AI-Website/memory/`.

`working/handoff/` is git-ignored: this repo is public, so NEXT.md never gets committed. NEXT.md is a short pointer, not a second plan. Link the work's own plan and design files and `working/task_plan.md`; never copy their content into it.

## Write mode
When: the session's work is ending, Stephen says "hand over", or `get_usage` ("self") shows the context at or near 150K tokens (write it before asking him "New session / Stay here").

1. Write `working/handoff/NEXT.md`: a first line `# Hand-over (written YYYY-MM-DD HH:MM)`, then these `##` headings in this order:
   - **Goal**: one line.
   - **Gate**: the approval this work waits on (a plan, design, mockup or draft), its file path, and its status ("approved YYYY-MM-DD", "approved with changes pending", "not approved", or "none" if no approval applies).
   - **State**: what is done; the repo's branch and last commit hash (`git log -1 --format=%h`); "nothing committed" if so.
   - **Files touched**: paths.
   - **Rulings this session**: Stephen's exact words, quoted, with the date.
   - **Open decisions**: each one a question.
   - **Next step**: one concrete action. If an open decision must be settled first, the next step is asking it.
   - **Links**: the work's plan and design files, `working/task_plan.md`, and the memory files this work's rulings came from. Write "none" for any that don't exist.
2. Show Stephen the file path and the Next step line. Don't paste the whole file into chat.
3. If it was written at the 150K check and Stephen picks "Stay here", rewrite it again before the session ends.

## Start mode
When: the first message of a new session asks to pick up site, page or case-study work, or names a stage. Never mid-session.

1. Read `working/handoff/NEXT.md`. If it's missing, say so in one line and ask what to load.
2. Read the approved file named under Gate and the files under Links that the next step needs. If that file or a file the next step works on is missing, say so and ask before starting.
3. Say in one line what you loaded: the goal, the gate and the next step.
4. **Gate check:** if the next step builds from a plan, design or draft whose Gate status is anything other than "approved YYYY-MM-DD" (or "none"), don't build. Say so, and make getting that approval the next step. If Stephen's message asks to go past the gate, the gate wins: say so in one line.
5. Ask the open decisions as one AskUserQuestion card, recommendation first, and wait for the answer. Then start the next step.

## Before output leaves
Before any text from this skill is sent, posted or handed over as a finished deliverable, run it through the `humanizer` skill. NEXT.md itself is a working file and is exempt; reader-facing copy is not.
