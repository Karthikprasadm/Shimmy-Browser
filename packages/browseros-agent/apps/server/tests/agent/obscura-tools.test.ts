/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'bun:test'
import { buildObscuraToolSet } from '../../src/agent/obscura-tools'
import { buildSystemPrompt } from '../../src/agent/prompt'

describe('buildObscuraToolSet', () => {
  it('returns no tools when Obscura is not configured', () => {
    const tools = buildObscuraToolSet({
      config: { enabled: false, cdpUrl: null },
    })
    expect(Object.keys(tools)).toEqual([])
  })

  it('registers obscura_fetch and returns eval result when configured', async () => {
    let seenUrl = ''
    const tools = buildObscuraToolSet({
      config: { enabled: true, cdpUrl: 'http://127.0.0.1:9222' },
      evalFn: async (url) => {
        seenUrl = url
        return { url, value: { title: 'Example Domain' } }
      },
    })
    expect('obscura_fetch' in tools).toBe(true)
    const execute = tools.obscura_fetch.execute as (
      args: { url: string },
      opts: unknown,
    ) => Promise<{ isError: boolean; content: { text: string }[] }>
    const res = await execute({ url: 'https://example.com/' }, {})
    expect(seenUrl).toBe('https://example.com/')
    expect(res.isError).toBe(false)
    expect(JSON.parse(res.content[0].text)).toEqual({
      backend: 'obscura',
      url: 'https://example.com/',
      value: { title: 'Example Domain' },
    })
  })

  it('returns a clear fallback hint when Obscura is unreachable', async () => {
    const tools = buildObscuraToolSet({
      config: { enabled: true, cdpUrl: 'http://127.0.0.1:9222' },
      evalFn: async () => {
        throw new Error('ECONNREFUSED')
      },
    })
    const execute = tools.obscura_fetch.execute as (
      args: { url: string },
      opts: unknown,
    ) => Promise<{ isError: boolean; content: { text: string }[] }>
    const res = await execute({ url: 'https://example.com/' }, {})
    expect(res.isError).toBe(true)
    const body = JSON.parse(res.content[0].text)
    expect(body.available).toBe(false)
    expect(body.error).toBe('ECONNREFUSED')
    expect(body.fallback).toContain('Shimmy browser tools')
  })
})

describe('buildSystemPrompt browser routing', () => {
  it('omits browser_routing when Obscura is unavailable', () => {
    const prompt = buildSystemPrompt({ obscuraAvailable: false })
    expect(prompt).not.toContain('<browser_routing>')
  })

  it('documents Obscura default + visible Shimmy handoff when available', () => {
    const prompt = buildSystemPrompt({ obscuraAvailable: true })
    expect(prompt).toContain('<browser_routing>')
    expect(prompt).toContain('obscura_fetch')
    expect(prompt).toContain('Shimmy Browser')
  })
})
