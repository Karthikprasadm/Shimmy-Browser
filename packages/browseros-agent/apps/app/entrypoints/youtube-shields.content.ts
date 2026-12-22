const DISABLED_HOSTS_KEY = 'shimmy.shields.disabledHosts'
const STYLE_ID = 'shimmy-youtube-shields-css'
const TOAST_ID = 'shimmy-youtube-shields-toast'
const SKIP_OVERLAY_ID = 'shimmy-youtube-skip-overlay'
const AD_BLOCKED_EVENT = 'shimmy:yt-ad-blocked'

const YOUTUBE_AD_HIDE_CSS = `
ytd-ad-slot-renderer,
ytd-in-feed-ad-layout-renderer,
ytd-banner-promo-renderer,
ytd-display-ad-renderer,
ytd-promoted-sparkles-web-renderer,
ytd-promoted-sparkles-text-search-renderer,
ytd-promoted-video-renderer,
ytd-compact-promoted-video-renderer,
ytd-player-legacy-desktop-watch-ads-renderer,
ytd-action-companion-ad-renderer,
ytd-statement-banner-renderer,
ytd-video-masthead-ad-v3-renderer,
ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
ytm-promoted-sparkles-web-renderer,
#masthead-ad,
#player-ads,
.ytp-ad-overlay-container,
.ytp-ad-message-container,
.ytp-ad-image-overlay,
.ytp-featured-product,
.video-ads.ytp-ad-module {
  display: none !important;
}
`

const SKIP_BUTTON_SELECTORS = [
  '.ytp-skip-ad-button',
  '.ytp-ad-skip-button',
  '.ytp-ad-skip-button-modern',
  '.ytp-ad-skip-button-slot button',
].join(', ')

function isYouTubeDisabled(disabledHosts: unknown): boolean {
  if (!Array.isArray(disabledHosts)) return false
  const host = window.location.hostname.toLowerCase()
  return disabledHosts.some(
    (entry) =>
      typeof entry === 'string' &&
      (entry.toLowerCase() === host ||
        host.endsWith(`.${entry.toLowerCase()}`)),
  )
}

function injectCosmeticCss(): void {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = YOUTUBE_AD_HIDE_CSS
  const root = document.head || document.documentElement
  root?.appendChild(style)
}

function removeCosmeticCss(): void {
  document.getElementById(STYLE_ID)?.remove()
}

function setSkipOverlayVisible(
  player: HTMLElement | null,
  visible: boolean,
): void {
  const existing = document.getElementById(SKIP_OVERLAY_ID)
  if (!visible || !player) {
    existing?.remove()
    return
  }
  if (existing) return
  const overlay = document.createElement('div')
  overlay.id = SKIP_OVERLAY_ID
  Object.assign(overlay.style, {
    position: 'absolute',
    inset: '0',
    zIndex: '2000',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(15, 15, 18, 0.72)',
    backdropFilter: 'blur(4px)',
    color: '#fef3c7',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '14px',
    fontWeight: '500',
    letterSpacing: '0.01em',
    pointerEvents: 'none',
  })
  overlay.textContent = 'Skipping ad…'
  player.appendChild(overlay)
}

function showBlockedToast(count: number): void {
  const root = document.body || document.documentElement
  if (!root) return
  let toast = document.getElementById(TOAST_ID)
  if (!toast) {
    toast = document.createElement('div')
    toast.id = TOAST_ID
    Object.assign(toast.style, {
      position: 'fixed',
      right: '20px',
      bottom: '20px',
      zIndex: '2147483647',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '10px 14px',
      borderRadius: '9999px',
      background: 'rgba(24, 24, 27, 0.92)',
      color: '#fef3c7',
      border: '1px solid rgba(251, 191, 36, 0.45)',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '13px',
      fontWeight: '500',
      pointerEvents: 'none',
      transition: 'opacity 180ms ease, transform 180ms ease',
      opacity: '0',
      transform: 'translateY(8px)',
    })
    root.appendChild(toast)
  }
  const label = count === 1 ? 'ad' : 'ads'
  toast.textContent = `Shimmy Shields blocked ${count} YouTube ${label}`
  if (toast.dataset.hideTimer) {
    window.clearTimeout(Number(toast.dataset.hideTimer))
  }
  requestAnimationFrame(() => {
    toast.style.opacity = '1'
    toast.style.transform = 'translateY(0)'
  })
  const timer = window.setTimeout(() => {
    toast.style.opacity = '0'
    toast.style.transform = 'translateY(8px)'
  }, 2800)
  toast.dataset.hideTimer = String(timer)
}

export default defineContentScript({
  matches: ['*://*.youtube.com/*'],
  runAt: 'document_start',
  main() {
    let enabled = true
    let savedMuted: boolean | null = null
    let savedPlaybackRate: number | null = null
    let observer: MutationObserver | null = null
    let intervalId: number | null = null
    let lastAdToastAt = 0
    let sessionBlockedCount = 0

    const notifyAdBlocked = (count = 1) => {
      if (!enabled || count <= 0) return
      const now = Date.now()
      sessionBlockedCount += count
      if (now - lastAdToastAt < 1200) return
      lastAdToastAt = now
      showBlockedToast(sessionBlockedCount)
    }

    const onPrunedAdEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ count?: number }>).detail
      const count =
        typeof detail?.count === 'number' && detail.count > 0 ? detail.count : 1
      notifyAdBlocked(count)
    }

    window.addEventListener(AD_BLOCKED_EVENT, onPrunedAdEvent)
    window.addEventListener('yt-navigate-finish', () => {
      sessionBlockedCount = 0
      handleVideoAds()
    })

    const restorePlaybackIfNeeded = (video: HTMLVideoElement | null) => {
      if (video) {
        if (savedMuted !== null) {
          video.muted = savedMuted
          savedMuted = null
        }
        if (savedPlaybackRate !== null) {
          video.playbackRate = savedPlaybackRate
          savedPlaybackRate = null
        }
      }
    }

    const handleVideoAds = () => {
      if (!enabled) return
      const player = document.querySelector<HTMLElement>('.html5-video-player')
      const video =
        document.querySelector<HTMLVideoElement>('video.html5-main-video') ??
        document.querySelector<HTMLVideoElement>('video')

      const isAdShowing = Boolean(
        player?.classList.contains('ad-showing') ||
          player?.classList.contains('ad-interrupting'),
      )

      if (!isAdShowing) {
        setSkipOverlayVisible(player, false)
        restorePlaybackIfNeeded(video)
        return
      }

      setSkipOverlayVisible(player, true)

      const skipBtn = document.querySelector<HTMLButtonElement>(
        SKIP_BUTTON_SELECTORS,
      )
      if (skipBtn) {
        skipBtn.click()
      }

      if (video) {
        if (savedMuted === null) {
          savedMuted = video.muted
        }
        if (savedPlaybackRate === null) {
          savedPlaybackRate = video.playbackRate
        }
        video.muted = true
        video.playbackRate = 16
        if (
          video.readyState >= 1 &&
          Number.isFinite(video.duration) &&
          video.duration > 0
        ) {
          if (video.currentTime < video.duration - 0.1) {
            video.currentTime = video.duration
          }
        }
      }

      notifyAdBlocked(1)
    }

    const start = () => {
      injectCosmeticCss()
      handleVideoAds()
      if (!observer && document.documentElement) {
        observer = new MutationObserver(() => {
          injectCosmeticCss()
          handleVideoAds()
        })
        observer.observe(document.documentElement, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class'],
        })
      }
      if (intervalId === null) {
        intervalId = window.setInterval(handleVideoAds, 350)
      }
    }

    const stop = () => {
      removeCosmeticCss()
      observer?.disconnect()
      observer = null
      if (intervalId !== null) {
        window.clearInterval(intervalId)
        intervalId = null
      }
      const video = document.querySelector<HTMLVideoElement>('video')
      setSkipOverlayVisible(null, false)
      restorePlaybackIfNeeded(video)
    }

    const applyDisabledHosts = (disabledHosts: unknown) => {
      enabled = !isYouTubeDisabled(disabledHosts)
      if (document.documentElement) {
        document.documentElement.dataset.shimmyShields = enabled ? 'on' : 'off'
      }
      if (enabled) start()
      else stop()
    }

    chrome.storage.local
      .get(DISABLED_HOSTS_KEY)
      .then((result) => applyDisabledHosts(result[DISABLED_HOSTS_KEY]))
      .catch(() => start())

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local' || !(DISABLED_HOSTS_KEY in changes)) return
      applyDisabledHosts(changes[DISABLED_HOSTS_KEY]?.newValue)
    })
  },
})
