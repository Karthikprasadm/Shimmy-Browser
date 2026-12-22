import { onboardingShownOnceStorage } from '@/lib/onboarding/onboardingStorage'
import { openBrowserOSHomeOnStartupStorage } from '@/lib/startup/startup-storage'

export const BROWSEROS_HOME_URL = chrome.runtime.getURL('app.html#/home')
export const BROWSEROS_ONBOARDING_URL = chrome.runtime.getURL(
  'app.html#/onboarding',
)
const BROWSEROS_APP_URL_PREFIX = chrome.runtime.getURL('app.html')
const BROWSEROS_INTERNAL_URL_PREFIX = 'chrome://browseros/'

export function isBrowserOSAppUrl(url?: string): boolean {
  return url?.startsWith(BROWSEROS_APP_URL_PREFIX) ?? false
}

export function isBrowserOSHomeUrl(url?: string): boolean {
  return url?.startsWith(BROWSEROS_HOME_URL) ?? false
}

export function isBrowserOSOnboardingUrl(url?: string): boolean {
  return (
    url?.startsWith(BROWSEROS_ONBOARDING_URL) ||
    url?.startsWith('chrome://browseros/onboarding') ||
    false
  )
}

export function isBrowserOSInternalUrl(url?: string): boolean {
  return url?.startsWith(BROWSEROS_INTERNAL_URL_PREFIX) ?? false
}

/** Cold start: session restore may reopen only a deep link (e.g. workflows). Land on home instead. */
export function shouldResetAppTabToHomeOnStartup(url?: string): boolean {
  if (!isBrowserOSAppUrl(url)) return false
  if (isBrowserOSHomeUrl(url)) return false
  if (isBrowserOSOnboardingUrl(url)) return false
  return true
}

/** Identifies default/generic browser new-tab URLs that should show Shimmy home instead. */
export function isGenericNewTabUrl(url?: string): boolean {
  if (!url) return false
  const trimmed = url.trim()
  return (
    trimmed === 'chrome://newtab' ||
    trimmed === 'chrome://newtab/' ||
    trimmed.startsWith('chrome://newtab/') ||
    trimmed.startsWith('chrome://new-tab-page') ||
    trimmed.startsWith('chrome-search://') ||
    trimmed.startsWith('https://www.google.com/_/chrome/newtab') ||
    trimmed.startsWith(BROWSEROS_INTERNAL_URL_PREFIX)
  )
}

/** Redirects any newly opened generic/blank tab to the Shimmy home dashboard. */
export async function redirectTabToShimmyHomeIfNeeded(
  tabId: number,
  url?: string,
  pendingUrl?: string,
  openerTabId?: number,
) {
  if (isBrowserOSAppUrl(url) || isBrowserOSAppUrl(pendingUrl)) return

  // Preserve child popups with an opener that are specifically about:blank (e.g. script popups)
  if (openerTabId != null && url === 'about:blank' && !pendingUrl) {
    return
  }

  const candidate = (pendingUrl || url || '').trim()
  if (
    isGenericNewTabUrl(candidate) ||
    ((candidate === '' || candidate === 'about:blank') && openerTabId == null)
  ) {
    await chrome.tabs
      .update(tabId, { url: BROWSEROS_HOME_URL })
      .catch(() => null)
  }
}

export async function ensureShimmyHomeTabOnStartup() {
  const shouldOpenHome = await openBrowserOSHomeOnStartupStorage.getValue()
  if (!shouldOpenHome) return

  const allTabs = await chrome.tabs.query({})
  const browserOSTabs = allTabs.filter((tab) => isBrowserOSAppUrl(tab.url))

  if (browserOSTabs.length === 0) {
    const replaceableTab = allTabs.find(
      (tab) => isGenericNewTabUrl(tab.url) || tab.url === 'about:blank',
    )
    if (replaceableTab?.id) {
      await chrome.tabs.update(replaceableTab.id, {
        url: BROWSEROS_HOME_URL,
        active: true,
      })
      if (replaceableTab.windowId !== undefined) {
        await chrome.windows
          .update(replaceableTab.windowId, { focused: true })
          .catch(() => null)
      }
      return
    }
    await chrome.tabs.create({
      url: BROWSEROS_HOME_URL,
      active: true,
    })
    return
  }

  let preferredTab =
    browserOSTabs.find((tab) => isBrowserOSHomeUrl(tab.url)) ?? browserOSTabs[0]

  if (isBrowserOSOnboardingUrl(preferredTab.url) && preferredTab.id) {
    await chrome.tabs
      .update(preferredTab.id, {
        url: BROWSEROS_HOME_URL,
        active: true,
      })
      .catch(() => null)
    preferredTab = { ...preferredTab, url: BROWSEROS_HOME_URL }
  }

  if (preferredTab.id && shouldResetAppTabToHomeOnStartup(preferredTab.url)) {
    await chrome.tabs
      .update(preferredTab.id, {
        url: BROWSEROS_HOME_URL,
        active: true,
      })
      .catch(() => null)
  }
}

export async function normalizeStaleOnboardingTabs() {
  const shownOnce = await onboardingShownOnceStorage.getValue()
  if (!shownOnce) return

  const allTabs = await chrome.tabs.query({})
  const onboardingTabs = allTabs.filter((tab) =>
    isBrowserOSOnboardingUrl(tab.url),
  )
  if (onboardingTabs.length === 0) return

  const [first, ...rest] = onboardingTabs
  if (first?.id) {
    await chrome.tabs
      .update(first.id, { url: BROWSEROS_HOME_URL, active: true })
      .catch(() => null)
  }

  const redundantIds = rest
    .map((tab) => tab.id)
    .filter((tabId): tabId is number => typeof tabId === 'number')

  if (redundantIds.length > 0) {
    await chrome.tabs.remove(redundantIds).catch(() => null)
  }
}

export async function redirectOnboardingToHomeIfCompleted(
  tabId: number,
  url?: string,
) {
  if (!isBrowserOSOnboardingUrl(url) && !isBrowserOSInternalUrl(url)) return
  const shownOnce = await onboardingShownOnceStorage.getValue()
  if (!shownOnce) return
  await chrome.tabs.update(tabId, { url: BROWSEROS_HOME_URL }).catch(() => null)
}
