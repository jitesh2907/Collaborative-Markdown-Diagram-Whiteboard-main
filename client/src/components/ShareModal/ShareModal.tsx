import React, { useState } from 'react';
import { Share2, X, Copy, Check, Eye, Edit3, Globe } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  docId: string;
  shareSlug: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  docId,
  shareSlug,
}) => {
  const [copiedType, setCopiedType] = useState<'view' | 'edit' | null>(null);

  if (!isOpen) return null;

  const origin = window.location.origin;
  const viewUrl = `${origin}/view/${shareSlug}`;
  const editUrl = `${origin}/doc/${docId}`;

  const copyToClipboard = async (text: string, type: 'view' | 'edit') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Share Architecture Whiteboard</h3>
              <p className="text-xs text-slate-400">Collaborate in real time or share instant view-only links</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 my-5">
          {/* Read-Only Public Link */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <Eye className="w-3.5 h-3.5" />
                <span>Read-Only Public Link</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950/50 text-emerald-300 border border-emerald-800/50 font-medium">
                No Login Required
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Clean, distraction-free view with interactive diagram pan/zoom and SVG export.
            </p>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="text"
                readOnly
                value={viewUrl}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={() => copyToClipboard(viewUrl, 'view')}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition"
              >
                {copiedType === 'view' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedType === 'view' ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Collaborative Live Edit Link */}
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
                <Edit3 className="w-3.5 h-3.5" />
                <span>Real-Time Collaborative Edit Link</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950/50 text-indigo-300 border border-indigo-800/50 font-medium">
                Live CRDT Sync
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Simultaneous multi-user editing with live cursors, awareness badges, and version snapshots.
            </p>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="text"
                readOnly
                value={editUrl}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={() => copyToClipboard(editUrl, 'edit')}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition"
              >
                {copiedType === 'edit' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedType === 'edit' ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
