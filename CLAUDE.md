# Solaris

A personal productivity tracker and quant trading prep app, built for its owner's own daily use.

## The App

- **Vision:** A start/stop study timer that logs hours per class and plays a chosen YouTube or SoundCloud playlist while it runs; a schedule planner with checkable blocks; LeetCode and mental math logs with streaks and history; quant interview prep (Brainstellar brainteasers with a checklist, skill-tree lessons with quizzes, a roadmap of goals toward interviews, mock interviews, an internship tracker); and an Arcade (Solar Dash and a Cynthia battle) played with minutes earned by studying. A Chrome extension (`extension/`) blocks YouTube until the day's plan is done. Clean Linear-style design with dark mode.
- **Live site:** https://solaris-quant.netlify.app
- **Plan and history:** see `PLAN.md`.

## Platform and Stack

- Web app: React 19 + TypeScript + Vite, routed with URL hashes (no router library).
- Data lives in the browser (localStorage); there is no server or account yet.
- Tests: Vitest + Testing Library. Linting: oxlint.
- Hosting: Netlify, deployed from this machine with the Netlify CLI (`.netlify/` links the folder to the site and stays out of git).
- Chrome extension: Manifest V3, in `extension/`, installed with Load unpacked.

## Commands

```bash
npm install          # install dependencies
npm run dev          # dev server at http://localhost:5173
npm test             # run all tests once
npm run lint         # oxlint
npm run build        # type-check and build to dist/
npm run deploy       # build and publish to Netlify
npm run cynthia-pool # rebuild src/cynthia/pool.json from Smogon
```

Before committing, run `npm test`, `npm run lint`, and `npm run build`, and fix anything that fails.

## Working Style

- **Explained:** Claude writes the code and explains what it is doing and why as it goes.
- **Standing corrections:**
  - The owner says what done looks like before asking for a change (2026-10-13). Use that as the change's finish line; if a request comes without it, ask for it before building.

## Keeping PLAN.md

`PLAN.md` is the running plan and history, and Claude keeps it. Read it at the start of a session and update it before committing:

- **The App:** what it does and why.
- **Done:** features that work, newest last, one line each, dated.
- **Next:** what to build next, in order.
- **Decisions:** significant choices with the reason and the alternatives considered, in the owner's terms.
- **Problems:** bugs that took real effort, their cause, and the fix.

Don't invent progress or reasons; if a reason is unclear, ask.

## Conventions

- Before committing, check `git diff --cached` for staged changes that aren't part of the commit (a stray staged deletion once broke the pushed build).
- Commit messages explain why, not just what. Never commit secrets (`.env` files, keys) or build output.
- Fix compiler and linter warnings rather than suppressing them.
- When fixing a bug, add a test that would have caught it.
- Solar Dash levels must stay beatable and give at least 3 frames for every jump; the level tests check both, but a person still has to play a level to know it's fair.
- `PLAYTEST_MODE` (src/arcade/playtest.ts) is dev-only; `ONE_BATTLE_PER_DAY` (src/cynthia/teams.ts) is off for testing until the owner says otherwise.
- When testing in Claude's browser pane, open screens by address or with an in-page click, not a pane click on a tab link (those skip the app's `hashchange` event).
- Content from other owners (Brainstellar puzzles, Pokémon sprites, Geometry Dash, Wings of Fire) is loaded live or replaced with original work, never copied into the repo, because the site is public.
