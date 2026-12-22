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
import { authRedirectPathStorage } from '@/lib/onboarding/onboardingStorage'
import { searchActionsStorage } from '@/lib/search-actions/searchActionsStorage'
import { selectedTextStorage } from '@/lib/selected-text/selectedTextStorage'
import { stopAgentStorage } from '@/lib/stop-agent/stop-agent-storage'
import { startLocalFirstMigration } from '@/modules/local-first-migration/start-local-first-migration'
import {
  ensureShimmyHomeTabOnStartup,
  isGenericNewTabUrl,
  normalizeStaleOnboardingTabs,
  redirectOnboardingToHomeIfCompleted,
  redirectTabToShimmyHomeIfNeeded,
} from './home-tabs'
import { scheduledJobRuns } from './scheduledJobRuns'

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
