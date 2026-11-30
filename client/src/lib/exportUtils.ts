import { marked } from 'marked';
import DOMPurify from 'dompurify';
import mermaid from 'mermaid';

/**
 * Generates and downloads a self-contained static HTML file with bundled
 * CSS, typography, table styling, and serialized SVGs for offline viewing.
 */
export async function exportToStaticHtml(title: string, markdown: string): Promise<void> {
  const lines = markdown.split('\n');
  let inMermaid = false;
  let mermaidLines: string[] = [];
  let segments: Array<{ type: 'html' | 'svg'; content: string }> = [];
  let currentMd: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!inMermaid) {
      if (/^\s*```+\s*mermaid\b/i.test(line)) {
        if (currentMd.length > 0) {
          const raw = marked.parse(currentMd.join('\n')) as string;
          segments.push({ type: 'html', content: DOMPurify.sanitize(raw) });
          currentMd = [];
        }
        inMermaid = true;
        mermaidLines = [];
      } else {
        currentMd.push(line);
      }
    } else {
      if (/^\s*```+\s*$/.test(line)) {
        inMermaid = false;
        try {
          const { svg } = await mermaid.render(`export_svg_${Date.now()}_${i}`, mermaidLines.join('\n'));
          segments.push({ type: 'svg', content: svg });
        } catch {
          segments.push({
            type: 'html',
            content: `<pre class="mermaid-error"><code>${mermaidLines.join('\n')}</code></pre>`,
          });
        }
      } else {
        mermaidLines.push(line);
      }
    }
  }

  if (currentMd.length > 0) {
    const raw = marked.parse(currentMd.join('\n')) as string;
    segments.push({ type: 'html', content: DOMPurify.sanitize(raw) });
  }

  const renderedBody = segments
    .map((s) => {
      if (s.type === 'svg') {
        return `<div class="mermaid-export-container">${s.content}</div>`;
      }
      return s.content;
    })
    .join('\n');

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      --bg: #0f172a;
      --card-bg: #1e293b;
      --text: #f1f5f9;
      --muted: #94a3b8;
      --border: #334155;
      --primary: #6366f1;
      --code-bg: #0b1120;
    }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.65;
      color: var(--text);
      background-color: var(--bg);
      margin: 0;
      padding: 40px 20px;
    }
    .container {
      max-width: 920px;
      margin: 0 auto;
      background: var(--bg);
    }
    h1, h2, h3, h4, h5, h6 {
      color: #ffffff;
      margin-top: 1.5em;
      margin-bottom: 0.5em;
      font-weight: 700;
      border-bottom: 1px solid var(--border);
      padding-bottom: 0.3em;
    }
    h1 { font-size: 2.25rem; }
    h2 { font-size: 1.6rem; }
    h3 { font-size: 1.25rem; }
    p, li { color: #cbd5e1; font-size: 1rem; }
    a { color: var(--primary); text-decoration: none; }
    a:hover { text-decoration: underline; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 24px 0;
      font-size: 0.95rem;
    }
    th, td {
      border: 1px solid var(--border);
      padding: 10px 14px;
      text-align: left;
    }
    th {
      background-color: var(--card-bg);
      color: #ffffff;
      font-weight: 600;
    }
    tr:nth-child(even) {
      background-color: rgba(30, 41, 59, 0.4);
    }
    code {
      font-family: 'Fira Code', Menlo, Monaco, Consolas, monospace;
      font-size: 0.88em;
      background-color: var(--code-bg);
      color: #a5b4fc;
      padding: 2px 6px;
      border-radius: 4px;
      border: 1px solid var(--border);
    }
    pre {
      background-color: var(--code-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
      overflow-x: auto;
    }
    pre code {
      background: none;
      border: none;
      padding: 0;
      color: #e2e8f0;
    }
    blockquote {
      border-left: 4px solid var(--primary);
      margin: 1.5em 0;
      padding: 8px 16px;
      background: rgba(99, 102, 241, 0.08);
      border-radius: 0 8px 8px 0;
      color: #cbd5e1;
    }
    .mermaid-export-container {
      margin: 32px 0;
      padding: 24px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      display: flex;
      justify-content: center;
      align-items: center;
      overflow-x: auto;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .mermaid-export-container svg {
      max-width: 100%;
      height: auto;
    }
    hr {
      border: none;
      border-top: 1px solid var(--border);
      margin: 32px 0;
    }
    @media print {
      body {
        background: #ffffff !important;
        color: #000000 !important;
        padding: 0;
      }
      .container { max-width: 100%; }
      h1, h2, h3, p, li { color: #000000 !important; }
      table, th, td { border-color: #cccccc !important; }
      th { background-color: #f3f4f6 !important; color: #000 !important; }
      .mermaid-export-container {
        background: #ffffff !important;
        border: 1px solid #e2e8f0 !important;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      @page {
        size: A4;
        margin: 15mm;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>${escapeHtml(title)}</h1>
    ${renderedBody}
  </div>
</body>
</html>`;

  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-export.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Clean Print-Ready PDF export trigger using browser print with print styles
 */
export function triggerCleanPrintPdf(): void {
  window.print();
}
