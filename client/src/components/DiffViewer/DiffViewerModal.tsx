import React, { useState } from 'react';
import { X, RotateCcw, GitCompare, Check, FileText } from 'lucide-react';
import { SnapshotData, DiffResult } from '../../types';
import confetti from 'canvas-confetti';

interface DiffViewerModalProps {
  snapshot: SnapshotData;
  diffData: DiffResult | null;
  isLoading: boolean;
  onClose: () => void;
  onRestore: (snapshotId: string) => Promise<void>;
}

export const DiffViewerModal: React.FC<DiffViewerModalProps> = ({
  snapshot,
  diffData,
  isLoading,
  onClose,
  onRestore,
}) => {
  const [viewMode, setViewMode] = useState<'unified' | 'split'>('unified');
  const [isRestoring, setIsRestoring] = useState(false);

  const handleRestoreClick = async () => {
    if (!window.confirm(`Are you sure you want to restore snapshot from ${new Date(snapshot.created_at).toLocaleString()}? A safety backup of your current document will be created automatically.`)) {
      return;
    }
    setIsRestoring(true);
    try {
      await onRestore(snapshot.id);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
      });
      onClose();
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="flex flex-col w-full max-w-5xl h-[85vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800/90 border-b border-slate-700/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
              <GitCompare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-white">Visual Version Diff</h3>
                <span className="px-2 py-0.5 text-xs font-mono font-medium rounded-full bg-slate-700 text-slate-300">
                  #{snapshot.id.slice(-6)}
                </span>
                <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                  snapshot.label === 'milestone'
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                    : snapshot.label === 'manual'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : snapshot.label === 'restore_backup'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-slate-700 text-slate-300'
                }`}>
                  {snapshot.label.replace('_', ' ').toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Comparing snapshot ({new Date(snapshot.created_at).toLocaleString()}) against current live document
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* View Mode Switcher */}
            <div className="flex items-center bg-slate-950/60 p-1 rounded-lg border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('unified')}
                className={`px-3 py-1 rounded-md transition ${
                  viewMode === 'unified' ? 'bg-indigo-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Unified Diff
              </button>
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`px-3 py-1 rounded-md transition ${
                  viewMode === 'split' ? 'bg-indigo-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Side-by-Side
              </button>
            </div>

            {/* Restore Snapshot Button */}
            <button
              type="button"
              onClick={handleRestoreClick}
              disabled={isRestoring}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isRestoring ? 'Restoring...' : 'Restore This Snapshot'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-700/60 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Diff Content Body */}
        <div className="flex-1 overflow-auto bg-slate-950 p-6 font-mono text-xs">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3" />
              <span>Computing line-level diff...</span>
            </div>
          ) : !diffData ? (
            <div className="text-center text-slate-400 py-12">No diff information available.</div>
          ) : viewMode === 'unified' ? (
            <div className="space-y-1">
              {diffData.lineChanges.map((change, idx) => {
                const lines = change.value.split('\n');
                if (lines[lines.length - 1] === '') lines.pop();

                return lines.map((line, lineIdx) => {
                  let bg = 'hover:bg-slate-800/40 text-slate-300';
                  let symbol = ' ';
                  let border = 'border-transparent';

                  if (change.added) {
                    bg = 'bg-emerald-950/40 text-emerald-200 border-l-2 border-emerald-500';
                    symbol = '+';
                  } else if (change.removed) {
                    bg = 'bg-rose-950/40 text-rose-300 border-l-2 border-rose-500 line-through opacity-80';
                    symbol = '-';
                  }

                  return (
                    <div
                      key={`diff_line_${idx}_${lineIdx}`}
                      className={`flex items-start px-3 py-0.5 rounded leading-relaxed select-text ${bg} ${border}`}
                    >
                      <span className="w-6 shrink-0 text-slate-500 select-none font-bold">{symbol}</span>
                      <span className="flex-1 whitespace-pre-wrap break-all">{line || ' '}</span>
                    </div>
                  );
                });
              })}
            </div>
          ) : (
            /* Side-by-Side Diff View */
            <div className="grid grid-cols-2 gap-4 h-full">
              <div className="flex flex-col border border-slate-800 rounded-xl overflow-hidden bg-slate-900/40">
                <div className="px-4 py-2 bg-slate-800/80 border-b border-slate-700 text-xs font-sans font-semibold text-slate-300 flex items-center justify-between">
                  <span>Historical Snapshot ({new Date(snapshot.created_at).toLocaleTimeString()})</span>
                  <span className="text-[11px] text-slate-400 font-mono">Original</span>
                </div>
                <pre className="p-4 overflow-auto flex-1 text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                  {diffData.oldContent}
                </pre>
              </div>

              <div className="flex flex-col border border-slate-800 rounded-xl overflow-hidden bg-slate-900/40">
                <div className="px-4 py-2 bg-slate-800/80 border-b border-slate-700 text-xs font-sans font-semibold text-slate-300 flex items-center justify-between">
                  <span>Current Live Document</span>
                  <span className="text-[11px] text-emerald-400 font-mono">Active</span>
                </div>
                <pre className="p-4 overflow-auto flex-1 text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                  {diffData.newContent}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Note */}
        <div className="px-6 py-3 bg-slate-800/80 border-t border-slate-700/80 text-xs text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>Non-destructive restoration automatically creates a safety snapshot before modifying content.</span>
          </div>
          <span className="font-mono text-slate-500">{diffData?.lineChanges.length || 0} change blocks</span>
        </div>
      </div>
    </div>
  );
};
