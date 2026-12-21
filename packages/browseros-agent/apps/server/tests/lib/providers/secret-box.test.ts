import { afterEach, describe, expect, it } from 'bun:test'
import {
  decryptSecret,
  encryptSecret,
  isEncryptedSecret,
  resetSecretKeyCacheForTesting,
} from '../../../src/lib/providers/secret-box'

const originalKey = process.env.BROWSEROS_SECRETS_KEY

afterEach(() => {
  if (originalKey === undefined) {
    delete process.env.BROWSEROS_SECRETS_KEY
  } else {
    process.env.BROWSEROS_SECRETS_KEY = originalKey
  }
  resetSecretKeyCacheForTesting()
})

describe('secret-box', () => {
  it('encrypts and decrypts secrets with AES-256-GCM', () => {
    process.env.BROWSEROS_SECRETS_KEY = 'test-master-key-for-unit-tests'
    resetSecretKeyCacheForTesting()

    const encrypted = encryptSecret('sk-live-example-secret')
    expect(encrypted).not.toBe('sk-live-example-secret')
    expect(isEncryptedSecret(encrypted)).toBe(true)
    expect(decryptSecret(encrypted)).toBe('sk-live-example-secret')
  })

  it('does not double-encrypt already encrypted values', () => {
    process.env.BROWSEROS_SECRETS_KEY = 'test-master-key-for-unit-tests'
    resetSecretKeyCacheForTesting()

    const once = encryptSecret('sk-once')
    const twice = encryptSecret(once)
    expect(twice).toBe(once)
  })

  it('passes empty, null, undefined, and legacy plaintext through safely', () => {
    expect(encryptSecret('')).toBe('')
    expect(encryptSecret(null)).toBeNull()
    expect(encryptSecret(undefined)).toBeUndefined()
    expect(decryptSecret('legacy-plaintext-key')).toBe('legacy-plaintext-key')
  })

  it('fails cleanly when decrypted with a different key', () => {
    process.env.BROWSEROS_SECRETS_KEY = 'key-a'
    resetSecretKeyCacheForTesting()
    const encrypted = encryptSecret('sk-sensitive')

    process.env.BROWSEROS_SECRETS_KEY = 'key-b'
    resetSecretKeyCacheForTesting()
    expect(() => decryptSecret(encrypted)).toThrow(/BROWSEROS_SECRETS_KEY/)
  })
})
