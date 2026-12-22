/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { WebExtensionBlocker } from '@ghostery/adblocker-webextension'
import initWasm, { AdblockEngine } from './pkg/shimmy_adblock_wasm'

export interface AdblockEngineLike {
  shouldBlock(
    url: string,
    sourceUrl: string,
    requestType: string,
    method: string,
  ): boolean
  cosmeticCss?(url: string): string
  injectedScript?(url: string): string
}

export type AdblockBackend = 'adblock-rust-wasm' | 'ghostery-fallback'

export interface AdblockInitResult {
  backend: AdblockBackend
}

export interface ShieldsState {
  backend: AdblockBackend | 'loading'
  totalBlocked: number
  hostBlocked: Record<string, number>
  disabledHosts: string[]
  lastUpdatedAt: number | null
}

const DISABLED_HOSTS_KEY = 'shimmy.shields.disabledHosts'
const LAST_UPDATED_KEY = 'shimmy.shields.lastUpdatedAt'
const UPDATE_ALARM_NAME = 'shimmy.shields.updateFilterLists'
const UPDATE_INTERVAL_MINUTES = 60 * 24

const FILTER_LIST_URLS = [
  'https://easylist.to/easylist/easylist.txt',
  'https://easylist.to/easylist/easyprivacy.txt',
] as const

const CHROME_TYPE_MAP: Record<string, string> = {
  main_frame: 'main_frame',
  sub_frame: 'sub_frame',
  stylesheet: 'stylesheet',
  script: 'script',
  image: 'image',
  font: 'font',
  object: 'object',
  xmlhttprequest: 'xhr',
  ping: 'ping',
  csp_report: 'csp_report',
  media: 'media',
  websocket: 'websocket',
  webbundle: 'other',
  other: 'other',
}

export function normalizeRequestType(type: string): string {
  return CHROME_TYPE_MAP[type] ?? 'other'
}

export function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
}

export interface ShieldsRuntime {
  engine: AdblockEngineLike
  backend: AdblockBackend | 'loading'
  disabledHosts: Set<string>
  totalBlocked: number
  hostBlocked: Record<string, number>
  lastUpdatedAt: number | null
}

export function isHostDisabled(
  runtime: Pick<ShieldsRuntime, 'disabledHosts'>,
  url: string,
): boolean {
  const host = extractHostname(url)
  return host.length > 0 && runtime.disabledHosts.has(host)
}

function recordBlocked(runtime: ShieldsRuntime, sourceUrl: string) {
  runtime.totalBlocked += 1
  const host = extractHostname(sourceUrl)
  if (host) {
    runtime.hostBlocked[host] = (runtime.hostBlocked[host] ?? 0) + 1
  }
}

export function attachWebRequestBlocker(
  engine: AdblockEngineLike,
  webRequest: typeof chrome.webRequest,
  runtime?: ShieldsRuntime,
  useBlocking = true,
): () => void {
  const listener = (
    details: chrome.webRequest.OnBeforeRequestDetails,
  ): chrome.webRequest.BlockingResponse | undefined => {
    const activeEngine = runtime?.engine ?? engine
    const sourceUrl = details.initiator ?? ''
    if (runtime && isHostDisabled(runtime, sourceUrl || details.url)) {
      return undefined
    }
    const requestType = normalizeRequestType(details.type)
    const method = details.method || 'GET'
    if (activeEngine.shouldBlock(details.url, sourceUrl, requestType, method)) {
      if (runtime) recordBlocked(runtime, sourceUrl || details.url)
      return useBlocking ? { cancel: true } : undefined
    }
    return undefined
  }

  if (useBlocking) {
    webRequest.onBeforeRequest.addListener(listener, { urls: ['<all_urls>'] }, [
      'blocking',
    ])
  } else {
    webRequest.onBeforeRequest.addListener(listener, { urls: ['<all_urls>'] })
  }

  return () => {
    webRequest.onBeforeRequest.removeListener(listener)
  }
}

/**
 * Injects cosmetic CSS hiding rules and the strict-CSP-safe bundled scriptlet
 * file (`files: ['adblock/scriptlet-shim.js']`) on committed top-level HTTP(S)
 * navigations.
 */
export function attachCosmeticFilter(
  engine: AdblockEngineLike,
  webNavigation: typeof chrome.webNavigation,
  scripting: typeof chrome.scripting,
  runtime?: ShieldsRuntime,
): () => void {
  const listener = (
    details: chrome.webNavigation.WebNavigationTransitionCallbackDetails,
  ) => {
    if (details.frameId !== 0) return
    if (
      !details.url.startsWith('http://') &&
      !details.url.startsWith('https://')
    ) {
      return
    }
    if (runtime && isHostDisabled(runtime, details.url)) return

    const activeEngine = runtime?.engine ?? engine
    const css = activeEngine.cosmeticCss?.(details.url) ?? ''
    if (css.length > 0) {
      scripting
        .insertCSS({
          target: { tabId: details.tabId, allFrames: false },
          css,
        })
        .catch(() => undefined)
    }

    const script = activeEngine.injectedScript?.(details.url) ?? ''
    if (script.length > 0) {
      scripting
        .executeScript({
          target: { tabId: details.tabId, allFrames: false },
          world: 'MAIN',
          files: ['adblock/scriptlet-shim.js'],
        })
        .catch(() => undefined)
    }
  }

  webNavigation.onCommitted.addListener(listener)
  return () => {
    webNavigation.onCommitted.removeListener(listener)
  }
}

async function fetchFilterText(
  path: string,
  optional = false,
): Promise<string> {
  try {
    const res = await fetch(chrome.runtime.getURL(path))
    if (!res.ok) {
      if (optional) return ''
      throw new Error(`Failed to fetch ${path}: HTTP ${res.status}`)
    }
    return await res.text()
  } catch (err) {
    if (optional) return ''
    throw err
  }
}

async function refreshRemoteFilterLists(
  runtime: ShieldsRuntime,
): Promise<boolean> {
  const fetched = await Promise.all(
    FILTER_LIST_URLS.map(async (url) => {
      try {
        const res = await fetch(url)
        return res.ok ? await res.text() : ''
      } catch {
        return ''
      }
    }),
  )
  const combined = fetched.filter(Boolean).join('\n')
  if (!combined) return false

  runtime.engine = new AdblockEngine(combined)
  runtime.lastUpdatedAt = Date.now()
  await chrome.storage?.local
    ?.set({ [LAST_UPDATED_KEY]: runtime.lastUpdatedAt })
    .catch(() => undefined)
  return true
}

function getSnapshot(runtime: ShieldsRuntime): ShieldsState {
  return {
    backend: runtime.backend,
    totalBlocked: runtime.totalBlocked,
    hostBlocked: { ...runtime.hostBlocked },
    disabledHosts: [...runtime.disabledHosts],
    lastUpdatedAt: runtime.lastUpdatedAt,
  }
}

async function syncDnrAllowlistRules(
  disabledHosts: Set<string>,
): Promise<void> {
  if (!chrome.declarativeNetRequest?.updateDynamicRules) return
  try {
    const existing = await chrome.declarativeNetRequest.getDynamicRules()
    const removeRuleIds = existing.map((rule) => rule.id)
    const addRules: chrome.declarativeNetRequest.Rule[] = [
      ...disabledHosts,
    ].map((host, idx) => ({
      id: 100_000 + idx,
      priority: 10_000,
      action: {
        type: 'allowAllRequests' as chrome.declarativeNetRequest.RuleActionType,
      },
      condition: {
        requestDomains: [host],
        resourceTypes: [
          'main_frame' as chrome.declarativeNetRequest.ResourceType,
        ],
      },
    }))
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds,
      addRules,
    })
  } catch (err) {
    // biome-ignore lint/suspicious/noConsole: startup diagnostic
    console.warn('[adblock] Failed to sync DNR allowlist rules', err)
  }
}

function wireShieldsMessagingAndAlarms(runtime: ShieldsRuntime) {
  chrome.runtime?.onMessage?.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message !== 'object') return false
    const msg = message as {
      type?: string
      host?: string
      enabled?: boolean
    }
    if (msg.type === 'shields:getState') {
      sendResponse(getSnapshot(runtime))
      return false
    }
    if (msg.type === 'shields:setHostEnabled' && typeof msg.host === 'string') {
      const normalized = msg.host.toLowerCase()
      if (msg.enabled) {
        runtime.disabledHosts.delete(normalized)
      } else {
        runtime.disabledHosts.add(normalized)
      }
      chrome.storage?.local
        ?.set({ [DISABLED_HOSTS_KEY]: [...runtime.disabledHosts] })
        .catch(() => undefined)
      void syncDnrAllowlistRules(runtime.disabledHosts)
      sendResponse(getSnapshot(runtime))
      return false
    }
    if (msg.type === 'shields:refreshLists') {
      void refreshRemoteFilterLists(runtime).then((updated) => {
        sendResponse({ updated, state: getSnapshot(runtime) })
      })
      return true
    }
    return false
  })

  if (chrome.alarms) {
    chrome.alarms.create(UPDATE_ALARM_NAME, {
      periodInMinutes: UPDATE_INTERVAL_MINUTES,
    })
    chrome.alarms.onAlarm.addListener((alarm) => {
      if (alarm.name === UPDATE_ALARM_NAME) {
        void refreshRemoteFilterLists(runtime)
      }
    })
  }
}

async function initAdblockRustWasm(): Promise<{
  result: AdblockInitResult
  runtime: ShieldsRuntime
}> {
  const wasmUrl = chrome.runtime.getURL('adblock/shimmy_adblock_wasm_bg.wasm')
  await initWasm({ module_or_path: wasmUrl })

  let engine: AdblockEngineLike
  try {
    const binRes = await fetch(
      chrome.runtime.getURL('adblock/easylist.rust.bin'),
    )
    if (!binRes.ok) throw new Error(`HTTP ${binRes.status}`)
    const bytes = new Uint8Array(await binRes.arrayBuffer())
    engine = AdblockEngine.fromSerialized(bytes)
  } catch (err) {
    // biome-ignore lint/suspicious/noConsole: startup diagnostic
    console.warn(
      '[adblock] Precompiled easylist.rust.bin unavailable, parsing text lists',
      err,
    )
    const [easyList, easyPrivacy] = await Promise.all([
      fetchFilterText('easylist.txt'),
      fetchFilterText('easyprivacy.txt', true),
    ])
    const combinedRules = easyPrivacy ? `${easyList}\n${easyPrivacy}` : easyList
    engine = new AdblockEngine(combinedRules)
  }

  const stored = await chrome.storage?.local
    ?.get([DISABLED_HOSTS_KEY, LAST_UPDATED_KEY])
    .catch(() => ({}) as Record<string, unknown>)
  const savedHosts = Array.isArray(stored?.[DISABLED_HOSTS_KEY])
    ? (stored[DISABLED_HOSTS_KEY] as string[])
    : []
  const lastUpdatedAt =
    typeof stored?.[LAST_UPDATED_KEY] === 'number'
      ? (stored[LAST_UPDATED_KEY] as number)
      : null

  const runtime: ShieldsRuntime = {
    engine,
    backend: 'adblock-rust-wasm',
    disabledHosts: new Set(savedHosts.map((h) => h.toLowerCase())),
    totalBlocked: 0,
    hostBlocked: {},
    lastUpdatedAt,
  }

  const canBlockWebRequest = Boolean(
    await chrome.permissions
      ?.contains?.({ permissions: ['webRequestBlocking'] })
      .catch(() => false),
  )
  attachWebRequestBlocker(
    engine,
    chrome.webRequest,
    runtime,
    canBlockWebRequest,
  )
  void syncDnrAllowlistRules(runtime.disabledHosts)
  attachCosmeticFilter(engine, chrome.webNavigation, chrome.scripting, runtime)
  wireShieldsMessagingAndAlarms(runtime)

  return { result: { backend: 'adblock-rust-wasm' }, runtime }
}

async function initGhosteryFallback(): Promise<AdblockInitResult> {
  try {
    const res = await fetch(chrome.runtime.getURL('easylist.bin'))
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const buffer = await res.arrayBuffer()
    const blocker = WebExtensionBlocker.deserialize(new Uint8Array(buffer))
    // biome-ignore lint/suspicious/noExplicitAny: compatibility
    blocker.enableBlockingInBrowser(chrome as any)
    return { backend: 'ghostery-fallback' }
  } catch (err) {
    // biome-ignore lint/suspicious/noConsole: startup diagnostic
    console.warn(
      '[adblock] Binary Ghostery rules unavailable, parsing easylist.txt',
      err,
    )
    const text = await fetchFilterText('easylist.txt')
    const blocker = WebExtensionBlocker.parse(text)
    // biome-ignore lint/suspicious/noExplicitAny: compatibility
    blocker.enableBlockingInBrowser(chrome as any)
    return { backend: 'ghostery-fallback' }
  }
}

/** Initializes Brave `adblock-rust` WASM first, falling back to Ghostery if unavailable. */
export async function initializeAdblocker(): Promise<AdblockInitResult | null> {
  try {
    const { result } = await initAdblockRustWasm()
    // biome-ignore lint/suspicious/noConsole: startup diagnostic
    console.info(`[adblock] Initialized ${result.backend}`)
    return result
  } catch (wasmErr) {
    // biome-ignore lint/suspicious/noConsole: startup diagnostic
    console.warn(
      '[adblock] adblock-rust WASM unavailable, falling back to @ghostery/adblocker-webextension',
      wasmErr,
    )
  }

  try {
    const fallback = await initGhosteryFallback()
    // biome-ignore lint/suspicious/noConsole: startup diagnostic
    console.info(`[adblock] Initialized ${fallback.backend}`)
    return fallback
  } catch (fallbackErr) {
    // biome-ignore lint/suspicious/noConsole: startup diagnostic
    console.error('[adblock] Failed to initialize adblocker', fallbackErr)
    return null
  }
}
