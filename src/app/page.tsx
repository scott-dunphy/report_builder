'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ReportTemplate, ChartElement } from '@/lib/types';
import { loadTemplates, deleteTemplate, cloneTemplate, saveTemplate } from '@/lib/templates';
import { detectAndParse } from '@/lib/clipboard';
import { useReportStore } from '@/stores/reportStore';
import { pdfToImages, dataUrlToBase64 } from '@/lib/pdfToImages';

function BatchExportModal({ template, onClose }: { template: ReportTemplate; onClose: () => void }) {
  const [csvData, setCsvData] = useState('');
  const [labelColumn, setLabelColumn] = useState('');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState('');
  const loadReport = useReportStore(s => s.loadReport);
  const router = useRouter();

  const handleBatchGenerate = async () => {
    if (!csvData.trim()) return;

    const rows = detectAndParse(csvData);
    if (rows.length === 0) { alert('Could not parse data'); return; }

    // Find all chart elements across all pages
    const chartElements: { pageIdx: number; elIdx: number; element: ChartElement }[] = [];
    template.pages.forEach((page, pageIdx) => {
      page.elements.forEach((el, elIdx) => {
        if (el.type === 'chart') {
          chartElements.push({ pageIdx, elIdx, element: el as ChartElement });
        }
      });
    });

    if (chartElements.length === 0) {
      alert('Template has no chart elements to populate with data.');
      return;
    }

    setGenerating(true);
    setProgress('Applying data to template...');

    // Create a new report with the data applied to all charts
    const report = JSON.parse(JSON.stringify(template)) as ReportTemplate;
    report.name = `${template.name} - Batch`;
    report.updatedAt = new Date().toISOString();

    // Apply data to each chart
    for (const chart of chartElements) {
      report.pages[chart.pageIdx].elements[chart.elIdx] = {
        ...report.pages[chart.pageIdx].elements[chart.elIdx],
        data: rows,
      } as ChartElement;
    }

    // Save and open
    saveTemplate(report);
    loadReport(report);
    setProgress('Done! Opening report...');
    setTimeout(() => {
      router.push(`/editor/${report.id}`);
    }, 500);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl p-6 w-[500px] max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-gray-800 mb-1">Batch Data Import</h3>
        <p className="text-xs text-gray-500 mb-4">
          Paste data to apply to all charts in &quot;{template.name}&quot;
        </p>

        <textarea
          value={csvData}
          onChange={e => setCsvData(e.target.value)}
          placeholder={"Label\tValue\nQ1 2025\t1250000\nQ2 2025\t1480000\nQ3 2025\t1620000\nQ4 2025\t1890000"}
          className="w-full h-40 px-3 py-2 border border-gray-200 rounded text-xs font-mono resize-none mb-4"
        />

        <p className="text-[10px] text-gray-400 mb-4">
          Paste tab-separated (Excel) or comma-separated (CSV) data. First row is headers. First column is the label. All charts in the template will be updated with this data.
        </p>

        {progress && <p className="text-sm text-blue-600 mb-3">{progress}</p>}

        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded">Cancel</button>
          <button
            onClick={handleBatchGenerate}
            disabled={!csvData.trim() || generating}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {generating ? 'Generating...' : 'Apply Data & Open'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PDFImportModal({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const loadReport = useReportStore(s => s.loadReport);
  const router = useRouter();

  const handleImport = async () => {
    if (!file) return;
    setProcessing(true);
    setError('');

    try {
      setStatus('Converting PDF pages to images...');
      const images = await pdfToImages(file);
      setStatus(`Converted ${images.length} page(s). Analyzing layout with AI...`);

      const base64Images = images.map(dataUrlToBase64);
      const response = await fetch('/api/analyze-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: base64Images }),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        setError(result.error || 'Failed to analyze PDF');
        setProcessing(false);
        return;
      }

      const template = result.template as ReportTemplate;
      template.name = file.name.replace(/\.pdf$/i, '') || 'Imported Report';

      setStatus('Saving and opening report...');
      saveTemplate(template);
      loadReport(template);
      router.push(`/editor/${template.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl p-6 w-[500px]" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-gray-800 mb-1">Import from PDF</h3>
        <p className="text-xs text-gray-500 mb-4">
          Upload a PDF and AI will recreate the layout and format in the editor.
        </p>

        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center mb-4 transition-colors ${
            file ? 'border-blue-300 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
          }`}
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f?.type === 'application/pdf') setFile(f);
          }}
        >
          {file ? (
            <div>
              <p className="text-sm font-medium text-gray-700">{file.name}</p>
              <p className="text-xs text-gray-400 mt-1">{(file.size / 1024).toFixed(0)} KB</p>
              <button onClick={() => setFile(null)} className="text-xs text-red-500 mt-2 hover:text-red-600">Remove</button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-500 mb-2">Drag & drop a PDF here, or</p>
              <label className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded cursor-pointer">
                Browse Files
                <input
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) setFile(f);
                  }}
                />
              </label>
            </div>
          )}
        </div>

        {status && <p className="text-sm text-blue-600 mb-3">{status}</p>}
        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

        <div className="flex gap-2 justify-end">
          <button onClick={onClose} disabled={processing} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded disabled:opacity-50">
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={!file || processing}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {processing ? 'Analyzing...' : 'Import & Recreate'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [newName, setNewName] = useState('');
  const [batchTemplate, setBatchTemplate] = useState<ReportTemplate | null>(null);
  const [showPDFImport, setShowPDFImport] = useState(false);
  const router = useRouter();
  const loadReport = useReportStore(s => s.loadReport);
  const newReportAction = useReportStore(s => s.newReport);

  useEffect(() => {
    setTemplates(loadTemplates());
  }, []);

  const handleCreate = () => {
    const name = newName.trim() || 'Untitled Report';
    newReportAction(name);
    setNewName('');
    router.push('/editor/new');
  };

  const handleOpen = (template: ReportTemplate) => {
    loadReport(template);
    router.push(`/editor/${template.id}`);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Delete this report?')) return;
    deleteTemplate(id);
    setTemplates(loadTemplates());
  };

  const handleClone = (template: ReportTemplate) => {
    const name = prompt('Name for the copy:', `${template.name} (copy)`);
    if (!name) return;
    const clone = cloneTemplate(template, name);
    saveTemplate(clone);
    setTemplates(loadTemplates());
  };

  const chartCount = (t: ReportTemplate) => {
    let count = 0;
    t.pages.forEach(p => p.elements.forEach(e => { if (e.type === 'chart') count++; }));
    return count;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-12 px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Quarterly Report Builder</h1>
        <p className="text-gray-500 mb-8">Create professional investor reports</p>

        {/* New Report */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">New Report</h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Report name..."
              className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
            />
            <button onClick={handleCreate} className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              Create
            </button>
            <button onClick={() => setShowPDFImport(true)} className="px-6 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700">
              Import PDF
            </button>
          </div>
        </div>

        {/* Saved Reports */}
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Saved Reports</h2>
        {templates.length === 0 ? (
          <p className="text-gray-400 text-sm">No saved reports yet. Create one above to get started.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map(t => (
              <div key={t.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
                <h3 className="font-semibold text-gray-800 mb-1">{t.name}</h3>
                <p className="text-xs text-gray-400 mb-3">
                  {t.pages.length} page{t.pages.length !== 1 ? 's' : ''} · {chartCount(t)} chart{chartCount(t) !== 1 ? 's' : ''} · Updated {new Date(t.updatedAt).toLocaleDateString()}
                </p>
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => handleOpen(t)} className="px-3 py-1.5 text-xs bg-blue-50 text-blue-600 rounded hover:bg-blue-100">
                    Open
                  </button>
                  <button onClick={() => handleClone(t)} className="px-3 py-1.5 text-xs bg-gray-50 text-gray-600 rounded hover:bg-gray-100">
                    Clone
                  </button>
                  {chartCount(t) > 0 && (
                    <button onClick={() => setBatchTemplate(t)} className="px-3 py-1.5 text-xs bg-purple-50 text-purple-600 rounded hover:bg-purple-100">
                      Batch Import
                    </button>
                  )}
                  <button onClick={() => handleDelete(t.id)} className="px-3 py-1.5 text-xs bg-red-50 text-red-600 rounded hover:bg-red-100">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {batchTemplate && (
        <BatchExportModal template={batchTemplate} onClose={() => setBatchTemplate(null)} />
      )}
      {showPDFImport && (
        <PDFImportModal onClose={() => setShowPDFImport(false)} />
      )}
    </div>
  );
}
