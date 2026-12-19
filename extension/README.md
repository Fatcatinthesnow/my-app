# Solaris Blocker

A Chrome extension that blocks YouTube until today's Solaris study plan is done and no schedule block has been missed.

Solaris saves today's plan status in the page (`studyTracker.planStatus`); `solaris-status.js`
reads it on Solaris's pages and the extension turns YouTube's redirect on or off. Only opening
youtube.com itself is blocked: YouTube players inside Solaris (the playlist) keep working.

## Install (Chrome)

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose this `extension` folder.
3. Open Solaris (http://localhost:5173 or https://solaris-quant.netlify.app) in Chrome so the
   extension learns today's plan.

After changing the extension's files, click the reload arrow on its card in `chrome://extensions`.

## Rules

- No plan, or Solaris never opened with the extension installed: nothing is blocked.
- Plan unfinished: youtube.com shows "Finish your plan first" with what's left.
- A schedule block that ends unticked: blocked until it's ticked in Solaris, from its end time on.
  Solaris sends the end times of today's unticked blocks, so this works even when Solaris isn't open.
- Plan done and nothing missed: YouTube opens (the blocked page sends you on to where you were going).
- After midnight, a daily plan blocks again until Solaris is opened and counts the new day.
