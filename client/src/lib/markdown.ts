import { marked } from 'marked';
import DOMPurify from 'dompurify';

export interface MarkdownSegment {
  type: 'html' | 'mermaid';
  content: string;
  diagramKey?: string;
  startLine?: number;
}

// Configure marked with GFM tables and task lists
marked.setOptions({
  gfm: true,
  breaks: true,
});

/**
 * Splits markdown source into interleaved segments of HTML and Mermaid blocks.
 * Also tracks approximate starting line numbers for synchronized scrolling.
 */
export function parseMarkdownSegments(markdown: string): MarkdownSegment[] {
  const segments: MarkdownSegment[] = [];
  const lines = markdown.split('\n');

  let currentMarkdownLines: string[] = [];
  let currentStartLine = 1;
  let inMermaid = false;
  let mermaidCodeLines: string[] = [];
  let mermaidStartLine = 1;
  let diagramIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    if (!inMermaid) {
      // Check for start of mermaid fence: ```mermaid
      if (/^\s*```+\s*mermaid\b/i.test(line)) {
        if (currentMarkdownLines.length > 0) {
          const rawHtml = marked.parse(currentMarkdownLines.join('\n')) as string;
          const cleanHtml = DOMPurify.sanitize(rawHtml, {
            ADD_ATTR: ['target', 'data-line'],
          });
          segments.push({
            type: 'html',
            content: cleanHtml,
            startLine: currentStartLine,
          });
          currentMarkdownLines = [];
        }
        inMermaid = true;
        mermaidCodeLines = [];
        mermaidStartLine = lineNum;
      } else {
        currentMarkdownLines.push(line);
      }
    } else {
      // Check for end of fence: ```
      if (/^\s*```+\s*$/.test(line)) {
        inMermaid = false;
        segments.push({
          type: 'mermaid',
          content: mermaidCodeLines.join('\n'),
          diagramKey: `diagram_${diagramIndex++}`,
          startLine: mermaidStartLine,
        });
        currentStartLine = lineNum + 1;
      } else {
        mermaidCodeLines.push(line);
      }
    }
  }

  // Push any trailing markdown
  if (currentMarkdownLines.length > 0) {
    const rawHtml = marked.parse(currentMarkdownLines.join('\n')) as string;
    const cleanHtml = DOMPurify.sanitize(rawHtml, {
      ADD_ATTR: ['target', 'data-line'],
    });
    segments.push({
      type: 'html',
      content: cleanHtml,
      startLine: currentStartLine,
    });
  }

  return segments;
}
