import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Download, AlertTriangle, Eye, X } from 'lucide-react';
import { renderMermaidDiagram } from '../../lib/mermaidRenderer';

interface MermaidBlockProps {
  code: string;
  diagramKey: string;
}

export const MermaidBlock: React.FC<MermaidBlockProps> = ({ code, diagramKey }) => {
  const [svgContent, setSvgContent] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Render diagram when code changes
  useEffect(() => {
    let isMounted = true;
    renderMermaidDiagram(code, diagramKey).then((result) => {
      if (!isMounted) return;
      if (result.svg) {
        setSvgContent(result.svg);
      }
      setError(result.error);
      setIsError(result.isError);
      setFromCache(Boolean(result.fromCache));
    });
    return () => {
      isMounted = false;
    };
  }, [code, diagramKey]);

  // Reset Pan/Zoom
  const handleReset = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  const handleZoomIn = useCallback(() => {
    setScale((prev) => Math.min(prev + 0.25, 4));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((prev) => Math.max(prev - 0.25, 0.3));
  }, []);

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || isFullscreen) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      setScale((prev) => Math.min(Math.max(prev + delta, 0.3), 4));
    }
  }, [isFullscreen]);

  // Pan dragging
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return; // Left click only
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  }, [position]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Export standalone SVG
  const handleDownloadSvg = useCallback(() => {
    if (!svgContent) return;
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `diagram-${diagramKey}-${Date.now()}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  }, [svgContent, diagramKey]);

  // Export high-DPI PNG
  const handleDownloadPng = useCallback(() => {
    if (!svgContent) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgContent, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return;

    let width = parseFloat(svgEl.getAttribute('width') || '800');
    let height = parseFloat(svgEl.getAttribute('height') || '600');
    const viewBox = svgEl.getAttribute('viewBox');
    if (viewBox && (!width || !height || isNaN(width) || isNaN(height))) {
      const parts = viewBox.split(/\s+/).map(Number);
      if (parts.length === 4) {
        width = parts[2];
        height = parts[3];
      }
    }

    const scaleFactor = 2.5; // High-DPI
    const canvas = document.createElement('canvas');
    canvas.width = (width || 800) * scaleFactor;
    canvas.height = (height || 600) * scaleFactor;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fill dark background for crisp readability
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const img = new Image();
    const svgBlob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `diagram-${diagramKey}-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setShowExportMenu(false);
    };
    img.src = url;
  }, [svgContent, diagramKey]);

  return (
    <>
      <div
        className="group relative my-6 rounded-xl border border-slate-700/80 bg-slate-900/90 shadow-xl overflow-hidden transition-all hover:border-indigo-500/50"
        ref={containerRef}
      >
        {/* Diagram Control Toolbar */}
        <div className="flex items-center justify-between px-3 py-2 bg-slate-800/80 border-b border-slate-700/60 backdrop-blur-sm select-none">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Mermaid Diagram</span>
            {fromCache && (
              <span className="inline-flex items-center gap-1 rounded bg-slate-700/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                <Eye className="w-3 h-3 text-indigo-400" /> Cached View
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {/* Non-intrusive Syntax Error Badge */}
            {isError && (
              <div
                className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-medium mr-2"
                title={error || 'Syntax warning'}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="max-w-[200px] truncate">
                  {error ? error.replace(/Parse error on line \d+:/i, 'Line error:') : 'Syntax notice'}
                </span>
              </div>
            )}

            {/* Zoom & Pan Controls */}
            <div className="flex items-center bg-slate-900/80 rounded-lg border border-slate-700/60 p-0.5 shadow-sm">
              <button
                type="button"
                onClick={handleZoomIn}
                className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700/60 transition"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-[10px] font-mono text-slate-400">{Math.round(scale * 100)}%</span>
              <button
                type="button"
                onClick={handleZoomOut}
                className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700/60 transition"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700/60 transition"
                title="Reset View"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Export Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/80 border border-slate-700/60 text-xs text-slate-300 hover:text-indigo-300 hover:border-indigo-500/50 transition shadow-sm"
                title="Export Diagram"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="text-[11px]">Export</span>
              </button>

              {showExportMenu && (
                <div className="absolute right-0 mt-1 w-40 rounded-lg bg-slate-800 border border-slate-700 shadow-2xl py-1 z-30 animate-in fade-in zoom-in-95">
                  <button
                    type="button"
                    onClick={handleDownloadSvg}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-indigo-600/30 hover:text-white transition flex items-center justify-between"
                  >
                    <span>Standalone SVG</span>
                    <span className="text-[10px] text-slate-400 font-mono">.svg</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="w-full text-left px-3 py-1.5 text-xs text-slate-200 hover:bg-indigo-600/30 hover:text-white transition flex items-center justify-between"
                  >
                    <span>High-DPI PNG</span>
                    <span className="text-[10px] text-slate-400 font-mono">@2.5x</span>
                  </button>
                </div>
              )}
            </div>

            {/* Fullscreen Inspection */}
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-700/60 text-slate-400 hover:text-slate-100 hover:border-indigo-500/50 transition shadow-sm"
              title="Fullscreen Diagram Inspection"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Pan-and-Zoom Canvas Area */}
        <div
          className={`relative min-h-[220px] max-h-[550px] overflow-hidden p-6 flex items-center justify-center cursor-grab active:cursor-grabbing bg-slate-950/60 select-none ${
            isDragging ? 'cursor-grabbing' : ''
          }`}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Subtle grid background */}
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, #6366f1 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />

          {svgContent ? (
            <div
              ref={contentRef}
              className="transition-transform duration-75 ease-out select-none flex items-center justify-center"
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                transformOrigin: 'center center',
              }}
              dangerouslySetInnerHTML={{ __html: svgContent }}
            />
          ) : isError ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <AlertTriangle className="w-10 h-10 text-amber-400/80 mb-2 animate-bounce" />
              <p className="text-sm font-medium text-slate-300">Mermaid Syntax Parsing...</p>
              <p className="text-xs text-amber-400/90 font-mono mt-1 max-w-md">{error}</p>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <span>Rendering diagram...</span>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Inspection Modal */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col animate-in fade-in duration-200">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-slate-200">Diagram Architecture Inspector</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono">
                {Math.round(scale * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleZoomIn}
                className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleZoomOut}
                className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
                title="Reset View"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-500 transition flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export SVG
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-white"
                title="Close Fullscreen (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 relative overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing p-12"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
          >
            <div
              className="transition-transform duration-75 ease-out select-none"
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale * 1.2})`,
                transformOrigin: 'center center',
              }}
              dangerouslySetInnerHTML={{ __html: svgContent }}
            />
          </div>
        </div>
      )}
    </>
  );
};
