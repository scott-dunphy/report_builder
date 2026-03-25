'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useReportStore } from '@/stores/reportStore';
import {
  createTextElement,
  createImageElement,
  createChartElement,
  createShapeElement,
} from '@/lib/defaults';
import { saveTemplate, cloneTemplate } from '@/lib/templates';
import { exportPDF } from '@/lib/export';
import { loadChartTemplates, instantiateChart } from '@/lib/chartTemplates';

const addBtn = "px-2.5 py-1.5 text-xs bg-gray-50 hover:bg-gray-100 rounded border border-gray-200 whitespace-nowrap";

export default function ToolbarPanel() {
  const { report, addElement, undo, redo, loadReport } = useReportStore();
  const router = useRouter();
  const [showChartMenu, setShowChartMenu] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!report) return null;

  const handleSave = () => {
    saveTemplate(report);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const handleSaveAsTemplate = () => {
    const name = prompt('Template name:', `${report.name} (template)`);
    if (!name) return;
    const template = cloneTemplate(report, name);
    saveTemplate(template);
    alert(`Saved as template: ${name}`);
  };

  const handlePreview = () => {
    saveTemplate(report);
    router.push(`/preview/${report.id}`);
  };

  const handleExportPDF = () => {
    saveTemplate(report);
    router.push(`/preview/${report.id}?print=1`);
  };

  return (
    <div className="h-12 bg-white border-b border-gray-200 flex items-center px-4 gap-1 shrink-0">
      {/* Add elements */}
      <div className="flex items-center gap-1 mr-3">
        <span className="text-xs text-gray-500 mr-1.5 font-medium">ADD:</span>
        <button onClick={() => addElement(createTextElement())} className={addBtn} title="Add text box (T)">
          Text
        </button>
        <button onClick={() => addElement(createImageElement())} className={addBtn} title="Add image">
          Image
        </button>

        {/* Chart dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowChartMenu(!showChartMenu)}
            className={addBtn}
            title="Add chart"
          >
            Chart ▾
          </button>
          {showChartMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowChartMenu(false)} />
              <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50 min-w-[120px]">
                {([
                  ['bar', 'Bar Chart'],
                  ['pie', 'Pie Chart'],
                  ['donut', 'Donut Chart'],
                  ['line', 'Line Chart'],
                  ['stacked-bar', 'Stacked Bar'],
                ] as const).map(([type, label]) => (
                  <button
                    key={type}
                    onClick={() => { addElement(createChartElement(type)); setShowChartMenu(false); }}
                    className="w-full px-3 py-1.5 text-xs text-left hover:bg-gray-50"
                  >
                    {label}
                  </button>
                ))}
                {(() => {
                  const chartTemplates = loadChartTemplates();
                  if (chartTemplates.length === 0) return null;
                  return (
                    <>
                      <div className="border-t border-gray-100 my-1" />
                      <p className="px-3 py-1 text-[10px] text-gray-400 font-semibold uppercase">Templates</p>
                      {chartTemplates.map(t => (
                        <button
                          key={t.id}
                          onClick={() => { addElement(instantiateChart(t)); setShowChartMenu(false); }}
                          className="w-full px-3 py-1.5 text-xs text-left hover:bg-purple-50 text-purple-700"
                        >
                          {t.name}
                        </button>
                      ))}
                    </>
                  );
                })()}
              </div>
            </>
          )}
        </div>

        <button onClick={() => addElement(createShapeElement('rectangle'))} className={addBtn} title="Add rectangle">
          Rect
        </button>
        <button onClick={() => addElement(createShapeElement('divider'))} className={addBtn} title="Add divider line">
          Divider
        </button>
      </div>

      <div className="w-px h-6 bg-gray-200" />

      {/* Undo/Redo */}
      <div className="flex items-center gap-1 mx-2">
        <button onClick={undo} className="px-2 py-1.5 text-xs hover:bg-gray-100 rounded" title="Undo (Ctrl+Z)">Undo</button>
        <button onClick={redo} className="px-2 py-1.5 text-xs hover:bg-gray-100 rounded" title="Redo (Ctrl+Shift+Z)">Redo</button>
      </div>

      <div className="flex-1" />

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button onClick={handlePreview} className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded border border-gray-200">
          Preview
        </button>
        <button onClick={handleExportPDF} className="px-3 py-1.5 text-xs bg-green-600 text-white rounded hover:bg-green-700">
          Export PDF
        </button>
        <button onClick={handleSaveAsTemplate} className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded border border-gray-200" title="Save a copy as reusable template">
          Save as Template
        </button>
        <button onClick={handleSave} className={`px-4 py-1.5 text-xs rounded ${saved ? 'bg-green-500' : 'bg-blue-600 hover:bg-blue-700'} text-white transition-colors`}>
          {saved ? 'Saved!' : 'Save'}
        </button>
      </div>
    </div>
  );
}
