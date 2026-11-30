import React, { useState, useEffect } from 'react';
import { Folder, Plus, X, Trash2, FileText, ChevronRight, Clock } from 'lucide-react';
import { DocumentData } from '../../types';

interface DocumentListDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentDocId: string;
  onSelectDoc: (docId: string) => void;
  onCreateDoc: () => void;
}

export const DocumentListDrawer: React.FC<DocumentListDrawerProps> = ({
  isOpen,
  onClose,
  currentDocId,
  onSelectDoc,
  onCreateDoc,
}) => {
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadDocuments = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadDocuments();
    }
  }, [isOpen]);

  const handleDelete = async (e: React.MouseEvent, docId: string, title: string) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/documents/${docId}`, { method: 'DELETE' });
      if (res.ok) {
        await loadDocuments();
      }
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 left-0 z-40 w-80 bg-slate-900/95 border-r border-slate-700/80 shadow-2xl backdrop-blur-md flex flex-col animate-in slide-in-from-left duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/80 bg-slate-800/80">
        <div className="flex items-center gap-2">
          <Folder className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-slate-100">Workspaces & Docs</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-700/60 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Action Bar */}
      <div className="p-4 border-b border-slate-800">
        <button
          type="button"
          onClick={() => {
            onCreateDoc();
            onClose();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          New Architecture Doc
        </button>
      </div>

      {/* Docs List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {isLoading ? (
          <div className="text-center py-12 text-slate-400 text-xs">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">No documents found.</div>
        ) : (
          documents.map((doc) => {
            const isActive = doc.id === currentDocId;
            return (
              <div
                key={doc.id}
                onClick={() => {
                  onSelectDoc(doc.id);
                  onClose();
                }}
                className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between group ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-950/40 text-white'
                    : 'border-slate-800 bg-slate-850/50 hover:border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <FileText className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-400' : 'text-slate-500'}`} />
                  <div className="truncate">
                    <div className="text-xs font-medium truncate">{doc.title}</div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(doc.updated_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, doc.id, doc.title)}
                    className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition"
                    title="Delete Document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
