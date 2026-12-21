/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

const ENVELOPE_PREFIX = 'enc:v1:'
const ALGORITHM = 'aes-256-gcm'
const IV_BYTES = 12

let cachedKey: Buffer | null = null
let cachedKeySource: string | null = null

function defaultKeyFilePath(): string {
  return join(homedir(), '.shimmy', 'secrets.key')
}

function deriveKey(raw: string): Buffer {
  return createHash('sha256').update(raw, 'utf8').digest()
}

function resolveKey(): Buffer {
  const envKey = process.env.BROWSEROS_SECRETS_KEY?.trim()
  if (envKey) {
    if (cachedKey && cachedKeySource === `env:${envKey}`) return cachedKey
    cachedKey = deriveKey(envKey)
    cachedKeySource = `env:${envKey}`
    return cachedKey
  }

  const keyFile = defaultKeyFilePath()
  if (cachedKey && cachedKeySource === `file:${keyFile}`) return cachedKey

  if (existsSync(keyFile)) {
    const raw = readFileSync(keyFile, 'utf8').trim()
    if (raw.length > 0) {
      cachedKey = Buffer.from(raw, 'base64')
      if (cachedKey.length !== 32) {
        cachedKey = deriveKey(raw)
      }
      cachedKeySource = `file:${keyFile}`
      return cachedKey
    }
  }

  mkdirSync(dirname(keyFile), { recursive: true })
  const generated = randomBytes(32)
  writeFileSync(keyFile, generated.toString('base64'), {
    encoding: 'utf8',
    mode: 0o600,
  })
  cachedKey = generated
  cachedKeySource = `file:${keyFile}`
  return cachedKey
}

export function resetSecretKeyCacheForTesting(): void {
  cachedKey = null
  cachedKeySource = null
}

export function isEncryptedSecret(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.startsWith(ENVELOPE_PREFIX)
}

/** Encrypts a non-empty secret string using AES-256-GCM at rest. */
export function encryptSecret(
  value: string | null | undefined,
): string | null | undefined {
  if (value === null || value === undefined || value === '') return value
  if (isEncryptedSecret(value)) return value

  const key = resolveKey()
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  const ciphertext = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final(),
  ])
  const tag = cipher.getAuthTag()
  return `${ENVELOPE_PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${ciphertext.toString('base64')}`
}

/** Decrypts an `enc:v1:...` secret string; passes legacy plaintext values through. */
export function decryptSecret(
  value: string | null | undefined,
): string | null | undefined {
  if (value === null || value === undefined || value === '') return value
  if (!isEncryptedSecret(value)) return value

  const payload = value.slice(ENVELOPE_PREFIX.length)
  const parts = payload.split(':')
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted secret envelope')
  }
  const [ivB64, tagB64, ctB64] = parts
  const key = resolveKey()
  try {
    const decipher = createDecipheriv(
      ALGORITHM,
      key,
      Buffer.from(ivB64, 'base64'),
    )
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(ctB64, 'base64')),
      decipher.final(),
    ])
    return plaintext.toString('utf8')
  } catch (err) {
    throw new Error(
      `Failed to decrypt provider credential. Verify BROWSEROS_SECRETS_KEY or ${defaultKeyFilePath()} matches the key used to encrypt it.`,
      { cause: err },
    )
  }
}
