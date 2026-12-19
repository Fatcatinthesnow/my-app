import { blockState, BLOCKED_URL_PATTERN, readStatus, SOLARIS_ORIGINS } from './blocking.js'

const RULE_ID = 1

/** Turns the YouTube redirect on or off to match the saved plan status. */
async function updateRules() {
  const { status } = await chrome.storage.local.get('status')
  const { blocked } = blockState(readStatus(status), Date.now())
  // The original address goes after "#" so the blocked page can send you back once the plan is done.
  const rule = {
    id: RULE_ID,
    priority: 1,
    action: { type: 'redirect', redirect: { regexSubstitution: `${chrome.runtime.getURL('blocked.html')}#\\0` } },
    condition: { regexFilter: BLOCKED_URL_PATTERN, resourceTypes: ['main_frame'] },
  }
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [RULE_ID],
    addRules: blocked ? [rule] : [],
  })
}

chrome.runtime.onMessage.addListener((message, sender) => {
  // Only Solaris's own pages may report the plan.
  if (message?.type !== 'solaris-plan-status' || !SOLARIS_ORIGINS.includes(sender.origin)) return
  const status = readStatus(message.status)
  if (!status) return
  chrome.storage.local.set({ status, solarisOrigin: sender.origin }).then(updateRules)
})

// Checked every minute too, so a daily plan starts blocking again after midnight.
chrome.alarms.create('recheck', { periodInMinutes: 1 })
chrome.alarms.onAlarm.addListener(updateRules)
chrome.runtime.onStartup.addListener(updateRules)
chrome.runtime.onInstalled.addListener(updateRules)
