export type HomeLlmRoutingMode = 'wait' | 'inline-chat' | 'sidepanel'

export function resolveHomeLlmRoutingMode({
  capabilitiesLoading,
  supportsInlineChat,
}: {
  capabilitiesLoading: boolean
  supportsInlineChat: boolean
}): HomeLlmRoutingMode {
  if (capabilitiesLoading) return 'wait'
  return supportsInlineChat ? 'inline-chat' : 'sidepanel'
}

const SITE_SHORTCUTS: Record<string, string> = {
  youtube: 'https://www.youtube.com',
  yt: 'https://www.youtube.com',
  google: 'https://www.google.com',
  gmail: 'https://mail.google.com',
  github: 'https://github.com',
  reddit: 'https://www.reddit.com',
  twitter: 'https://x.com',
  x: 'https://x.com',
  instagram: 'https://www.instagram.com',
  linkedin: 'https://www.linkedin.com',
  netflix: 'https://www.netflix.com',
  spotify: 'https://open.spotify.com',
  amazon: 'https://www.amazon.com',
  wikipedia: 'https://www.wikipedia.org',
  chatgpt: 'https://chatgpt.com',
  claude: 'https://claude.ai',
}

const DOMAIN_LIKE_RE =
  /^(localhost(:\d{1,5})?|(\d{1,3}\.){3}\d{1,3}(:\d{1,5})?|([a-z0-9-]+\.)+[a-z]{2,})(\/\S*)?$/i

/**
 * Returns an immediate navigation URL for explicit URLs, domains, or bare
 * site shortcuts (e.g. `youtube`, `github.com`), bypassing the LLM round-trip.
 * Returns `null` for natural-language prompts that belong to the agent.
 */
export function resolveDirectNavigationUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim()
  if (!trimmed || /\s/.test(trimmed)) return null

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).toString()
    } catch {
      return null
    }
  }

  const shortcut = SITE_SHORTCUTS[trimmed.toLowerCase()]
  if (shortcut) return shortcut

  if (DOMAIN_LIKE_RE.test(trimmed)) {
    const scheme = /^(localhost|(\d{1,3}\.){3}\d{1,3})\b/i.test(trimmed)
      ? 'http://'
      : 'https://'
    try {
      return new URL(`${scheme}${trimmed}`).toString()
    } catch {
      return null
    }
  }

  return null
}
