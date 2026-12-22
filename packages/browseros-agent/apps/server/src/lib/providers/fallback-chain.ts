/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { getBrowserosDir } from '../browseros-dir'

export interface FailoverEvent {
  fromProviderId: string
  toProviderId: string
  reason: string
  at: number
}

let lastFailoverEvent: FailoverEvent | null = null

export function recordFailoverEvent(
  event: Omit<FailoverEvent, 'at'>,
): FailoverEvent {
  const full: FailoverEvent = { ...event, at: Date.now() }
  lastFailoverEvent = full
  return full
}

export function getLastFailoverEvent(): FailoverEvent | null {
  return lastFailoverEvent
}

export function resetLastFailoverEvent(): void {
  lastFailoverEvent = null
}

export function getFallbackChainPath(): string {
  return join(getBrowserosDir(), 'fallback-chain.json')
}

export function normalizeFallbackChain(ids: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of ids) {
    const id = raw.trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

export function readFallbackChain(
  filePath: string = getFallbackChainPath(),
): string[] {
  try {
    if (!existsSync(filePath)) return []
    const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as unknown
    if (!Array.isArray(parsed)) return []
    return normalizeFallbackChain(
      parsed.filter((item): item is string => typeof item === 'string'),
    )
  } catch {
    return []
  }
}

export function writeFallbackChain(
  providerIds: readonly string[],
  filePath: string = getFallbackChainPath(),
): string[] {
  const normalized = normalizeFallbackChain(providerIds)
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, JSON.stringify(normalized, null, 2), 'utf8')
  return normalized
}

/**
 * Returns ordered fallback provider IDs to try after `primaryProviderId`.
 * Includes only IDs configured in the chain and never repeats the primary.
 */
export function getFailoverCandidates(
  primaryProviderId: string | undefined,
  chain: readonly string[],
): string[] {
  const normalized = normalizeFallbackChain(chain)
  if (!primaryProviderId) return normalized
  return normalized.filter((id) => id !== primaryProviderId)
}

const RETRYABLE_PATTERNS = [
  /\b429\b/i,
  /\b401\b/i,
  /\b403\b/i,
  /\b408\b/i,
  /\b50\d\b/i,
  /rate[\s_-]*limit/i,
  /quota/i,
  /resource[\s_-]*exhausted/i,
  /too many requests/i,
  /insufficient/i,
  /overloaded/i,
  /timeout/i,
  /timed out/i,
  /econnrefused/i,
  /econnreset/i,
  /unauthorized/i,
  /invalid[\s_-]*api[\s_-]*key/i,
  /service unavailable/i,
]

export function isRetryableFailoverError(error: unknown): boolean {
  if (!error) return false
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : JSON.stringify(error)
  return RETRYABLE_PATTERNS.some((pattern) => pattern.test(message))
}

type StreamChunkLike = { type?: string; errorText?: string }

const COMMITTED_CHUNK_TYPES = new Set([
  'text-delta',
  'tool-input-start',
  'tool-call',
  'reasoning-delta',
])

async function pumpStreamUntilRetry<T extends StreamChunkLike>(
  stream: ReadableStream<T>,
  controller: ReadableStreamDefaultController<T>,
  state: { emittedOutput: boolean; canRetry: boolean },
): Promise<{ closed: boolean; retryReason: string | null }> {
  const reader = stream.getReader()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return { closed: true, retryReason: null }

      if (
        !state.emittedOutput &&
        state.canRetry &&
        value?.type === 'error' &&
        isRetryableFailoverError(value.errorText)
      ) {
        await reader.cancel().catch(() => undefined)
        return {
          closed: false,
          retryReason: value.errorText ?? 'Retryable stream error',
        }
      }

      if (value?.type && COMMITTED_CHUNK_TYPES.has(value.type)) {
        state.emittedOutput = true
      }
      controller.enqueue(value)
    }
  } catch (err) {
    if (
      !state.emittedOutput &&
      state.canRetry &&
      isRetryableFailoverError(err)
    ) {
      return {
        closed: false,
        retryReason: err instanceof Error ? err.message : String(err),
      }
    }
    throw err
  } finally {
    reader.releaseLock()
  }
}

/**
 * Wraps a primary UIMessage stream and transparently retries the next fallback
 * provider ID if a retryable error chunk (or thrown error) arrives before any
 * text, reasoning, or tool output has been emitted.
 */
export function withPreOutputStreamFailover<T extends StreamChunkLike>(
  primaryProviderId: string,
  primaryStream: ReadableStream<T>,
  fallbackCandidates: readonly string[],
  openFallback: (candidateId: string) => Promise<ReadableStream<T> | null>,
  onFailover?: (event: FailoverEvent) => void,
): ReadableStream<T> {
  if (fallbackCandidates.length === 0) return primaryStream

  return new ReadableStream<T>({
    async start(controller) {
      let currentProviderId = primaryProviderId
      let currentStream: ReadableStream<T> | null = primaryStream
      let candidateIndex = 0
      const state = { emittedOutput: false, canRetry: true }

      while (currentStream) {
        state.canRetry = candidateIndex < fallbackCandidates.length
        let outcome: { closed: boolean; retryReason: string | null }
        try {
          outcome = await pumpStreamUntilRetry(currentStream, controller, state)
        } catch (err) {
          controller.error(err)
          return
        }
        if (outcome.closed || !outcome.retryReason) {
          controller.close()
          return
        }

        let retryReason = outcome.retryReason
        currentStream = null
        while (candidateIndex < fallbackCandidates.length) {
          const nextId = fallbackCandidates[candidateIndex++]
          try {
            const nextStream = await openFallback(nextId)
            if (!nextStream) continue
            const event = recordFailoverEvent({
              fromProviderId: currentProviderId,
              toProviderId: nextId,
              reason: retryReason.slice(0, 160),
            })
            onFailover?.(event)
            currentProviderId = nextId
            currentStream = nextStream
            break
          } catch (err) {
            retryReason = err instanceof Error ? err.message : String(err)
          }
        }
      }

      controller.close()
    },
  })
}
