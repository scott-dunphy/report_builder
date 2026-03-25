'use client';

import type { Page, PageElement } from '@/lib/types';
import { PAGE_DIMENSIONS } from '@/lib/types';
import { useReportStore } from '@/stores/reportStore';
import { useUIStore } from '@/stores/uiStore';
import DraggableElement from './DraggableElement';
import HeaderFooterElement from './HeaderFooterElement';

interface Props {
  page: Page;
  isActive: boolean;
  pageIndex: number;
}

export default function PageView({ page, isActive, pageIndex }: Props) {
  const { report, selectedElementIds, selectElement, setActivePage } = useReportStore();
  const { zoom, showGrid } = useUIStore();

  if (!report) return null;

  const dims = PAGE_DIMENSIONS[report.pageSize];
  const margin = report.globalStyles.pageMargin;
  const selectedSet = new Set(selectedElementIds);

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      selectElement(null);
    }
    if (!isActive) {
      setActivePage(page.id);
    }
  };

  const gridSize = 24;
  const gridPattern = showGrid
    ? `repeating-linear-gradient(0deg, transparent, transparent ${gridSize - 1}px, #f0f0f0 ${gridSize - 1}px, #f0f0f0 ${gridSize}px), repeating-linear-gradient(90deg, transparent, transparent ${gridSize - 1}px, #f0f0f0 ${gridSize - 1}px, #f0f0f0 ${gridSize}px)`
    : undefined;

  const pageNum = pageIndex + 1;
  const showHeader = !!report.headerConfig && pageNum >= (report.headerConfig.startPage ?? 1);
  const showFooter = !!report.footerConfig && pageNum >= (report.footerConfig.startPage ?? 1);
  const pageNumConfig = report.pageNumberConfig || { position: 'header-right', format: 'page-of-total' };
  const totalPages = report.pages.length;
  let pageNumText = '';
  if (pageNumConfig.position !== 'none') {
    if (pageNumConfig.format === 'page-of-total') pageNumText = `Page ${pageNum} of ${totalPages}`;
    else if (pageNumConfig.format === 'page-only') pageNumText = `${pageNum}`;
    else if (pageNumConfig.format === 'custom' && pageNumConfig.customFormat) {
      pageNumText = pageNumConfig.customFormat.replace('{page}', String(pageNum)).replace('{total}', String(totalPages));
    }
  }

  const pageNumInHeader = pageNumConfig.position.startsWith('header') && showHeader;
  const pageNumInFooter = pageNumConfig.position.startsWith('footer') && showFooter;
  const pageNumAlign = pageNumConfig.position.endsWith('left') ? 'left' : pageNumConfig.position.endsWith('center') ? 'center' : 'right';

  return (
    <div className="relative mb-8" style={{ width: dims.width * zoom }}>
      <div className="absolute -top-6 left-0 text-xs text-gray-400 select-none">
        Page {pageIndex + 1}
      </div>
      <div
        onClick={handleCanvasClick}
        style={{
          width: dims.width,
          height: dims.height,
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
          backgroundColor: report.globalStyles.backgroundColor,
          backgroundImage: gridPattern,
          position: 'relative',
          boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
          border: isActive ? '2px solid #3b82f6' : '2px solid transparent',
          overflow: 'hidden',
          fontFamily: report.globalStyles.fontFamily,
          fontSize: report.globalStyles.baseFontSize,
          lineHeight: report.globalStyles.lineHeight,
        }}
      >
        {/* Header zone */}
        {showHeader && report.headerConfig && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: report.headerConfig.height,
              borderBottom: '1px dashed #c7d2fe',
              backgroundColor: 'rgba(199, 210, 254, 0.08)',
              zIndex: 900,
            }}
            onClick={(e) => { if (e.target === e.currentTarget) selectElement(null); }}
          >
            {/* Header label */}
            <div style={{ position: 'absolute', top: 2, left: 4, fontSize: 9, color: '#a5b4fc', pointerEvents: 'none', userSelect: 'none', zIndex: 999 }}>
              HEADER
            </div>
            {report.headerConfig.elements.map(el => (
              <HeaderFooterElement
                key={el.id}
                element={el}
                zone="header"
                isSelected={selectedSet.has(el.id)}
                zoom={zoom}
                zoneHeight={report.headerConfig!.height}
                pageWidth={dims.width}
              />
            ))}
            {/* Page number in header */}
            {pageNumInHeader && pageNumText && (
              <div style={{
                position: 'absolute',
                top: 22,
                left: pageNumAlign === 'left' ? margin.left : undefined,
                right: pageNumAlign === 'right' ? margin.right : undefined,
                width: pageNumAlign === 'center' ? '100%' : undefined,
                textAlign: pageNumAlign as 'left' | 'center' | 'right',
                fontSize: 10,
                color: '#999',
                pointerEvents: 'none',
                userSelect: 'none',
              }}>
                {pageNumText}
              </div>
            )}
          </div>
        )}

        {/* Margin guides */}
        <div
          style={{
            position: 'absolute',
            top: margin.top, left: margin.left,
            right: margin.right, bottom: margin.bottom,
            border: '1px dashed #e2e8f0',
            pointerEvents: 'none',
          }}
        />

        {/* Page elements */}
        {page.elements.map(el => (
          <DraggableElement
            key={el.id}
            element={el}
            isSelected={selectedSet.has(el.id)}
            zoom={zoom}
          />
        ))}

        {/* Footer zone */}
        {showFooter && report.footerConfig && (
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: report.footerConfig.height,
              borderTop: '1px dashed #c7d2fe',
              backgroundColor: 'rgba(199, 210, 254, 0.08)',
              zIndex: 900,
            }}
            onClick={(e) => { if (e.target === e.currentTarget) selectElement(null); }}
          >
            <div style={{ position: 'absolute', top: 2, left: 4, fontSize: 9, color: '#a5b4fc', pointerEvents: 'none', userSelect: 'none', zIndex: 999 }}>
              FOOTER
            </div>
            {report.footerConfig.elements.map(el => (
              <HeaderFooterElement
                key={el.id}
                element={el}
                zone="footer"
                isSelected={selectedSet.has(el.id)}
                zoom={zoom}
                zoneHeight={report.footerConfig!.height}
                pageWidth={dims.width}
              />
            ))}
            {/* Page number in footer */}
            {pageNumInFooter && pageNumText && (
              <div style={{
                position: 'absolute',
                bottom: 4,
                left: pageNumAlign === 'left' ? margin.left : undefined,
                right: pageNumAlign === 'right' ? margin.right : undefined,
                width: pageNumAlign === 'center' ? '100%' : undefined,
                textAlign: pageNumAlign as 'left' | 'center' | 'right',
                fontSize: 10,
                color: '#999',
                pointerEvents: 'none',
                userSelect: 'none',
              }}>
                {pageNumText}
              </div>
            )}
          </div>
        )}

        {/* Page number when no header/footer, or position is 'none' but shown standalone */}
        {!pageNumInHeader && !pageNumInFooter && pageNumConfig.position !== 'none' && pageNumText && (
          <div style={{
            position: 'absolute',
            bottom: 16,
            right: 24,
            fontSize: 10,
            color: '#999',
            pointerEvents: 'none',
          }}>
            {pageNumText}
          </div>
        )}
      </div>
    </div>
  );
}
