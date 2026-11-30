import React, { useState, useEffect } from 'react';
import { Eye, Download, Printer, ArrowLeft, Shield } from 'lucide-react';
import { PreviewPane } from '../Preview/PreviewPane';
import { exportToStaticHtml, triggerCleanPrintPdf } from '../../lib/exportUtils';
import { DocumentData } from '../../types';

interface ViewOnlyPageProps {
  slug: string;
  onBackToEditor?: (docId: string) => void;
}

export const ViewOnlyPage: React.FC<ViewOnlyPageProps> = ({ slug, onBackToEditor }) => {
  const [document, setDocument] = useState<DocumentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    fetch(`/api/documents/slug/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error('Document not found or private');
        return res.json();
      })
      .then((data) => {
        setDocument(data.document);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [slug]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-300">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm">Loading architecture document...</p>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-300 p-6">
        <div className="p-4 bg-rose-950/40 border border-rose-800 rounded-2xl max-w-md text-center">
          <Shield className="w-10 h-10 text-rose-400 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-white mb-1">Document Unavailable</h2>
          <p className="text-xs text-rose-300 mb-4">{error || 'This link may have expired or does not exist.'}</p>
          <a
            href="/"
            className="inline-block px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition"
          >
            Go to Whiteboard Studio
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Read-Only Bar */}
      <header className="h-14 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-30 print:hidden">
        <div className="flex items-center gap-3">
          <a
            href="/"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Open Editor"
          >
            <ArrowLeft className="w-4 h-4" />
          </a>
          <span className="text-sm font-bold text-white truncate max-w-md">{document.title}</span>
          <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/50 text-emerald-400 border border-emerald-800/40 text-[11px] font-medium">
            <Eye className="w-3 h-3" />
            <span>Read-Only Public Link</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => exportToStaticHtml(document.title, document.content)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export HTML</span>
          </button>

          <button
            type="button"
            onClick={() => triggerCleanPrintPdf()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print PDF</span>
          </button>

          {onBackToEditor ? (
            <button
              type="button"
              onClick={() => onBackToEditor(document.id)}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition"
            >
              Open in Studio
            </button>
          ) : (
            <a
              href={`/doc/${document.id}`}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition"
            >
              Open in Studio
            </a>
          )}
        </div>
      </header>

      {/* Main Preview Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-8">
        <PreviewPane content={document.content} />
      </main>
    </div>
  );
};
