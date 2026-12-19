import { blockState, BLOCKED_URL_PATTERN, readStatus } from './blocking.js'

// The blocked address comes after "#" (see background.js), already URL-encoded; only YouTube addresses are reopened.
const blockedUrl = location.hash.slice(1)
const returnUrl = new RegExp(BLOCKED_URL_PATTERN).test(blockedUrl) ? blockedUrl : 'https://www.youtube.com/'

async function render() {
  const { status, solarisOrigin } = await chrome.storage.local.get(['status', 'solarisOrigin'])
  const { blocked, remaining } = blockState(readStatus(status), Date.now())
  if (!blocked) {
    location.replace(returnUrl)
    return
  }
  const list = document.getElementById('remaining')
  list.replaceChildren(
    ...remaining.map((item) => {
      const entry = document.createElement('li')
      entry.textContent = item
      return entry
    }),
  )
  if (solarisOrigin) document.getElementById('open-solaris').href = `${solarisOrigin}/#/study/timer`
}

render()
chrome.storage.onChanged.addListener(render)
