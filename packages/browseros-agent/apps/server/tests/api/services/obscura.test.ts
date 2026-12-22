import { afterEach, describe, expect, it, mock } from 'bun:test'
import {
  normalizeObscuraCdpUrl,
  probeObscura,
  resolveObscuraConfig,
  selectAgentBrowserBackend,
} from '../../../src/api/services/obscura'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('obscura backend adapter', () => {
  it('accepts only loopback CDP URLs', () => {
    expect(normalizeObscuraCdpUrl('http://127.0.0.1:9222')).toBe(
      'http://127.0.0.1:9222',
    )
    expect(normalizeObscuraCdpUrl('http://localhost:9222/json')).toBe(
      'http://localhost:9222',
    )
    expect(normalizeObscuraCdpUrl('https://evil.example:9222')).toBeNull()
    expect(normalizeObscuraCdpUrl('file:///etc/passwd')).toBeNull()
    expect(normalizeObscuraCdpUrl('')).toBeNull()
  })

  it('defaults to chromium unless obscura is requested and configured', () => {
    const disabled = resolveObscuraConfig({})
    const enabled = resolveObscuraConfig({
      BROWSEROS_OBSCURA_CDP_URL: 'http://127.0.0.1:9222',
    })

    expect(selectAgentBrowserBackend(undefined, disabled)).toBe('chromium')
    expect(selectAgentBrowserBackend('obscura', disabled)).toBe('chromium')
    expect(selectAgentBrowserBackend(undefined, enabled)).toBe('chromium')
    expect(selectAgentBrowserBackend('obscura', enabled)).toBe('obscura')
  })

  it('probes /json/version cleanly and reports unreachable errors', async () => {
    const unconfigured = await probeObscura({ enabled: false, cdpUrl: null })
    expect(unconfigured).toEqual({
      configured: false,
      reachable: false,
      cdpUrl: null,
    })

    globalThis.fetch = mock(
      async () =>
        new Response(
          JSON.stringify({
            Browser: 'Obscura/0.1',
            webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/browser/1',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    ) as unknown as typeof fetch

    const ok = await probeObscura({
      enabled: true,
      cdpUrl: 'http://127.0.0.1:9222',
    })
    expect(ok).toEqual({
      configured: true,
      reachable: true,
      cdpUrl: 'http://127.0.0.1:9222',
      browser: 'Obscura/0.1',
      webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/browser/1',
    })

    globalThis.fetch = mock(async () => {
      throw new Error('ECONNREFUSED')
    }) as unknown as typeof fetch

    const down = await probeObscura({
      enabled: true,
      cdpUrl: 'http://127.0.0.1:9222',
    })
    expect(down.configured).toBe(true)
    expect(down.reachable).toBe(false)
    expect(down.error).toBe('ECONNREFUSED')
  })
})
