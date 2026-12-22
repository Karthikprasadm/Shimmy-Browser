import { describe, expect, it } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defaultCorsConfig } from '../../src/api/utils/cors'

const REPO_AGENT_ROOT = resolve(import.meta.dir, '../../../..')
const TS_CORS_PATH = resolve(
  REPO_AGENT_ROOT,
  'apps/server/src/api/utils/cors.ts',
)
const RUST_CORS_PATH = resolve(
  REPO_AGENT_ROOT,
  'apps/claw-server-rust/src/api/http/mod.rs',
)

const REQUIRED_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']

describe('dual server CORS/origin allowlist parity', () => {
  it('keeps both server extension origins explicitly pinned', () => {
    const tsSource = readFileSync(TS_CORS_PATH, 'utf8')
    const rustSource = readFileSync(RUST_CORS_PATH, 'utf8')

    expect(tsSource).toContain(
      'chrome-extension://bflpfmnmnokmjhmgnolecpppdbdophmk',
    )
    expect(rustSource).toContain(
      'chrome-extension://pjimfkbpehlcllblajnpfamdfjhhlgkc',
    )
  })

  it('allows the same core HTTP methods on both TS and Rust servers', () => {
    const tsMethods = defaultCorsConfig.allowMethods ?? []
    const rustSource = readFileSync(RUST_CORS_PATH, 'utf8')
    const match = rustSource.match(
      /ACCESS_CONTROL_ALLOW_METHODS,\s*HeaderValue::from_static\("([^"]+)"\)/,
    )
    expect(match).not.toBeNull()
    const rustMethods = (match?.[1] ?? '').split(',')

    for (const method of REQUIRED_METHODS) {
      expect(tsMethods).toContain(method)
      expect(rustMethods).toContain(method)
    }
  })
})
