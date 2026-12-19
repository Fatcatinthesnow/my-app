// Runs on Solaris's pages and passes today's plan status on to the extension.
// Solaris saves it in localStorage and fires an event of the same name whenever it changes.
const STATUS_KEY = 'studyTracker.planStatus'

function sendStatus() {
  try {
    const saved = localStorage.getItem(STATUS_KEY)
    if (saved) chrome.runtime.sendMessage({ type: 'solaris-plan-status', status: JSON.parse(saved) })
  } catch {
    // The extension was reloaded or the status is unreadable; the next change tries again.
  }
}

sendStatus()
window.addEventListener(STATUS_KEY, sendStatus)
