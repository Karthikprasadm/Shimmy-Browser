/**
 * Returns the Authorization header for authenticated loopback calls to
 * `@browseros/server` when `VITE_BROWSEROS_SESSION_TOKEN` is injected.
 */
export function getSessionTokenHeaders(): Record<string, string> {
  const token = (
    import.meta as ImportMeta & {
      env?: { VITE_BROWSEROS_SESSION_TOKEN?: string }
    }
  ).env?.VITE_BROWSEROS_SESSION_TOKEN?.trim()
  return token ? { Authorization: `Bearer ${token}` } : {}
}
