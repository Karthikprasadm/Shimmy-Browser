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
