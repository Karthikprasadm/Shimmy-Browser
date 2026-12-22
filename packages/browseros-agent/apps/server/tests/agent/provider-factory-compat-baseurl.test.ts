/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Regression coverage for OpenAI-compatible provider factories
 * (NVIDIA NIM, Grok, Groq) default endpoints and trailing-slash trimming.
 */

import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { LLM_PROVIDERS } from '@browseros/shared/schemas/llm'

let lastOpenAiCompatibleArgs: Record<string, unknown> | null = null

mock.module('@ai-sdk/openai-compatible', () => ({
  createOpenAICompatible: (args: Record<string, unknown>) => {
    lastOpenAiCompatibleArgs = args
    return (modelId: string) => ({ modelId })
  },
}))

const { createLanguageModel } = await import('../../src/agent/provider-factory')

beforeEach(() => {
  lastOpenAiCompatibleArgs = null
})

describe('createNvidiaFactory baseUrl handling', () => {
  it('defaults to the NVIDIA NIM endpoint and trims trailing slashes', async () => {
    await createLanguageModel({
      conversationId: 'c1',
      provider: LLM_PROVIDERS.NVIDIA,
      model: 'meta/llama-3.3-70b-instruct',
      apiKey: 'nvapi-test',
    })
    expect(lastOpenAiCompatibleArgs).toMatchObject({
      name: 'nvidia',
      apiKey: 'nvapi-test',
      baseURL: 'https://integrate.api.nvidia.com/v1',
    })

    await createLanguageModel({
      conversationId: 'c1',
      provider: LLM_PROVIDERS.NVIDIA,
      model: 'meta/llama-3.3-70b-instruct',
      apiKey: 'nvapi-test',
      baseUrl: 'https://integrate.api.nvidia.com/v1///',
    })
    expect(lastOpenAiCompatibleArgs).toMatchObject({
      name: 'nvidia',
      baseURL: 'https://integrate.api.nvidia.com/v1',
    })
  })
})

describe('createGrokFactory and createGroqFactory baseUrl handling', () => {
  it('defaults Grok to xAI endpoint and trims trailing slashes', async () => {
    await createLanguageModel({
      conversationId: 'c1',
      provider: LLM_PROVIDERS.GROK,
      model: 'grok-3-mini',
      apiKey: 'xai-test',
    })
    expect(lastOpenAiCompatibleArgs).toMatchObject({
      name: 'grok',
      apiKey: 'xai-test',
      baseURL: 'https://api.x.ai/v1',
    })

    await createLanguageModel({
      conversationId: 'c1',
      provider: LLM_PROVIDERS.GROK,
      model: 'grok-3-mini',
      apiKey: 'xai-test',
      baseUrl: 'https://api.x.ai/v1///',
    })
    expect(lastOpenAiCompatibleArgs).toMatchObject({
      name: 'grok',
      baseURL: 'https://api.x.ai/v1',
    })
  })

  it('defaults Groq to Groq OpenAI-compatible endpoint and trims trailing slashes', async () => {
    await createLanguageModel({
      conversationId: 'c1',
      provider: LLM_PROVIDERS.GROQ,
      model: 'llama-3.3-70b-versatile',
      apiKey: 'gsk-test',
    })
    expect(lastOpenAiCompatibleArgs).toMatchObject({
      name: 'groq',
      apiKey: 'gsk-test',
      baseURL: 'https://api.groq.com/openai/v1',
    })

    await createLanguageModel({
      conversationId: 'c1',
      provider: LLM_PROVIDERS.GROQ,
      model: 'llama-3.3-70b-versatile',
      apiKey: 'gsk-test',
      baseUrl: 'https://api.groq.com/openai/v1///',
    })
    expect(lastOpenAiCompatibleArgs).toMatchObject({
      name: 'groq',
      baseURL: 'https://api.groq.com/openai/v1',
    })
  })
})
