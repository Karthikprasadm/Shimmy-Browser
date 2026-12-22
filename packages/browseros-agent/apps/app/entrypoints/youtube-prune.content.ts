import {
  hasYouTubeAdKeys,
  hasYouTubeFeedAdKeys,
  pruneYouTubeFeedAds,
  pruneYouTubePlayerAds,
} from '@/lib/adblock/youtube-prune.helpers'

const PLAYER_API_RE = /\/youtubei\/v1\/player(\?|$)/
const FEED_API_RE = /\/youtubei\/v1\/(next|browse)(\?|$)/

function isShieldsOff(): boolean {
  return document.documentElement?.dataset.shimmyShields === 'off'
}

function emitBlocked(count: number, source: 'player' | 'feed'): void {
  if (count <= 0) return
  window.dispatchEvent(
    new CustomEvent('shimmy:yt-ad-blocked', {
      detail: { count, source },
    }),
  )
}

function prunePlayerAndEmit(value: unknown): number {
  const removed = pruneYouTubePlayerAds(value)
  emitBlocked(removed, 'player')
  return removed
}

function pruneFeedAndEmit(value: unknown): number {
  const removed = pruneYouTubeFeedAds(value)
  emitBlocked(removed, 'feed')
  return removed
}

function hookWindowProperty(
  win: Record<string, unknown>,
  name: string,
  pruneFn: (value: unknown) => number,
): void {
  let current = win[name]
  if (current && !isShieldsOff()) {
    pruneFn(current)
  }
  try {
    Object.defineProperty(win, name, {
      configurable: true,
      enumerable: true,
      get() {
        if (!isShieldsOff()) {
          pruneFn(current)
        }
        return current
      },
      set(next: unknown) {
        if (!isShieldsOff()) {
          pruneFn(next)
        }
        current = next
      },
    })
  } catch {
    // Property already non-configurable; network hooks still run.
  }
}

export default defineContentScript({
  matches: ['*://*.youtube.com/*'],
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    const win = window as unknown as Record<string, unknown>

    // 1. Strip ad fields from initial globals before YouTube's player/SPA reads them.
    // Leaving adBreakHeartbeatParams untouched avoids "Experiencing interruptions?" stalls.
    hookWindowProperty(win, 'ytInitialPlayerResponse', prunePlayerAndEmit)
    hookWindowProperty(win, 'ytInitialData', pruneFeedAndEmit)

    // 2. Intercept fetch responses for /youtubei/v1/player and /youtubei/v1/(next|browse).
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
      const isPlayer = PLAYER_API_RE.test(url)
      const isFeed = !isPlayer && FEED_API_RE.test(url)
      if (!isPlayer && !isFeed) return response

      try {
        const rawText = await response.clone().text()
        if (isPlayer) {
          if (!hasYouTubeAdKeys(rawText)) return response
          const json = JSON.parse(rawText)
          if (prunePlayerAndEmit(json) === 0) return response
          return new Response(JSON.stringify(json), {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
          })
        }

        if (!hasYouTubeFeedAdKeys(rawText)) return response
        const json = JSON.parse(rawText)
        if (pruneFeedAndEmit(json) === 0) return response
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

    // 3. Intercept XMLHttpRequest for /youtubei/v1/player (SPA switches often use XHR).
    const xhrUrls = new WeakMap<XMLHttpRequest, string>()
    const origOpen = XMLHttpRequest.prototype.open
    XMLHttpRequest.prototype.open = function (
      method: string,
      url: string | URL,
      async?: boolean,
      username?: string | null,
      password?: string | null,
    ) {
      xhrUrls.set(this, typeof url === 'string' ? url : url.href)
      return origOpen.call(
        this,
        method,
        url,
        async ?? true,
        username ?? null,
        password ?? null,
      )
    }

    const respTextDesc = Object.getOwnPropertyDescriptor(
      XMLHttpRequest.prototype,
      'responseText',
    )
    if (respTextDesc?.get) {
      const origGetText = respTextDesc.get
      Object.defineProperty(XMLHttpRequest.prototype, 'responseText', {
        configurable: true,
        enumerable: respTextDesc.enumerable,
        get() {
          const text = origGetText.call(this) as string
          if (isShieldsOff()) return text
          const url = xhrUrls.get(this) ?? ''
          if (!PLAYER_API_RE.test(url) || !hasYouTubeAdKeys(text)) return text
          try {
            const json = JSON.parse(text)
            if (prunePlayerAndEmit(json) === 0) return text
            return JSON.stringify(json)
          } catch {
            return text
          }
        },
      })
    }

    const respDesc = Object.getOwnPropertyDescriptor(
      XMLHttpRequest.prototype,
      'response',
    )
    if (respDesc?.get) {
      const origGetResp = respDesc.get
      Object.defineProperty(XMLHttpRequest.prototype, 'response', {
        configurable: true,
        enumerable: respDesc.enumerable,
        get() {
          const value = origGetResp.call(this)
          if (isShieldsOff()) return value
          const url = xhrUrls.get(this) ?? ''
          if (!PLAYER_API_RE.test(url)) return value
          if (typeof value === 'string') {
            if (!hasYouTubeAdKeys(value)) return value
            try {
              const json = JSON.parse(value)
              if (prunePlayerAndEmit(json) === 0) return value
              return JSON.stringify(json)
            } catch {
              return value
            }
          }
          if (value && typeof value === 'object') {
            prunePlayerAndEmit(value)
          }
          return value
        },
      })
    }
  },
})
