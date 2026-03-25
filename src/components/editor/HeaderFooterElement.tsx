'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import type { PageElement } from '@/lib/types';
import { useReportStore } from '@/stores/reportStore';
import ElementRenderer from './ElementRenderer';

interface Props {
  element: PageElement;
  zone: 'header' | 'footer';
  isSelected: boolean;
  zoom: number;
  zoneHeight: number;
  pageWidth: number;
}

type ResizeHandle = 'e' | 'w' | 'se' | 'sw';

export default function HeaderFooterElement({ element, zone, isSelected, zoom, zoneHeight, pageWidth }: Props) {
  const { selectElement, deleteElement, pushHistory } = useReportStore();
  const updateFn = zone === 'header'
    ? useReportStore(s => s.updateHeaderElement)
    : useReportStore(s => s.updateFooterElement);
  const deleteFn = zone === 'header'
    ? useReportStore(s => s.deleteHeaderElement)
    : useReportStore(s => s.deleteFooterElement);

  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, elX: 0, elY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, elX: 0, elY: 0, elW: 0, elH: 0, handle: '' as ResizeHandle });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (element.locked) return;
    e.stopPropagation();
    selectElement(element.id);

    const target = e.target as HTMLElement;
    if (target.closest('.tiptap') && isSelected) return;

    pushHistory();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, elX: element.x, elY: element.y };
  }, [element, isSelected, selectElement, pushHistory]);

  const handleResizeStart = useCallback((e: React.MouseEvent, handle: ResizeHandle) => {
    if (element.locked) return;
    e.stopPropagation();
    e.preventDefault();
    pushHistory();
    setIsResizing(true);
    resizeStart.current = {
      x: e.clientX, y: e.clientY,
      elX: element.x, elY: element.y,
      elW: element.width, elH: element.height,
      handle,
    };
  }, [element, pushHistory]);

  useEffect(() => {
    if (!isDragging && !isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const dx = (e.clientX - dragStart.current.x) / zoom;
        const dy = (e.clientY - dragStart.current.y) / zoom;
        const newX = Math.max(0, Math.min(pageWidth - element.width, Math.round(dragStart.current.elX + dx)));
        const newY = Math.max(0, Math.min(zoneHeight - element.height, Math.round(dragStart.current.elY + dy)));
        updateFn(element.id, { x: newX, y: newY });
      }

      if (isResizing) {
        const s = resizeStart.current;
        const dx = (e.clientX - s.x) / zoom;
        const dy = (e.clientY - s.y) / zoom;
        let newX = s.elX, newW = s.elW, newH = s.elH;

        if (s.handle.includes('e')) newW = Math.max(30, s.elW + dx);
        if (s.handle.includes('w')) { newW = Math.max(30, s.elW - dx); newX = s.elX + (s.elW - newW); }
        if (s.handle.includes('s')) newH = Math.max(16, Math.min(zoneHeight - s.elY, s.elH + dy));

        updateFn(element.id, { x: Math.round(newX), width: Math.round(newW), height: Math.round(newH) });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, element.id, element.width, element.height, updateFn, zoom, zoneHeight, pageWidth]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isSelected) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.target as HTMLElement)?.closest?.('.tiptap')) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteFn(element.id);
        selectElement(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSelected, element.id, deleteFn, selectElement]);

  const handles: ResizeHandle[] = ['e', 'w', 'se', 'sw'];
  const handlePositions: Record<ResizeHandle, React.CSSProperties> = {
    e: { top: '50%', right: -4, transform: 'translateY(-50%)', cursor: 'e-resize' },
    w: { top: '50%', left: -4, transform: 'translateY(-50%)', cursor: 'w-resize' },
    se: { bottom: -4, right: -4, cursor: 'se-resize' },
    sw: { bottom: -4, left: -4, cursor: 'sw-resize' },
  };

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        position: 'absolute',
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
        zIndex: element.zIndex + 900,
        outline: isSelected ? '2px solid #6366f1' : 'none',
        cursor: isDragging ? 'grabbing' : element.locked ? 'default' : 'grab',
        userSelect: isDragging || isResizing ? 'none' : 'auto',
      }}
    >
      <ElementRenderer element={element} isSelected={isSelected} onUpdate={updateFn} />

      {isSelected && !element.locked && handles.map(h => (
        <div
          key={h}
          onMouseDown={(e) => handleResizeStart(e, h)}
          style={{
            position: 'absolute', width: 8, height: 8,
            backgroundColor: '#6366f1', border: '1px solid white', borderRadius: 2,
            ...handlePositions[h],
          }}
        />
      ))}
    </div>
  );
}
