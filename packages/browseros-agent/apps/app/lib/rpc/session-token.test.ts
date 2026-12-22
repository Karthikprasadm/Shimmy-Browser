import { describe, expect, it } from 'bun:test'
import { shouldAttachSessionToken } from './session-token'

describe('shouldAttachSessionToken', () => {
  it('matches only the configured loopback server port', () => {
    expect(
      shouldAttachSessionToken('http://127.0.0.1:9105/providers', '9105'),
    ).toBe(true)
    expect(
      shouldAttachSessionToken('http://localhost:9105/credits', '9105'),
    ).toBe(true)
    expect(shouldAttachSessionToken('http://[::1]:9105/chat', '9105')).toBe(
      true,
    )
  })

  it('never leaks the token to other ports or external hosts', () => {
    expect(shouldAttachSessionToken('http://127.0.0.1:3000/api', '9105')).toBe(
      false,
    )
    expect(
      shouldAttachSessionToken('https://api.openai.com/v1/chat', '9105'),
    ).toBe(false)
    expect(
      shouldAttachSessionToken(
        'https://easylist.to/easylist/easylist.txt',
        '9105',
      ),
    ).toBe(false)
    expect(
      shouldAttachSessionToken('http://127.0.0.1:9105/providers', ''),
    ).toBe(false)
  })
})
