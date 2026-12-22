/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Hono } from 'hono'
import { probeObscura, resolveObscuraConfig } from '../services/obscura'
import type { Env } from '../types'

export function createObscuraRoutes() {
  return new Hono<Env>().get('/status', async (c) => {
    const status = await probeObscura(resolveObscuraConfig())
    return c.json(status)
  })
}
