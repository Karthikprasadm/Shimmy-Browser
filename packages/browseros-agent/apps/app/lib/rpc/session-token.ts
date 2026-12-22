const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]'])

function getConfiguredToken(): string {
  return (
    (
      import.meta as ImportMeta & {
        env?: { VITE_BROWSEROS_SESSION_TOKEN?: string }
      }
    ).env?.VITE_BROWSEROS_SESSION_TOKEN?.trim() ?? ''
  )
}

function getConfiguredServerPort(): string {
  return (
    (
      import.meta as ImportMeta & {
        env?: { VITE_BROWSEROS_SERVER_PORT?: string }
      }
    ).env?.VITE_BROWSEROS_SERVER_PORT?.trim() ?? ''
  )
}

/**
 * Returns the Authorization header for authenticated loopback calls to
 * `@browseros/server` when `VITE_BROWSEROS_SESSION_TOKEN` is injected.
 */
export function getSessionTokenHeaders(): Record<string, string> {
  const token = getConfiguredToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export function shouldAttachSessionToken(
  input: RequestInfo | URL,
  serverPort: string,
): boolean {
  if (!serverPort) return false
  try {
    const raw =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url
    const url = new URL(raw)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
    return LOOPBACK_HOSTS.has(url.hostname) && url.port === serverPort
  } catch {
    return false
  }
}

let installed = false

/**
 * Installs a narrow `fetch` wrapper that attaches `Authorization: Bearer <token>`
 * exclusively to requests targeting our own loopback `@browseros/server` port.
 */
export function installSessionTokenFetch(): void {
  if (installed) return
  const token = getConfiguredToken()
  const serverPort = getConfiguredServerPort()
  if (!token || !serverPort || typeof globalThis.fetch !== 'function') return

  const originalFetch = globalThis.fetch.bind(globalThis)
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (!shouldAttachSessionToken(input, serverPort)) {
      return originalFetch(input, init)
    }
    const headers = new Headers(
      init?.headers ?? (input instanceof Request ? input.headers : undefined),
    )
    if (!headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    return originalFetch(input, { ...init, headers })
  }) as typeof fetch
  installed = true
}
