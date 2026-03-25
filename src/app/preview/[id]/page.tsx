'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useReportStore } from '@/stores/reportStore';
import { PAGE_DIMENSIONS } from '@/lib/types';
import type { ReportTemplate, PageElement, TextElement, ImageElement, ChartElement, ShapeElement } from '@/lib/types';
import {
  BarChart, Bar, PieChart, Pie, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell,
  ResponsiveContainer,
} from 'recharts';

function PreviewChartBlock({ element }: { element: ChartElement }) {
  const { chartType, data, config } = element;
  const colors = config.colors;
  const dataKeys = data.length > 0
    ? Object.keys(data[0]).filter(k => k !== 'label' && typeof data[0][k] === 'number')
    : [];

  const formatValue = (val: number) => {
    return `${config.valuePrefix || ''}${val.toLocaleString()}${config.valueSuffix || ''}`;
  };

  if (chartType === 'pie' || chartType === 'donut') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey={dataKeys[0] || 'value'} nameKey="label" cx="50%" cy="50%"
            innerRadius={chartType === 'donut' ? '40%' : 0} outerRadius="70%"
            label={({ label, percent }) => `${label} ${(percent * 100).toFixed(0)}%`}>
            {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
          </Pie>
          {config.showLegend && <Legend />}
          <Tooltip formatter={formatValue} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === 'line') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          {config.showGrid && <CartesianGrid strokeDasharray="3 3" />}
          <XAxis dataKey="label" />
          <YAxis />
          <Tooltip formatter={formatValue} />
          {config.showLegend && <Legend />}
          {dataKeys.map((key, i) => (
            <Line key={key} type="monotone" dataKey={key} stroke={colors[i % colors.length]} strokeWidth={2} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
        {config.showGrid && <CartesianGrid strokeDasharray="3 3" />}
        <XAxis dataKey="label" />
        <YAxis />
        <Tooltip formatter={formatValue} />
        {config.showLegend && <Legend />}
        {dataKeys.map((key, i) => (
          <Bar key={key} dataKey={key} fill={colors[i % colors.length]}
            stackId={chartType === 'stacked-bar' ? 'stack' : undefined} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

function PreviewElement({ element }: { element: PageElement }) {
  const style: React.CSSProperties = {
    position: 'absolute',
    left: element.x,
    top: element.y,
    width: element.width,
    height: element.height,
    zIndex: element.zIndex,
  };

  switch (element.type) {
    case 'text': {
      const t = element as TextElement;
      return (
        <div style={{
          ...style,
          padding: t.padding ?? 8,
          fontSize: t.fontSize ?? 14,
          fontFamily: t.fontFamily,
          color: t.color,
          textAlign: t.textAlign,
          backgroundColor: t.backgroundColor || 'transparent',
          fontWeight: t.fontWeight,
          lineHeight: 1.5,
          columnCount: t.columns ?? 1,
          columnGap: t.columnGap ?? 24,
          columnRule: (t.columns ?? 1) > 1 ? '1px solid #e5e7eb' : 'none',
        }}
          dangerouslySetInnerHTML={{ __html: t.content }}
        />
      );
    }
    case 'image': {
      const img = element as ImageElement;
      return (
        <div style={{ ...style, borderRadius: img.borderRadius ?? 0, overflow: 'hidden', opacity: img.opacity ?? 1 }}>
          {img.src ? (
            <img src={img.src} alt="" style={{ width: '100%', height: '100%', objectFit: img.objectFit }} />
          ) : (
            <div style={{ width: '100%', height: '100%', backgroundColor: '#f1f5f9' }} />
          )}
        </div>
      );
    }
    case 'chart':
      return (
        <div style={style}>
          <PreviewChartBlock element={element as ChartElement} />
        </div>
      );
    case 'shape': {
      const s = element as ShapeElement;
      const ss = s.strokeStyle ?? 'solid';
      if (s.shapeType === 'line' || s.shapeType === 'divider') {
        const color = s.stroke ?? s.fill ?? '#1a365d';
        const thickness = s.strokeWidth ?? 2;
        if (ss === 'solid') {
          return (
            <div style={{ ...style, display: 'flex', alignItems: 'center' }}>
              <div style={{ width: '100%', height: thickness, backgroundColor: color }} />
            </div>
          );
        }
        return (
          <div style={{ ...style, display: 'flex', alignItems: 'center' }}>
            <div style={{ width: '100%', height: 0, borderTop: `${thickness}px ${ss} ${color}` }} />
          </div>
        );
      }
      return (
        <div style={{
          ...style,
          backgroundColor: s.fill ?? 'transparent',
          border: s.stroke ? `${s.strokeWidth ?? 1}px ${ss} ${s.stroke}` : 'none',
          borderRadius: s.borderRadius ?? 0,
        }} />
      );
    }
    default:
      return null;
  }
}

export default function PreviewPage() {
  const report = useReportStore(s => s.report);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && report && searchParams.get('print') === '1') {
      // Small delay to ensure charts render
      const timer = setTimeout(() => window.print(), 500);
      return () => clearTimeout(timer);
    }
  }, [ready, report, searchParams]);

  if (!ready || !report) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-gray-500">Loading preview...</p>
      </div>
    );
  }

  const dims = PAGE_DIMENSIONS[report.pageSize];
  const pageNumConfig = report.pageNumberConfig || { position: 'header-right' as const, format: 'page-of-total' as const, customFormat: '' };
  const totalPages = report.pages.length;
  const pageNumText = (idx: number): string => {
    if (pageNumConfig.position === 'none') return '';
    const pageNum = idx + 1;
    if (pageNumConfig.format === 'page-of-total') return `Page ${pageNum} of ${totalPages}`;
    if (pageNumConfig.format === 'page-only') return `${pageNum}`;
    if (pageNumConfig.format === 'custom' && pageNumConfig.customFormat) {
      return pageNumConfig.customFormat.replace('{page}', String(pageNum)).replace('{total}', String(totalPages));
    }
    return `Page ${pageNum} of ${totalPages}`;
  };

  return (
    <div className="min-h-screen bg-gray-300">
      {/* Controls bar - hidden in print */}
      <div className="no-print sticky top-0 z-50 bg-white shadow px-4 py-2 flex items-center justify-between">
        <button onClick={() => router.back()} className="text-sm text-gray-600 hover:text-gray-900">
          ← Back to Editor
        </button>
        <span className="text-sm font-medium">{report.name} — Preview</span>
        <button
          onClick={() => window.print()}
          className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Print / Save PDF
        </button>
      </div>

      {/* Pages */}
      <div className="print-area flex flex-col items-center py-8 gap-8">
        {report.pages
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((page, i) => (
            <div
              key={page.id}
              className="bg-white shadow-lg print-page"
              style={{
                width: dims.width,
                height: dims.height,
                position: 'relative',
                overflow: 'hidden',
                fontFamily: report.globalStyles.fontFamily,
                fontSize: report.globalStyles.baseFontSize,
                lineHeight: report.globalStyles.lineHeight,
                backgroundColor: report.globalStyles.backgroundColor,
              }}
            >
              {/* Header */}
              {report.headerConfig && (i + 1) >= (report.headerConfig.startPage ?? 1) && (
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: report.headerConfig.height,
                  borderBottom: '1px solid #eee',
                }}>
                  {report.headerConfig.elements.map(el => (
                    <PreviewElement key={el.id} element={el} />
                  ))}
                </div>
              )}

              {/* Page content */}
              {page.elements.map(el => (
                <PreviewElement key={el.id} element={el} />
              ))}

              {/* Footer */}
              {report.footerConfig && (i + 1) >= (report.footerConfig.startPage ?? 1) && (
                <div style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: report.footerConfig.height,
                  borderTop: '1px solid #eee',
                }}>
                  {report.footerConfig.elements.map(el => (
                    <PreviewElement key={el.id} element={el} />
                  ))}
                  {/* Page number in footer */}
                  {(i + 1) >= (report.footerConfig!.startPage ?? 1) && pageNumConfig.position.startsWith('footer') && pageNumText(i) && (
                    <div style={{
                      position: 'absolute',
                      bottom: 4,
                      left: pageNumConfig.position.endsWith('left') ? report.globalStyles.pageMargin.left : undefined,
                      right: pageNumConfig.position.endsWith('right') ? report.globalStyles.pageMargin.right : undefined,
                      width: pageNumConfig.position.endsWith('center') ? '100%' : undefined,
                      textAlign: (pageNumConfig.position.endsWith('left') ? 'left' : pageNumConfig.position.endsWith('center') ? 'center' : 'right') as 'left' | 'center' | 'right',
                      fontSize: 10,
                      color: '#999',
                    }}>
                      {pageNumText(i)}
                    </div>
                  )}
                </div>
              )}

              {/* Page number in header (rendered after header elements) */}
              {report.headerConfig && (i + 1) >= (report.headerConfig.startPage ?? 1) && pageNumConfig.position.startsWith('header') && pageNumText(i) && (
                <div style={{
                  position: 'absolute',
                  top: 22,
                  left: pageNumConfig.position.endsWith('left') ? report.globalStyles.pageMargin.left : undefined,
                  right: pageNumConfig.position.endsWith('right') ? report.globalStyles.pageMargin.right : undefined,
                  width: pageNumConfig.position.endsWith('center') ? '100%' : undefined,
                  textAlign: (pageNumConfig.position.endsWith('left') ? 'left' : pageNumConfig.position.endsWith('center') ? 'center' : 'right') as 'left' | 'center' | 'right',
                  fontSize: 10,
                  color: '#999',
                  zIndex: 10,
                }}>
                  {pageNumText(i)}
                </div>
              )}

              {/* Page number standalone (no header/footer for that position) */}
              {pageNumConfig.position !== 'none'
                && !(pageNumConfig.position.startsWith('header') && report.headerConfig)
                && !(pageNumConfig.position.startsWith('footer') && report.footerConfig)
                && pageNumText(i) && (
                <div style={{
                  position: 'absolute',
                  bottom: 16,
                  left: pageNumConfig.position.endsWith('left') ? report.globalStyles.pageMargin.left : undefined,
                  right: pageNumConfig.position.endsWith('right') ? report.globalStyles.pageMargin.right : undefined,
                  width: pageNumConfig.position.endsWith('center') ? '100%' : undefined,
                  textAlign: (pageNumConfig.position.endsWith('left') ? 'left' : pageNumConfig.position.endsWith('center') ? 'center' : 'right') as 'left' | 'center' | 'right',
                  fontSize: 10,
                  color: '#999',
                }}>
                  {pageNumText(i)}
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
