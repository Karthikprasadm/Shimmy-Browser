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

export function attachWebRequestBlocker(
  engine: AdblockEngineLike,
  webRequest: typeof chrome.webRequest,
): () => void {
  const listener = (
    details: chrome.webRequest.OnBeforeRequestDetails,
  ): chrome.webRequest.BlockingResponse | undefined => {
    const sourceUrl = details.initiator ?? ''
    const requestType = normalizeRequestType(details.type)
    const method = details.method || 'GET'
    if (engine.shouldBlock(details.url, sourceUrl, requestType, method)) {
      return { cancel: true }
    }
    return undefined
  }

  webRequest.onBeforeRequest.addListener(listener, { urls: ['<all_urls>'] }, [
    'blocking',
  ])

  return () => {
    webRequest.onBeforeRequest.removeListener(listener)
  }
}

/**
 * Injects cosmetic CSS hiding rules (and any Brave scriptlets) on committed
 * top-level HTTP(S) navigations.
 */
export function attachCosmeticFilter(
  engine: AdblockEngineLike,
  webNavigation: typeof chrome.webNavigation,
  scripting: typeof chrome.scripting,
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

    const css = engine.cosmeticCss?.(details.url) ?? ''
    if (css.length > 0) {
      scripting
        .insertCSS({
          target: { tabId: details.tabId, allFrames: false },
          css,
        })
        .catch(() => undefined)
    }

    // shortcut: inline <script> injection is blocked by strict nonce-only page CSPs;
    // bundle precompiled scriptlet files via `files:` if targeting strict-CSP sites.
    const script = engine.injectedScript?.(details.url) ?? ''
    if (script.length > 0) {
      scripting
        .executeScript({
          target: { tabId: details.tabId, allFrames: false },
          world: 'MAIN',
          func: (code: string) => {
            const el = document.createElement('script')
            el.textContent = code
            ;(document.head ?? document.documentElement)?.appendChild(el)
            el.remove()
          },
          args: [script],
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

async function initAdblockRustWasm(): Promise<AdblockInitResult> {
  const wasmUrl = chrome.runtime.getURL('adblock/shimmy_adblock_wasm_bg.wasm')
  await initWasm({ module_or_path: wasmUrl })

  const [easyList, easyPrivacy] = await Promise.all([
    fetchFilterText('easylist.txt'),
    fetchFilterText('easyprivacy.txt', true),
  ])
  const combinedRules = easyPrivacy ? `${easyList}\n${easyPrivacy}` : easyList
  const engine = new AdblockEngine(combinedRules)

  attachWebRequestBlocker(engine, chrome.webRequest)
  attachCosmeticFilter(engine, chrome.webNavigation, chrome.scripting)

  return { backend: 'adblock-rust-wasm' }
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
    const result = await initAdblockRustWasm()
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
