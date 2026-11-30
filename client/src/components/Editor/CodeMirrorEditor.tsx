import React, { useEffect, useRef, useCallback } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { autocompletion } from '@codemirror/autocomplete';
import { oneDark } from '@codemirror/theme-one-dark';
import { yCollab } from 'y-codemirror.next';
import * as Y from 'yjs';
import { slashCommandCompletion } from './slashCommands';

interface CodeMirrorEditorProps {
  initialValue?: string;
  ytext?: Y.Text | null;
  awareness?: any | null;
  onChange?: (val: string) => void;
  scrollLine?: number;
  onScroll?: (line: number) => void;
}

export const CodeMirrorEditor: React.FC<CodeMirrorEditorProps> = ({
  initialValue = '',
  ytext,
  awareness,
  onChange,
  scrollLine,
  onScroll,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const isSelfScrollingRef = useRef(false);

  useEffect(() => {
    if (!editorRef.current) return;

    const customTheme = EditorView.theme({
      '&': {
        height: '100%',
        fontSize: '14px',
        backgroundColor: '#0b1120',
      },
      '.cm-scroller': {
        fontFamily: "'Fira Code', Menlo, Monaco, Consolas, monospace",
        lineHeight: '1.65',
        overflow: 'auto',
      },
      '.cm-content': {
        padding: '16px 8px 120px 8px',
        caretColor: '#818cf8',
      },
      '.cm-line': {
        padding: '0 4px',
      },
      '&.cm-focused .cm-cursor': {
        borderLeftColor: '#818cf8',
        borderLeftWidth: '2.5px',
      },
      '.cm-activeLine': {
        backgroundColor: '#1e293b66',
      },
      '.cm-activeLineGutter': {
        backgroundColor: '#1e293b99',
        color: '#c7d2fe',
      },
      '.cm-gutters': {
        backgroundColor: '#070d19',
        color: '#475569',
        borderRight: '1px solid #1e293b',
        paddingRight: '6px',
      },
      // Collaborative Cursor Badges
      '.cm-ySelection': {
        opacity: 0.35,
      },
      '.cm-ySelectionInfo': {
        position: 'absolute',
        top: '-1.25em',
        left: '-1px',
        fontSize: '10px',
        fontWeight: '600',
        padding: '1px 5px',
        borderRadius: '3px',
        color: '#ffffff',
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
        boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
      },
    });

    const extensions = [
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      history(),
      markdown(),
      autocompletion({
        override: [slashCommandCompletion],
        defaultKeymap: true,
      }),
      keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
      oneDark,
      customTheme,
      EditorView.lineWrapping,
    ];

    // If Yjs collaborative mode is active
    if (ytext && awareness) {
      const undoManager = new Y.UndoManager(ytext);
      extensions.push(yCollab(ytext, awareness, { undoManager }));
    } else {
      // Local standalone mode
      extensions.push(
        EditorView.updateListener.of((update) => {
          if (update.docChanged && onChange) {
            onChange(update.state.doc.toString());
          }
        })
      );
    }

    const state = EditorState.create({
      doc: ytext ? ytext.toString() : initialValue,
      extensions,
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;

    // Track scroll events to sync with Preview pane
    const scrollContainer = view.scrollDOM;
    const handleScroll = () => {
      if (!onScroll || isSelfScrollingRef.current) return;
      isSelfScrollingRef.current = true;

      const scrollTop = scrollContainer.scrollTop;
      const block = view.lineBlockAtHeight(scrollTop + 20);
      const line = view.state.doc.lineAt(block.from).number;
      onScroll(line);

      setTimeout(() => {
        isSelfScrollingRef.current = false;
      }, 80);
    };

    scrollContainer.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      scrollContainer.removeEventListener('scroll', handleScroll);
      view.destroy();
      viewRef.current = null;
    };
  }, [ytext, awareness]);

  // Handle synchronized scrolling from Preview -> Editor
  useEffect(() => {
    if (scrollLine === undefined || isSelfScrollingRef.current || !viewRef.current) return;
    const view = viewRef.current;
    const lineNum = Math.min(Math.max(scrollLine, 1), view.state.doc.lines);
    
    try {
      const line = view.state.doc.line(lineNum);
      const block = view.lineBlockAt(line.from);
      view.scrollDOM.scrollTo({
        top: block.top,
        behavior: 'auto',
      });
    } catch {
      // Ignore if line is temporarily out of range during edit
    }
  }, [scrollLine]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <div ref={editorRef} className="h-full w-full" />
    </div>
  );
};
