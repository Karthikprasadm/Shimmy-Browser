import { afterEach, describe, expect, it } from 'bun:test'
import { Hono } from 'hono'
import type { Env } from '../../src/api/types'
import { resetAllowedOriginsForTesting } from '../../src/api/utils/cors'
import {
  isTrustedAppOrigin,
  requireTrustedAppOrigin,
} from '../../src/api/utils/request-auth'

const PINNED_EXTENSION_ORIGIN =
  'chrome-extension://bflpfmnmnokmjhmgnolecpppdbdophmk'
const originalTrustedOrigins = process.env.BROWSEROS_TRUSTED_ORIGINS
const originalSessionToken = process.env.BROWSEROS_SESSION_TOKEN

afterEach(() => {
  if (originalTrustedOrigins === undefined) {
    delete process.env.BROWSEROS_TRUSTED_ORIGINS
  } else {
    process.env.BROWSEROS_TRUSTED_ORIGINS = originalTrustedOrigins
  }
  if (originalSessionToken === undefined) {
    delete process.env.BROWSEROS_SESSION_TOKEN
  } else {
    process.env.BROWSEROS_SESSION_TOKEN = originalSessionToken
  }
  resetAllowedOriginsForTesting()
})

const localServer = {
  server: {
    requestIP: () => ({ address: '127.0.0.1' }),
  },
} as never

describe('request auth', () => {
  it('accepts only the pinned extension and configured trusted origins', () => {
    expect(isTrustedAppOrigin(PINNED_EXTENSION_ORIGIN)).toBe(true)
    expect(isTrustedAppOrigin('http://127.0.0.1:9105')).toBe(false)
    expect(isTrustedAppOrigin('http://localhost:3000')).toBe(false)
    expect(isTrustedAppOrigin('http://[::1]:9105')).toBe(false)
    expect(isTrustedAppOrigin('chrome-extension://browseros')).toBe(false)
    expect(isTrustedAppOrigin('moz-extension://browseros')).toBe(false)

    process.env.BROWSEROS_TRUSTED_ORIGINS = 'http://localhost:3000'
    resetAllowedOriginsForTesting()
    expect(isTrustedAppOrigin('http://localhost:3000')).toBe(true)
    expect(isTrustedAppOrigin('http://127.0.0.1:3000')).toBe(true)
    expect(isTrustedAppOrigin('http://[::1]:3000')).toBe(true)
    expect(isTrustedAppOrigin('http://localhost:9999')).toBe(false)
  })

  it('rejects missing and untrusted origins', () => {
    expect(isTrustedAppOrigin(undefined)).toBe(false)
    expect(isTrustedAppOrigin('https://example.com')).toBe(false)
    expect(isTrustedAppOrigin('file:///tmp/app.html')).toBe(false)
  })

  it('blocks requests from untrusted origins', async () => {
    const app = new Hono<Env>()
      .use('/*', requireTrustedAppOrigin())
      .get('/agents/status', (c) => c.json({ ok: true }))

    const res = await app.request('http://localhost/agents/status', {
      headers: { Origin: 'https://evil.example' },
    })

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'Forbidden' })
  })

  it('allows requests from trusted origins', async () => {
    const app = new Hono<Env>()
      .use('/*', requireTrustedAppOrigin())
      .get('/agents/status', (c) => c.json({ ok: true }))

    const res = await app.request(
      'http://localhost/agents/status',
      {
        headers: {
          Host: 'localhost',
          Origin: PINNED_EXTENSION_ORIGIN,
        },
      },
      localServer,
    )

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  it('allows explicitly configured IPv6 [::1] loopback origins', async () => {
    process.env.BROWSEROS_TRUSTED_ORIGINS = 'http://[::1]:9105'
    resetAllowedOriginsForTesting()

    const ipv6Server = {
      server: {
        requestIP: () => ({ address: '::1' }),
      },
    } as never

    const app = new Hono<Env>()
      .use('/*', requireTrustedAppOrigin())
      .get('/agents/status', (c) => c.json({ ok: true }))

    const res = await app.request(
      'http://[::1]:9105/agents/status',
      {
        headers: {
          Host: '[::1]:9105',
          Origin: 'http://[::1]:9105',
        },
      },
      ipv6Server,
    )

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
  })

  it('enforces BROWSEROS_SESSION_TOKEN bearer auth when configured', async () => {
    process.env.BROWSEROS_SESSION_TOKEN = 'session-secret-123'
    const app = new Hono<Env>()
      .use('/*', requireTrustedAppOrigin())
      .get('/agents/status', (c) => c.json({ ok: true }))

    const missing = await app.request(
      'http://localhost/agents/status',
      {
        headers: {
          Host: 'localhost',
          Origin: PINNED_EXTENSION_ORIGIN,
        },
      },
      localServer,
    )
    expect(missing.status).toBe(403)

    const wrong = await app.request(
      'http://localhost/agents/status',
      {
        headers: {
          Host: 'localhost',
          Origin: PINNED_EXTENSION_ORIGIN,
          Authorization: 'Bearer wrong-token',
        },
      },
      localServer,
    )
    expect(wrong.status).toBe(403)

    const valid = await app.request(
      'http://localhost/agents/status',
      {
        headers: {
          Host: 'localhost',
          Origin: PINNED_EXTENSION_ORIGIN,
          Authorization: 'Bearer session-secret-123',
        },
      },
      localServer,
    )
    expect(valid.status).toBe(200)
    expect(await valid.json()).toEqual({ ok: true })
  })

  it('accepts ?token= only on GET /oauth/:provider/start', async () => {
    process.env.BROWSEROS_SESSION_TOKEN = 'session-secret-123'
    const app = new Hono<Env>()
      .use('/*', requireTrustedAppOrigin())
      .get('/oauth/:provider/start', (c) => c.json({ ok: true }))
      .get('/agents/status', (c) => c.json({ ok: true }))

    const oauthAllowed = await app.request(
      'http://localhost/oauth/openai/start?token=session-secret-123',
      { headers: { Host: 'localhost' } },
      localServer,
    )
    expect(oauthAllowed.status).toBe(200)

    const otherBlocked = await app.request(
      'http://localhost/agents/status?token=session-secret-123',
      { headers: { Host: 'localhost' } },
      localServer,
    )
    expect(otherBlocked.status).toBe(403)
  })
})
