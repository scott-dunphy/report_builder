import { v4 as uuidv4 } from 'uuid';
import type { ChartElement, ChartConfig, ChartDataRow } from './types';
import { getNextZIndex } from './defaults';

export interface ChartTemplate {
  id: string;
  name: string;
  createdAt: string;
  chartType: ChartElement['chartType'];
  config: ChartConfig;
  width: number;
  height: number;
}

const STORAGE_KEY = 'quarterly-report-chart-templates';

export function loadChartTemplates(): ChartTemplate[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveChartTemplates(templates: ChartTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function saveChartTemplate(name: string, element: ChartElement): ChartTemplate {
  const templates = loadChartTemplates();
  const template: ChartTemplate = {
    id: uuidv4(),
    name,
    createdAt: new Date().toISOString(),
    chartType: element.chartType,
    config: JSON.parse(JSON.stringify(element.config)),
    width: element.width,
    height: element.height,
  };
  templates.push(template);
  saveChartTemplates(templates);
  return template;
}

export function deleteChartTemplate(id: string) {
  const templates = loadChartTemplates().filter(t => t.id !== id);
  saveChartTemplates(templates);
}

const PLACEHOLDER_DATA: ChartDataRow[] = [
  { label: 'Q1', value: 0 },
  { label: 'Q2', value: 0 },
  { label: 'Q3', value: 0 },
  { label: 'Q4', value: 0 },
];

export function instantiateChart(template: ChartTemplate): ChartElement {
  return {
    id: uuidv4(),
    type: 'chart',
    x: 50,
    y: 50,
    width: template.width,
    height: template.height,
    rotation: 0,
    locked: false,
    zIndex: getNextZIndex(),
    chartType: template.chartType,
    data: [...PLACEHOLDER_DATA],
    config: JSON.parse(JSON.stringify(template.config)),
  };
}
