import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Play,
  Plus,
  X,
} from 'lucide-react'
import { type FC, useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { getAgentServerUrl } from '@/lib/browseros/helpers'
import { BrowserOSIcon, ProviderIcon } from '@/lib/llm-providers/providerIcons'
import type { LlmProviderConfig } from '@/lib/llm-providers/types'
import { getSessionTokenHeaders } from '@/lib/rpc/session-token'
import { cn } from '@/lib/utils'

interface FailoverEvent {
  fromProviderId: string
  toProviderId: string
  reason: string
  at: number
}

interface FallbackChainResponse {
  providerIds: string[]
  lastFailover: FailoverEvent | null
}

export interface FallbackChainPlaygroundProps {
  providers: LlmProviderConfig[]
}

const displayModelId = (modelId: string) =>
  modelId === 'browseros-auto' ? 'shimmy-browser auto' : modelId

/** Smooth horizontal bezier wire connecting two nodes, n8n-style. */
const StringConnector: FC<{ active?: boolean }> = ({ active }) => (
  <svg
    aria-hidden="true"
    className="h-10 w-10 shrink-0 text-border"
    viewBox="0 0 40 40"
    fill="none"
  >
    <path
      d="M 2 20 C 16 20, 24 20, 38 20"
      className={cn(
        'transition-colors',
        active ? 'stroke-emerald-500' : 'stroke-[var(--accent-orange)]/70',
      )}
      strokeWidth={2.25}
      strokeDasharray={active ? undefined : '4 3'}
    />
    <circle
      cx="3"
      cy="20"
      r="3"
      className={active ? 'fill-emerald-500' : 'fill-[var(--accent-orange)]'}
    />
    <polygon
      points="33,15 39,20 33,25"
      className={active ? 'fill-emerald-500' : 'fill-[var(--accent-orange)]'}
    />
  </svg>
)

export const FallbackChainPlayground: FC<FallbackChainPlaygroundProps> = ({
  providers,
}) => {
  const [chainIds, setChainIds] = useState<string[]>([])
  const [lastFailover, setLastFailover] = useState<FailoverEvent | null>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [addOpen, setAddOpen] = useState(false)

  const providerById = new Map(providers.map((p) => [p.id, p]))

  const loadChain = useCallback(async () => {
    try {
      const serverUrl = await getAgentServerUrl()
      const res = await fetch(`${serverUrl}/providers/fallback-chain`, {
        headers: getSessionTokenHeaders(),
      })
      if (!res.ok) return
      const data = (await res.json()) as FallbackChainResponse
      setChainIds(data.providerIds ?? [])
      setLastFailover(data.lastFailover ?? null)
    } catch {
      // Server temporarily unreachable — keep local state.
    }
  }, [])

  useEffect(() => {
    void loadChain()
    const onFocus = () => void loadChain()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [loadChain])

  const saveChain = async (nextIds: string[]) => {
    const previous = chainIds
    setChainIds(nextIds)
    setSaving(true)
    try {
      const serverUrl = await getAgentServerUrl()
      const res = await fetch(`${serverUrl}/providers/fallback-chain`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getSessionTokenHeaders(),
        },
        body: JSON.stringify({ providerIds: nextIds }),
      })
      if (!res.ok) {
        const detail = await res.text().catch(() => '')
        throw new Error(
          detail ? `HTTP ${res.status}: ${detail}` : `HTTP ${res.status}`,
        )
      }
      const data = (await res.json()) as FallbackChainResponse
      setChainIds(data.providerIds)
      setLastFailover(data.lastFailover)
    } catch (err) {
      setChainIds(previous)
      toast.error('Failed to save fallback chain', {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  const moveNode = (from: number, to: number) => {
    if (to < 0 || to >= chainIds.length || from === to) return
    const next = [...chainIds]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    void saveChain(next)
  }

  const removeNode = (id: string) => {
    void saveChain(chainIds.filter((entry) => entry !== id))
  }

  const addNode = (id: string) => {
    if (chainIds.includes(id)) return
    setAddOpen(false)
    void saveChain([...chainIds, id])
  }

  const activeChain = chainIds
    .map((id) => providerById.get(id))
    .filter((p): p is LlmProviderConfig => Boolean(p))
  const availableToAdd = providers.filter((p) => !chainIds.includes(p.id))

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-base">Fallback Chain Playground</h3>
          <p className="text-muted-foreground text-xs">
            If one key hits a rate limit, auth, or quota error, Shimmy
            automatically follows the string to the next provider.
          </p>
        </div>
        <div className="relative">
          <Button
            size="sm"
            variant="outline"
            disabled={availableToAdd.length === 0 || saving}
            onClick={() => setAddOpen((open) => !open)}
          >
            <Plus className="size-3.5" />
            Add Node
          </Button>
          {addOpen && availableToAdd.length > 0 ? (
            <div className="absolute right-0 z-20 mt-1.5 w-60 rounded-lg border border-border bg-popover p-1 shadow-md">
              {availableToAdd.map((provider) => (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => addNode(provider.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors hover:bg-accent"
                >
                  {provider.type === 'browseros' ? (
                    <BrowserOSIcon size={16} />
                  ) : (
                    <ProviderIcon type={provider.type} size={16} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{provider.name}</div>
                    <div className="truncate text-[10px] text-muted-foreground">
                      {displayModelId(provider.modelId)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {lastFailover ? (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-amber-800 text-xs dark:text-amber-300">
          Last failover:{' '}
          <span className="font-medium">
            {providerById.get(lastFailover.fromProviderId)?.name ??
              lastFailover.fromProviderId}
          </span>{' '}
          to{' '}
          <span className="font-medium">
            {providerById.get(lastFailover.toProviderId)?.name ??
              lastFailover.toProviderId}
          </span>{' '}
          ({lastFailover.reason})
        </div>
      ) : null}

      <div
        className="overflow-x-auto rounded-xl border border-border bg-card p-5"
        style={{
          backgroundImage:
            'radial-gradient(color-mix(in srgb, var(--border) 85%, transparent) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <ol className="flex min-w-max list-none items-center p-0">
          {/* Trigger node */}
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-background px-3.5 py-3 shadow-xs">
            <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Play className="size-3.5 fill-current" />
            </div>
            <div>
              <div className="font-semibold text-xs">Chat Request</div>
              <div className="text-[10px] text-muted-foreground">Start</div>
            </div>
          </div>

          {activeChain.length === 0 ? (
            <>
              <StringConnector />
              <div className="rounded-xl border border-border border-dashed bg-background/80 px-4 py-3 text-muted-foreground text-xs">
                Click <strong>Add Node</strong> to wire up your fallback order.
              </div>
            </>
          ) : (
            activeChain.map((provider, index) => {
              const isPrimary = index === 0
              const isDragging = dragIndex === index
              const isDropTarget = dropIndex === index && dragIndex !== index
              return (
                <div key={provider.id} className="flex items-center">
                  <StringConnector active={isPrimary} />
                  <li
                    aria-label={`${isPrimary ? 'Primary' : `Fallback ${index}`}: ${provider.name}`}
                    draggable
                    onDragStart={() => setDragIndex(index)}
                    onDragEnd={() => {
                      setDragIndex(null)
                      setDropIndex(null)
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      if (dropIndex !== index) setDropIndex(index)
                    }}
                    onDrop={() => {
                      if (dragIndex !== null) moveNode(dragIndex, index)
                      setDragIndex(null)
                      setDropIndex(null)
                    }}
                    className={cn(
                      'group relative flex w-48 flex-col gap-2 rounded-xl border bg-background p-3 shadow-xs transition-all',
                      isPrimary
                        ? 'border-emerald-500/50 ring-1 ring-emerald-500/20'
                        : 'border-border',
                      isDragging && 'opacity-50',
                      isDropTarget &&
                        'border-[var(--accent-orange)] ring-2 ring-[var(--accent-orange)]/30',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-[10px]',
                          isPrimary
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        <GripVertical className="size-3 cursor-grab" />
                        {isPrimary ? 'Primary' : `Fallback ${index}`}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${provider.name} from fallback chain`}
                        onClick={() => removeNode(provider.id)}
                        className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {provider.type === 'browseros' ? (
                        <BrowserOSIcon size={18} />
                      ) : (
                        <ProviderIcon type={provider.type} size={18} />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold text-xs">
                          {provider.name}
                        </div>
                        <div className="truncate text-[10px] text-muted-foreground">
                          {displayModelId(provider.modelId)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-border/60 border-t pt-1.5">
                      <span className="text-[10px] text-muted-foreground">
                        On error → next
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          aria-label={`Move ${provider.name} earlier`}
                          onClick={() => moveNode(index, index - 1)}
                          className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowLeft className="size-3" />
                        </button>
                        <button
                          type="button"
                          disabled={index === activeChain.length - 1}
                          aria-label={`Move ${provider.name} later`}
                          onClick={() => moveNode(index, index + 1)}
                          className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowRight className="size-3" />
                        </button>
                      </div>
                    </div>
                  </li>
                </div>
              )
            })
          )}
        </ol>
      </div>
    </section>
  )
}
