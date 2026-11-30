import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  themeVariables: {
    darkMode: true,
    background: '#0f172a',
    primaryColor: '#6366f1',
    primaryTextColor: '#ffffff',
    primaryBorderColor: '#4f46e5',
    lineColor: '#94a3b8',
    secondaryColor: '#3b82f6',
    tertiaryColor: '#1e293b',
    edgeLabelBackground: '#1e293b',
    mainBkg: '#1e293b',
    nodeBorder: '#4f46e5',
    clusterBkg: '#0f172a80',
    titleColor: '#f8fafc',
  },
  securityLevel: 'loose',
  fontFamily: 'Inter, system-ui, sans-serif',
  flowchart: {
    curve: 'basis',
    htmlLabels: true,
  },
  sequence: {
    useMaxWidth: true,
    showSequenceNumbers: true,
  },
  er: {
    useMaxWidth: true,
  },
});

interface RenderResult {
  svg: string;
  error: string | null;
  isError: boolean;
  fromCache?: boolean;
}

// In-memory cache for last successfully rendered SVG
const svgCache = new Map<string, string>();
let idCounter = 0;

export async function renderMermaidDiagram(code: string, diagramKey: string): Promise<RenderResult> {
  const trimmedCode = code.trim();
  if (!trimmedCode) {
    return { svg: '', error: null, isError: false };
  }

  const renderId = `mermaid_svg_${++idCounter}_${Date.now()}`;

  try {
    // Attempt asynchronous mermaid SVG rendering
    const { svg } = await mermaid.render(renderId, trimmedCode);
    
    // Success: store in cache for graceful error recovery
    svgCache.set(diagramKey, svg);

    return {
      svg,
      error: null,
      isError: false,
      fromCache: false,
    };
  } catch (err: any) {
    // Cleanup any lingering error elements created by Mermaid in DOM
    const errorEl = document.getElementById(renderId);
    if (errorEl) {
      errorEl.remove();
    }
    const dErrorEl = document.getElementById('d' + renderId);
    if (dErrorEl) {
      dErrorEl.remove();
    }

    const cachedSvg = svgCache.get(diagramKey) || '';
    const rawErrorMessage = err?.str || err?.message || 'Syntax error in Mermaid diagram';
    
    // Clean up error message for inline badge
    const cleanedMessage = rawErrorMessage
      .replace(/Parse error on line \d+:/i, (match: string) => match)
      .replace(/Error: /g, '')
      .split('\n')[0];

    return {
      svg: cachedSvg,
      error: cleanedMessage,
      isError: true,
      fromCache: Boolean(cachedSvg),
    };
  }
}

export function clearMermaidCache(): void {
  svgCache.clear();
}
