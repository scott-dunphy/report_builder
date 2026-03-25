'use client';

import { useReportStore } from '@/stores/reportStore';
import { useUIStore } from '@/stores/uiStore';
import { PAGE_DIMENSIONS } from '@/lib/types';
import PageView from './PageView';

export default function EditorCanvas() {
  const { report, activePageId } = useReportStore();
  const { zoom, setZoom, showGrid, toggleGrid } = useUIStore();

  if (!report) return null;

  const dims = PAGE_DIMENSIONS[report.pageSize];

  return (
    <div className="flex-1 overflow-auto bg-gray-100 relative">
      {/* Zoom & grid controls */}
      <div className="sticky top-2 right-2 z-50 flex items-center gap-2 float-right mr-4 mt-2 bg-white rounded-lg shadow px-3 py-1.5 text-sm">
        <button onClick={() => setZoom(zoom - 0.1)} className="px-1.5 hover:text-blue-600">−</button>
        <span className="w-12 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom(zoom + 0.1)} className="px-1.5 hover:text-blue-600">+</button>
        <button onClick={() => setZoom(1)} className="ml-1 text-xs text-gray-500 hover:text-blue-600">Reset</button>
        <div className="w-px h-4 bg-gray-200 mx-1" />
        <button
          onClick={toggleGrid}
          className={`text-xs px-1.5 ${showGrid ? 'text-blue-600' : 'text-gray-500 hover:text-blue-600'}`}
          title="Toggle grid (Ctrl+G)"
        >
          Grid
        </button>
      </div>

      <div
        className="flex flex-col items-center py-8 px-4"
        style={{ minWidth: dims.width * zoom + 80 }}
      >
        {report.pages
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((page, i) => (
            <PageView
              key={page.id}
              page={page}
              isActive={activePageId === page.id}
              pageIndex={i}
            />
          ))}
      </div>
    </div>
  );
}
