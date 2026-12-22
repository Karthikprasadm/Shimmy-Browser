/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { type ToolSet, tool } from 'ai'
import { z } from 'zod'
import {
  evalInObscura,
  type ObscuraConfig,
  resolveObscuraConfig,
} from '../api/services/obscura'

const DEFAULT_READ_EXPRESSION =
  '({ title: document.title, url: location.href, text: (document.body?.innerText || "").slice(0, 12000) })'

function toolResult(payload: Record<string, unknown>, isError = false) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(payload) }],
    isError,
  }
}

export interface BuildObscuraToolSetOptions {
  config?: ObscuraConfig
  evalFn?: typeof evalInObscura
}

/**
 * Registers `obscura_fetch` when Obscura headless CDP is configured.
 * Agents use it for silent background search/reading without opening visible
 * Chromium tabs, and switch to Shimmy browser tools when the user wants to
 * watch, log in, or inspect a live site.
 */
export function buildObscuraToolSet(
  options: BuildObscuraToolSetOptions = {},
): ToolSet {
  const config = options.config ?? resolveObscuraConfig()
  if (!config.enabled) {
    return {}
  }

  const runEval = options.evalFn ?? evalInObscura

  return {
    obscura_fetch: tool({
      description:
        'Headless Obscura browser fetch/search. Use by default for silent background web searches, reading public pages, or lightweight JS extraction without opening visible tabs. If the user wants to watch you work, interact with a page, log in, or inspect their own production website visually, use Shimmy browser tools (tabs, navigate, snapshot, act, screenshot) instead. If Obscura is unreachable, fall back to Shimmy browser tools.',
      inputSchema: z.object({
        url: z
          .string()
          .url()
          .describe('The http(s) URL to open in headless Obscura'),
        expression: z
          .string()
          .optional()
          .describe(
            'Optional JS expression to evaluate on the page. Defaults to returning title, url, and up to 12,000 chars of visible text.',
          ),
      }),
      execute: async (args) => {
        try {
          const result = await runEval(
            args.url,
            args.expression ?? DEFAULT_READ_EXPRESSION,
            config,
          )
          return toolResult({
            backend: 'obscura',
            url: result.url,
            value: result.value,
          })
        } catch (err) {
          return toolResult(
            {
              backend: 'obscura',
              available: false,
              error: err instanceof Error ? err.message : String(err),
              fallback:
                'Obscura is unavailable or rejected the request. Retry with the visible Shimmy browser tools (tabs, navigate, read).',
            },
            true,
          )
        }
      },
      toModelOutput: ({ output }) => ({
        type: 'text',
        value:
          (output as { content: { text?: string }[] }).content[0]?.text ?? '',
      }),
    }),
  }
}
