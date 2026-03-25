'use client';

import { useReportStore } from '@/stores/reportStore';
import type { PageElement, TextElement, ImageElement, ChartElement, ShapeElement } from '@/lib/types';
import ChartConfigPanel from './ChartConfigPanel';

function NumberField({ label, value, onChange, min, step }: {
  label: string; value: number; onChange: (v: number) => void; min?: number; step?: number;
}) {
  return (
    <label className="flex items-center justify-between text-xs">
      <span className="text-gray-600">{label}</span>
      <input
        type="number"
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        min={min}
        step={step ?? 1}
        className="w-20 px-2 py-1 border border-gray-200 rounded text-right"
      />
    </label>
  );
}

function ColorField({ label, value, onChange }: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center justify-between text-xs">
      <span className="text-gray-600">{label}</span>
      <div className="flex items-center gap-1">
        <input type="color" value={value || '#000000'} onChange={e => onChange(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0" />
        <input type="text" value={value || ''} onChange={e => onChange(e.target.value)} className="w-20 px-2 py-1 border border-gray-200 rounded text-xs" placeholder="#000000" />
      </div>
    </label>
  );
}

function SelectField({ label, value, options, onChange }: {
  label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center justify-between text-xs">
      <span className="text-gray-600">{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)} className="w-24 px-2 py-1 border border-gray-200 rounded">
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

const smallBtn = "px-1.5 py-1 text-[10px] bg-gray-50 hover:bg-gray-100 rounded border border-gray-200";

function MultiSelectPanel() {
  const { selectedElementIds, deleteSelected, alignSelected, copySelected } = useReportStore();

  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-gray-700 text-xs uppercase tracking-wide">
          {selectedElementIds.length} elements selected
        </span>
        <div className="flex gap-1">
          <button onClick={copySelected} className="px-2 py-0.5 text-[10px] bg-gray-100 hover:bg-gray-200 rounded">Copy</button>
          <button onClick={deleteSelected} className="px-2 py-0.5 text-[10px] bg-red-50 hover:bg-red-100 text-red-600 rounded">Delete All</button>
        </div>
      </div>

      {/* Multi-element alignment */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Align to Each Other</p>
        <div className="flex gap-1 flex-wrap">
          <button onClick={() => alignSelected('left')} className={smallBtn} title="Align left edges">Left</button>
          <button onClick={() => alignSelected('h-center')} className={smallBtn} title="Align horizontal centers">H Center</button>
          <button onClick={() => alignSelected('right')} className={smallBtn} title="Align right edges">Right</button>
          <button onClick={() => alignSelected('top')} className={smallBtn} title="Align top edges">Top</button>
          <button onClick={() => alignSelected('v-center')} className={smallBtn} title="Align vertical centers">V Center</button>
          <button onClick={() => alignSelected('bottom')} className={smallBtn} title="Align bottom edges">Bottom</button>
        </div>
      </div>

      {/* Distribute */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Distribute</p>
        <div className="flex gap-1">
          <button onClick={() => alignSelected('distribute-h')} className={smallBtn} title="Distribute horizontal spacing evenly">Horizontal</button>
          <button onClick={() => alignSelected('distribute-v')} className={smallBtn} title="Distribute vertical spacing evenly">Vertical</button>
        </div>
      </div>

      <p className="text-[10px] text-gray-400">Shift+click to add/remove from selection. Click empty canvas to deselect.</p>
    </div>
  );
}

export default function PropertiesPanel() {
  const {
    report, selectedElementIds, updateElement, duplicateElement, deleteElement,
    copySelected, bringToFront, sendToBack, bringForward, sendBackward, alignElement,
    updateHeaderElement, updateFooterElement, deleteHeaderElement, deleteFooterElement,
  } = useReportStore();

  if (!report || selectedElementIds.length === 0) {
    return (
      <div className="p-4 text-sm text-gray-400">
        Select an element to edit its properties.
        <p className="mt-2 text-[10px]">Shift+click to select multiple elements.</p>
      </div>
    );
  }

  // Multi-select mode
  if (selectedElementIds.length > 1) {
    return <MultiSelectPanel />;
  }

  // Single select mode
  const selectedId = selectedElementIds[0];
  let element: PageElement | undefined;
  let zone: 'page' | 'header' | 'footer' = 'page';

  // Search page elements
  for (const page of report.pages) {
    element = page.elements.find(el => el.id === selectedId);
    if (element) break;
  }

  // Search header elements
  if (!element && report.headerConfig) {
    element = report.headerConfig.elements.find(el => el.id === selectedId);
    if (element) zone = 'header';
  }

  // Search footer elements
  if (!element && report.footerConfig) {
    element = report.footerConfig.elements.find(el => el.id === selectedId);
    if (element) zone = 'footer';
  }

  if (!element) return null;

  const update = (updates: Partial<PageElement>) => {
    if (zone === 'header') updateHeaderElement(element!.id, updates);
    else if (zone === 'footer') updateFooterElement(element!.id, updates);
    else updateElement(element!.id, updates);
  };
  const handleDelete = () => {
    if (zone === 'header') deleteHeaderElement(element!.id);
    else if (zone === 'footer') deleteFooterElement(element!.id);
    else deleteElement(element!.id);
  };
  const id = element.id;
  const isHeaderFooter = zone !== 'page';

  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-gray-700 text-xs uppercase tracking-wide">
          {isHeaderFooter ? `${zone} · ${element.type}` : element.type}
        </span>
        <div className="flex gap-1">
          {!isHeaderFooter && <button onClick={copySelected} className="px-2 py-0.5 text-[10px] bg-gray-100 hover:bg-gray-200 rounded">Copy</button>}
          {!isHeaderFooter && <button onClick={() => duplicateElement(id)} className="px-2 py-0.5 text-[10px] bg-gray-100 hover:bg-gray-200 rounded">Duplicate</button>}
          <button onClick={handleDelete} className="px-2 py-0.5 text-[10px] bg-red-50 hover:bg-red-100 text-red-600 rounded">Delete</button>
        </div>
      </div>

      {/* Layer ordering - page elements only */}
      {!isHeaderFooter && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Layer Order</p>
          <div className="flex gap-1 flex-wrap">
            <button onClick={() => bringToFront(id)} className={smallBtn}>Front</button>
            <button onClick={() => bringForward(id)} className={smallBtn}>Forward</button>
            <button onClick={() => sendBackward(id)} className={smallBtn}>Backward</button>
            <button onClick={() => sendToBack(id)} className={smallBtn}>Back</button>
          </div>
        </div>
      )}

      {/* Alignment - page elements only */}
      {!isHeaderFooter && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Align to Page</p>
          <div className="flex gap-1 flex-wrap">
            <button onClick={() => alignElement(id, 'left')} className={smallBtn}>Left</button>
            <button onClick={() => alignElement(id, 'h-center')} className={smallBtn}>H Center</button>
            <button onClick={() => alignElement(id, 'right')} className={smallBtn}>Right</button>
            <button onClick={() => alignElement(id, 'top')} className={smallBtn}>Top</button>
            <button onClick={() => alignElement(id, 'v-center')} className={smallBtn}>V Center</button>
            <button onClick={() => alignElement(id, 'bottom')} className={smallBtn}>Bottom</button>
          </div>
        </div>
      )}

      {/* Position & Size */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Position & Size</p>
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="X" value={element.x} onChange={v => update({ x: v })} />
          <NumberField label="Y" value={element.y} onChange={v => update({ y: v })} />
          <NumberField label="W" value={element.width} onChange={v => update({ width: v })} min={10} />
          <NumberField label="H" value={element.height} onChange={v => update({ height: v })} min={10} />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs">
        <input type="checkbox" checked={element.locked} onChange={e => update({ locked: e.target.checked })} />
        <span className="text-gray-600">Locked</span>
      </label>

      {/* Text-specific */}
      {element.type === 'text' && (
        <div className="space-y-2">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Text Style</p>
          <label className="flex flex-col gap-1 text-xs">
            <span className="text-gray-600">Font Family</span>
            <select value={(element as TextElement).fontFamily ?? ''} onChange={e => update({ fontFamily: e.target.value || undefined })} className="px-2 py-1 border border-gray-200 rounded text-xs">
              <option value="">Use global font</option>
              <option value="Inter, sans-serif">Inter</option>
              <option value="Georgia, serif">Georgia</option>
              <option value="Merriweather, serif">Merriweather</option>
              <option value="Roboto, sans-serif">Roboto</option>
              <option value="Playfair Display, serif">Playfair Display</option>
              <option value="Montserrat, sans-serif">Montserrat</option>
              <option value="Open Sans, sans-serif">Open Sans</option>
              <option value="Lato, sans-serif">Lato</option>
            </select>
          </label>
          <NumberField label="Font Size" value={(element as TextElement).fontSize ?? 14} onChange={v => update({ fontSize: v })} min={6} />
          <SelectField label="Weight" value={(element as TextElement).fontWeight ?? 'normal'} options={[{ value: 'normal', label: 'Normal' }, { value: 'bold', label: 'Bold' }]} onChange={v => update({ fontWeight: v as 'normal' | 'bold' })} />
          <ColorField label="Color" value={(element as TextElement).color ?? '#000000'} onChange={v => update({ color: v })} />
          <ColorField label="Background" value={(element as TextElement).backgroundColor ?? ''} onChange={v => update({ backgroundColor: v })} />
          <SelectField label="Align" value={(element as TextElement).textAlign ?? 'left'} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }]} onChange={v => update({ textAlign: v as 'left' | 'center' | 'right' })} />
          <NumberField label="Padding" value={(element as TextElement).padding ?? 8} onChange={v => update({ padding: v })} min={0} />
          <SelectField label="Columns" value={String((element as TextElement).columns ?? 1)} options={[{ value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }]} onChange={v => update({ columns: Number(v) as 1 | 2 | 3 })} />
          {((element as TextElement).columns ?? 1) > 1 && (
            <NumberField label="Col Gap" value={(element as TextElement).columnGap ?? 24} onChange={v => update({ columnGap: v })} min={0} step={4} />
          )}
        </div>
      )}

      {element.type === 'image' && (
        <div className="space-y-2">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Image Settings</p>
          <SelectField label="Fit" value={(element as ImageElement).objectFit} options={[{ value: 'contain', label: 'Contain' }, { value: 'cover', label: 'Cover' }, { value: 'fill', label: 'Fill' }]} onChange={v => update({ objectFit: v as 'cover' | 'contain' | 'fill' })} />
          <NumberField label="Border Radius" value={(element as ImageElement).borderRadius ?? 0} onChange={v => update({ borderRadius: v })} min={0} />
          <NumberField label="Opacity" value={(element as ImageElement).opacity ?? 1} onChange={v => update({ opacity: v })} min={0} step={0.1} />
        </div>
      )}

      {element.type === 'chart' && <ChartConfigPanel element={element as ChartElement} />}

      {element.type === 'shape' && (
        <div className="space-y-2">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">Shape Style</p>
          <ColorField label="Fill" value={(element as ShapeElement).fill ?? ''} onChange={v => update({ fill: v })} />
          <ColorField label="Stroke" value={(element as ShapeElement).stroke ?? ''} onChange={v => update({ stroke: v })} />
          <NumberField label="Stroke Width" value={(element as ShapeElement).strokeWidth ?? 1} onChange={v => update({ strokeWidth: v })} min={0} />
          <SelectField label="Stroke Style" value={(element as ShapeElement).strokeStyle ?? 'solid'} options={[{ value: 'solid', label: 'Solid' }, { value: 'dashed', label: 'Dashed' }, { value: 'dotted', label: 'Dotted' }]} onChange={v => update({ strokeStyle: v as 'solid' | 'dashed' | 'dotted' })} />
          <NumberField label="Border Radius" value={(element as ShapeElement).borderRadius ?? 0} onChange={v => update({ borderRadius: v })} min={0} />
        </div>
      )}
    </div>
  );
}
