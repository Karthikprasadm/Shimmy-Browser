/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { execFileSync } from 'node:child_process'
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
const DPAPI_PREFIX = 'dpapi:v1:'
const KEYCHAIN_SERVICE = 'shimmy-browser-secrets'
const KEYCHAIN_ACCOUNT = 'master-key'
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

function readOsKeychainKey(): string | null {
  if (process.platform !== 'darwin') return null
  try {
    const out = execFileSync(
      'security',
      [
        'find-generic-password',
        '-s',
        KEYCHAIN_SERVICE,
        '-a',
        KEYCHAIN_ACCOUNT,
        '-w',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
    return out || null
  } catch {
    return null
  }
}

function writeOsKeychainKey(base64Key: string): boolean {
  if (process.platform !== 'darwin') return false
  try {
    execFileSync(
      'security',
      [
        'add-generic-password',
        '-U',
        '-s',
        KEYCHAIN_SERVICE,
        '-a',
        KEYCHAIN_ACCOUNT,
        '-w',
        base64Key,
      ],
      { stdio: ['ignore', 'ignore', 'ignore'] },
    )
    return true
  } catch {
    return false
  }
}

function dpapiProtect(base64Key: string): string | null {
  if (process.platform !== 'win32') return null
  try {
    const cmd = `Add-Type -AssemblyName System.Security; $b = [Convert]::FromBase64String('${base64Key}'); $p = [System.Security.Cryptography.ProtectedData]::Protect($b, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser); [Convert]::ToBase64String($p)`
    const out = execFileSync(
      'powershell',
      ['-NoProfile', '-NonInteractive', '-Command', cmd],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
    return out ? `${DPAPI_PREFIX}${out}` : null
  } catch {
    return null
  }
}

function dpapiUnprotect(wrapped: string): string | null {
  if (process.platform !== 'win32') return null
  try {
    const payload = wrapped.slice(DPAPI_PREFIX.length)
    const cmd = `Add-Type -AssemblyName System.Security; $b = [Convert]::FromBase64String('${payload}'); $p = [System.Security.Cryptography.ProtectedData]::Unprotect($b, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser); [Convert]::ToBase64String($p)`
    const out = execFileSync(
      'powershell',
      ['-NoProfile', '-NonInteractive', '-Command', cmd],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
    return out || null
  } catch {
    return null
  }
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

  const keychainRaw = readOsKeychainKey()
  if (keychainRaw) {
    const buf = Buffer.from(keychainRaw, 'base64')
    cachedKey = buf.length === 32 ? buf : deriveKey(keychainRaw)
    cachedKeySource = `file:${keyFile}`
    return cachedKey
  }

  if (existsSync(keyFile)) {
    const raw = readFileSync(keyFile, 'utf8').trim()
    if (raw.length > 0) {
      const decoded = raw.startsWith(DPAPI_PREFIX)
        ? (dpapiUnprotect(raw) ?? '')
        : raw
      if (decoded.length > 0) {
        const buf = Buffer.from(decoded, 'base64')
        cachedKey = buf.length === 32 ? buf : deriveKey(decoded)
        cachedKeySource = `file:${keyFile}`
        return cachedKey
      }
    }
  }

  const generated = randomBytes(32)
  const b64 = generated.toString('base64')
  if (!writeOsKeychainKey(b64)) {
    mkdirSync(dirname(keyFile), { recursive: true })
    const toStore = dpapiProtect(b64) ?? b64
    writeFileSync(keyFile, toStore, { encoding: 'utf8', mode: 0o600 })
  }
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
  const iv = Buffer.from(ivB64, 'base64')
  const tag = Buffer.from(tagB64, 'base64')
  if (iv.length !== IV_BYTES || tag.length !== 16) {
    throw new Error('Malformed encrypted secret envelope')
  }
  const key = resolveKey()
  try {
    const decipher = createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: 16,
    })
    decipher.setAuthTag(tag)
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
