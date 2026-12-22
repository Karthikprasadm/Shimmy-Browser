const AD_KEYS = [
  'adPlacements',
  'playerAds',
  'adSlots',
  'adBreakHeartbeatParams',
] as const

const PLAYER_API_RE = /\/youtubei\/v1\/(player|next|browse)(\?|$)/

function isShieldsOff(): boolean {
  return document.documentElement?.dataset.shimmyShields === 'off'
}

function pruneAdKeys(value: unknown): void {
  if (!value || typeof value !== 'object') return
  const record = value as Record<string, unknown>
  for (const key of AD_KEYS) {
    if (key in record) {
      if (key === 'adBreakHeartbeatParams') {
        delete record[key]
      } else {
        record[key] = []
      }
    }
  }
  if (record.playerResponse && typeof record.playerResponse === 'object') {
    pruneAdKeys(record.playerResponse)
  }
}

export default defineContentScript({
  matches: ['*://*.youtube.com/*'],
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    const win = window as unknown as Record<string, unknown>

    // 1. Intercept window.ytInitialPlayerResponse before YouTube's player reads it.
    let initialPlayerResponse = win.ytInitialPlayerResponse
    if (initialPlayerResponse && !isShieldsOff()) {
      pruneAdKeys(initialPlayerResponse)
    }
    try {
      Object.defineProperty(win, 'ytInitialPlayerResponse', {
        configurable: true,
        enumerable: true,
        get() {
          if (!isShieldsOff()) {
            pruneAdKeys(initialPlayerResponse)
          }
          return initialPlayerResponse
        },
        set(next: unknown) {
          if (!isShieldsOff()) {
            pruneAdKeys(next)
          }
          initialPlayerResponse = next
        },
      })
    } catch {
      // Property already non-configurable; fetch and JSON.parse hooks still run.
    }

    // 2. Intercept YouTube player JSON API responses via fetch.
    const origFetch = window.fetch
    const wrappedFetch = async (
      input: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      const response = await origFetch.call(window, input, init)
      if (isShieldsOff()) return response
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url
      if (!PLAYER_API_RE.test(url)) return response
      try {
        const cloned = response.clone()
        const json = await cloned.json()
        pruneAdKeys(json)
        return new Response(JSON.stringify(json), {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
        })
      } catch {
        return response
      }
    }
    window.fetch = Object.assign(wrappedFetch, origFetch) as typeof fetch

    // 3. Prune ad fields from parsed JSON objects used internally by YouTube's SPA.
    const origJsonParse = JSON.parse
    JSON.parse = function (
      text: string,
      reviver?: (this: unknown, key: string, value: unknown) => unknown,
    ) {
      const parsed = origJsonParse.call(this, text, reviver)
      if (!isShieldsOff()) {
        pruneAdKeys(parsed)
      }
      return parsed
    }
  },
})
