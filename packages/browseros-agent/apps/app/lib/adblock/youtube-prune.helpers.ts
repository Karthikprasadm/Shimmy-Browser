export const PLAYER_AD_KEYS = ['adPlacements', 'playerAds', 'adSlots'] as const

const FEED_AD_KEYS = new Set([
  'adSlotRenderer',
  'inFeedAdLayoutRenderer',
  'promotedVideoRenderer',
  'compactPromotedVideoRenderer',
  'promotedSparklesWebRenderer',
  'promotedSparklesTextSearchRenderer',
  'bannerPromoRenderer',
  'displayAdRenderer',
  'videoMastheadAdV3Renderer',
])

export function hasYouTubeAdKeys(rawText: string): boolean {
  return (
    rawText.includes('"adPlacements"') ||
    rawText.includes('"playerAds"') ||
    rawText.includes('"adSlots"')
  )
}

export function hasYouTubeFeedAdKeys(rawText: string): boolean {
  if (rawText.includes('"adSlots"')) return true
  for (const key of FEED_AD_KEYS) {
    if (rawText.includes(`"${key}"`)) return true
  }
  return false
}

export function pruneYouTubePlayerAds(value: unknown): number {
  if (!value || typeof value !== 'object') return 0
  let removed = 0
  const record = value as Record<string, unknown>

  for (const key of PLAYER_AD_KEYS) {
    if (key in record) {
      const entry = record[key]
      if (Array.isArray(entry)) removed += entry.length
      else if (entry) removed += 1
      delete record[key]
    }
  }

  if (record.playerResponse && typeof record.playerResponse === 'object') {
    removed += pruneYouTubePlayerAds(record.playerResponse)
  }

  return removed
}

function isFeedAdItem(item: unknown): boolean {
  if (!item || typeof item !== 'object') return false
  const record = item as Record<string, unknown>
  for (const key of FEED_AD_KEYS) {
    if (key in record) return true
  }
  return false
}

export function pruneYouTubeFeedAds(
  value: unknown,
  seen = new WeakSet<object>(),
): number {
  if (!value || typeof value !== 'object') return 0
  if (seen.has(value)) return 0
  seen.add(value)

  let removed = 0

  if (Array.isArray(value)) {
    for (let i = value.length - 1; i >= 0; i--) {
      if (isFeedAdItem(value[i])) {
        value.splice(i, 1)
        removed += 1
      } else {
        removed += pruneYouTubeFeedAds(value[i], seen)
      }
    }
    return removed
  }

  const record = value as Record<string, unknown>
  if ('adSlots' in record) {
    const slots = record.adSlots
    removed += Array.isArray(slots) ? slots.length : slots ? 1 : 0
    delete record.adSlots
  }

  for (const key of Object.keys(record)) {
    if (key === 'adBreakHeartbeatParams') continue
    removed += pruneYouTubeFeedAds(record[key], seen)
  }

  return removed
}
