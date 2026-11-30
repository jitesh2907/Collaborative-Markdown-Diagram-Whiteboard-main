import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar/Navbar';
import { CodeMirrorEditor } from './components/Editor/CodeMirrorEditor';
import { PreviewPane } from './components/Preview/PreviewPane';
import { HistorySidebar } from './components/HistorySidebar/HistorySidebar';
import { TemplateModal } from './components/TemplatePicker/TemplateModal';
import { ShareModal } from './components/ShareModal/ShareModal';
import { DocumentListDrawer } from './components/DocumentList/DocumentListDrawer';
import { ViewOnlyPage } from './components/ViewOnly/ViewOnlyPage';
import { useCollaboration } from './hooks/useCollaboration';
import { exportToStaticHtml, triggerCleanPrintPdf } from './lib/exportUtils';
import { DocumentData } from './types';

export const App: React.FC = () => {
  // Routing & Document Identification
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [docId, setDocId] = useState<string>('doc_system-architecture-rfc');
  const [documentData, setDocumentData] = useState<DocumentData | null>(null);

  // Layout View Modes
  const [viewMode, setViewMode] = useState<'split' | 'editor' | 'preview'>('split');

  // Synchronized Scrolling State
  const [editorScrollLine, setEditorScrollLine] = useState<number>(1);
  const [previewScrollLine, setPreviewScrollLine] = useState<number>(1);

  // Modals & Drawers
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isDocsListOpen, setIsDocsListOpen] = useState(false);

  // Parse path on initial load & popstate
  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Determine active document from URL or API
  useEffect(() => {
    if (currentPath.startsWith('/view/')) return;

    const docMatch = currentPath.match(/\/doc\/([^/?]+)/);
    if (docMatch && docMatch[1]) {
      setDocId(docMatch[1]);
    } else {
      // Fetch available docs and select first
      fetch('/api/documents')
        .then((res) => res.json())
        .then((data) => {
          if (data.documents && data.documents.length > 0) {
            setDocId(data.documents[0].id);
          }
        })
        .catch((err) => console.error('Failed to load initial docs list:', err));
    }
  }, [currentPath]);

  // Load active document metadata
  const loadDocMetadata = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/documents/${id}`);
      if (res.ok) {
        const data = await res.json();
        setDocumentData(data.document);
      }
    } catch (err) {
      console.error('Failed to load document metadata:', err);
    }
  }, []);

  useEffect(() => {
    if (docId) {
      loadDocMetadata(docId);
    }
  }, [docId, loadDocMetadata]);

  // Real-time Collaboration Engine (CRDTs + WebSockets + IndexedDB)
  const {
    ytext,
    awareness,
    status,
    isIndexedDbSynced,
    isWsSynced,
    connectedUsers,
    content: crdtContent,
    currentUser,
  } = useCollaboration({ docId });

  // Seed editor from REST document content when WebSocket sync is unavailable (e.g. serverless)
  useEffect(() => {
    if (
      ytext &&
      isIndexedDbSynced &&
      !isWsSynced &&
      status === 'disconnected' &&
      ytext.length === 0 &&
      documentData?.id === docId &&
      documentData.content
    ) {
      ytext.insert(0, documentData.content);
    }
  }, [ytext, isIndexedDbSynced, isWsSynced, status, documentData, docId]);

  // Fallback REST auto-save when WebSocket sync is not connected
  useEffect(() => {
    if (
      status === 'connected' ||
      !isIndexedDbSynced ||
      documentData?.id !== docId ||
      !crdtContent ||
      crdtContent === documentData.content
    ) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/documents/${docId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: crdtContent }),
        });
        if (res.ok) {
          const data = await res.json();
          setDocumentData(data.document);
        }
      } catch (err) {
        console.error('Fallback REST auto-save failed:', err);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [status, isIndexedDbSynced, docId, crdtContent, documentData]);

  // Fallback content if CRDT hasn't populated yet
  const activeContent = crdtContent || documentData?.content || '';

  // Handle Document Rename
  const handleTitleChange = async (newTitle: string) => {
    if (!docId) return;
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
      if (res.ok) {
        const data = await res.json();
        setDocumentData(data.document);
      }
    } catch (err) {
      console.error('Failed to update title:', err);
    }
  };

  // Handle Document Selection
  const handleSelectDoc = (newDocId: string) => {
    setDocId(newDocId);
    window.history.pushState({}, '', `/doc/${newDocId}`);
    setCurrentPath(`/doc/${newDocId}`);
  };

  // Handle Create New Document
  const handleCreateDoc = async () => {
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Untitled Architecture Doc',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        handleSelectDoc(data.document.id);
      }
    } catch (err) {
      console.error('Failed to create new document:', err);
    }
  };

  // Handle Template Insertion
  const handleApplyTemplate = (templateContent: string, templateTitle?: string) => {
    if (ytext) {
      ytext.delete(0, ytext.length);
      ytext.insert(0, templateContent);
    }
    if (templateTitle && documentData?.title.includes('Untitled')) {
      handleTitleChange(templateTitle);
    }
  };

  // Handle Create Doc from Template
  const handleCreateDocFromTemplate = async (templateId: string, templateTitle: string) => {
    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: templateTitle,
          template_id: templateId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        handleSelectDoc(data.document.id);
      }
    } catch (err) {
      console.error('Failed to create doc from template:', err);
    }
  };

  // Handle Non-Destructive Snapshot Restore
  const handleRestoreSnapshot = async (snapshotId: string) => {
    try {
      const res = await fetch(`/api/documents/${docId}/snapshots/${snapshotId}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: currentUser.name,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setDocumentData(data.document);
        // If Y.Doc is connected, update text if not synced yet
        if (ytext && ytext.toString() !== data.document.content) {
          ytext.delete(0, ytext.length);
          ytext.insert(0, data.document.content);
        }
      }
    } catch (err) {
      console.error('Failed to restore snapshot:', err);
    }
  };

  // Synchronized scroll handlers
  const handleEditorScroll = (line: number) => {
    setPreviewScrollLine(line);
  };

  const handlePreviewScroll = (line: number) => {
    setEditorScrollLine(line);
  };

  // If path is a read-only share link: /view/:slug
  const viewMatch = currentPath.match(/\/view\/([^/?]+)/);
  if (viewMatch && viewMatch[1]) {
    return (
      <ViewOnlyPage
        slug={viewMatch[1]}
        onBackToEditor={(id) => {
          window.history.pushState({}, '', `/doc/${id}`);
          setCurrentPath(`/doc/${id}`);
          setDocId(id);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      {/* Top Navbar */}
      <Navbar
        title={documentData?.title || 'Loading document...'}
        onTitleChange={handleTitleChange}
        status={status}
        connectedUsers={connectedUsers}
        currentUser={currentUser}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onOpenTemplates={() => setIsTemplatesOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenShare={() => setIsShareOpen(true)}
        onOpenDocsList={() => setIsDocsListOpen(true)}
        onExportStaticHtml={() => exportToStaticHtml(documentData?.title || 'architecture-doc', activeContent)}
        onExportPdf={() => triggerCleanPrintPdf()}
      />

      {/* Main Split-Pane Workspace */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Editor Pane (Left) */}
        {(viewMode === 'split' || viewMode === 'editor') && (
          <div
            className={`h-full border-r border-slate-800 flex flex-col transition-all print:hidden ${
              viewMode === 'editor' ? 'w-full' : 'w-1/2'
            }`}
          >
            <div className="px-4 py-1.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 select-none">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Markdown Editor (CodeMirror 6)
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                Type <kbd className="px-1 py-0.5 rounded bg-slate-800 text-indigo-400">/</kbd> for Mermaid snippets
              </span>
            </div>
            <div className="flex-1 relative overflow-hidden">
              <CodeMirrorEditor
                initialValue={activeContent}
                ytext={ytext}
                awareness={awareness}
                scrollLine={editorScrollLine}
                onScroll={handleEditorScroll}
              />
            </div>
          </div>
        )}

        {/* Live Preview Pane (Right) */}
        {(viewMode === 'split' || viewMode === 'preview') && (
          <div
            className={`h-full flex flex-col transition-all overflow-hidden ${
              viewMode === 'preview' ? 'w-full' : 'w-1/2'
            }`}
          >
            <div className="px-4 py-1.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400 select-none print:hidden">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Live Preview &amp; Mermaid Engine
              </span>
              <span className="text-[11px] text-emerald-400/90 font-mono flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                Zero-Flicker Synchronized Render
              </span>
            </div>
            <div className="flex-1 relative overflow-hidden">
              <PreviewPane
                content={activeContent}
                scrollLine={previewScrollLine}
                onScroll={handlePreviewScroll}
              />
            </div>
          </div>
        )}
      </main>

      {/* Version History Sidebar */}
      <HistorySidebar
        docId={docId}
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onRestoreContent={handleRestoreSnapshot}
        currentContent={activeContent}
      />

      {/* Starter Templates Modal */}
      <TemplateModal
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        onApplyTemplate={handleApplyTemplate}
        onCreateDocFromTemplate={handleCreateDocFromTemplate}
      />

      {/* Share Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        docId={docId}
        shareSlug={documentData?.share_slug || docId}
      />

      {/* Documents Workspace Drawer */}
      <DocumentListDrawer
        isOpen={isDocsListOpen}
        onClose={() => setIsDocsListOpen(false)}
        currentDocId={docId}
        onSelectDoc={handleSelectDoc}
        onCreateDoc={handleCreateDoc}
      />
    </div>
  );
};
export default App;
