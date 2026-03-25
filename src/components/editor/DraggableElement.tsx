'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import type { PageElement } from '@/lib/types';
import { PAGE_DIMENSIONS } from '@/lib/types';
import { useReportStore } from '@/stores/reportStore';
import ElementRenderer from './ElementRenderer';

interface Props {
  element: PageElement;
  isSelected: boolean;
  zoom: number;
}

type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

const SNAP_THRESHOLD = 6;

interface SnapLine {
  orientation: 'horizontal' | 'vertical';
  position: number;
}

export default function DraggableElement({ element, isSelected, zoom }: Props) {
  const {
    report, activePageId, selectedElementIds, selectElement, updateElement, deleteElement,
    copySelected, moveSelected, pushHistory,
  } = useReportStore();
  const elRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [snapLines, setSnapLines] = useState<SnapLine[]>([]);
  const dragStart = useRef({ x: 0, y: 0, elX: 0, elY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, elX: 0, elY: 0, elW: 0, elH: 0, handle: '' as ResizeHandle });
  const lastDragPos = useRef({ x: 0, y: 0 });

  const isMultiSelected = selectedElementIds.length > 1 && isSelected;

  const getSnapTargets = useCallback(() => {
    if (!report || !activePageId) return { horizontal: [] as number[], vertical: [] as number[] };
    const page = report.pages.find(p => p.id === activePageId);
    if (!page) return { horizontal: [], vertical: [] };

    const dims = PAGE_DIMENSIONS[report.pageSize];
    const margin = report.globalStyles.pageMargin;
    const horizontal: number[] = [0, dims.height, Math.round(dims.height / 2), margin.top, dims.height - margin.bottom];
    const vertical: number[] = [0, dims.width, Math.round(dims.width / 2), margin.left, dims.width - margin.right];

    const selectedSet = new Set(selectedElementIds);
    for (const el of page.elements) {
      if (el.id === element.id || selectedSet.has(el.id)) continue;
      horizontal.push(el.y, el.y + el.height, el.y + Math.round(el.height / 2));
      vertical.push(el.x, el.x + el.width, el.x + Math.round(el.width / 2));
    }

    return { horizontal, vertical };
  }, [report, activePageId, element.id, selectedElementIds]);

  const snapPosition = useCallback((x: number, y: number, w: number, h: number) => {
    const targets = getSnapTargets();
    const lines: SnapLine[] = [];
    let snappedX = x;
    let snappedY = y;

    const xEdges = [x, x + w, x + Math.round(w / 2)];
    const yEdges = [y, y + h, y + Math.round(h / 2)];

    for (const edge of xEdges) {
      for (const target of targets.vertical) {
        if (Math.abs(edge - target) < SNAP_THRESHOLD) {
          snappedX = x + (target - edge);
          lines.push({ orientation: 'vertical', position: target });
          break;
        }
      }
    }

    for (const edge of yEdges) {
      for (const target of targets.horizontal) {
        if (Math.abs(edge - target) < SNAP_THRESHOLD) {
          snappedY = y + (target - edge);
          lines.push({ orientation: 'horizontal', position: target });
          break;
        }
      }
    }

    return { x: snappedX, y: snappedY, lines };
  }, [getSnapTargets]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (element.locked) return;
    e.stopPropagation();

    // Shift+click for additive selection
    const additive = e.shiftKey;
    selectElement(element.id, additive);

    const target = e.target as HTMLElement;
    if (target.closest('.tiptap') && isSelected) return;

    pushHistory();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, elX: element.x, elY: element.y };
    lastDragPos.current = { x: element.x, y: element.y };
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
        const rawX = Math.round(dragStart.current.elX + dx);
        const rawY = Math.round(dragStart.current.elY + dy);

        if (isMultiSelected) {
          // Move all selected elements by delta from last position
          const moveDx = rawX - lastDragPos.current.x;
          const moveDy = rawY - lastDragPos.current.y;
          if (moveDx !== 0 || moveDy !== 0) {
            moveSelected(moveDx, moveDy);
            lastDragPos.current = { x: rawX, y: rawY };
          }
        } else {
          const snapped = snapPosition(rawX, rawY, element.width, element.height);
          setSnapLines(snapped.lines);
          updateElement(element.id, { x: snapped.x, y: snapped.y });
        }
      }

      if (isResizing) {
        const s = resizeStart.current;
        const dx = (e.clientX - s.x) / zoom;
        const dy = (e.clientY - s.y) / zoom;
        let { elX: newX, elY: newY, elW: newW, elH: newH } = s;

        if (s.handle.includes('e')) newW = Math.max(30, s.elW + dx);
        if (s.handle.includes('w')) { newW = Math.max(30, s.elW - dx); newX = s.elX + (s.elW - newW); }
        if (s.handle.includes('s')) newH = Math.max(20, s.elH + dy);
        if (s.handle.includes('n')) { newH = Math.max(20, s.elH - dy); newY = s.elY + (s.elH - newH); }

        updateElement(element.id, {
          x: Math.round(newX), y: Math.round(newY),
          width: Math.round(newW), height: Math.round(newH),
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setSnapLines([]);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, isMultiSelected, element.id, element.width, element.height, updateElement, moveSelected, zoom, snapPosition]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isSelected) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.target as HTMLElement)?.closest?.('.tiptap')) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteElement(element.id);
      }
      if (e.key === 'ArrowUp') { e.preventDefault(); updateElement(element.id, { y: element.y - (e.shiftKey ? 10 : 1) }); }
      if (e.key === 'ArrowDown') { e.preventDefault(); updateElement(element.id, { y: element.y + (e.shiftKey ? 10 : 1) }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); updateElement(element.id, { x: element.x - (e.shiftKey ? 10 : 1) }); }
      if (e.key === 'ArrowRight') { e.preventDefault(); updateElement(element.id, { x: element.x + (e.shiftKey ? 10 : 1) }); }

      if ((e.metaKey || e.ctrlKey) && e.key === 'c') {
        e.preventDefault();
        copySelected();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSelected, element, deleteElement, updateElement, copySelected]);

  const handles: ResizeHandle[] = ['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'];
  const handlePositions: Record<ResizeHandle, React.CSSProperties> = {
    nw: { top: -4, left: -4, cursor: 'nw-resize' },
    ne: { top: -4, right: -4, cursor: 'ne-resize' },
    sw: { bottom: -4, left: -4, cursor: 'sw-resize' },
    se: { bottom: -4, right: -4, cursor: 'se-resize' },
    n: { top: -4, left: '50%', transform: 'translateX(-50%)', cursor: 'n-resize' },
    s: { bottom: -4, left: '50%', transform: 'translateX(-50%)', cursor: 's-resize' },
    e: { top: '50%', right: -4, transform: 'translateY(-50%)', cursor: 'e-resize' },
    w: { top: '50%', left: -4, transform: 'translateY(-50%)', cursor: 'w-resize' },
  };

  return (
    <>
      {isDragging && !isMultiSelected && snapLines.map((line, i) => (
        <div
          key={i}
          style={{
            position: 'absolute', zIndex: 9999, pointerEvents: 'none',
            ...(line.orientation === 'vertical'
              ? { left: line.position, top: 0, width: 1, height: '100%', borderLeft: '1px dashed #3b82f6' }
              : { top: line.position, left: 0, height: 1, width: '100%', borderTop: '1px dashed #3b82f6' }
            ),
          }}
        />
      ))}

      <div
        ref={elRef}
        onMouseDown={handleMouseDown}
        style={{
          position: 'absolute',
          left: element.x, top: element.y,
          width: element.width, height: element.height,
          zIndex: element.zIndex,
          outline: isSelected ? `2px solid ${isMultiSelected ? '#8b5cf6' : '#3b82f6'}` : 'none',
          cursor: isDragging ? 'grabbing' : element.locked ? 'default' : 'grab',
          userSelect: isDragging || isResizing ? 'none' : 'auto',
        }}
      >
        <ElementRenderer element={element} isSelected={isSelected} />

        {isSelected && !element.locked && !isMultiSelected && handles.map(h => (
          <div
            key={h}
            onMouseDown={(e) => handleResizeStart(e, h)}
            style={{
              position: 'absolute', width: 8, height: 8,
              backgroundColor: '#3b82f6', border: '1px solid white', borderRadius: 2,
              ...handlePositions[h],
            }}
          />
        ))}
      </div>
    </>
  );
}
