import React, { useState, useEffect } from 'react';
import { LayoutTemplate, X, Check, ArrowRight, Sparkles } from 'lucide-react';
import { TemplateData } from '../../types';

interface TemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyTemplate: (content: string, title?: string) => void;
  onCreateDocFromTemplate: (templateId: string, title: string) => void;
}

export const TemplateModal: React.FC<TemplateModalProps> = ({
  isOpen,
  onClose,
  onApplyTemplate,
  onCreateDocFromTemplate,
}) => {
  const [templates, setTemplates] = useState<TemplateData[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      fetch('/api/templates')
        .then((res) => res.json())
        .then((data) => {
          setTemplates(data.templates || []);
          if (data.templates?.length > 0 && !selectedTemplate) {
            setSelectedTemplate(data.templates[0]);
          }
        })
        .catch((err) => console.error('Failed to load templates:', err))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="flex flex-col w-full max-w-4xl h-[75vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800/90 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Starter Architecture Templates</h3>
              <p className="text-xs text-slate-400">
                Kickstart with pre-configured Mermaid architecture diagrams and RFC structures
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Sidebar list + Detail preview */}
        <div className="flex flex-1 overflow-hidden">
          {/* Template Cards List */}
          <div className="w-1/2 border-r border-slate-800 p-4 overflow-y-auto space-y-3">
            {isLoading ? (
              <div className="py-12 text-center text-slate-400 text-xs">Loading templates...</div>
            ) : (
              templates.map((tpl) => {
                const isSelected = selectedTemplate?.id === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => setSelectedTemplate(tpl)}
                    className={`p-4 rounded-xl border cursor-pointer transition flex flex-col gap-1.5 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-950/30 shadow-md'
                        : 'border-slate-800 bg-slate-850/60 hover:border-slate-700 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">
                        {tpl.category}
                      </span>
                      {isSelected && <Check className="w-4 h-4 text-indigo-400" />}
                    </div>
                    <h4 className="text-sm font-semibold text-white">{tpl.title}</h4>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {/* Template Preview Pane */}
          <div className="w-1/2 p-6 flex flex-col justify-between overflow-y-auto bg-slate-950/50">
            {selectedTemplate ? (
              <>
                <div className="overflow-y-auto pr-2">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-medium">
                      {selectedTemplate.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{selectedTemplate.title}</h3>
                  <p className="text-xs text-slate-300 mb-4">{selectedTemplate.description}</p>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3">
                    <div className="text-[11px] font-mono text-slate-400 mb-2 uppercase tracking-wide">
                      Markdown & Mermaid Preview:
                    </div>
                    <pre className="text-xs text-slate-300 font-mono overflow-auto max-h-[220px] whitespace-pre-wrap leading-relaxed">
                      {selectedTemplate.content.slice(0, 600)}...
                    </pre>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyTemplate(selectedTemplate.content, selectedTemplate.title);
                      onClose();
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
                  >
                    Insert Into Current Doc
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCreateDocFromTemplate(selectedTemplate.id, selectedTemplate.title);
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition"
                  >
                    <span>Create New Document</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500 text-xs">
                Select a template on the left
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
