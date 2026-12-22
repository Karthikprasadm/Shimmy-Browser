/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  getFailoverCandidates,
  getLastFailoverEvent,
  isRetryableFailoverError,
  normalizeFallbackChain,
  readFallbackChain,
  recordFailoverEvent,
  resetLastFailoverEvent,
  withPreOutputStreamFailover,
  writeFallbackChain,
} from '../../../src/lib/providers/fallback-chain'

describe('fallback-chain', () => {
  const dirs: string[] = []

  afterEach(() => {
    resetLastFailoverEvent()
    for (const dir of dirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('normalizes duplicate and blank provider ids while preserving order', () => {
    expect(
      normalizeFallbackChain(['  nvidia ', '', 'gemini', 'nvidia', 'ollama']),
    ).toEqual(['nvidia', 'gemini', 'ollama'])
  })

  it('persists and reads fallback chain from disk', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shimmy-fallback-'))
    dirs.push(dir)
    const file = join(dir, 'fallback-chain.json')

    expect(readFallbackChain(file)).toEqual([])
    expect(writeFallbackChain(['gemini', 'nvidia', 'gemini'], file)).toEqual([
      'gemini',
      'nvidia',
    ])
    expect(readFallbackChain(file)).toEqual(['gemini', 'nvidia'])
  })

  it('returns ordered failover candidates excluding primary', () => {
    expect(
      getFailoverCandidates('gemini', ['gemini', 'nvidia', 'openrouter']),
    ).toEqual(['nvidia', 'openrouter'])
    expect(getFailoverCandidates(undefined, ['nvidia', 'openrouter'])).toEqual([
      'nvidia',
      'openrouter',
    ])
  })

  it('classifies retryable vs non-retryable failover errors', () => {
    expect(
      isRetryableFailoverError(new Error('HTTP 429 Too Many Requests')),
    ).toBe(true)
    expect(
      isRetryableFailoverError(new Error('RESOURCE_EXHAUSTED quota exceeded')),
    ).toBe(true)
    expect(
      isRetryableFailoverError(new Error('HTTP 401 Invalid API key')),
    ).toBe(true)
    expect(
      isRetryableFailoverError(new Error('HTTP 503 Service Unavailable')),
    ).toBe(true)
    expect(isRetryableFailoverError(new Error('Request timed out'))).toBe(true)
    expect(
      isRetryableFailoverError(new Error('HTTP 400 Invalid JSON schema')),
    ).toBe(false)
    expect(isRetryableFailoverError(null)).toBe(false)
  })

  it('records and returns the latest failover event', () => {
    expect(getLastFailoverEvent()).toBeNull()
    const event = recordFailoverEvent({
      fromProviderId: 'gemini-1',
      toProviderId: 'nvidia-1',
      reason: 'HTTP 429',
    })
    expect(getLastFailoverEvent()).toEqual(event)
  })

  it('switches to the fallback stream on pre-output retryable error chunk', async () => {
    const primary = new ReadableStream<{
      type: string
      errorText?: string
      delta?: string
    }>({
      start(controller) {
        controller.enqueue({
          type: 'error',
          errorText: 'HTTP 429 rate limit exceeded',
        })
        controller.close()
      },
    })
    const fallback = new ReadableStream<{
      type: string
      errorText?: string
      delta?: string
    }>({
      start(controller) {
        controller.enqueue({ type: 'text-delta', delta: 'from fallback' })
        controller.close()
      },
    })
    const wrapped = withPreOutputStreamFailover(
      'gemini-1',
      primary,
      ['nvidia-1'],
      async (id) => (id === 'nvidia-1' ? fallback : null),
    )
    const chunks: Array<{ type: string; errorText?: string; delta?: string }> =
      []
    const reader = wrapped.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
    }
    expect(chunks).toEqual([{ type: 'text-delta', delta: 'from fallback' }])
    expect(getLastFailoverEvent()?.fromProviderId).toBe('gemini-1')
    expect(getLastFailoverEvent()?.toProviderId).toBe('nvidia-1')
  })

  it('does not switch providers after text output has already started', async () => {
    let fallbackCalled = false
    const primary = new ReadableStream<{
      type: string
      errorText?: string
      delta?: string
    }>({
      start(controller) {
        controller.enqueue({ type: 'text-delta', delta: 'partial ' })
        controller.enqueue({ type: 'error', errorText: 'HTTP 429 rate limit' })
        controller.close()
      },
    })
    const wrapped = withPreOutputStreamFailover(
      'gemini-1',
      primary,
      ['nvidia-1'],
      async () => {
        fallbackCalled = true
        return null
      },
    )
    const chunks: Array<{ type: string; errorText?: string; delta?: string }> =
      []
    const reader = wrapped.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
    }
    expect(fallbackCalled).toBe(false)
    expect(chunks.map((c) => c.type)).toEqual(['text-delta', 'error'])
  })
})
