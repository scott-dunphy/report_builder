'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useReportStore } from '@/stores/reportStore';
import { useUIStore } from '@/stores/uiStore';
import ToolbarPanel from '@/components/panels/ToolbarPanel';
import PagesPanel from '@/components/panels/PagesPanel';
import EditorCanvas from '@/components/editor/EditorCanvas';
import PropertiesPanel from '@/components/panels/PropertiesPanel';
import StylePanel from '@/components/panels/StylePanel';
import DataPanel from '@/components/panels/DataPanel';

export default function EditorPage() {
  const report = useReportStore(s => s.report);
  const { undo, redo, pasteElement, selectedElementIds, duplicateElement, deleteSelected, selectAllOnPage } = useReportStore();
  const rightPanel = useUIStore(s => s.rightPanel);
  const toggleGrid = useUIStore(s => s.toggleGrid);
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.target as HTMLElement)?.closest?.('.tiptap')) return;

      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'y') { e.preventDefault(); redo(); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'v') { e.preventDefault(); pasteElement(); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'd') {
        e.preventDefault();
        if (selectedElementIds.length === 1) duplicateElement(selectedElementIds[0]);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'a') {
        e.preventDefault();
        selectAllOnPage();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'g') {
        e.preventDefault();
        toggleGrid();
      }
      // Delete/Backspace for multi-select
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementIds.length > 1) {
        e.preventDefault();
        deleteSelected();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, pasteElement, selectedElementIds, duplicateElement, deleteSelected, selectAllOnPage, toggleGrid]);

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No report loaded</p>
          <button onClick={() => router.push('/')} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const RightPanelContent = () => {
    switch (rightPanel) {
      case 'styles': return <StylePanel />;
      case 'data': return <DataPanel />;
      default: return <PropertiesPanel />;
    }
  };

  return (
    <div className="h-screen flex flex-col">
      <div className="flex items-center justify-between px-4 h-10 bg-gray-900 text-white text-sm shrink-0">
        <button onClick={() => router.push('/')} className="text-gray-300 hover:text-white text-xs">
          ← Dashboard
        </button>
        <span className="font-medium">{report.name}</span>
        <div className="w-20" />
      </div>

      <ToolbarPanel />

      <div className="flex flex-1 overflow-hidden">
        <PagesPanel />
        <EditorCanvas />
        <div className="w-72 bg-white border-l border-gray-200 overflow-y-auto shrink-0">
          <div className="flex border-b border-gray-200">
            {(['properties', 'styles', 'data'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => useUIStore.getState().setRightPanel(tab)}
                className={`flex-1 px-3 py-2 text-xs font-medium capitalize ${
                  rightPanel === tab ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <RightPanelContent />
        </div>
      </div>
    </div>
  );
}
