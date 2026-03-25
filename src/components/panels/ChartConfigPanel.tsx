'use client';

import { useState } from 'react';
import { useReportStore } from '@/stores/reportStore';
import { detectAndParse } from '@/lib/clipboard';
import type { ChartElement, ChartConfig } from '@/lib/types';
import { loadChartTemplates, saveChartTemplate, deleteChartTemplate } from '@/lib/chartTemplates';

interface Props {
  element: ChartElement;
}

export default function ChartConfigPanel({ element }: Props) {
  const updateElement = useReportStore(s => s.updateElement);
  const [editingColors, setEditingColors] = useState(false);

  const updateConfig = (updates: Partial<ChartConfig>) => {
    updateElement(element.id, {
      config: { ...element.config, ...updates },
    });
  };

  const updateColor = (index: number, color: string) => {
    const newColors = [...element.config.colors];
    newColors[index] = color;
    updateConfig({ colors: newColors });
  };

  const addColor = () => {
    updateConfig({ colors: [...element.config.colors, '#999999'] });
  };

  const handleSaveChartTemplate = () => {
    const name = prompt('Chart template name:');
    if (!name) return;
    saveChartTemplate(name, element);
    alert(`Saved chart template: ${name}`);
  };

  const handleLoadChartTemplate = () => {
    const templates = loadChartTemplates();
    if (templates.length === 0) {
      alert('No chart templates saved yet.');
      return;
    }
    const name = prompt(
      'Enter template name to apply:\n\n' +
      templates.map(t => `- ${t.name} (${t.chartType})`).join('\n')
    );
    if (!name) return;
    const tmpl = templates.find(t => t.name === name);
    if (!tmpl) { alert('Template not found.'); return; }
    updateElement(element.id, {
      chartType: tmpl.chartType,
      config: JSON.parse(JSON.stringify(tmpl.config)),
      width: tmpl.width,
      height: tmpl.height,
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Chart Configuration</p>
      </div>

      {/* Chart templates */}
      <div className="flex gap-1">
        <button
          onClick={handleSaveChartTemplate}
          className="flex-1 text-[10px] px-1.5 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded"
        >
          Save as Template
        </button>
        <button
          onClick={handleLoadChartTemplate}
          className="flex-1 text-[10px] px-1.5 py-1 bg-purple-50 text-purple-600 hover:bg-purple-100 rounded"
        >
          From Template
        </button>
      </div>

      {/* Chart type */}
      <label className="flex items-center justify-between text-xs">
        <span className="text-gray-600">Type</span>
        <select
          value={element.chartType}
          onChange={e => updateElement(element.id, { chartType: e.target.value as ChartElement['chartType'] })}
          className="w-28 px-2 py-1 border border-gray-200 rounded"
        >
          <option value="bar">Bar</option>
          <option value="pie">Pie</option>
          <option value="donut">Donut</option>
          <option value="line">Line</option>
          <option value="stacked-bar">Stacked Bar</option>
        </select>
      </label>

      {/* Title */}
      <label className="flex flex-col gap-1 text-xs">
        <span className="text-gray-600">Title</span>
        <input
          type="text"
          value={element.config.title ?? ''}
          onChange={e => updateConfig({ title: e.target.value })}
          className="px-2 py-1 border border-gray-200 rounded"
          placeholder="Chart title"
        />
      </label>

      {/* Axis labels */}
      {element.chartType !== 'pie' && (
        <>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-gray-600">X Axis Label</span>
            <input
              type="text"
              value={element.config.xAxisLabel ?? ''}
              onChange={e => updateConfig({ xAxisLabel: e.target.value })}
              className="px-2 py-1 border border-gray-200 rounded"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-gray-600">Y Axis Label</span>
            <input
              type="text"
              value={element.config.yAxisLabel ?? ''}
              onChange={e => updateConfig({ yAxisLabel: e.target.value })}
              className="px-2 py-1 border border-gray-200 rounded"
            />
          </label>
        </>
      )}

      {/* Value formatting */}
      <div className="flex gap-2">
        <label className="flex-1 flex flex-col gap-1 text-xs">
          <span className="text-gray-600">Prefix</span>
          <input
            type="text"
            value={element.config.valuePrefix ?? ''}
            onChange={e => updateConfig({ valuePrefix: e.target.value })}
            className="px-2 py-1 border border-gray-200 rounded"
            placeholder="$"
          />
        </label>
        <label className="flex-1 flex flex-col gap-1 text-xs">
          <span className="text-gray-600">Suffix</span>
          <input
            type="text"
            value={element.config.valueSuffix ?? ''}
            onChange={e => updateConfig({ valueSuffix: e.target.value })}
            className="px-2 py-1 border border-gray-200 rounded"
            placeholder="%"
          />
        </label>
      </div>

      {/* Toggles */}
      <div className="space-y-1">
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={element.config.showLegend}
            onChange={e => updateConfig({ showLegend: e.target.checked })}
          />
          <span className="text-gray-600">Show Legend</span>
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={element.config.showGrid}
            onChange={e => updateConfig({ showGrid: e.target.checked })}
          />
          <span className="text-gray-600">Show Grid</span>
        </label>
      </div>

      {/* Colors */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Series Colors</span>
          <button
            onClick={() => setEditingColors(!editingColors)}
            className="text-[10px] text-blue-600 hover:text-blue-700"
          >
            {editingColors ? 'Done' : 'Edit'}
          </button>
        </div>
        {editingColors ? (
          <div className="space-y-1">
            {element.config.colors.map((color, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="color"
                  value={color}
                  onChange={e => updateColor(i, e.target.value)}
                  className="w-6 h-6 rounded cursor-pointer border-0"
                />
                <input
                  type="text"
                  value={color}
                  onChange={e => updateColor(i, e.target.value)}
                  className="flex-1 px-2 py-0.5 border border-gray-200 rounded text-[10px] font-mono"
                />
              </div>
            ))}
            <button
              onClick={addColor}
              className="text-[10px] text-blue-600 hover:text-blue-700"
            >
              + Add color
            </button>
          </div>
        ) : (
          <div className="flex gap-1 flex-wrap">
            {element.config.colors.map((color, i) => (
              <div
                key={i}
                className="w-5 h-5 rounded border border-gray-200"
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        )}
      </div>

      {/* Inline data editor */}
      <div>
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Data ({element.data.length} rows)</p>
        <div className="overflow-auto max-h-32 border border-gray-200 rounded">
          <table className="w-full text-[10px]">
            <thead>
              <tr className="bg-gray-50 sticky top-0">
                {element.data.length > 0 &&
                  Object.keys(element.data[0]).map(key => (
                    <th key={key} className="px-1.5 py-1 text-left font-medium text-gray-500 border-b">{key}</th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {element.data.map((row, i) => (
                <tr key={i} className="border-b border-gray-50">
                  {Object.entries(row).map(([key, val], j) => (
                    <td key={j} className="px-1.5 py-0.5">
                      <input
                        type={typeof val === 'number' ? 'number' : 'text'}
                        value={val}
                        onChange={e => {
                          const newData = [...element.data];
                          const newVal = typeof val === 'number' ? Number(e.target.value) : e.target.value;
                          newData[i] = { ...newData[i], [key]: newVal };
                          updateElement(element.id, { data: newData });
                        }}
                        className="w-full bg-transparent border-0 outline-none text-[10px] py-0.5"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
