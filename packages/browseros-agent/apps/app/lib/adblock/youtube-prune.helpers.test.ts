import { describe, expect, it } from 'bun:test'
import {
  hasYouTubeAdKeys,
  pruneYouTubeFeedAds,
  pruneYouTubePlayerAds,
} from './youtube-prune.helpers'

describe('hasYouTubeAdKeys', () => {
  it('detects player ad keys in raw response text', () => {
    expect(hasYouTubeAdKeys('{"adPlacements":[{}]}')).toBe(true)
    expect(hasYouTubeAdKeys('{"playerAds":[{}]}')).toBe(true)
    expect(hasYouTubeAdKeys('{"adSlots":[{}]}')).toBe(true)
    expect(hasYouTubeAdKeys('{"videoDetails":{"title":"ok"}}')).toBe(false)
  })
})

describe('pruneYouTubePlayerAds', () => {
  it('removes adPlacements, playerAds, and adSlots while keeping adBreakHeartbeatParams', () => {
    const payload: Record<string, unknown> = {
      adPlacements: [{ id: 1 }, { id: 2 }],
      playerAds: [{ id: 3 }],
      adSlots: [{ id: 4 }],
      adBreakHeartbeatParams: 'keep-me-so-player-does-not-stall',
      videoDetails: { title: 'Test Video' },
    }

    const removed = pruneYouTubePlayerAds(payload)

    expect(removed).toBe(4)
    expect('adPlacements' in payload).toBe(false)
    expect('playerAds' in payload).toBe(false)
    expect('adSlots' in payload).toBe(false)
    expect(payload.adBreakHeartbeatParams).toBe(
      'keep-me-so-player-does-not-stall',
    )
    expect(payload.videoDetails).toEqual({ title: 'Test Video' })
  })

  it('prunes nested playerResponse objects', () => {
    const payload: Record<string, unknown> = {
      playerResponse: {
        adPlacements: [{ id: 1 }],
        playerAds: [{ id: 2 }],
      },
    }

    const removed = pruneYouTubePlayerAds(payload)

    expect(removed).toBe(2)
    expect(payload.playerResponse).toEqual({})
  })

  it('returns 0 and leaves clean objects untouched', () => {
    const payload = { videoDetails: { title: 'Clean' } }
    expect(pruneYouTubePlayerAds(payload)).toBe(0)
    expect(payload).toEqual({ videoDetails: { title: 'Clean' } })
  })
})

describe('pruneYouTubeFeedAds', () => {
  it('removes adSlotRenderer and promoted renderers from arrays without breaking siblings', () => {
    const data = {
      contents: [
        { adSlotRenderer: { id: 'ad-1' } },
        { videoRenderer: { videoId: 'real-1' } },
        { promotedVideoRenderer: { id: 'ad-2' } },
        { inFeedAdLayoutRenderer: { id: 'ad-3' } },
        { videoRenderer: { videoId: 'real-2' } },
      ],
      adSlots: [{ id: 'slot-1' }],
    }

    const removed = pruneYouTubeFeedAds(data)

    expect(removed).toBe(4)
    expect(data.contents).toEqual([
      { videoRenderer: { videoId: 'real-1' } },
      { videoRenderer: { videoId: 'real-2' } },
    ])
    expect('adSlots' in data).toBe(false)
  })
})
