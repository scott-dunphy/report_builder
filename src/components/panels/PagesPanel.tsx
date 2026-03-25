'use client';

import { useRef, useState, useCallback } from 'react';
import { useReportStore } from '@/stores/reportStore';
import { PAGE_DIMENSIONS } from '@/lib/types';
import type { Page, PageElement, TextElement, ShapeElement } from '@/lib/types';
import { loadPageTemplates, savePageTemplate, deletePageTemplate, instantiatePage } from '@/lib/pageTemplates';
import type { PageTemplate } from '@/lib/pageTemplates';

function MiniElement({ element, scale }: { element: PageElement; scale: number }) {
  const style: React.CSSProperties = {
    position: 'absolute',
    left: element.x * scale,
    top: element.y * scale,
    width: element.width * scale,
    height: element.height * scale,
    overflow: 'hidden',
    zIndex: element.zIndex,
  };

  switch (element.type) {
    case 'text':
      return (
        <div style={{
          ...style,
          backgroundColor: (element as TextElement).backgroundColor || 'transparent',
          fontSize: 2,
          color: (element as TextElement).color || '#333',
        }}>
          <div style={{ width: '100%', height: '100%', background: 'repeating-linear-gradient(0deg, currentColor 0px, currentColor 1px, transparent 1px, transparent 3px)', opacity: 0.3 }} />
        </div>
      );
    case 'image':
      return (
        <div style={{ ...style, backgroundColor: element.src ? '#e2e8f0' : '#f1f5f9', borderRadius: 1 }}>
          {element.src && (
            <img src={element.src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          )}
        </div>
      );
    case 'chart':
      return (
        <div style={{ ...style, backgroundColor: '#f0f4ff', border: '0.5px solid #c7d2fe', borderRadius: 1 }}>
          {/* Mini chart representation */}
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: '100%', padding: '15% 10% 5%' }}>
            {[0.6, 0.8, 0.5, 0.9, 0.7].map((h, i) => (
              <div key={i} style={{ width: '12%', height: `${h * 100}%`, backgroundColor: '#6366f1', borderRadius: 0.5, opacity: 0.6 }} />
            ))}
          </div>
        </div>
      );
    case 'shape': {
      const s = element as ShapeElement;
      if (s.shapeType === 'line' || s.shapeType === 'divider') {
        return <div style={{ ...style, display: 'flex', alignItems: 'center' }}><div style={{ width: '100%', height: 1, backgroundColor: s.stroke || s.fill || '#666' }} /></div>;
      }
      return <div style={{ ...style, backgroundColor: s.fill || '#e2e8f0', borderRadius: (s.borderRadius ?? 0) * scale }} />;
    }
    default:
      return null;
  }
}

function PageThumbnail({ page, pageIndex, isActive, scale, dims, onDragStart, onDragOver, onDrop }: {
  page: Page;
  pageIndex: number;
  isActive: boolean;
  scale: number;
  dims: { width: number; height: number };
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
}) {
  const { setActivePage, deletePage, report } = useReportStore();

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={() => setActivePage(page.id)}
      className={`group cursor-pointer rounded-lg overflow-hidden border-2 transition-colors ${
        isActive ? 'border-blue-500' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <div
        className="bg-white relative overflow-hidden"
        style={{
          width: dims.width * scale,
          height: dims.height * scale,
        }}
      >
        {page.elements.map(el => (
          <MiniElement key={el.id} element={el} scale={scale} />
        ))}
      </div>
      <div className="px-2 py-1 bg-gray-50 flex items-center justify-between">
        <span className="text-[10px] text-gray-500">Page {pageIndex + 1}</span>
        {report && report.pages.length > 1 && (
          <button
            onClick={(e) => { e.stopPropagation(); deletePage(page.id); }}
            className="text-[10px] text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

export default function PagesPanel() {
  const { report, activePageId, addPage, reorderPages, pushHistory } = useReportStore();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [pageTemplates, setPageTemplates] = useState<PageTemplate[]>([]);

  if (!report) return null;

  const dims = PAGE_DIMENSIONS[report.pageSize];
  const thumbScale = 0.12;

  const sortedPages = [...report.pages].sort((a, b) => a.sortOrder - b.sortOrder);

  const handleDragStart = (index: number) => {
    setDragIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setOverIndex(index);
  };

  const handleDrop = (toIndex: number) => {
    if (dragIndex !== null && dragIndex !== toIndex) {
      reorderPages(dragIndex, toIndex);
    }
    setDragIndex(null);
    setOverIndex(null);
  };

  const handleSavePageTemplate = () => {
    const activePage = report.pages.find(p => p.id === activePageId);
    if (!activePage) return;
    const name = prompt('Page template name:');
    if (!name) return;
    savePageTemplate(name, activePage);
    alert(`Saved page template: ${name}`);
  };

  const handleShowTemplates = () => {
    setPageTemplates(loadPageTemplates());
    setShowTemplateMenu(!showTemplateMenu);
  };

  const handleAddFromTemplate = (template: PageTemplate) => {
    pushHistory();
    const page = instantiatePage(template, report.pages.length);
    const store = useReportStore.getState();
    const updatedReport = {
      ...report,
      pages: [...report.pages, page],
      updatedAt: new Date().toISOString(),
    };
    useReportStore.setState({ report: updatedReport, activePageId: page.id });
    setShowTemplateMenu(false);
  };

  const handleDeletePageTemplate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Delete this page template?')) return;
    deletePageTemplate(id);
    setPageTemplates(loadPageTemplates());
  };

  return (
    <div className="w-48 bg-white border-r border-gray-200 flex flex-col shrink-0">
      <div className="p-3 border-b border-gray-100 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Pages</span>
          <button
            onClick={addPage}
            className="text-xs px-2 py-0.5 bg-gray-100 hover:bg-gray-200 rounded"
          >
            + Add
          </button>
        </div>
        <div className="flex gap-1">
          <button
            onClick={handleSavePageTemplate}
            className="flex-1 text-[10px] px-1.5 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded"
            title="Save current page as a reusable template"
          >
            Save Template
          </button>
          <div className="relative flex-1">
            <button
              onClick={handleShowTemplates}
              className="w-full text-[10px] px-1.5 py-1 bg-purple-50 text-purple-600 hover:bg-purple-100 rounded"
              title="Add a page from a saved template"
            >
              From Template
            </button>
            {showTemplateMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowTemplateMenu(false)} />
                <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50 min-w-[160px]">
                  {pageTemplates.length === 0 ? (
                    <p className="px-3 py-2 text-[10px] text-gray-400">No page templates saved yet</p>
                  ) : (
                    pageTemplates.map(t => (
                      <div key={t.id} className="flex items-center justify-between px-3 py-1.5 hover:bg-gray-50 group">
                        <button
                          onClick={() => handleAddFromTemplate(t)}
                          className="text-xs text-left flex-1 truncate"
                        >
                          {t.name}
                          <span className="text-[10px] text-gray-400 ml-1">({t.elements.length} el)</span>
                        </button>
                        <button
                          onClick={(e) => handleDeletePageTemplate(t.id, e)}
                          className="text-[10px] text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 ml-2"
                        >
                          ✕
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {sortedPages.map((page, i) => (
          <div
            key={page.id}
            className={`transition-transform ${overIndex === i && dragIndex !== null && dragIndex !== i ? 'translate-y-1' : ''}`}
          >
            <PageThumbnail
              page={page}
              pageIndex={i}
              isActive={activePageId === page.id}
              scale={thumbScale}
              dims={dims}
              onDragStart={() => handleDragStart(i)}
              onDragOver={(e) => handleDragOver(e, i)}
              onDrop={() => handleDrop(i)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
