/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  type BrowserOsDatabase,
  checkpointWal,
  type DbHandle,
  type OpenDbOptions,
  openBrowserOsDatabase,
  type WalAutoCheckpointConfig,
  type WalCheckpointMode,
  type WalCheckpointResult,
} from './client'

let handle: DbHandle | null = null

/** Initializes the process-wide BrowserOS database handle used by server services. */
export function initializeDb(options: OpenDbOptions): DbHandle {
  if (!handle) {
    handle = openBrowserOsDatabase(options)
  }
  return handle
}

export function getDbHandle(): DbHandle {
  if (!handle) {
    throw new Error('Database not initialized. Call initializeDb() first.')
  }
  return handle
}

export function getDb(): BrowserOsDatabase {
  return getDbHandle().db
}

export function checkpointDb(
  mode: WalCheckpointMode = 'PASSIVE',
): WalCheckpointResult {
  return getDbHandle().checkpoint(mode)
}

export function closeDb(): void {
  if (handle) {
    handle.stopAutoCheckpoint()
    try {
      // Truncate WAL before closing so Windows releases -wal/-shm handles promptly.
      handle.sqlite.exec('PRAGMA wal_checkpoint(TRUNCATE);')
    } catch {
      // Best-effort checkpoint during shutdown.
    }
    handle.sqlite.close(true)
    handle = null
  }
}

export type {
  BrowserOsDatabase,
  DbHandle,
  OpenDbOptions,
  WalAutoCheckpointConfig,
  WalCheckpointMode,
  WalCheckpointResult,
}
export { checkpointWal }
