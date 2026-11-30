'use client';

import { createContext, use, useState, type ReactNode } from 'react';
import { createAgent } from '@/components/ui/agent';

export type AgentBridge = ReturnType<typeof createAgent>;

const AgentBridgeContext = createContext<AgentBridge | null>(null);

/**
 * UI SDK's agent bridge for one mounted editor: it reads the state of the components on the page
 * and calls their actions, for the agent and for the history that undoes changes by who made
 * them. Created in the browser with the editor; null on the server.
 */
export function AgentBridgeProvider({ children }: { children: ReactNode }) {
  // Only in the browser: the server render has no components for it to find.
  const [bridge] = useState<AgentBridge | null>(() =>
    typeof window === 'undefined' ? null : createAgent(),
  );
  return <AgentBridgeContext value={bridge}>{children}</AgentBridgeContext>;
}

export function useAgentBridge(): AgentBridge | null {
  return use(AgentBridgeContext);
}
