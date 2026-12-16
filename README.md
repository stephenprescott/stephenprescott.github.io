# stephenprescott.github.io

Stephen Groff's portfolio site (Eleventy 3 + Nunjucks), with an "Ask Stephen's AI" chat Worker in `chat/`. Every page uses the dark shell (`src/_includes/layouts/shell.njk`, `src/assets/css/shell.css`, Space Grotesk). The site is dark only: there is no light theme or theme toggle, and the hosted demos are pinned to their dark themes.

## Résumé

One data file, two outputs. Edit only `src/_data/resume.json` (the content of the approved "Quiet Navy" résumé; every bullet is a `lead` ending in a colon plus plain `text`).

- `/resume/` (`src/resume.njk`, `src/assets/css/resume.css`, `src/assets/js/resume.js`): the web résumé on the dark shell, in the Résumé link's cyan instead of the site's orange. The sidebar holds the profile, Download PDF, a Jump to list that marks the section in view, and the skills. Roles expand and collapse. Projects and Case studies come from the main Projects in `builds.json` (Data Central first, with its résumé bullets; the "other" builds stay off the résumé).
- `/resume/pdf/` (`src/resume-pdf.njk`, styles in `src/_includes/resume/pdf.css`): the print design the PDF is made from, light on purpose, `noindex` and out of the sitemap. `node scripts/build-resume-pdf.mjs _site` prints it to `/resume/stephen-groff-resume.pdf` (Letter, 3 pages, in the bundled Selawik font), which the Download PDF button serves.

Toolchain verified: Node v24.22.3, npm 11.19.1, git 2.55.0. The deploy workflow builds on Node 24.

## Adding a project

Add one entry to `src/_data/projects.json`: `slug`, `title`, `eyebrow`, `summary`, `image`, `imageAlt`, `tags`, `href`. It appears on `/projects/` with no template edits; if it has a `caseStudy` and no `href`, its card links to the case study page automatically. For a case study page, add a `caseStudy` object (`meta`, `problem`, `approach`, `result`, `figures`, `stats`); the page is generated at `/projects/<slug>/` and prev/next links follow list order. Set `"placeholder": true` on anything unfinished: `npm run build:prod` refuses to build until every placeholder is gone.

## Adding a build

Add an entry (or a pair to an entry) in `src/_data/builds.json`: it appears in the landing page's Projects tabs (`"group": "main"`) or under Other projects (`"group": "other"`), in the dossier, and in the chat knowledge pack, with no template edits. Missing text is `null`, never placeholder text; the page shows "Coming soon". The rules are checked on every build (`lib/builds-data.mjs`).

## Where the drawings live

- Landing page markup: `src/_includes/partials/landing.njk` and `src/_includes/components/dossier.njk`; styles in `src/assets/css/landing.css`.
- Sky and black-hole canvases: `src/assets/js/universe.js`; cards, explorer and fly-down: `src/assets/js/landing.js`.
- Tool drawings (SVG): `src/_includes/components/tool-drawing.njk`.
- Dark shell (nav, footer, tokens): `src/_includes/layouts/shell.njk`, `src/assets/css/shell.css`; chat restyle: `src/assets/css/chat-shell.css`.
- Size limits for these files: `test/budget.test.mjs`.

Commands: `npm run dev` (preview), `npm run build`, `npm run build:prod` (fails on placeholder content or missing launch values), `npm test`.

## Phase 2 / Launch

**What phase 2 adds:** the landing page (v2, "Dossier": the name, five rotating capability cards and the link row over a black hole, then the Projects explorer, one build and one tool/case-study dossier at a time; `src/_includes/partials/landing.njk`, `src/assets/js/landing.js`, data in `src/_data/builds.json`), nine case studies under `/case-studies/`, `/resume/` with a PDF download, motion, `/llms.txt`, the chat knowledge pack at `/chat/knowledge.json` and the chat widget. The site is live at https://stephenprescott.github.io/ and the launch steps below have been done and are kept as the record of how it was set up (and what to repeat for a new Worker or a fresh deploy).

**Production gate.** `npm run build:prod` refuses to build while any data node has `"placeholder": true` (none today) or while `chat.json` `endpoint` is empty or not `https://`. Setting `"enabled": false` in `chat.json` skips that check and renders no chat UI. (The site has no contact form, so there is no form key to check.)

**Launch steps (Stephen, in order):**

1. Approve the copy: review every placeholder-flagged item with `npm run dev`; remove each flag only once approved.
2. Cloudflare: create the account, `npx wrangler login`, create the KV namespace (`npx wrangler kv namespace create LIMITS`, put the id in `chat/wrangler.toml`), set the Anthropic key as a Worker secret (`npx wrangler secret put ANTHROPIC_API_KEY`, typed by Stephen), and set an Anthropic monthly spend limit in the Anthropic console.
3. Deploy the Worker: `cd chat && npm install && npx wrangler deploy`. Note the URL.
4. Run the eval locally (about 16 minutes): see `chat/README.md` → Eval. All 25 cases must pass; fix the prompt or the pack, never the eval.
5. Put the Worker URL in `src/_data/chat.json` `endpoint`. `npm run build:prod` and `npm test` must pass. Commit.
6. `gh auth status` must show `stephenprescott` as the active account.
7. Set the Pages source to GitHub Actions first. Then publish a fresh one-commit history so earlier private drafts never reach GitHub: `git checkout --orphan publish`, `git commit -m "Launch"`, `git push --force origin publish:main`. Keep working on `publish` as the new main afterwards. The deploy workflow tests, builds, generates the resume PDF and publishes.
8. Verify live: `/`, `/chat/knowledge.json`, `/llms.txt` and `/resume/stephen-groff-resume.pdf` return 200; ask the chat three eval questions.

**Local chat widget.** The widget renders only when an endpoint is set. Run the Worker with `npx wrangler dev` in `chat/` (port 8787), then start the site with the endpoint, e.g. PowerShell `$env:CHAT_ENDPOINT='http://localhost:8787/'; npm run dev` (bash: `CHAT_ENDPOINT=http://localhost:8787/ npm run dev`). `http://localhost:8080` is in the Worker's `ALLOWED_ORIGINS`.

**Resume PDF.** The PDF is generated after a build by `node scripts/build-resume-pdf.mjs _site` (the deploy workflow does this); it prints `/resume/pdf/`. On a plain local build the Download PDF link 404s until you run it.
