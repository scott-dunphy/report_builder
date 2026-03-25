import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type { ReportTemplate, Page, PageElement, GlobalStyles, PageNumberConfig } from '@/lib/types';
import { createReport, createPage } from '@/lib/defaults';
import { PAGE_DIMENSIONS } from '@/lib/types';

interface ReportState {
  report: ReportTemplate | null;
  activePageId: string | null;
  selectedElementIds: string[];
  clipboard: PageElement[];
  history: ReportTemplate[];
  historyIndex: number;

  // Compat getter
  selectedElementId: string | null;

  // Report actions
  newReport: (name: string) => void;
  loadReport: (report: ReportTemplate) => void;
  updateGlobalStyles: (styles: Partial<GlobalStyles>) => void;

  // Page actions
  addPage: () => void;
  deletePage: (pageId: string) => void;
  setActivePage: (pageId: string) => void;
  reorderPages: (fromIndex: number, toIndex: number) => void;

  // Element actions
  addElement: (element: PageElement) => void;
  updateElement: (elementId: string, updates: Partial<PageElement>) => void;
  deleteElement: (elementId: string) => void;
  selectElement: (elementId: string | null, additive?: boolean) => void;
  selectAllOnPage: () => void;
  duplicateElement: (elementId: string) => void;
  deleteSelected: () => void;

  // Copy/Paste
  copyElement: (elementId: string) => void;
  copySelected: () => void;
  pasteElement: () => void;

  // Layer ordering
  bringToFront: (elementId: string) => void;
  sendToBack: (elementId: string) => void;
  bringForward: (elementId: string) => void;
  sendBackward: (elementId: string) => void;

  // Alignment
  alignElement: (elementId: string, alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom' | 'h-center' | 'v-center') => void;
  alignSelected: (alignment: 'left' | 'right' | 'top' | 'bottom' | 'h-center' | 'v-center' | 'distribute-h' | 'distribute-v') => void;

  // Multi-element move
  moveSelected: (dx: number, dy: number) => void;

  // Header/Footer element actions
  updateHeaderElement: (elementId: string, updates: Partial<PageElement>) => void;
  updateFooterElement: (elementId: string, updates: Partial<PageElement>) => void;
  addHeaderElement: (element: PageElement) => void;
  addFooterElement: (element: PageElement) => void;
  deleteHeaderElement: (elementId: string) => void;
  deleteFooterElement: (elementId: string) => void;
  updatePageNumberConfig: (config: Partial<PageNumberConfig>) => void;

  // History
  undo: () => void;
  redo: () => void;
  pushHistory: () => void;
}

function getMaxZIndex(pages: Page[]): number {
  let max = 0;
  for (const page of pages) {
    for (const el of page.elements) {
      if (el.zIndex > max) max = el.zIndex;
    }
  }
  return max;
}

function findElements(pages: Page[], ids: string[]): PageElement[] {
  const idSet = new Set(ids);
  const found: PageElement[] = [];
  for (const page of pages) {
    for (const el of page.elements) {
      if (idSet.has(el.id)) found.push(el);
    }
  }
  return found;
}

export const useReportStore = create<ReportState>()(
  persist(
    (set, get) => ({
      report: null,
      activePageId: null,
      selectedElementIds: [],
      clipboard: [],
      history: [],
      historyIndex: -1,

      // Compat: returns first selected or null
      get selectedElementId() {
        const ids = get().selectedElementIds;
        return ids.length > 0 ? ids[0] : null;
      },

      newReport: (name) => {
        const report = createReport(name);
        set({
          report,
          activePageId: report.pages[0].id,
          selectedElementIds: [],
          history: [JSON.parse(JSON.stringify(report))],
          historyIndex: 0,
        });
      },

      loadReport: (report) => {
        set({
          report: JSON.parse(JSON.stringify(report)),
          activePageId: report.pages[0]?.id || null,
          selectedElementIds: [],
          history: [JSON.parse(JSON.stringify(report))],
          historyIndex: 0,
        });
      },

      updateGlobalStyles: (styles) => {
        const { report } = get();
        if (!report) return;
        get().pushHistory();
        set({
          report: {
            ...report,
            globalStyles: { ...report.globalStyles, ...styles },
            updatedAt: new Date().toISOString(),
          },
        });
      },

      addPage: () => {
        const { report } = get();
        if (!report) return;
        get().pushHistory();
        const page = createPage(report.pages.length);
        set({
          report: { ...report, pages: [...report.pages, page], updatedAt: new Date().toISOString() },
          activePageId: page.id,
        });
      },

      deletePage: (pageId) => {
        const { report, activePageId } = get();
        if (!report || report.pages.length <= 1) return;
        get().pushHistory();
        const pages = report.pages.filter(p => p.id !== pageId);
        pages.forEach((p, i) => (p.sortOrder = i));
        set({
          report: { ...report, pages, updatedAt: new Date().toISOString() },
          activePageId: activePageId === pageId ? pages[0].id : activePageId,
          selectedElementIds: [],
        });
      },

      setActivePage: (pageId) => {
        set({ activePageId: pageId, selectedElementIds: [] });
      },

      reorderPages: (fromIndex, toIndex) => {
        const { report } = get();
        if (!report) return;
        get().pushHistory();
        const pages = [...report.pages];
        const [moved] = pages.splice(fromIndex, 1);
        pages.splice(toIndex, 0, moved);
        pages.forEach((p, i) => (p.sortOrder = i));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      addElement: (element) => {
        const { report, activePageId } = get();
        if (!report || !activePageId) return;
        get().pushHistory();
        const pages = report.pages.map(p =>
          p.id === activePageId ? { ...p, elements: [...p.elements, element] } : p
        );
        set({
          report: { ...report, pages, updatedAt: new Date().toISOString() },
          selectedElementIds: [element.id],
        });
      },

      updateElement: (elementId, updates) => {
        const { report } = get();
        if (!report) return;
        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.map(el =>
            el.id === elementId ? { ...el, ...updates } as PageElement : el
          ),
        }));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      deleteElement: (elementId) => {
        const { report, selectedElementIds } = get();
        if (!report) return;
        get().pushHistory();
        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.filter(el => el.id !== elementId),
        }));
        set({
          report: { ...report, pages, updatedAt: new Date().toISOString() },
          selectedElementIds: selectedElementIds.filter(id => id !== elementId),
        });
      },

      deleteSelected: () => {
        const { report, selectedElementIds } = get();
        if (!report || selectedElementIds.length === 0) return;
        get().pushHistory();
        const idSet = new Set(selectedElementIds);
        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.filter(el => !idSet.has(el.id)),
        }));
        set({
          report: { ...report, pages, updatedAt: new Date().toISOString() },
          selectedElementIds: [],
        });
      },

      selectElement: (elementId, additive = false) => {
        if (!elementId) {
          set({ selectedElementIds: [] });
          return;
        }
        if (additive) {
          const { selectedElementIds } = get();
          if (selectedElementIds.includes(elementId)) {
            set({ selectedElementIds: selectedElementIds.filter(id => id !== elementId) });
          } else {
            set({ selectedElementIds: [...selectedElementIds, elementId] });
          }
        } else {
          set({ selectedElementIds: [elementId] });
        }
      },

      selectAllOnPage: () => {
        const { report, activePageId } = get();
        if (!report || !activePageId) return;
        const page = report.pages.find(p => p.id === activePageId);
        if (!page) return;
        set({ selectedElementIds: page.elements.map(e => e.id) });
      },

      duplicateElement: (elementId) => {
        const { report, activePageId } = get();
        if (!report || !activePageId) return;
        const page = report.pages.find(p => p.id === activePageId);
        const el = page?.elements.find(e => e.id === elementId);
        if (!el) return;
        get().pushHistory();
        const clone = { ...JSON.parse(JSON.stringify(el)), id: uuidv4(), x: el.x + 20, y: el.y + 20 };
        const pages = report.pages.map(p =>
          p.id === activePageId ? { ...p, elements: [...p.elements, clone] } : p
        );
        set({
          report: { ...report, pages, updatedAt: new Date().toISOString() },
          selectedElementIds: [clone.id],
        });
      },

      // Copy/Paste
      copyElement: (elementId) => {
        const { report } = get();
        if (!report) return;
        for (const page of report.pages) {
          const el = page.elements.find(e => e.id === elementId);
          if (el) {
            set({ clipboard: [JSON.parse(JSON.stringify(el))] });
            return;
          }
        }
      },

      copySelected: () => {
        const { report, selectedElementIds } = get();
        if (!report || selectedElementIds.length === 0) return;
        const els = findElements(report.pages, selectedElementIds);
        set({ clipboard: JSON.parse(JSON.stringify(els)) });
      },

      pasteElement: () => {
        const { clipboard, report, activePageId } = get();
        if (!clipboard || clipboard.length === 0 || !report || !activePageId) return;
        get().pushHistory();
        const maxZ = getMaxZIndex(report.pages);
        const newIds: string[] = [];
        const pasted = clipboard.map((el, i) => {
          const id = uuidv4();
          newIds.push(id);
          return { ...JSON.parse(JSON.stringify(el)), id, x: el.x + 20, y: el.y + 20, zIndex: maxZ + 1 + i } as PageElement;
        });
        const pages = report.pages.map(p =>
          p.id === activePageId ? { ...p, elements: [...p.elements, ...pasted] } : p
        );
        set({
          report: { ...report, pages, updatedAt: new Date().toISOString() },
          selectedElementIds: newIds,
        });
      },

      // Layer ordering
      bringToFront: (elementId) => {
        const { report } = get();
        if (!report) return;
        get().pushHistory();
        const maxZ = getMaxZIndex(report.pages);
        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.map(el =>
            el.id === elementId ? { ...el, zIndex: maxZ + 1 } as PageElement : el
          ),
        }));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      sendToBack: (elementId) => {
        const { report } = get();
        if (!report) return;
        get().pushHistory();
        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.map(el => {
            if (el.id === elementId) return { ...el, zIndex: 0 } as PageElement;
            return { ...el, zIndex: el.zIndex + 1 } as PageElement;
          }),
        }));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      bringForward: (elementId) => {
        const { report } = get();
        if (!report) return;
        get().pushHistory();
        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.map(el =>
            el.id === elementId ? { ...el, zIndex: el.zIndex + 1 } as PageElement : el
          ),
        }));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      sendBackward: (elementId) => {
        const { report } = get();
        if (!report) return;
        get().pushHistory();
        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.map(el =>
            el.id === elementId ? { ...el, zIndex: Math.max(0, el.zIndex - 1) } as PageElement : el
          ),
        }));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      // Single element alignment to page
      alignElement: (elementId, alignment) => {
        const { report } = get();
        if (!report) return;
        const dims = PAGE_DIMENSIONS[report.pageSize];
        const margin = report.globalStyles.pageMargin;

        let element: PageElement | undefined;
        for (const page of report.pages) {
          element = page.elements.find(e => e.id === elementId);
          if (element) break;
        }
        if (!element) return;

        get().pushHistory();
        const updates: Partial<PageElement> = {};

        switch (alignment) {
          case 'left': updates.x = margin.left; break;
          case 'center': case 'h-center': updates.x = Math.round((dims.width - element.width) / 2); break;
          case 'right': updates.x = dims.width - margin.right - element.width; break;
          case 'top': updates.y = margin.top; break;
          case 'middle': case 'v-center': updates.y = Math.round((dims.height - element.height) / 2); break;
          case 'bottom': updates.y = dims.height - margin.bottom - element.height; break;
        }

        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.map(el =>
            el.id === elementId ? { ...el, ...updates } as PageElement : el
          ),
        }));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      // Multi-element alignment relative to each other
      alignSelected: (alignment) => {
        const { report, selectedElementIds } = get();
        if (!report || selectedElementIds.length < 2) return;

        const els = findElements(report.pages, selectedElementIds);
        if (els.length < 2) return;

        get().pushHistory();
        const idSet = new Set(selectedElementIds);

        let updates: Map<string, Partial<PageElement>> = new Map();

        switch (alignment) {
          case 'left': {
            const minX = Math.min(...els.map(e => e.x));
            els.forEach(e => updates.set(e.id, { x: minX }));
            break;
          }
          case 'right': {
            const maxRight = Math.max(...els.map(e => e.x + e.width));
            els.forEach(e => updates.set(e.id, { x: maxRight - e.width }));
            break;
          }
          case 'h-center': {
            const avgCx = els.reduce((s, e) => s + e.x + e.width / 2, 0) / els.length;
            els.forEach(e => updates.set(e.id, { x: Math.round(avgCx - e.width / 2) }));
            break;
          }
          case 'top': {
            const minY = Math.min(...els.map(e => e.y));
            els.forEach(e => updates.set(e.id, { y: minY }));
            break;
          }
          case 'bottom': {
            const maxBottom = Math.max(...els.map(e => e.y + e.height));
            els.forEach(e => updates.set(e.id, { y: maxBottom - e.height }));
            break;
          }
          case 'v-center': {
            const avgCy = els.reduce((s, e) => s + e.y + e.height / 2, 0) / els.length;
            els.forEach(e => updates.set(e.id, { y: Math.round(avgCy - e.height / 2) }));
            break;
          }
          case 'distribute-h': {
            const sorted = [...els].sort((a, b) => a.x - b.x);
            const totalWidth = sorted.reduce((s, e) => s + e.width, 0);
            const span = sorted[sorted.length - 1].x + sorted[sorted.length - 1].width - sorted[0].x;
            const gap = (span - totalWidth) / (sorted.length - 1);
            let currentX = sorted[0].x;
            sorted.forEach(e => {
              updates.set(e.id, { x: Math.round(currentX) });
              currentX += e.width + gap;
            });
            break;
          }
          case 'distribute-v': {
            const sorted = [...els].sort((a, b) => a.y - b.y);
            const totalHeight = sorted.reduce((s, e) => s + e.height, 0);
            const span = sorted[sorted.length - 1].y + sorted[sorted.length - 1].height - sorted[0].y;
            const gap = (span - totalHeight) / (sorted.length - 1);
            let currentY = sorted[0].y;
            sorted.forEach(e => {
              updates.set(e.id, { y: Math.round(currentY) });
              currentY += e.height + gap;
            });
            break;
          }
        }

        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.map(el => {
            const u = updates.get(el.id);
            return u ? { ...el, ...u } as PageElement : el;
          }),
        }));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      // Move all selected elements by delta
      moveSelected: (dx, dy) => {
        const { report, selectedElementIds } = get();
        if (!report || selectedElementIds.length === 0) return;
        const idSet = new Set(selectedElementIds);
        const pages = report.pages.map(p => ({
          ...p,
          elements: p.elements.map(el =>
            idSet.has(el.id) ? { ...el, x: el.x + dx, y: el.y + dy } as PageElement : el
          ),
        }));
        set({ report: { ...report, pages, updatedAt: new Date().toISOString() } });
      },

      updateHeaderElement: (elementId, updates) => {
        const { report } = get();
        if (!report?.headerConfig) return;
        const elements = report.headerConfig.elements.map(el =>
          el.id === elementId ? { ...el, ...updates } as PageElement : el
        );
        set({ report: { ...report, headerConfig: { ...report.headerConfig, elements }, updatedAt: new Date().toISOString() } });
      },

      updateFooterElement: (elementId, updates) => {
        const { report } = get();
        if (!report?.footerConfig) return;
        const elements = report.footerConfig.elements.map(el =>
          el.id === elementId ? { ...el, ...updates } as PageElement : el
        );
        set({ report: { ...report, footerConfig: { ...report.footerConfig, elements }, updatedAt: new Date().toISOString() } });
      },

      addHeaderElement: (element) => {
        const { report } = get();
        if (!report?.headerConfig) return;
        get().pushHistory();
        const elements = [...report.headerConfig.elements, element];
        set({ report: { ...report, headerConfig: { ...report.headerConfig, elements }, updatedAt: new Date().toISOString() } });
      },

      addFooterElement: (element) => {
        const { report } = get();
        if (!report?.footerConfig) return;
        get().pushHistory();
        const elements = [...report.footerConfig.elements, element];
        set({ report: { ...report, footerConfig: { ...report.footerConfig, elements }, updatedAt: new Date().toISOString() } });
      },

      deleteHeaderElement: (elementId) => {
        const { report } = get();
        if (!report?.headerConfig) return;
        get().pushHistory();
        const elements = report.headerConfig.elements.filter(el => el.id !== elementId);
        set({ report: { ...report, headerConfig: { ...report.headerConfig, elements }, updatedAt: new Date().toISOString() } });
      },

      deleteFooterElement: (elementId) => {
        const { report } = get();
        if (!report?.footerConfig) return;
        get().pushHistory();
        const elements = report.footerConfig.elements.filter(el => el.id !== elementId);
        set({ report: { ...report, footerConfig: { ...report.footerConfig, elements }, updatedAt: new Date().toISOString() } });
      },

      updatePageNumberConfig: (config) => {
        const { report } = get();
        if (!report) return;
        get().pushHistory();
        set({
          report: {
            ...report,
            pageNumberConfig: { ...(report.pageNumberConfig || { position: 'header-right', format: 'page-of-total' }), ...config },
            updatedAt: new Date().toISOString(),
          },
        });
      },

      pushHistory: () => {
        const { report, history, historyIndex } = get();
        if (!report) return;
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(JSON.parse(JSON.stringify(report)));
        if (newHistory.length > 50) newHistory.shift();
        set({ history: newHistory, historyIndex: newHistory.length - 1 });
      },

      undo: () => {
        const { history, historyIndex } = get();
        if (historyIndex <= 0) return;
        const newIndex = historyIndex - 1;
        const report = JSON.parse(JSON.stringify(history[newIndex]));
        set({ report, historyIndex: newIndex });
      },

      redo: () => {
        const { history, historyIndex } = get();
        if (historyIndex >= history.length - 1) return;
        const newIndex = historyIndex + 1;
        const report = JSON.parse(JSON.stringify(history[newIndex]));
        set({ report, historyIndex: newIndex });
      },
    }),
    {
      name: 'quarterly-report-active',
      partialize: (state) => ({
        report: state.report,
        activePageId: state.activePageId,
      }),
    }
  )
);
