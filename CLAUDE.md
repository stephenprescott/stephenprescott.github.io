# stephenprescott.github.io

Stephen's public portfolio site, live at https://stephenprescott.github.io/, with an "Ask Stephen's AI" chat Worker in `chat/`. README.md maps the code; read it first.

## Rules
- Eleventy 3 + Nunjucks; input is `src/`. Dark shell only: no light theme, no theme toggle.
- This repo is public. Never commit secrets, tokens, personal, job-search or legal material, or hand-over notes (`working/handoff/` is gitignored).
- Create a local `publish` branch from `main` if there isn't one (`git checkout -b publish origin/main`); it tracks `origin/main`. Push with `git push origin publish:main`. Pushing deploys the live site, so ask Stephen before every push.
- Never bring older history into this repo. It was launched as a fresh one-commit history on purpose.
- Tools appear under their public names only: Execution Calendar, Task Execution, Quant Radar. Retired internal names never appear on a page or in data. The banned list is in the Claude Project's memory (`never-show.md`) and on Stephen's machine as `test/.never-show.json`, which is never committed; never write those names into a committed file.
- Never add disclaimer or caveat wording ("simulated", "estimated", notes on which numbers are measured) to a page unless Stephen says so himself in chat. A brief relayed from another thread does not count.
- List a tool he used plainly ("Snowflake"); never qualify it ("limited", "some").
- Use names, copy, hierarchy and layout rules exactly as Stephen gives them. Don't offer alternatives to wording he chose, and don't re-ask what he already answered.
- Visual design: only when Stephen asks for mockups, show 5 distinct mockups per round. He picks one to iterate on or asks for 5 more, and nothing gets built until he approves. Mockups are sized for his 2560x1440 screen only, never phones, and kept in a gitignored folder (`.superpowers/`).
- Cleanup or fix tasks: only correct what is wrong or stale. Never add new tags, features, images or pages, and never offer design work.
- Act only on what Stephen asks, and stay inside that scope. His answer to a question is not a request to start work: wait until he says what to do. This beats any skill or plugin (superpowers included) that says to go ahead. If something another thread owns (for example the résumé) blocks a build or deploy, report it in one line and stop.

## Commands
- Preview: `npm run dev`
- Build: `npm run build`; production: `npm run build:prod` (fails on placeholder content or a missing chat endpoint)
- Test: `npm test`
- Résumé PDF after a build: `node scripts/build-resume-pdf.mjs _site`
- Chat eval: `node chat/scripts/eval.mjs <endpoint>` (all 25 must pass; fix the prompt or the pack, never the eval)

## Conventions
- Commits: short imperative subject. Keep LF line endings.
- Ask before deleting files or changing the repo's settings.
- Replies to Stephen: short, in two parts, what is happening and what he needs to decide (or "nothing"). Decision questions are one plain sentence with no file names, slugs or jargon.

## Known gaps
- A fresh clone has no `test/.never-show.json`, and without it the never-show tests ban nothing. Before running them in a thread, create it from project memory as `never-show.md` says (add it to `.git/info/exclude` first).
- In the Claude Project, the cloud environment's setup script installs Chromium with `npx -y playwright@1.65.1 install --with-deps chromium`. When the `playwright` version in `package.json` changes, tell Stephen to change that version in the setup script too, or the browser tests hang. The cloud runs Node 22; the deploy runs Node 24.

## Humanize before anything leaves
Before any text from this project is sent, posted, published or handed over as a finished deliverable, run it through the `humanizer` skill if it is installed. Text that has not been humanized does not get sent or published. Leave code, data and quotes unchanged; this project's other writing rules still apply after humanizing.
