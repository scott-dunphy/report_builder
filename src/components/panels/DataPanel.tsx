'use client';

import { useState } from 'react';
import { useReportStore } from '@/stores/reportStore';
import { detectAndParse } from '@/lib/clipboard';
import type { ChartElement, ChartDataRow } from '@/lib/types';

export default function DataPanel() {
  const { report, selectedElementIds, updateElement } = useReportStore();
  const [rawData, setRawData] = useState('');
  const [preview, setPreview] = useState<ChartDataRow[]>([]);
  const [apiUrl, setApiUrl] = useState('');
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  if (!report) return null;

  // Find selected chart element
  let chartElement: ChartElement | null = null;
  const selectedId = selectedElementIds.length === 1 ? selectedElementIds[0] : null;
  if (selectedId) {
    for (const page of report.pages) {
      const el = page.elements.find(e => e.id === selectedId);
      if (el && el.type === 'chart') {
        chartElement = el as ChartElement;
        break;
      }
    }
  }

  const handleParse = () => {
    const parsed = detectAndParse(rawData);
    setPreview(parsed);
  };

  const handleApply = () => {
    if (chartElement && preview.length > 0) {
      updateElement(chartElement.id, { data: preview });
      setRawData('');
      setPreview([]);
    }
  };

  const handleFetchAPI = async () => {
    if (!apiUrl.trim() || !chartElement) return;
    setApiLoading(true);
    setApiError('');
    try {
      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();

      // Try to interpret the JSON as chart data
      let data: ChartDataRow[] = [];
      if (Array.isArray(json)) {
        // Array of objects — use directly if they have a 'label' field
        if (json.length > 0 && typeof json[0] === 'object') {
          data = json.map((item: Record<string, unknown>, i: number) => {
            const row: ChartDataRow = { label: String(item.label || item.name || item.category || `Item ${i + 1}`) };
            for (const [key, val] of Object.entries(item)) {
              if (key === 'label' || key === 'name' || key === 'category') continue;
              if (typeof val === 'number') row[key] = val;
              else if (typeof val === 'string' && !isNaN(Number(val))) row[key] = Number(val);
            }
            return row;
          });
        }
      } else if (json.data && Array.isArray(json.data)) {
        // { data: [...] } wrapper
        data = json.data.map((item: Record<string, unknown>, i: number) => {
          const row: ChartDataRow = { label: String(item.label || item.name || `Item ${i + 1}`) };
          for (const [key, val] of Object.entries(item)) {
            if (key === 'label' || key === 'name') continue;
            if (typeof val === 'number') row[key] = val;
          }
          return row;
        });
      }

      if (data.length > 0) {
        setPreview(data);
      } else {
        setApiError('Could not parse response as chart data. Expected an array of objects with numeric values.');
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to fetch');
    } finally {
      setApiLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-4 text-sm">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Chart Data</p>

      {!chartElement ? (
        <p className="text-xs text-gray-400">Select a chart element to edit its data</p>
      ) : (
        <>
          {/* Current data */}
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Current Data</p>
            <div className="overflow-auto max-h-40 border border-gray-200 rounded">
              <table className="w-full text-[10px]">
                <thead>
                  <tr className="bg-gray-50">
                    {chartElement.data.length > 0 &&
                      Object.keys(chartElement.data[0]).map(key => (
                        <th key={key} className="px-2 py-1 text-left font-medium text-gray-500 border-b">{key}</th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {chartElement.data.map((row, i) => (
                    <tr key={i} className="border-b border-gray-100">
                      {Object.values(row).map((val, j) => (
                        <td key={j} className="px-2 py-1">{typeof val === 'number' ? val.toLocaleString() : val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Paste data */}
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Paste from Excel/CSV</p>
            <textarea
              value={rawData}
              onChange={e => setRawData(e.target.value)}
              placeholder={"Label\tValue\nQ1\t125000\nQ2\t148000\nQ3\t162000\nQ4\t189000"}
              className="w-full h-28 px-3 py-2 border border-gray-200 rounded text-xs font-mono resize-none"
            />
            <div className="flex gap-2 mt-2">
              <button onClick={handleParse} disabled={!rawData.trim()} className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded disabled:opacity-50">Preview</button>
              <button onClick={handleApply} disabled={preview.length === 0} className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">Apply to Chart</button>
            </div>
          </div>

          {/* API connector */}
          <div>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Fetch from API</p>
            <input
              type="text"
              value={apiUrl}
              onChange={e => setApiUrl(e.target.value)}
              placeholder="https://api.example.com/data.json"
              className="w-full px-3 py-2 border border-gray-200 rounded text-xs font-mono"
              onKeyDown={e => e.key === 'Enter' && handleFetchAPI()}
            />
            <button
              onClick={handleFetchAPI}
              disabled={!apiUrl.trim() || apiLoading}
              className="mt-2 px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded disabled:opacity-50"
            >
              {apiLoading ? 'Fetching...' : 'Fetch & Preview'}
            </button>
            {apiError && <p className="text-[10px] text-red-500 mt-1">{apiError}</p>}
            <p className="text-[10px] text-gray-400 mt-1">
              Expects JSON array of objects with numeric values, e.g. [{"{"}&quot;label&quot;: &quot;Q1&quot;, &quot;value&quot;: 100{"}"}]
            </p>
          </div>

          {/* Preview */}
          {preview.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-2">Preview ({preview.length} rows)</p>
              <div className="overflow-auto max-h-40 border border-green-200 rounded bg-green-50">
                <table className="w-full text-[10px]">
                  <thead>
                    <tr className="bg-green-100">
                      {Object.keys(preview[0]).map(key => (
                        <th key={key} className="px-2 py-1 text-left font-medium text-green-700 border-b border-green-200">{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, i) => (
                      <tr key={i} className="border-b border-green-100">
                        {Object.values(row).map((val, j) => (
                          <td key={j} className="px-2 py-1">{typeof val === 'number' ? val.toLocaleString() : val}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                onClick={handleApply}
                className="mt-2 px-3 py-1.5 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Apply to Chart
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
