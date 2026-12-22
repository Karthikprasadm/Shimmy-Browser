import { RefreshCw, Shield, ShieldOff } from 'lucide-react'
import { type FC, useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { ShieldsState } from '@/lib/adblock/shimmy-adblock'
import { cn } from '@/lib/utils'

export interface ShieldsControlProps {
  expanded?: boolean
}

function activeHostname(url: string | undefined): string {
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return ''
  }
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
}

function sendShieldsMessage<T>(
  payload: Record<string, unknown>,
  onResponse: (response: T | undefined) => void,
) {
  chrome.runtime?.sendMessage?.(
    { ...payload, timestamp: Date.now() },
    (res) => {
      if (chrome.runtime.lastError) {
        onResponse(undefined)
        return
      }
      onResponse(res as T | undefined)
    },
  )
}

export const ShieldsControl: FC<ShieldsControlProps> = ({
  expanded = true,
}) => {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<ShieldsState | null>(null)
  const [host, setHost] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  const loadState = useCallback(() => {
    try {
      sendShieldsMessage<ShieldsState>({ type: 'shields:getState' }, (res) => {
        if (res) setState(res)
      })
      chrome.tabs?.query?.({ active: true, currentWindow: true }, (tabs) => {
        setHost(activeHostname(tabs?.[0]?.url))
      })
    } catch {
      // Outside extension context
    }
  }, [])

  useEffect(() => {
    loadState()
  }, [loadState])

  useEffect(() => {
    if (!open) return
    loadState()
    const timer = window.setInterval(loadState, 1500)
    return () => window.clearInterval(timer)
  }, [open, loadState])

  const hostEnabled = host
    ? !(state?.disabledHosts.includes(host) ?? false)
    : true
  const hostCount = host ? (state?.hostBlocked[host] ?? 0) : 0
  const totalCount = state?.totalBlocked ?? 0

  const toggleHost = (enabled: boolean) => {
    if (!host) return
    sendShieldsMessage<ShieldsState>(
      { type: 'shields:setHostEnabled', host, enabled },
      (res) => {
        if (res) setState(res)
      },
    )
  }

  const refreshLists = () => {
    setRefreshing(true)
    sendShieldsMessage<{ state?: ShieldsState }>(
      { type: 'shields:refreshLists' },
      (res) => {
        setRefreshing(false)
        if (res?.state) setState(res.state)
      },
    )
  }

  const triggerButton = (
    <Button
      variant="ghost"
      className="flex h-9 w-full items-center justify-start gap-2 overflow-hidden whitespace-nowrap rounded-md px-3 font-medium text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
    >
      {hostEnabled ? (
        <Shield className="size-4 shrink-0" />
      ) : (
        <ShieldOff className="size-4 shrink-0 text-muted-foreground" />
      )}
      <span
        className={cn(
          'truncate transition-opacity duration-200',
          expanded ? 'opacity-100' : 'opacity-0',
        )}
      >
        Shields
      </span>
      {expanded && totalCount > 0 ? (
        <span className="ml-auto rounded-full bg-sidebar-accent px-2 py-0.5 font-medium text-xs tabular-nums">
          {totalCount}
        </span>
      ) : null}
    </Button>
  )

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {expanded ? (
        <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="right">
            Shields ({totalCount} blocked)
          </TooltipContent>
        </Tooltip>
      )}
      <PopoverContent side="right" align="end" className="w-64 space-y-3 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-sm">Shimmy Shields</p>
            <p className="text-muted-foreground text-xs">
              {totalCount} ads &amp; trackers blocked
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={refreshLists}
            disabled={refreshing}
            title="Update filter lists"
          >
            <RefreshCw
              className={cn('size-3.5', refreshing && 'animate-spin')}
            />
          </Button>
        </div>

        <div className="flex items-center justify-between border-t pt-2.5">
          <div className="min-w-0 pr-2">
            <p className="truncate font-medium text-xs">
              {host || 'No active site'}
            </p>
            <p className="text-muted-foreground text-xs">
              {host
                ? hostEnabled
                  ? `${hostCount} blocked here`
                  : 'Disabled on this site'
                : 'Open a website to toggle'}
            </p>
          </div>
          <Switch
            checked={hostEnabled}
            disabled={!host}
            onCheckedChange={toggleHost}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}
