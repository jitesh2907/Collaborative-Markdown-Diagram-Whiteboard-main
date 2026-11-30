import React, { useMemo, useEffect, useRef } from 'react';
import { parseMarkdownSegments } from '../../lib/markdown';
import { MermaidBlock } from '../Mermaid/MermaidBlock';

interface PreviewPaneProps {
  content: string;
  scrollLine?: number;
  onScroll?: (line: number) => void;
}

export const PreviewPane: React.FC<PreviewPaneProps> = ({
  content,
  scrollLine,
  onScroll,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isSelfScrollingRef = useRef(false);

  const segments = useMemo(() => {
    return parseMarkdownSegments(content);
  }, [content]);

  // Handle synchronized scrolling from Editor -> Preview
  useEffect(() => {
    if (scrollLine === undefined || isSelfScrollingRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    // Find the DOM element that corresponds closest to scrollLine
    const elements = container.querySelectorAll<HTMLElement>('[data-line]');
    let targetEl: HTMLElement | null = null;
    let minDiff = Infinity;

    elements.forEach((el) => {
      const line = parseInt(el.getAttribute('data-line') || '0', 10);
      const diff = Math.abs(line - scrollLine);
      if (diff < minDiff) {
        minDiff = diff;
        targetEl = el;
      }
    });

    if (targetEl) {
      const targetTop = (targetEl as HTMLElement).offsetTop - container.offsetTop;
      container.scrollTo({ top: targetTop, behavior: 'auto' });
    } else {
      // Fallback ratio
      const totalLines = content.split('\n').length || 1;
      const ratio = scrollLine / totalLines;
      container.scrollTop = ratio * (container.scrollHeight - container.clientHeight);
    }
  }, [scrollLine, content]);

  const handleContainerScroll = () => {
    if (!onScroll || !containerRef.current) return;
    isSelfScrollingRef.current = true;

    const container = containerRef.current;
    const scrollPos = container.scrollTop;
    const elements = container.querySelectorAll<HTMLElement>('[data-line]');
    
    let currentLine = 1;
    elements.forEach((el) => {
      if (el.offsetTop - container.offsetTop <= scrollPos + 50) {
        currentLine = parseInt(el.getAttribute('data-line') || '1', 10);
      }
    });

    onScroll(currentLine);
    setTimeout(() => {
      isSelfScrollingRef.current = false;
    }, 100);
  };

  return (
    <div
      ref={containerRef}
      onScroll={handleContainerScroll}
      id="preview-pane-container"
      className="h-full overflow-y-auto px-8 py-8 bg-slate-900 text-slate-100 select-text"
      style={{ scrollBehavior: 'smooth' }}
    >
      <div className="max-w-4xl mx-auto prose prose-invert prose-indigo">
        {segments.map((seg, idx) => {
          if (seg.type === 'mermaid') {
            return (
              <div
                key={`mermaid_${seg.diagramKey || idx}`}
                data-line={seg.startLine}
                className="print:break-inside-avoid"
              >
                <MermaidBlock
                  code={seg.content}
                  diagramKey={seg.diagramKey || `diagram_${idx}`}
                />
              </div>
            );
          }

          return (
            <div
              key={`html_${idx}`}
              data-line={seg.startLine}
              className="markdown-body leading-relaxed text-slate-200"
              dangerouslySetInnerHTML={{ __html: seg.content }}
            />
          );
        })}
      </div>
    </div>
  );
};
