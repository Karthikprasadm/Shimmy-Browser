import { type FC, useEffect, useState } from 'react'
import { getAgentServerUrl } from '@/lib/browseros/helpers'
import { getSessionTokenHeaders } from '@/lib/rpc/session-token'
import { cn } from '@/lib/utils'

type ObscuraState = 'checking' | 'connected' | 'offline'

/** Compact side-panel indicator showing whether headless Obscura is active for AI searches. */
export const ObscuraStatusPill: FC = () => {
  const [state, setState] = useState<ObscuraState>('checking')

  useEffect(() => {
    let cancelled = false

    const check = async () => {
      try {
        const serverUrl = await getAgentServerUrl()
        const res = await fetch(`${serverUrl}/obscura/status`, {
          headers: getSessionTokenHeaders(),
        })
        if (!res.ok) {
          if (!cancelled) setState('offline')
          return
        }
        const data = (await res.json()) as { reachable?: boolean }
        if (!cancelled) setState(data.reachable ? 'connected' : 'offline')
      } catch {
        if (!cancelled) setState('offline')
      }
    }

    void check()
    const timer = setInterval(() => void check(), 15_000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  if (state === 'checking') return null

  const connected = state === 'connected'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium text-[10px]',
        connected
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'border-border/50 bg-muted/60 text-muted-foreground',
      )}
      title={
        connected
          ? 'AI searches run silently in Obscura headless browser; say "show me" to open visible Shimmy tabs.'
          : 'Obscura offline — AI uses visible Shimmy Browser tabs.'
      }
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          connected ? 'bg-emerald-500' : 'bg-muted-foreground/60',
        )}
      />
      {connected ? 'Obscura' : 'Live'}
    </span>
  )
}
