import { v4 as uuidv4 } from 'uuid';
import type { ReportTemplate } from './types';

const STORAGE_KEY = 'quarterly-report-templates';

export function loadTemplates(): ReportTemplate[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveTemplates(templates: ReportTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function saveTemplate(template: ReportTemplate) {
  const templates = loadTemplates();
  const idx = templates.findIndex(t => t.id === template.id);
  if (idx >= 0) {
    templates[idx] = { ...template, updatedAt: new Date().toISOString() };
  } else {
    templates.push(template);
  }
  saveTemplates(templates);
}

export function deleteTemplate(id: string) {
  const templates = loadTemplates().filter(t => t.id !== id);
  saveTemplates(templates);
}

export function cloneTemplate(template: ReportTemplate, newName: string): ReportTemplate {
  return {
    ...JSON.parse(JSON.stringify(template)),
    id: uuidv4(),
    name: newName,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
