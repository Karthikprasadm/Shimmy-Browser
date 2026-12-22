/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const agentRoot = resolve(scriptDir, '../..')
const pubAdblockDir = join(agentRoot, 'apps/app/public/adblock')

// Chrome guarantees 30,000 static DNR rules per extension across enabled rulesets.
const MAX_RULES = 29_500
const SUBRESOURCE_TYPES = [
  'sub_frame',
  'stylesheet',
  'script',
  'image',
  'font',
  'object',
  'xmlhttprequest',
  'ping',
  'media',
  'websocket',
  'other',
] as const

const UNSUPPORTED_OPTS = [
  'domain=',
  'redirect=',
  'redirect-rule=',
  'csp=',
  'badfilter',
  'popup',
  'popunder',
  'document',
  'elemhide',
  'generichide',
  'genericblock',
  'important',
  'removeparam',
  'rewrite=',
  'header=',
  'method=',
  'to=',
]

const RESOURCE_OPT_MAP: Record<string, (typeof SUBRESOURCE_TYPES)[number]> = {
  subdocument: 'sub_frame',
  stylesheet: 'stylesheet',
  script: 'script',
  image: 'image',
  font: 'font',
  object: 'object',
  xmlhttprequest: 'xmlhttprequest',
  xhr: 'xmlhttprequest',
  ping: 'ping',
  media: 'media',
  websocket: 'websocket',
  other: 'other',
}

interface DnrRule {
  id: number
  priority: number
  action: { type: 'block' }
  condition: {
    urlFilter: string
    domainType?: 'thirdParty' | 'firstParty'
    resourceTypes: readonly string[]
  }
}

function parseFilterLine(rawLine: string): Omit<DnrRule, 'id'> | null {
  const line = rawLine.trim()
  if (!line || line.startsWith('!') || line.startsWith('[')) return null
  if (
    line.startsWith('@@') ||
    line.includes('##') ||
    line.includes('#@#') ||
    line.includes('#?#') ||
    line.includes('#$#')
  ) {
    return null
  }
  // Skip regex rules (/.../) and non-ASCII filters (Chrome DNR requires ASCII urlFilter).
  if (line.startsWith('/') && line.endsWith('/')) return null
  if (/[^\x20-\x7e]/.test(line)) return null

  const dollarIdx = line.indexOf('$')
  const urlFilter = (dollarIdx >= 0 ? line.slice(0, dollarIdx) : line).trim()
  const rawOpts = dollarIdx >= 0 ? line.slice(dollarIdx + 1).toLowerCase() : ''

  if (!urlFilter || urlFilter.length > 180) return null
  if (!urlFilter.startsWith('||') && !urlFilter.startsWith('/')) return null
  if (urlFilter.includes('||*') || urlFilter.includes('$$')) return null
  if (UNSUPPORTED_OPTS.some((opt) => rawOpts.includes(opt))) return null

  let thirdParty = false
  let firstParty = false
  const includedTypes: string[] = []
  let hasNegatedType = false

  if (rawOpts) {
    for (const part of rawOpts.split(',')) {
      const opt = part.trim()
      if (!opt) continue
      if (opt === 'third-party' || opt === '3p') {
        thirdParty = true
      } else if (
        opt === '~third-party' ||
        opt === '1p' ||
        opt === 'first-party'
      ) {
        firstParty = true
      } else if (opt.startsWith('~')) {
        hasNegatedType = true
      } else if (opt in RESOURCE_OPT_MAP) {
        includedTypes.push(RESOURCE_OPT_MAP[opt])
      } else {
        // Unknown modifier — skip to stay strictly MV3-valid.
        return null
      }
    }
  }
  if (hasNegatedType) return null

  const resourceTypes =
    includedTypes.length > 0 ? [...new Set(includedTypes)] : SUBRESOURCE_TYPES
  const domainType =
    thirdParty && !firstParty
      ? 'thirdParty'
      : firstParty && !thirdParty
        ? 'firstParty'
        : undefined

  return {
    priority: 1,
    action: { type: 'block' },
    condition: {
      urlFilter,
      ...(domainType ? { domainType } : {}),
      resourceTypes,
    },
  }
}

export function buildDnrRulesFromFilterText(
  text: string,
  maxRules = MAX_RULES,
): DnrRule[] {
  const seen = new Set<string>()
  const domainRules: Omit<DnrRule, 'id'>[] = []
  const pathRules: Omit<DnrRule, 'id'>[] = []

  for (const rawLine of text.split(/\r?\n/)) {
    const parsed = parseFilterLine(rawLine)
    if (!parsed) continue
    const key = `${parsed.condition.urlFilter}|${parsed.condition.domainType ?? 'all'}|${parsed.condition.resourceTypes.join(',')}`
    if (seen.has(key)) continue
    seen.add(key)

    if (/^\|\|[a-z0-9.-]+\^$/i.test(parsed.condition.urlFilter)) {
      domainRules.push(parsed)
    } else {
      pathRules.push(parsed)
    }
  }

  // Reserve slots for path rules so both broad domain blockers and ad/tracker
  // URL-path patterns ship within Chrome's 30,000 guaranteed static rule cap.
  const pathBudget = Math.min(pathRules.length, Math.floor(maxRules * 0.2))
  const domainBudget = Math.min(domainRules.length, maxRules - pathBudget)
  const combined = [
    ...domainRules.slice(0, domainBudget),
    ...pathRules.slice(0, pathBudget),
  ]
  return combined.map((rule, idx) => ({ id: idx + 1, ...rule }))
}

if (import.meta.main) {
  const easyListPath = join(agentRoot, 'apps/app/public/easylist.txt')
  const easyPrivacyPath = join(agentRoot, 'apps/app/public/easyprivacy.txt')
  const combined = [
    existsSync(easyListPath) ? readFileSync(easyListPath, 'utf8') : '',
    existsSync(easyPrivacyPath) ? readFileSync(easyPrivacyPath, 'utf8') : '',
  ]
    .filter(Boolean)
    .join('\n')

  const rules = buildDnrRulesFromFilterText(combined)
  mkdirSync(pubAdblockDir, { recursive: true })
  const outPath = join(pubAdblockDir, 'dnr-rules.json')
  writeFileSync(outPath, JSON.stringify(rules), 'utf8')
  console.info(
    `[adblock-dnr] Generated ${rules.length} MV3 declarativeNetRequest rules at ${outPath}`,
  )
}
