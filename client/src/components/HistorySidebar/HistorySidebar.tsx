import React, { useState, useEffect } from 'react';
import { History, X, Plus, GitBranch, RotateCcw, Clock, ShieldCheck, Tag } from 'lucide-react';
import { SnapshotData, DiffResult } from '../../types';
import { DiffViewerModal } from '../DiffViewer/DiffViewerModal';

interface HistorySidebarProps {
  docId: string;
  isOpen: boolean;
  onClose: () => void;
  onRestoreContent: (snapshotId: string) => Promise<void>;
  currentContent: string;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  docId,
  isOpen,
  onClose,
  onRestoreContent,
  currentContent,
}) => {
  const [snapshots, setSnapshots] = useState<SnapshotData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSnapshot, setSelectedSnapshot] = useState<SnapshotData | null>(null);
  const [diffData, setDiffData] = useState<DiffResult | null>(null);
  const [isDiffLoading, setIsDiffLoading] = useState(false);

  // Manual save state
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Fetch snapshots
  const loadSnapshots = async () => {
    if (!docId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/documents/${docId}/snapshots`);
      if (res.ok) {
        const data = await res.json();
        setSnapshots(data.snapshots || []);
      }
    } catch (err) {
      console.error('Failed to load snapshots:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && docId) {
      loadSnapshots();
    }
  }, [isOpen, docId]);

  // Handle Save Manual Version Snapshot
  const handleSaveVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMessage.trim()) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/documents/${docId}/snapshots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commit_message: commitMessage.trim(),
          content: currentContent,
          label: 'manual',
        }),
      });
      if (res.ok) {
        setCommitMessage('');
        setShowSaveModal(false);
        await loadSnapshots();
      }
    } catch (err) {
      console.error('Failed to create manual snapshot:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Inspect Diff
  const handleInspectDiff = async (snapshot: SnapshotData) => {
    setSelectedSnapshot(snapshot);
    setIsDiffLoading(true);
    try {
      const res = await fetch(`/api/documents/${docId}/snapshots/${snapshot.id}/diff`);
      if (res.ok) {
        const data = await res.json();
        setDiffData(data);
      }
    } catch (err) {
      console.error('Failed to load diff:', err);
    } finally {
      setIsDiffLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-y-0 right-0 z-40 w-96 bg-slate-900/95 border-l border-slate-700/80 shadow-2xl backdrop-blur-md flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/80 bg-slate-800/80">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-100">Version History</h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
              {snapshots.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-700/60 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Bar: Save Version */}
        <div className="p-4 border-b border-slate-800">
          <button
            type="button"
            onClick={() => setShowSaveModal(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Save Current Version
          </button>
        </div>

        {/* Snapshots List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-2" />
              <span className="text-xs">Loading timeline...</span>
            </div>
          ) : snapshots.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              No snapshots recorded yet. Auto-saves and milestones will appear here.
            </div>
          ) : (
            snapshots.map((snap) => {
              const isMilestone = snap.label === 'milestone';
              const isManual = snap.label === 'manual';
              const isBackup = snap.label === 'restore_backup';

              return (
                <div
                  key={snap.id}
                  className="p-3.5 rounded-xl border border-slate-800 bg-slate-850/60 hover:border-slate-700 hover:bg-slate-800/60 transition flex flex-col gap-2 group"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        isMilestone
                          ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                          : isManual
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : isBackup
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-slate-700/60 text-slate-300'
                      }`}
                    >
                      {isBackup && <ShieldCheck className="w-3 h-3 text-amber-400" />}
                      {isMilestone && <Tag className="w-3 h-3 text-indigo-400" />}
                      {snap.label.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {new Date(snap.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <p className="text-xs text-slate-200 font-medium leading-snug">
                    {snap.commit_message || 'Automatic revision snapshot'}
                  </p>

                  <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400 border-t border-slate-800/80">
                    <span className="truncate max-w-[140px]">{snap.author_name}</span>
                    <div className="flex items-center gap-1.5 opacity-90 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => handleInspectDiff(snap)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-indigo-600/30 text-indigo-300 hover:text-white transition text-[11px] font-medium"
                      >
                        Inspect Diff
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Restore this snapshot?')) {
                            onRestoreContent(snap.id);
                          }
                        }}
                        className="p-1 rounded bg-slate-800 hover:bg-emerald-600/30 text-slate-400 hover:text-emerald-300 transition"
                        title="Restore Snapshot"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Save Version Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveVersion}
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Save Version Snapshot</h3>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Create a permanent named milestone snapshot with an audit commit message.
            </p>
            <div className="mb-4">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Commit Message
              </label>
              <input
                type="text"
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                placeholder="e.g. Added payment sequence diagram & Kafka specs"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                autoFocus
                required
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:bg-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || !commitMessage.trim()}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Milestone'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Diff Inspector Modal */}
      {selectedSnapshot && (
        <DiffViewerModal
          snapshot={selectedSnapshot}
          diffData={diffData}
          isLoading={isDiffLoading}
          onClose={() => {
            setSelectedSnapshot(null);
            setDiffData(null);
          }}
          onRestore={async (snapId) => {
            await onRestoreContent(snapId);
            await loadSnapshots();
          }}
        />
      )}
    </>
  );
};
