'use client';

import { useReportStore } from '@/stores/reportStore';
import HeaderFooterPanel from './HeaderFooterPanel';

const FONT_OPTIONS = [
  'Inter, system-ui, sans-serif',
  'Georgia, serif',
  'Merriweather, serif',
  'Roboto, sans-serif',
  'Lato, sans-serif',
  'Playfair Display, serif',
  'Montserrat, sans-serif',
  'Source Sans Pro, sans-serif',
  'Open Sans, sans-serif',
];

export default function StylePanel() {
  const { report, updateGlobalStyles } = useReportStore();

  if (!report) return null;
  const styles = report.globalStyles;

  return (
    <div className="p-4 space-y-5 text-sm">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Global Styles</p>

      {/* Colors */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Colors</p>
        {[
          { key: 'primaryColor' as const, label: 'Primary' },
          { key: 'secondaryColor' as const, label: 'Secondary' },
          { key: 'accentColor' as const, label: 'Accent' },
          { key: 'backgroundColor' as const, label: 'Background' },
        ].map(({ key, label }) => (
          <label key={key} className="flex items-center justify-between text-xs">
            <span className="text-gray-600">{label}</span>
            <div className="flex items-center gap-1">
              <input
                type="color"
                value={styles[key]}
                onChange={e => updateGlobalStyles({ [key]: e.target.value })}
                className="w-6 h-6 rounded cursor-pointer border-0"
              />
              <input
                type="text"
                value={styles[key]}
                onChange={e => updateGlobalStyles({ [key]: e.target.value })}
                className="w-20 px-2 py-1 border border-gray-200 rounded text-xs"
              />
            </div>
          </label>
        ))}
      </div>

      {/* Typography */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Typography</p>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-gray-600">Body Font</span>
          <select
            value={styles.fontFamily}
            onChange={e => updateGlobalStyles({ fontFamily: e.target.value })}
            className="px-2 py-1.5 border border-gray-200 rounded"
          >
            {FONT_OPTIONS.map(f => (
              <option key={f} value={f} style={{ fontFamily: f }}>{f.split(',')[0]}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-gray-600">Heading Font</span>
          <select
            value={styles.headingFontFamily}
            onChange={e => updateGlobalStyles({ headingFontFamily: e.target.value })}
            className="px-2 py-1.5 border border-gray-200 rounded"
          >
            {FONT_OPTIONS.map(f => (
              <option key={f} value={f} style={{ fontFamily: f }}>{f.split(',')[0]}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center justify-between text-xs">
          <span className="text-gray-600">Base Font Size</span>
          <input
            type="number"
            value={styles.baseFontSize}
            onChange={e => updateGlobalStyles({ baseFontSize: Number(e.target.value) })}
            min={8}
            max={32}
            className="w-16 px-2 py-1 border border-gray-200 rounded text-right"
          />
        </label>
        <label className="flex items-center justify-between text-xs">
          <span className="text-gray-600">Line Height</span>
          <input
            type="number"
            value={styles.lineHeight}
            onChange={e => updateGlobalStyles({ lineHeight: Number(e.target.value) })}
            step={0.1}
            min={1}
            max={3}
            className="w-16 px-2 py-1 border border-gray-200 rounded text-right"
          />
        </label>
      </div>

      {/* Page Margins */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Page Margins (px)</p>
        {(['top', 'right', 'bottom', 'left'] as const).map(side => (
          <label key={side} className="flex items-center justify-between text-xs">
            <span className="text-gray-600 capitalize">{side}</span>
            <input
              type="number"
              value={styles.pageMargin[side]}
              onChange={e => updateGlobalStyles({
                pageMargin: { ...styles.pageMargin, [side]: Number(e.target.value) }
              })}
              min={0}
              className="w-16 px-2 py-1 border border-gray-200 rounded text-right"
            />
          </label>
        ))}
      </div>

      {/* Page Size */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Page Settings</p>
        <label className="flex items-center justify-between text-xs">
          <span className="text-gray-600">Page Size</span>
          <select
            value={report.pageSize}
            onChange={e => {
              useReportStore.getState().pushHistory();
              useReportStore.setState({
                report: { ...report, pageSize: e.target.value as 'letter' | 'a4', updatedAt: new Date().toISOString() },
              });
            }}
            className="w-24 px-2 py-1 border border-gray-200 rounded"
          >
            <option value="letter">US Letter</option>
            <option value="a4">A4</option>
          </select>
        </label>
      </div>

      {/* Header & Footer */}
      <HeaderFooterPanel />
    </div>
  );
}
