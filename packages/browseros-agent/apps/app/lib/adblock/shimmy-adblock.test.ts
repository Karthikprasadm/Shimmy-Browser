import { afterEach, describe, expect, it, mock } from 'bun:test'
import {
  attachCosmeticFilter,
  attachWebRequestBlocker,
  initializeAdblocker,
  normalizeRequestType,
  type ShieldsRuntime,
} from './shimmy-adblock'

const originalChrome = (globalThis as typeof globalThis & { chrome?: unknown })
  .chrome
const originalFetch = globalThis.fetch

afterEach(() => {
  if (originalChrome === undefined) {
    Reflect.deleteProperty(globalThis, 'chrome')
  } else {
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: originalChrome,
    })
  }
  globalThis.fetch = originalFetch
})

describe('shimmy-adblock adapter', () => {
  it('maps Chrome webRequest resource types to adblock-rust types', () => {
    expect(normalizeRequestType('xmlhttprequest')).toBe('xhr')
    expect(normalizeRequestType('script')).toBe('script')
    expect(normalizeRequestType('image')).toBe('image')
    expect(normalizeRequestType('unknown_future_type')).toBe('other')
  })

  it('cancels matching requests and leaves allowed requests untouched', () => {
    let capturedListener:
      | ((
          details: chrome.webRequest.OnBeforeRequestDetails,
        ) => chrome.webRequest.BlockingResponse | undefined)
      | undefined
    const removeListener = mock(() => {})

    const mockWebRequest = {
      onBeforeRequest: {
        addListener: (fn: typeof capturedListener) => {
          capturedListener = fn
        },
        removeListener,
      },
    } as unknown as typeof chrome.webRequest

    const engine = {
      shouldBlock: (
        url: string,
        _source: string,
        _type: string,
        _method: string,
      ) => url.includes('ads.example.com'),
    }

    const dispose = attachWebRequestBlocker(engine, mockWebRequest)
    expect(capturedListener).toBeDefined()

    const blocked = capturedListener?.({
      url: 'https://ads.example.com/banner.js',
      initiator: 'https://example.org',
      type: 'script',
      method: 'GET',
    } as chrome.webRequest.OnBeforeRequestDetails)
    expect(blocked).toEqual({ cancel: true })

    const allowed = capturedListener?.({
      url: 'https://cdn.example.org/app.js',
      initiator: 'https://example.org',
      type: 'script',
      method: 'GET',
    } as chrome.webRequest.OnBeforeRequestDetails)
    expect(allowed).toBeUndefined()

    dispose()
    expect(removeListener).toHaveBeenCalledTimes(1)
  })

  it('injects cosmetic CSS only for top-level http(s) navigations', () => {
    let navListener:
      | ((
          details: chrome.webNavigation.WebNavigationTransitionCallbackDetails,
        ) => void)
      | undefined
    const insertCSS = mock(async () => {})
    const executeScript = mock(async () => [])
    const removeListener = mock(() => {})

    const mockWebNavigation = {
      onCommitted: {
        addListener: (fn: typeof navListener) => {
          navListener = fn
        },
        removeListener,
      },
    } as unknown as typeof chrome.webNavigation

    const mockScripting = {
      insertCSS,
      executeScript,
    } as unknown as typeof chrome.scripting

    const engine = {
      shouldBlock: () => false,
      cosmeticCss: (url: string) =>
        url.includes('example.org')
          ? '.ad-slot { display: none !important; }'
          : '',
      injectedScript: () => '',
    }

    const dispose = attachCosmeticFilter(
      engine,
      mockWebNavigation,
      mockScripting,
    )

    navListener?.({
      tabId: 7,
      frameId: 1,
      url: 'https://example.org/frame',
    } as chrome.webNavigation.WebNavigationTransitionCallbackDetails)
    navListener?.({
      tabId: 7,
      frameId: 0,
      url: 'chrome://settings',
    } as chrome.webNavigation.WebNavigationTransitionCallbackDetails)
    expect(insertCSS).not.toHaveBeenCalled()

    navListener?.({
      tabId: 7,
      frameId: 0,
      url: 'https://example.org/article',
    } as chrome.webNavigation.WebNavigationTransitionCallbackDetails)
    expect(insertCSS).toHaveBeenCalledTimes(1)
    expect(executeScript).not.toHaveBeenCalled()

    dispose()
    expect(removeListener).toHaveBeenCalledTimes(1)
  })

  it('falls back cleanly to Ghostery when WASM cannot initialize', async () => {
    Object.defineProperty(globalThis, 'chrome', {
      configurable: true,
      value: {
        runtime: {
          getURL: (path: string) => `chrome-extension://test/${path}`,
        },
        webRequest: {
          onBeforeRequest: {
            addListener: mock(() => {}),
            removeListener: mock(() => {}),
          },
          onHeadersReceived: {
            addListener: mock(() => {}),
            removeListener: mock(() => {}),
          },
        },
        webNavigation: {
          onCommitted: {
            addListener: mock(() => {}),
            removeListener: mock(() => {}),
          },
        },
        scripting: {
          insertCSS: mock(async () => {}),
          executeScript: mock(async () => []),
        },
      },
    })

    // Trigger WASM failure (no .wasm fetch available in unit test) while
    // returning valid minimal rules text for Ghostery's easylist.txt fallback.
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const target = String(url)
      if (target.endsWith('easylist.bin')) {
        return new Response('missing', { status: 404 })
      }
      if (target.endsWith('easylist.txt')) {
        return new Response('||ads.example.com^\n', { status: 200 })
      }
      return new Response('missing', { status: 404 })
    }) as unknown as typeof fetch

    const result = await initializeAdblocker()
    expect(result).toEqual({ backend: 'ghostery-fallback' })
  })

  it('tracks blocked counts and respects per-site disabledHosts toggle', () => {
    let capturedListener:
      | ((
          details: chrome.webRequest.OnBeforeRequestDetails,
        ) => chrome.webRequest.BlockingResponse | undefined)
      | undefined
    const mockWebRequest = {
      onBeforeRequest: {
        addListener: (fn: typeof capturedListener) => {
          capturedListener = fn
        },
        removeListener: mock(() => {}),
      },
    } as unknown as typeof chrome.webRequest

    const engine = {
      shouldBlock: (url: string) => url.includes('tracker.example.net'),
    }
    const runtime: ShieldsRuntime = {
      engine,
      backend: 'adblock-rust-wasm',
      disabledHosts: new Set(['allowed.example.org']),
      totalBlocked: 0,
      hostBlocked: {},
      lastUpdatedAt: null,
    }

    attachWebRequestBlocker(engine, mockWebRequest, runtime)

    const blocked = capturedListener?.({
      url: 'https://tracker.example.net/p.gif',
      initiator: 'https://news.example.org',
      type: 'image',
      method: 'GET',
    } as chrome.webRequest.OnBeforeRequestDetails)
    expect(blocked).toEqual({ cancel: true })
    expect(runtime.totalBlocked).toBe(1)
    expect(runtime.hostBlocked['news.example.org']).toBe(1)

    const bypassed = capturedListener?.({
      url: 'https://tracker.example.net/p.gif',
      initiator: 'https://allowed.example.org',
      type: 'image',
      method: 'GET',
    } as chrome.webRequest.OnBeforeRequestDetails)
    expect(bypassed).toBeUndefined()
    expect(runtime.totalBlocked).toBe(1)
  })
})
