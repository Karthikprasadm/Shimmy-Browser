import type { AgentRoutes, ConversationRoutes } from '@browseros/server'
import { hc } from 'hono/client'
import { getAgentServerUrl } from '../browseros/helpers'
import { getSessionTokenHeaders } from './session-token'

// Per-domain typed clients. The server exports one contract per protected route
// group (see rpc.ts); each client is pointed at that group's mount path so the
// paths address directly (client.conversations.index.$get()).
export interface RpcClient {
  conversations: ReturnType<typeof hc<ConversationRoutes>>
  agents: ReturnType<typeof hc<AgentRoutes>>
}

let clientPromise: Promise<RpcClient> | null = null

export const getClient = (): Promise<RpcClient> => {
  if (!clientPromise) {
    const headers = getSessionTokenHeaders()
    clientPromise = getAgentServerUrl().then((serverUrl) => ({
      conversations: hc<ConversationRoutes>(`${serverUrl}/conversations`, {
        headers,
      }),
      agents: hc<AgentRoutes>(`${serverUrl}/agents`, { headers }),
    }))
  }
  return clientPromise
}
