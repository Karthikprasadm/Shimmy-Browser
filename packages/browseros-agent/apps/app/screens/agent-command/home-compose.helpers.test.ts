import { describe, expect, it } from 'bun:test'
import { resolveDirectNavigationUrl } from './home-compose.helpers'

describe('resolveDirectNavigationUrl', () => {
  it('resolves bare site shortcuts immediately', () => {
    expect(resolveDirectNavigationUrl('youtube')).toBe(
      'https://www.youtube.com',
    )
    expect(resolveDirectNavigationUrl('  GitHub  ')).toBe('https://github.com')
  })

  it('resolves explicit domains, URLs, and localhost', () => {
    expect(resolveDirectNavigationUrl('example.com')).toBe(
      'https://example.com/',
    )
    expect(resolveDirectNavigationUrl('https://news.ycombinator.com/')).toBe(
      'https://news.ycombinator.com/',
    )
    expect(resolveDirectNavigationUrl('localhost:3000/app')).toBe(
      'http://localhost:3000/app',
    )
  })

  it('returns null for agent prompts with spaces or unknown plain words', () => {
    expect(resolveDirectNavigationUrl('open youtube and play music')).toBeNull()
    expect(resolveDirectNavigationUrl('summarize this page')).toBeNull()
    expect(resolveDirectNavigationUrl('hello')).toBeNull()
    expect(resolveDirectNavigationUrl('')).toBeNull()
  })
})
