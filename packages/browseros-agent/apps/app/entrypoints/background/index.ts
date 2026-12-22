import { registerDiagnostics } from '@browseros/diagnostics/extension'
import { storage } from '@wxt-dev/storage'
import { initializeAdblocker } from '@/lib/adblock/shimmy-adblock'
import { installSessionTokenFetch } from '@/lib/rpc/session-token'

installSessionTokenFetch()

import { markRestorePending } from '@/lib/browseros/activeSessionStorage'
import { Capabilities } from '@/lib/browseros/capabilities'
import { createConversationPanelBroker } from '@/lib/browseros/conversationPanelBroker.browser'
import {
  getAgentServerUrl,
  getHealthCheckUrl,
  getMcpServerUrl,
} from '@/lib/browseros/helpers'
import {
  initializeSidePanelOptions,
  openSidePanel,
  prepareTabSidePanel,
  SHIMMY_AGENT_SIDEPANEL_BUSY_KEY,
  SHIMMY_SIDEPANEL_LAST_TAB_KEY,
  toggleSidePanel,
} from '@/lib/browseros/toggleSidePanel'
import { checkAndShowChangelog } from '@/lib/changelog/changelog-notifier'
import { setupLlmProvidersBackupToBrowserOS } from '@/lib/llm-providers/storage'
import { fetchMcpTools } from '@/lib/mcp/client'
import {
  onRuntimeMessage,
  RuntimeMessageType,
} from '@/lib/messaging/runtime/runtimeMessages'
import { onServerMessage } from '@/lib/messaging/server/serverMessages'
import { onOpenSidePanelWithSearch } from '@/lib/messaging/sidepanel/openSidepanelWithSearch'
import {
  authRedirectPathStorage,
  onboardingShownOnceStorage,
} from '@/lib/onboarding/onboardingStorage'
import { searchActionsStorage } from '@/lib/search-actions/searchActionsStorage'
import { selectedTextStorage } from '@/lib/selected-text/selectedTextStorage'
import { openBrowserOSHomeOnStartupStorage } from '@/lib/startup/startup-storage'
import { stopAgentStorage } from '@/lib/stop-agent/stop-agent-storage'
import { startLocalFirstMigration } from '@/modules/local-first-migration/start-local-first-migration'
import { scheduledJobRuns } from './scheduledJobRuns'

const BROWSEROS_HOME_URL = chrome.runtime.getURL('app.html#/home')
const BROWSEROS_ONBOARDING_URL = chrome.runtime.getURL('app.html#/onboarding')
const BROWSEROS_APP_URL_PREFIX = chrome.runtime.getURL('app.html')
const BROWSEROS_INTERNAL_URL_PREFIX = 'chrome://browseros/'

// biome-ignore lint/correctness/noUnusedVariables: kept for startup placeholder check
function shouldReplaceWithBrowserOSHome(url?: string): boolean {
  if (!url) return true
  if (url.startsWith('chrome-extension://') && !isBrowserOSAppUrl(url)) {
    // Stale/foreign extension pages can show ERR_BLOCKED_BY_CLIENT at startup.
    // Treat them like replaceable new-tab placeholders.
    return true
  }
  return (
    url.startsWith(BROWSEROS_INTERNAL_URL_PREFIX) ||
    url === 'about:blank' ||
    url === 'chrome://newtab/' ||
    url.startsWith('chrome://new-tab-page') ||
    url.startsWith('https://www.google.com/_/chrome/newtab') ||
    url.startsWith('file:///C:/Users/') ||
    url.startsWith('http://data/')
  )
}

function isBrowserOSAppUrl(url?: string): boolean {
  return url?.startsWith(BROWSEROS_APP_URL_PREFIX) ?? false
}

function isBrowserOSHomeUrl(url?: string): boolean {
  return url?.startsWith(BROWSEROS_HOME_URL) ?? false
}

function isBrowserOSOnboardingUrl(url?: string): boolean {
  return (
    url?.startsWith(BROWSEROS_ONBOARDING_URL) ||
    url?.startsWith('chrome://browseros/onboarding') ||
    false
  )
}

function isBrowserOSInternalUrl(url?: string): boolean {
  return url?.startsWith(BROWSEROS_INTERNAL_URL_PREFIX) ?? false
}

/** Cold start: session restore may reopen only a deep link (e.g. workflows). Land on home instead. */
function shouldResetAppTabToHomeOnStartup(url?: string): boolean {
  if (!isBrowserOSAppUrl(url)) return false
  if (isBrowserOSHomeUrl(url)) return false
  if (isBrowserOSOnboardingUrl(url)) return false
  return true
}

/** Identifies default/generic browser new-tab URLs that should show Shimmy home instead. */
function isGenericNewTabUrl(url?: string): boolean {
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
async function redirectTabToShimmyHomeIfNeeded(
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

async function ensureShimmyHomeTabOnStartup() {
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

async function normalizeStaleOnboardingTabs() {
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

async function redirectOnboardingToHomeIfCompleted(
  tabId: number,
  url?: string,
) {
  if (!isBrowserOSOnboardingUrl(url) && !isBrowserOSInternalUrl(url)) return
  const shownOnce = await onboardingShownOnceStorage.getValue()
  if (!shownOnce) return
  await chrome.tabs.update(tabId, { url: BROWSEROS_HOME_URL }).catch(() => null)
}

const LEGACY_TOOL_APPROVAL_STORAGE_KEYS = [
  'local:tool-approval-config',
  'local:pending-tool-approvals',
  'local:approval-responses',
  'local:tool-execution-log',
] as const

/**
 * Removes persisted state for the unshipped Tool Approvals feature during extension updates.
 */
const cleanupLegacyToolApprovalStorage = async () => {
  await storage.removeItems([...LEGACY_TOOL_APPROVAL_STORAGE_KEYS])
}

export default defineBackground(() => {
  registerDiagnostics('browseros', getAgentServerUrl)
  // One background broker owns the long-lived server subscription and all
  // panel-routing effects; individual React panels can come and go freely.
  const conversationPanelBroker = createConversationPanelBroker()
  void conversationPanelBroker.start()

  // Registration never opens a panel. Per-tab URLs let panels opened by the
  // native Alt+A shortcut identify their owner without following tab switches.
  const preparePanel = (tabId: number) => {
    void prepareTabSidePanel(tabId).catch(() => undefined)
  }
  void initializeSidePanelOptions()
    .then(async () => {
      for (const tab of await chrome.tabs.query({})) {
        if (tab.id !== undefined) preparePanel(tab.id)
      }
    })
    .catch(() => undefined)
  chrome.tabs.onCreated.addListener((tab) => {
    if (tab.id !== undefined) preparePanel(tab.id)
  })

  // Initialize adblocker using brave/adblock-rust WASM (fallback to Ghostery if unavailable)
  void initializeAdblocker()

  Capabilities.initialize().catch(() => null)
  setupLlmProvidersBackupToBrowserOS()
  startLocalFirstMigration()

  scheduledJobRuns()

  chrome.action.onClicked.addListener(async (tab) => {
    if (typeof tab.id === 'number' && typeof tab.windowId === 'number') {
      await toggleSidePanel({ tabId: tab.id, windowId: tab.windowId })
    }
  })

  chrome.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-ai-sidepanel') return
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    })
    if (typeof tab?.id === 'number' && typeof tab.windowId === 'number') {
      await toggleSidePanel({ tabId: tab.id, windowId: tab.windowId })
    }
  })

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type !== 'SHIMMY_TOGGLE_SIDEPANEL') return
    const resolveTarget = async () => {
      if (
        typeof sender.tab?.id === 'number' &&
        typeof sender.tab.windowId === 'number'
      ) {
        return { tabId: sender.tab.id, windowId: sender.tab.windowId }
      }
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      })
      if (typeof tab?.id === 'number' && typeof tab.windowId === 'number') {
        return { tabId: tab.id, windowId: tab.windowId }
      }
      return null
    }
    void resolveTarget()
      .then((target) => (target ? toggleSidePanel(target) : null))
      .then((res) => sendResponse({ ok: true, res }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }))
    return true
  })

  /** Keep the AI side panel open when automation changes the active tab (CDP). */
  chrome.tabs.onActivated.addListener((activeInfo) => {
    chrome.storage.session
      .get([SHIMMY_AGENT_SIDEPANEL_BUSY_KEY, SHIMMY_SIDEPANEL_LAST_TAB_KEY])
      .then((v) => {
        const agentBusy = Boolean(v[SHIMMY_AGENT_SIDEPANEL_BUSY_KEY])
        if (!agentBusy) {
          void prepareTabSidePanel(activeInfo.tabId).catch(() => undefined)
        }
      })
      .catch(() => null)
  })

  /**
   * When the agent creates a brand-new tab and navigates it, onActivated fires
   * before the tab has a real URL, so sidePanel.open can fail. Re-try once the
   * tab reaches 'complete' status so the panel follows reliably.
   */
  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status !== 'complete') return
    if (!tab.active) return
    chrome.storage.session
      .get([SHIMMY_AGENT_SIDEPANEL_BUSY_KEY, SHIMMY_SIDEPANEL_LAST_TAB_KEY])
      .then((v) => {
        const agentBusy = Boolean(v[SHIMMY_AGENT_SIDEPANEL_BUSY_KEY])
        const lastOpenTabId = v[SHIMMY_SIDEPANEL_LAST_TAB_KEY] as
          | number
          | undefined
        if (!agentBusy && lastOpenTabId !== tabId) return
        if (typeof tab.windowId !== 'number') return
        markRestorePending()
        return openSidePanel({ tabId, windowId: tab.windowId })
      })
      .catch(() => null)
  })

  onOpenSidePanelWithSearch('open', async (messageData) => {
    const currentTabsList = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    })
    const currentTab = currentTabsList?.[0]
    if (
      typeof currentTab?.id === 'number' &&
      typeof currentTab.windowId === 'number'
    ) {
      const { opened } = await openSidePanel({
        tabId: currentTab.id,
        windowId: currentTab.windowId,
      })

      if (opened) {
        setTimeout(() => {
          searchActionsStorage.setValue(messageData.data)
        }, 500)
      }
    }
  })

  chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === chrome.runtime.OnInstalledReason.INSTALL) {
      initializeSidePanelOptions().catch(() => null)
    }

    if (details.reason === chrome.runtime.OnInstalledReason.UPDATE) {
      cleanupLegacyToolApprovalStorage().catch(() => null)
      checkAndShowChangelog().catch(() => null)
    }
  })

  chrome.runtime.onStartup.addListener(async () => {
    await normalizeStaleOnboardingTabs().catch(() => null)
    await ensureShimmyHomeTabOnStartup().catch(() => null)
    setTimeout(() => {
      normalizeStaleOnboardingTabs().catch(() => null)
      ensureShimmyHomeTabOnStartup().catch(() => null)
    }, 800)
    setTimeout(() => {
      normalizeStaleOnboardingTabs().catch(() => null)
      ensureShimmyHomeTabOnStartup().catch(() => null)
    }, 1800)
  })

  // Whenever a new tab is created, ensure generic new tabs / blank pages open Shimmy home
  chrome.tabs.onCreated.addListener((tab) => {
    if (!tab.id) return
    const tabId = tab.id
    void redirectTabToShimmyHomeIfNeeded(
      tabId,
      tab.url,
      tab.pendingUrl,
      tab.openerTabId,
    )
    redirectOnboardingToHomeIfCompleted(tabId, tab.url).catch(() => null)
  })

  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    const urlToCheck = changeInfo.url || tab.pendingUrl
    if (urlToCheck && isGenericNewTabUrl(urlToCheck)) {
      void redirectTabToShimmyHomeIfNeeded(
        tabId,
        urlToCheck,
        tab.pendingUrl,
        tab.openerTabId,
      )
      return
    }

    if (
      changeInfo.status === 'complete' &&
      tab.url &&
      isGenericNewTabUrl(tab.url)
    ) {
      void redirectTabToShimmyHomeIfNeeded(
        tabId,
        tab.url,
        tab.pendingUrl,
        tab.openerTabId,
      )
      return
    }

    if (!changeInfo.url && changeInfo.status !== 'complete') return
    redirectOnboardingToHomeIfCompleted(tabId, changeInfo.url).catch(() => null)
    normalizeStaleOnboardingTabs().catch(() => null)
  })

  onRuntimeMessage(RuntimeMessageType.getTabId, ({ sender }) => {
    return { tabId: sender.tab?.id }
  })

  onRuntimeMessage(RuntimeMessageType.authSuccess, async ({ sender }) => {
    if (!sender.tab?.id) return

    const tabId = sender.tab.id

    try {
      const redirectPath = await authRedirectPathStorage.getValue()
      const hash = redirectPath || '/home'
      await chrome.tabs.update(tabId, {
        url: chrome.runtime.getURL(`app.html#${hash}`),
      })
      if (redirectPath) await authRedirectPathStorage.removeValue()
    } catch {
      await chrome.tabs.update(tabId, {
        url: chrome.runtime.getURL('app.html#/home'),
      })
    }
  })

  onRuntimeMessage(RuntimeMessageType.stopAgent, async ({ data }) => {
    await stopAgentStorage.setValue({
      conversationId: data.conversationId,
      timestamp: Date.now(),
    })
  })

  chrome.tabs.onRemoved.addListener((tabId) => {
    void conversationPanelBroker.removeTab(tabId).catch(() => undefined)
    const key = String(tabId)
    selectedTextStorage.getValue().then((map) => {
      if (map[key]) {
        const { [key]: _, ...rest } = map
        selectedTextStorage.setValue(rest)
      }
    })
  })

  onServerMessage('checkHealth', async () => {
    try {
      const url = await getHealthCheckUrl()
      const response = await fetch(url)
      return { healthy: response.ok }
    } catch {
      return { healthy: false }
    }
  })

  onServerMessage('fetchMcpTools', async () => {
    try {
      const url = await getMcpServerUrl()
      const tools = await fetchMcpTools(url)
      return { tools }
    } catch (err) {
      return {
        tools: [],
        error: err instanceof Error ? err.message : 'Failed to fetch tools',
      }
    }
  })
})
