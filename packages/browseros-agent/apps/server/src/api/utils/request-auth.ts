import { timingSafeEqual } from 'node:crypto'
import type { Context, MiddlewareHandler } from 'hono'
import type { Env } from '../types'
import { extractOriginFromUrl, isAllowedOrigin, LOOPBACK_HOSTS } from './cors'
import { isLocalhostRequest } from './security'

export { LOOPBACK_HOSTS }

export function isTrustedAppOrigin(origin: string | undefined): boolean {
  if (!origin) return false

  try {
    const url = new URL(origin)
    return isAllowedOrigin(extractOriginFromUrl(url))
  } catch {
    return false
  }
}

const OAUTH_START_PATH = /^\/oauth\/[^/]+\/start$/

/**
 * Constant-time check against `BROWSEROS_SESSION_TOKEN` when configured.
 * Returns `true` when no session token is configured (preserving existing dev/test flows).
 * Allows `?token=` query param only on top-level `GET /oauth/:provider/start` navigations.
 */
export function hasValidSessionToken(c: Context<Env>): boolean {
  const expected = process.env.BROWSEROS_SESSION_TOKEN?.trim()
  if (!expected) return true

  const authHeader = c.req.header('authorization')
  let provided = authHeader?.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : undefined

  if (
    !provided &&
    c.req.method === 'GET' &&
    OAUTH_START_PATH.test(c.req.path)
  ) {
    provided = c.req.query('token')?.trim()
  }

  if (!provided) return false
  const a = Buffer.from(provided, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export function requireTrustedAppOrigin(): MiddlewareHandler {
  return async (c, next) => {
    if (isTrustedAppRequest(c)) {
      return next()
    }

    return c.json({ error: 'Forbidden' }, 403)
  }
}

export function isTrustedAppRequest(c: Context<Env>): boolean {
  if (!isLocalhostRequest(c)) return false

  if (c.req.method !== 'OPTIONS' && !hasValidSessionToken(c)) {
    return false
  }

  const origin = c.req.header('origin')
  if (origin) return isTrustedAppOrigin(origin)

  return ['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)
}
