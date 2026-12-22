const DISABLED_HOSTS_KEY = 'shimmy.shields.disabledHosts'
const STYLE_ID = 'shimmy-youtube-shields-css'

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

export default defineContentScript({
  matches: ['*://*.youtube.com/*'],
  runAt: 'document_start',
  main() {
    let enabled = true
    let savedMuted: boolean | null = null
    let observer: MutationObserver | null = null
    let intervalId: number | null = null

    const restoreAudioIfNeeded = (video: HTMLVideoElement | null) => {
      if (savedMuted !== null && video) {
        video.muted = savedMuted
        savedMuted = null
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
        restoreAudioIfNeeded(video)
        return
      }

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
        video.muted = true
        if (Number.isFinite(video.duration) && video.duration > 0) {
          if (video.currentTime < video.duration - 0.1) {
            video.currentTime = video.duration
          }
        }
      }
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
      restoreAudioIfNeeded(video)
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
