#!/usr/bin/env bun

import { appendFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    'cdp-port': { type: 'string', default: '9005' },
    'server-url': { type: 'string', default: 'http://127.0.0.1:9105' },
    'start-url': { type: 'string', required: true },
    goal: { type: 'string', required: true },
    model: { type: 'string', default: 'claude-3-5-sonnet-20241022' },
    provider: { type: 'string', default: 'anthropic' },
    'api-key': { type: 'string', default: '' },
    'max-steps': { type: 'string', default: '15' },
    'timeout-sec': { type: 'string', default: '180' },
    'cdp-log': { type: 'string', required: true },
    transcript: { type: 'string', required: true },
    'run-id': { type: 'string', required: true },
  },
})

function requireArg(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required argument --${name}`)
  }
  return value
}

const cdpPort = Number(values['cdp-port'])
const serverUrl = values['server-url']
const startUrl = requireArg('start-url', values['start-url'])
const goal = requireArg('goal', values.goal)
const maxSteps = Number(values['max-steps'])
const timeoutMs = Number(values['timeout-sec']) * 1000
const cdpLogPath = requireArg('cdp-log', values['cdp-log'])
const transcriptPath = requireArg('transcript', values.transcript)
const runId = requireArg('run-id', values['run-id'])

function extractTokenUsage(line: string): { prompt: number; completion: number } {
  const payload = line.startsWith('data:') ? line.slice(5).trim() : line
  if (!payload.startsWith('{')) return { prompt: 0, completion: 0 }
  try {
    const parsed = JSON.parse(payload) as Record<string, unknown>
    const usage =
      parsed.usage && typeof parsed.usage === 'object'
        ? (parsed.usage as Record<string, unknown>)
        : parsed
    const prompt =
      typeof usage.promptTokens === 'number' ? usage.promptTokens : 0
    const completion =
      typeof usage.completionTokens === 'number' ? usage.completionTokens : 0
    return { prompt, completion }
  } catch {
    return { prompt: 0, completion: 0 }
  }
}

function logCdpEvent(entry: Record<string, unknown>): void {
  appendFileSync(
    cdpLogPath,
    `${JSON.stringify({ ts: new Date().toISOString(), run_id: runId, ...entry })}\n`,
  )
}

async function attachCdpLogger(
  port: number,
  targetUrl: string,
): Promise<WebSocket | null> {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/list`)
    const targets = (await res.json()) as Array<{
      type?: string
      webSocketDebuggerUrl?: string
    }>
    const page = targets.find((t) => t.type === 'page')
    if (!page?.webSocketDebuggerUrl) return null

    const ws = new WebSocket(page.webSocketDebuggerUrl)
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('CDP WS open timeout')), 5000)
      ws.onopen = () => {
        clearTimeout(t)
        ws.send(JSON.stringify({ id: 1, method: 'Page.enable' }))
        ws.send(JSON.stringify({ id: 2, method: 'Network.enable' }))
        ws.send(
          JSON.stringify({
            id: 3,
            method: 'Page.navigate',
            params: { url: targetUrl },
          }),
        )
        resolve()
      }
      ws.onerror = (err) => {
        clearTimeout(t)
        reject(err)
      }
    })
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as unknown
        logCdpEvent({ direction: 'cdp_event', payload: msg })
      } catch {}
    }
    return ws
  } catch (err) {
    logCdpEvent({ direction: 'cdp_error', error: String(err) })
    return null
  }
}

async function main(): Promise<void> {
  const startTime = Date.now()
  writeFileSync(cdpLogPath, '')
  const ws = await attachCdpLogger(cdpPort, startUrl)
  await Bun.sleep(1500)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let status = 'ok'
  let errorDetail: string | null = null
  const events: string[] = []
  let promptTokens = 0
  let completionTokens = 0
  let steps = 0

  try {
    const response = await fetch(`${serverUrl}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        conversationId: crypto.randomUUID(),
        message: goal,
        provider: values.provider,
        model: values.model,
        ...(values['api-key'] ? { apiKey: values['api-key'] } : {}),
        mode: 'agent',
        origin: 'sidepanel',
        historyMode: 'cloud',
        target: { type: 'browseros' },
      }),
    })
    if (!response.ok) {
      status = 'infra_error'
      errorDetail = `HTTP ${response.status}: ${await response.text()}`
    } else if (response.body) {
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (!controller.signal.aborted) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed) continue
          events.push(trimmed)
          if (
            trimmed.includes('"type":"step-finish"') ||
            trimmed.includes('"tool-call"')
          ) {
            steps += 1
          }
          const usage = extractTokenUsage(trimmed)
          promptTokens += usage.prompt
          completionTokens += usage.completion
          if (maxSteps > 0 && steps >= maxSteps) {
            status = 'max_steps'
            errorDetail = `Reached max steps limit (${maxSteps})`
            controller.abort()
            break
          }
        }
      }
    }
  } catch (err) {
    if (status !== 'max_steps') {
      status =
        err instanceof Error && err.name === 'AbortError'
          ? 'timeout'
          : 'infra_error'
      errorDetail = err instanceof Error ? err.message : String(err)
    }
  } finally {
    clearTimeout(timer)
    try {
      ws?.close()
    } catch {}
  }

  const summary = {
    run_id: runId,
    status,
    error_detail: errorDetail,
    duration_sec: Number(((Date.now() - startTime) / 1000).toFixed(3)),
    steps,
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    total_tokens: promptTokens + completionTokens,
    transcript_lines: events,
  }
  writeFileSync(transcriptPath, JSON.stringify(summary, null, 2))
  console.log(
    JSON.stringify({
      status,
      duration_sec: summary.duration_sec,
      steps,
      total_tokens: summary.total_tokens,
    }),
  )
  process.exit(status === 'ok' ? 0 : 1)
}

main()
