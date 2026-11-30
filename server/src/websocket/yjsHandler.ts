import * as Y from 'yjs';
import { db } from '../db/index.js';
import { createRequire } from 'module';

const customRequire = createRequire(import.meta.url);
let cachedUtils: any = null;

export function getYjsUtils() {
  if (!cachedUtils) {
    cachedUtils = customRequire('y-websocket/bin/utils');
  }
  return cachedUtils;
}

interface RoomState {
  docId: string;
  ydoc: any;
  saveTimer: NodeJS.Timeout | null;
  milestoneTimer: NodeJS.Timeout | null;
  hasActiveEditsSinceMilestone: boolean;
  lastMilestoneTime: number;
}

const activeRooms = new Map<string, RoomState>();

export function setupYjsPersistence() {
  const utils = getYjsUtils();
  utils.setPersistence({
    bindState: async (docName: string, ydoc: any) => {
      console.log(`[Yjs] Binding state for room: ${docName}`);
      const docId = docName;
      
      // Load current document from DB
      const document = await db.getDocumentById(docId);
      const ytext = ydoc.getText('codemirror');
      
      if (document && ytext.length === 0) {
        ytext.insert(0, document.content);
      }

      // Initialize room tracking state
      const roomState: RoomState = {
        docId,
        ydoc,
        saveTimer: null,
        milestoneTimer: null,
        hasActiveEditsSinceMilestone: false,
        lastMilestoneTime: Date.now(),
      };
      activeRooms.set(docId, roomState);

      // Listen for updates on the Y.Doc
      ydoc.on('update', async (update: Uint8Array, origin: any) => {
        // Record binary CRDT delta update
        try {
          await db.saveUpdate(docId, update);
        } catch (e) {
          console.error(`[Yjs] Error saving update delta for ${docId}:`, e);
        }

        roomState.hasActiveEditsSinceMilestone = true;

        // 1. Debounced Auto-Save: Persist working state to database 3.5 seconds after editing pauses
        if (roomState.saveTimer) {
          clearTimeout(roomState.saveTimer);
        }
        roomState.saveTimer = setTimeout(async () => {
          try {
            const currentContent = ytext.toString();
            await db.updateDocument(docId, { content: currentContent });
            console.log(`[Yjs] Debounced auto-save executed for ${docId} (${currentContent.length} bytes)`);
          } catch (e) {
            console.error(`[Yjs] Debounced auto-save failed for ${docId}:`, e);
          }
        }, 3500);

        // 2. Milestone Snapshot: 15 minutes of active editing
        const now = Date.now();
        const fifteenMinutes = 15 * 60 * 1000;
        if (now - roomState.lastMilestoneTime >= fifteenMinutes && roomState.hasActiveEditsSinceMilestone) {
          roomState.lastMilestoneTime = now;
          roomState.hasActiveEditsSinceMilestone = false;
          try {
            const currentContent = ytext.toString();
            const snapId = 'snap_ms_' + Date.now();
            await db.createSnapshot({
              id: snapId,
              document_id: docId,
              content: currentContent,
              author_name: 'Automated Engine',
              label: 'milestone',
              commit_message: `15-minute periodic milestone checkpoint`,
            });
            console.log(`[Yjs] Milestone snapshot captured for ${docId}`);
          } catch (e) {
            console.error(`[Yjs] Milestone snapshot creation failed for ${docId}:`, e);
          }
        }
      });
    },

    writeState: async (docName: string, ydoc: any) => {
      console.log(`[Yjs] Writing final state for room: ${docName}`);
      try {
        const ytext = ydoc.getText('codemirror');
        const content = ytext.toString();
        await db.updateDocument(docName, { content });
      } catch (e) {
        console.error(`[Yjs] Failed writeState for ${docName}:`, e);
      }
    },
  });
}

/**
 * Pushes new content to the active Y.Doc room so that all connected
 * WebSocket clients receive the update non-destructively through CRDT sync.
 */
export async function pushContentToRoom(docId: string, newContent: string) {
  const room = activeRooms.get(docId);
  if (room && room.ydoc) {
    const ytext = room.ydoc.getText('codemirror');
    room.ydoc.transact(() => {
      ytext.delete(0, ytext.length);
      ytext.insert(0, newContent);
    }, 'restore-snapshot');
    console.log(`[Yjs] Restored content pushed to active memory room ${docId}`);
  }
}

export function getActiveRoomDoc(docId: string) {
  return activeRooms.get(docId)?.ydoc || null;
}
