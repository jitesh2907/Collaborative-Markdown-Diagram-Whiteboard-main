import { useState, useEffect, useRef } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { UserPresence } from '../types';

interface UseCollaborationOptions {
  docId: string;
  userName?: string;
  userColor?: string;
}

const DEFAULT_COLORS = [
  '#6366f1', // Indigo
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ec4899', // Pink
  '#8b5cf6', // Purple
  '#14b8a6', // Teal
  '#f97316', // Orange
];

export function useCollaboration({ docId, userName, userColor }: UseCollaborationOptions) {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [connectedUsers, setConnectedUsers] = useState<UserPresence[]>([]);
  const [content, setContent] = useState<string>('');
  const [isIndexedDbSynced, setIsIndexedDbSynced] = useState<boolean>(false);
  const [isWsSynced, setIsWsSynced] = useState<boolean>(false);
  
  const ydocRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);
  const persistenceRef = useRef<IndexeddbPersistence | null>(null);
  const ytextRef = useRef<Y.Text | null>(null);

  // Generate deterministic or random user details if not provided
  const currentUserColor = useRef(userColor || DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)]);
  const currentUserName = useRef(userName || `Architect-${Math.floor(100 + Math.random() * 900)}`);

  useEffect(() => {
    if (!docId) return;

    console.log(`[SyncEngine] Initializing CRDT room for doc: ${docId}`);
    const ydoc = new Y.Doc();
    const ytext = ydoc.getText('codemirror');

    ydocRef.current = ydoc;
    ytextRef.current = ytext;

    setIsIndexedDbSynced(false);
    setIsWsSynced(false);
    setStatus('connecting');

    // 1. Connection Resilience: Buffer local edits in IndexedDB for offline capability
    const indexeddb = new IndexeddbPersistence(docId, ydoc);
    persistenceRef.current = indexeddb;

    indexeddb.on('synced', () => {
      console.log(`[SyncEngine] IndexedDB local cache loaded for ${docId}`);
      setIsIndexedDbSynced(true);
      setContent(ytext.toString());
    });

    // 2. WebSocket Relay Connection (supports optional external VITE_WS_URL)
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = import.meta.env.VITE_WS_URL || `${protocol}//${window.location.host}/ws/doc`;

    const provider = new WebsocketProvider(wsUrl, docId, ydoc, {
      connect: true,
      params: { room: docId },
    });
    providerRef.current = provider;

    provider.on('sync', (synced: boolean) => {
      if (synced) {
        setIsWsSynced(true);
      }
    });

    // Connection lifecycle
    provider.on('status', (event: { status: 'connected' | 'connecting' | 'disconnected' }) => {
      console.log(`[SyncEngine] WebSocket status: ${event.status}`);
      setStatus(event.status);
    });

    // 3. Ephemeral Awareness states: active user list, cursor color, live position
    provider.awareness.setLocalStateField('user', {
      name: currentUserName.current,
      color: currentUserColor.current,
    });

    const updateUsersList = () => {
      const states = provider.awareness.getStates();
      const users: UserPresence[] = [];
      states.forEach((state, clientId) => {
        if (state.user) {
          users.push({
            name: state.user.name || 'Anonymous',
            color: state.user.color || '#6366f1',
            cursor: state.cursor,
            selection: state.selection,
            clientId,
          });
        }
      });
      setConnectedUsers(users);
    };

    provider.awareness.on('change', updateUsersList);
    updateUsersList();

    // 4. Observe Y.Text changes to trigger live Markdown & Mermaid updates
    const handleYTextChange = () => {
      setContent(ytext.toString());
    };

    ytext.observe(handleYTextChange);
    setContent(ytext.toString());

    return () => {
      console.log(`[SyncEngine] Cleaning up CRDT room ${docId}`);
      ytext.unobserve(handleYTextChange);
      provider.awareness.off('change', updateUsersList);
      provider.disconnect();
      provider.destroy();
      indexeddb.destroy();
      ydoc.destroy();
      ydocRef.current = null;
      providerRef.current = null;
      persistenceRef.current = null;
      ytextRef.current = null;
    };
  }, [docId]);

  return {
    ydoc: ydocRef.current,
    ytext: ytextRef.current,
    provider: providerRef.current,
    awareness: providerRef.current?.awareness || null,
    status,
    isIndexedDbSynced,
    isWsSynced,
    connectedUsers,
    content,
    currentUser: {
      name: currentUserName.current,
      color: currentUserColor.current,
    },
  };
}
