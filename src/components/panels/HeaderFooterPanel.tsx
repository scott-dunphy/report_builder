'use client';

import { useReportStore } from '@/stores/reportStore';
import { createTextElement, createImageElement, createShapeElement } from '@/lib/defaults';
import { PAGE_DIMENSIONS } from '@/lib/types';
import type { PageNumberPosition } from '@/lib/types';

export default function HeaderFooterPanel() {
  const { report } = useReportStore();

  if (!report) return null;

  const pageNumConfig = report.pageNumberConfig || { position: 'header-right' as PageNumberPosition, format: 'page-of-total' as const };

  const toggleHeader = () => {
    const store = useReportStore.getState();
    if (!store.report) return;
    store.pushHistory();
    if (store.report.headerConfig) {
      useReportStore.setState({
        report: { ...store.report, headerConfig: null, updatedAt: new Date().toISOString() },
      });
    } else {
      useReportStore.setState({
        report: {
          ...store.report,
          headerConfig: {
            height: 60,
            startPage: 2,
            elements: [
              createTextElement({ x: 24, y: 20, width: 300, height: 20, content: '<p><strong>Report Header</strong></p>', fontSize: 10, padding: 2, zIndex: 1 }),
            ],
          },
          updatedAt: new Date().toISOString(),
        },
      });
    }
  };

  const toggleFooter = () => {
    const store = useReportStore.getState();
    if (!store.report) return;
    store.pushHistory();
    if (store.report.footerConfig) {
      useReportStore.setState({
        report: { ...store.report, footerConfig: null, updatedAt: new Date().toISOString() },
      });
    } else {
      useReportStore.setState({
        report: {
          ...store.report,
          footerConfig: {
            height: 40,
            startPage: 2,
            elements: [
              createTextElement({ x: 24, y: 16, width: 300, height: 20, content: '<p>Confidential</p>', fontSize: 10, color: '#999', padding: 2, zIndex: 1 }),
            ],
          },
          updatedAt: new Date().toISOString(),
        },
      });
    }
  };

  const updateHeaderHeight = (height: number) => {
    const store = useReportStore.getState();
    if (!store.report?.headerConfig) return;
    useReportStore.setState({
      report: {
        ...store.report,
        headerConfig: { ...store.report.headerConfig, height },
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const updateFooterHeight = (height: number) => {
    const store = useReportStore.getState();
    if (!store.report?.footerConfig) return;
    useReportStore.setState({
      report: {
        ...store.report,
        footerConfig: { ...store.report.footerConfig, height },
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const addHeaderText = () => {
    const store = useReportStore.getState();
    store.addHeaderElement(createTextElement({ x: 24, y: 20, width: 200, height: 20, content: '<p>Header text</p>', fontSize: 10, padding: 2, zIndex: 1 }));
  };

  const addHeaderImage = () => {
    const store = useReportStore.getState();
    const h = store.report?.headerConfig?.height ?? 60;
    const imgHeight = 40;
    const y = h - imgHeight - 4;
    store.addHeaderElement(createImageElement({ x: 24, y, width: 120, height: imgHeight, zIndex: 1 }));
  };

  const addHeaderDivider = () => {
    const store = useReportStore.getState();
    const r = store.report;
    if (!r) return;
    const h = r.headerConfig?.height ?? 60;
    const m = r.globalStyles.pageMargin;
    const dims = PAGE_DIMENSIONS[r.pageSize];
    store.addHeaderElement(createShapeElement('divider', { x: m.left, y: h - 2, width: dims.width - m.left - m.right, height: 2, zIndex: 1 }));
  };

  const addFooterText = () => {
    const store = useReportStore.getState();
    const h = store.report?.footerConfig?.height ?? 40;
    const elHeight = 20;
    const y = h - elHeight - 4;
    store.addFooterElement(createTextElement({ x: 24, y, width: 200, height: elHeight, content: '<p>Footer text</p>', fontSize: 10, padding: 2, zIndex: 1 }));
  };

  const addFooterImage = () => {
    const store = useReportStore.getState();
    const h = store.report?.footerConfig?.height ?? 40;
    const imgHeight = 30;
    const y = h - imgHeight - 4;
    store.addFooterElement(createImageElement({ x: 24, y, width: 100, height: imgHeight, zIndex: 1 }));
  };

  const addFooterDivider = () => {
    const store = useReportStore.getState();
    const r = store.report;
    if (!r) return;
    const m = r.globalStyles.pageMargin;
    const dims = PAGE_DIMENSIONS[r.pageSize];
    store.addFooterElement(createShapeElement('divider', { x: m.left, y: 0, width: dims.width - m.left - m.right, height: 2, zIndex: 1 }));
  };

  const { updatePageNumberConfig } = useReportStore();

  return (
    <div className="space-y-4">
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Header & Footer</p>

      {/* Header */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={!!report.headerConfig} onChange={toggleHeader} />
          <span className="text-gray-600 font-medium">Header</span>
        </label>
        {report.headerConfig && (
          <>
            <label className="flex items-center justify-between text-xs pl-6">
              <span className="text-gray-500">Height (px)</span>
              <input
                type="number" value={report.headerConfig.height}
                onChange={e => updateHeaderHeight(Number(e.target.value))}
                min={20} max={200}
                className="w-16 px-2 py-1 border border-gray-200 rounded text-right"
              />
            </label>
            <label className="flex items-center justify-between text-xs pl-6">
              <span className="text-gray-500">Start on page</span>
              <input
                type="number" value={report.headerConfig.startPage ?? 1}
                onChange={e => {
                  const s = useReportStore.getState();
                  if (!s.report?.headerConfig) return;
                  useReportStore.setState({
                    report: { ...s.report, headerConfig: { ...s.report.headerConfig, startPage: Math.max(1, Number(e.target.value)) }, updatedAt: new Date().toISOString() },
                  });
                }}
                min={1}
                className="w-16 px-2 py-1 border border-gray-200 rounded text-right"
              />
            </label>
            <div className="flex gap-1 pl-6">
              <button onClick={addHeaderText} className="text-[10px] px-2 py-1 bg-gray-50 hover:bg-gray-100 rounded border border-gray-200">+ Text</button>
              <button onClick={addHeaderImage} className="text-[10px] px-2 py-1 bg-gray-50 hover:bg-gray-100 rounded border border-gray-200">+ Image</button>
              <button onClick={addHeaderDivider} className="text-[10px] px-2 py-1 bg-gray-50 hover:bg-gray-100 rounded border border-gray-200">+ Divider</button>
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={!!report.footerConfig} onChange={toggleFooter} />
          <span className="text-gray-600 font-medium">Footer</span>
        </label>
        {report.footerConfig && (
          <>
            <label className="flex items-center justify-between text-xs pl-6">
              <span className="text-gray-500">Height (px)</span>
              <input
                type="number" value={report.footerConfig.height}
                onChange={e => updateFooterHeight(Number(e.target.value))}
                min={20} max={200}
                className="w-16 px-2 py-1 border border-gray-200 rounded text-right"
              />
            </label>
            <label className="flex items-center justify-between text-xs pl-6">
              <span className="text-gray-500">Start on page</span>
              <input
                type="number" value={report.footerConfig.startPage ?? 1}
                onChange={e => {
                  const s = useReportStore.getState();
                  if (!s.report?.footerConfig) return;
                  useReportStore.setState({
                    report: { ...s.report, footerConfig: { ...s.report.footerConfig, startPage: Math.max(1, Number(e.target.value)) }, updatedAt: new Date().toISOString() },
                  });
                }}
                min={1}
                className="w-16 px-2 py-1 border border-gray-200 rounded text-right"
              />
            </label>
            <div className="flex gap-1 pl-6">
              <button onClick={addFooterText} className="text-[10px] px-2 py-1 bg-gray-50 hover:bg-gray-100 rounded border border-gray-200">+ Text</button>
              <button onClick={addFooterImage} className="text-[10px] px-2 py-1 bg-gray-50 hover:bg-gray-100 rounded border border-gray-200">+ Image</button>
              <button onClick={addFooterDivider} className="text-[10px] px-2 py-1 bg-gray-50 hover:bg-gray-100 rounded border border-gray-200">+ Divider</button>
            </div>
          </>
        )}
      </div>

      {/* Page Numbers */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Page Numbers</p>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-gray-600">Position</span>
          <select
            value={pageNumConfig.position}
            onChange={e => updatePageNumberConfig({ position: e.target.value as PageNumberPosition })}
            className="px-2 py-1.5 border border-gray-200 rounded"
          >
            <option value="none">None</option>
            <optgroup label="Header">
              <option value="header-left">Header - Left</option>
              <option value="header-center">Header - Center</option>
              <option value="header-right">Header - Right</option>
            </optgroup>
            <optgroup label="Footer">
              <option value="footer-left">Footer - Left</option>
              <option value="footer-center">Footer - Center</option>
              <option value="footer-right">Footer - Right</option>
            </optgroup>
          </select>
        </label>
        {pageNumConfig.position !== 'none' && (
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-gray-600">Format</span>
            <select
              value={pageNumConfig.format}
              onChange={e => updatePageNumberConfig({ format: e.target.value as 'page-of-total' | 'page-only' | 'custom' })}
              className="px-2 py-1.5 border border-gray-200 rounded"
            >
              <option value="page-of-total">Page 1 of 5</option>
              <option value="page-only">1</option>
              <option value="custom">Custom</option>
            </select>
          </label>
        )}
        {pageNumConfig.position !== 'none' && pageNumConfig.format === 'custom' && (
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-gray-600">Custom Format</span>
            <input
              type="text"
              value={pageNumConfig.customFormat || ''}
              onChange={e => updatePageNumberConfig({ customFormat: e.target.value })}
              placeholder="{page} / {total}"
              className="px-2 py-1 border border-gray-200 rounded text-xs font-mono"
            />
            <span className="text-[10px] text-gray-400">Use {'{page}'} and {'{total}'} as placeholders</span>
          </label>
        )}
      </div>

      <p className="text-[10px] text-gray-400">
        Headers and footers appear on every page. Click elements in the header/footer zone on the canvas to edit them directly.
      </p>
    </div>
  );
}
