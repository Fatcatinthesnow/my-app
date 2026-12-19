# Solaris

Solaris is a study planner and tracker for students preparing for quant trading or software interviews. You plan your day in time blocks, time your studying per class, and practice interview skills, all in one place. Its Chrome extension blocks YouTube until you've done what you planned.

<!-- Screenshot goes here -->

## Try it

Open **https://solaris-quant.netlify.app** in a browser. A short tour shows you around on your first visit. Everything you enter is saved only in your own browser, so the site starts empty and no account is needed.

What you can do there:

- **Study:** plan each day as blocks on an hour timeline and tick them off, run a study timer that logs hours per class while your YouTube or SoundCloud playlist plays, count down to exams, and see your day, week, or month at a glance.
- **Practice:** a checklist for [Brainstellar](https://brainstellar.com)'s brainteasers, timed mental math games, lessons and quizzes on 64 math, probability, CS, and markets skills, and a LeetCode log with a review queue.
- **Career:** a roadmap of goals toward interviews, spoken mock interviews, and an internship deadline tracker.
- **Arcade:** a platformer you can play only with minutes earned by studying, and a daily Pokémon battle.

To block YouTube, install the extension: open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose the `extension` folder from this repository. See [extension/README.md](extension/README.md).

## Run it from the code

You need [Node.js](https://nodejs.org) (LTS).

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

To test, lint, and build:

```bash
npm test
npm run lint
npm run build
```

`npm run build` writes the site to `dist/`.

## Built with

React 19, TypeScript, and Vite; tested with Vitest and Testing Library; linted with oxlint; hosted on Netlify. The blocker is a Manifest V3 Chrome extension.

## How it was made

I built Solaris by directing [Claude Code](https://claude.com/claude-code): I decided what to build, tried each feature, and gave corrections, and Claude Code wrote the code. [PLAN.md](PLAN.md) records what was built, the decisions behind it, and the problems along the way.
