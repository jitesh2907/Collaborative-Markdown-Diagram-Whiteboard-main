import React, { useState } from 'react';
import {
  FolderOpen,
  Layout,
  Columns,
  Maximize,
  Sparkles,
  History,
  Download,
  Share2,
  FileCode,
  Printer,
  ChevronDown,
  Wifi,
  WifiOff,
  User,
} from 'lucide-react';
import { UserPresence } from '../../types';

interface NavbarProps {
  title: string;
  onTitleChange: (newTitle: string) => void;
  status: 'connected' | 'connecting' | 'disconnected';
  connectedUsers: UserPresence[];
  currentUser: { name: string; color: string };
  viewMode: 'split' | 'editor' | 'preview';
  onViewModeChange: (mode: 'split' | 'editor' | 'preview') => void;
  onOpenTemplates: () => void;
  onOpenHistory: () => void;
  onOpenShare: () => void;
  onOpenDocsList: () => void;
  onExportStaticHtml: () => void;
  onExportPdf: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  title,
  onTitleChange,
  status,
  connectedUsers,
  currentUser,
  viewMode,
  onViewModeChange,
  onOpenTemplates,
  onOpenHistory,
  onOpenShare,
  onOpenDocsList,
  onExportStaticHtml,
  onExportPdf,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [tempTitle, setTempTitle] = useState(title);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (tempTitle.trim() && tempTitle !== title) {
      onTitleChange(tempTitle.trim());
    }
  };

  return (
    <header className="h-14 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between select-none z-30 shrink-0">
      {/* Left: Brand & Document Title */}
      <div className="flex items-center gap-3">
        {/* Document Drawer Toggle */}
        <button
          type="button"
          onClick={onOpenDocsList}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
          title="Documents Workspace"
        >
          <FolderOpen className="w-4 h-4 text-indigo-400" />
        </button>

        <div className="h-5 w-[1px] bg-slate-800" />

        {/* Title Editor */}
        {isEditingTitle ? (
          <input
            type="text"
            value={tempTitle}
            onChange={(e) => setTempTitle(e.target.value)}
            onBlur={handleTitleSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleTitleSubmit();
              if (e.key === 'Escape') {
                setTempTitle(title);
                setIsEditingTitle(false);
              }
            }}
            className="px-2 py-1 bg-slate-950 border border-indigo-500 rounded text-sm font-semibold text-white focus:outline-none w-72"
            autoFocus
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setTempTitle(title);
              setIsEditingTitle(true);
            }}
            className="text-sm font-semibold text-white hover:text-indigo-300 transition truncate max-w-xs text-left"
            title="Click to rename document"
          >
            {title || 'Untitled Architecture Doc'}
          </button>
        )}

        {/* Real-time Connection Status Indicator */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
            status === 'connected'
              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40'
              : status === 'connecting'
              ? 'bg-amber-950/40 text-amber-400 border-amber-800/40'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}
          title={
            status === 'connected'
              ? 'Real-Time WebSocket & CRDT Active'
              : status === 'connecting'
              ? 'Connecting to WebSocket relay...'
              : 'Offline Mode: Local edits buffered in IndexedDB'
          }
        >
          {status === 'connected' ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>Synced</span>
            </>
          ) : status === 'connecting' ? (
            <>
              <Wifi className="w-3 h-3 animate-pulse" />
              <span>Connecting</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3 h-3" />
              <span>Offline</span>
            </>
          )}
        </div>
      </div>

      {/* Center: Layout View Mode Toggle */}
      <div className="flex items-center bg-slate-950/80 p-0.5 rounded-lg border border-slate-800">
        <button
          type="button"
          onClick={() => onViewModeChange('editor')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition ${
            viewMode === 'editor'
              ? 'bg-indigo-600 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title="Editor Only"
        >
          <Layout className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Editor</span>
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('split')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition ${
            viewMode === 'split'
              ? 'bg-indigo-600 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title="Split View (Editor & Live Preview)"
        >
          <Columns className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Split</span>
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('preview')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition ${
            viewMode === 'preview'
              ? 'bg-indigo-600 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
          title="Preview Only"
        >
          <Maximize className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Preview</span>
        </button>
      </div>

      {/* Right: Active Users Presence & Tool Actions */}
      <div className="flex items-center gap-2.5">
        {/* Ephemeral Awareness Active Users */}
        <div className="flex items-center -space-x-1.5 overflow-hidden mr-1">
          {connectedUsers.map((user, idx) => (
            <div
              key={user.clientId || idx}
              className="relative inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold text-white border-2 border-slate-900 shadow-sm cursor-default"
              style={{ backgroundColor: user.color }}
              title={`${user.name}${user.name === currentUser.name ? ' (You)' : ''}`}
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
          ))}
        </div>

        {/* Templates Picker Button */}
        <button
          type="button"
          onClick={onOpenTemplates}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden md:inline">Templates</span>
        </button>

        {/* History Sidebar Button */}
        <button
          type="button"
          onClick={onOpenHistory}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
        >
          <History className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden md:inline">History</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Export</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {showExportMenu && (
            <div className="absolute right-0 mt-1 w-52 rounded-xl bg-slate-800 border border-slate-700 shadow-2xl py-1.5 z-40 animate-in fade-in zoom-in-95">
              <button
                type="button"
                onClick={() => {
                  setShowExportMenu(false);
                  onExportStaticHtml();
                }}
                className="w-full text-left px-3.5 py-2 text-xs text-slate-200 hover:bg-indigo-600/30 hover:text-white transition flex items-center gap-2"
              >
                <FileCode className="w-4 h-4 text-indigo-400 shrink-0" />
                <div>
                  <div className="font-medium">Self-Contained HTML</div>
                  <div className="text-[10px] text-slate-400">Bundled CSS & Inline SVGs</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowExportMenu(false);
                  onExportPdf();
                }}
                className="w-full text-left px-3.5 py-2 text-xs text-slate-200 hover:bg-indigo-600/30 hover:text-white transition flex items-center gap-2"
              >
                <Printer className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-medium">Print-Ready PDF</div>
                  <div className="text-[10px] text-slate-400">Clean page breaks & zero chrome</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Share Button */}
        <button
          type="button"
          onClick={onOpenShare}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Share</span>
        </button>
      </div>
    </header>
  );
};
