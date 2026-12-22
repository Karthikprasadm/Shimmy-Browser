/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import {
  evalInObscura,
  probeObscura,
  resolveObscuraConfig,
} from '../services/obscura'
import type { Env } from '../types'

const EvalRequestSchema = z.object({
  url: z.string().url().max(4_096),
  expression: z.string().min(1).max(8_192),
})

export function createObscuraRoutes() {
  return new Hono<Env>()
    .get('/status', async (c) => {
      const status = await probeObscura(resolveObscuraConfig())
      return c.json(status)
    })
    .post('/eval', zValidator('json', EvalRequestSchema), async (c) => {
      const { url, expression } = c.req.valid('json')
      try {
        const result = await evalInObscura(url, expression)
        return c.json(result, 200)
      } catch (err) {
        return c.json(
          { error: err instanceof Error ? err.message : String(err) },
          502,
        )
      }
    })
}
