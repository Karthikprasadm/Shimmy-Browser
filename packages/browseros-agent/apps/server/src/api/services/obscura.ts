/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { LOOPBACK_HOSTS } from '../utils/cors'

export type AgentBrowserBackend = 'chromium' | 'obscura'

export interface ObscuraConfig {
  enabled: boolean
  cdpUrl: string | null
}

export interface ObscuraProbeResult {
  configured: boolean
  reachable: boolean
  cdpUrl: string | null
  browser?: string
  webSocketDebuggerUrl?: string
  error?: string
}

/** Accepts only loopback http(s)/ws(s) CDP URLs for Obscura. */
export function normalizeObscuraCdpUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    const isSupportedScheme =
      url.protocol === 'http:' ||
      url.protocol === 'https:' ||
      url.protocol === 'ws:' ||
      url.protocol === 'wss:'
    if (!isSupportedScheme || !LOOPBACK_HOSTS.has(url.hostname)) {
      return null
    }
    return url.origin
  } catch {
    return null
  }
}

export function resolveObscuraConfig(
  env: Record<string, string | undefined> = process.env,
): ObscuraConfig {
  const cdpUrl = normalizeObscuraCdpUrl(env.BROWSEROS_OBSCURA_CDP_URL)
  return {
    enabled: cdpUrl !== null,
    cdpUrl,
  }
}

/** Selects `'obscura'` when requested and configured, otherwise defaults to `'chromium'`. */
export function selectAgentBrowserBackend(
  requested: AgentBrowserBackend | undefined,
  config: ObscuraConfig,
): AgentBrowserBackend {
  if (requested === 'obscura' && config.enabled) {
    return 'obscura'
  }
  return 'chromium'
}

function toHttpOrigin(cdpUrl: string): string {
  if (cdpUrl.startsWith('ws://')) return `http://${cdpUrl.slice(5)}`
  if (cdpUrl.startsWith('wss://')) return `https://${cdpUrl.slice(6)}`
  return cdpUrl
}

/** Probes Obscura's CDP `/json/version` endpoint with a bounded timeout. */
export async function probeObscura(
  config: ObscuraConfig = resolveObscuraConfig(),
  timeoutMs = 2_000,
): Promise<ObscuraProbeResult> {
  if (!config.enabled || !config.cdpUrl) {
    return { configured: false, reachable: false, cdpUrl: null }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${toHttpOrigin(config.cdpUrl)}/json/version`, {
      signal: controller.signal,
    })
    if (!res.ok) {
      return {
        configured: true,
        reachable: false,
        cdpUrl: config.cdpUrl,
        error: `HTTP ${res.status}`,
      }
    }
    const data = (await res.json()) as {
      Browser?: string
      webSocketDebuggerUrl?: string
    }
    return {
      configured: true,
      reachable: true,
      cdpUrl: config.cdpUrl,
      browser: data.Browser,
      webSocketDebuggerUrl: data.webSocketDebuggerUrl,
    }
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      cdpUrl: config.cdpUrl,
      error: err instanceof Error ? err.message : String(err),
    }
  } finally {
    clearTimeout(timer)
  }
}

export interface ObscuraEvalResult {
  url: string
  value: unknown
}

/**
 * Navigates Obscura to an `http(s):` URL over CDP WebSocket and evaluates `expression`.
 * Used for lightweight headless agent tasks without opening Chromium tabs.
 */
export async function evalInObscura(
  targetUrl: string,
  expression: string,
  config: ObscuraConfig = resolveObscuraConfig(),
  timeoutMs = 15_000,
): Promise<ObscuraEvalResult> {
  const parsed = new URL(targetUrl)
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http(s) URLs are allowed in Obscura')
  }
  const probe = await probeObscura(config)
  if (!probe.reachable || !probe.webSocketDebuggerUrl) {
    throw new Error(probe.error ?? 'Obscura CDP endpoint is not reachable')
  }

  const ws = new WebSocket(probe.webSocketDebuggerUrl)
  let nextId = 1
  const pending = new Map<
    number,
    { resolve: (v: unknown) => void; reject: (e: Error) => void }
  >()

  const send = (
    method: string,
    params: Record<string, unknown> = {},
    sessionId?: string,
  ) =>
    new Promise<unknown>((resolve, reject) => {
      const id = nextId++
      pending.set(id, { resolve, reject })
      const payload: Record<string, unknown> = { id, method, params }
      if (sessionId) payload.sessionId = sessionId
      ws.send(JSON.stringify(payload))
    })

  const timer = setTimeout(() => {
    for (const entry of pending.values()) {
      entry.reject(new Error('Obscura CDP request timed out'))
    }
    pending.clear()
    ws.close()
  }, timeoutMs)

  try {
    await new Promise<void>((resolve, reject) => {
      ws.onopen = () => resolve()
      ws.onerror = () =>
        reject(new Error('Obscura WebSocket connection failed'))
    })
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          id?: number
          result?: unknown
          error?: { message?: string }
        }
        if (typeof msg.id !== 'number') return
        const entry = pending.get(msg.id)
        if (!entry) return
        pending.delete(msg.id)
        if (msg.error) {
          entry.reject(new Error(msg.error.message ?? 'CDP error'))
        } else {
          entry.resolve(msg.result)
        }
      } catch {
        // Ignore non-JSON CDP events
      }
    }

    const { targetId } = (await send('Target.createTarget', {
      url: parsed.href,
    })) as { targetId: string }
    try {
      const { sessionId } = (await send('Target.attachToTarget', {
        targetId,
        flatten: true,
      })) as { sessionId: string }
      await send('Page.navigate', { url: parsed.href }, sessionId)
      const evalRes = (await send(
        'Runtime.evaluate',
        {
          expression,
          awaitPromise: true,
          returnByValue: true,
        },
        sessionId,
      )) as { result?: { value?: unknown } }
      return { url: parsed.href, value: evalRes?.result?.value }
    } finally {
      await send('Target.closeTarget', { targetId }).catch(() => undefined)
    }
  } finally {
    clearTimeout(timer)
    ws.close()
  }
}
