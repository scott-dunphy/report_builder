import { v4 as uuidv4 } from 'uuid';
import type { Page, PageElement } from './types';

export interface PageTemplate {
  id: string;
  name: string;
  createdAt: string;
  elements: PageElement[];
}

const STORAGE_KEY = 'quarterly-report-page-templates';

export function loadPageTemplates(): PageTemplate[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function savePageTemplates(templates: PageTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function savePageTemplate(name: string, page: Page): PageTemplate {
  const templates = loadPageTemplates();
  const template: PageTemplate = {
    id: uuidv4(),
    name,
    createdAt: new Date().toISOString(),
    elements: JSON.parse(JSON.stringify(page.elements)),
  };
  templates.push(template);
  savePageTemplates(templates);
  return template;
}

export function deletePageTemplate(id: string) {
  const templates = loadPageTemplates().filter(t => t.id !== id);
  savePageTemplates(templates);
}

export function instantiatePage(template: PageTemplate, sortOrder: number): Page {
  const elements: PageElement[] = JSON.parse(JSON.stringify(template.elements));
  // Assign new IDs to all elements
  elements.forEach(el => {
    el.id = uuidv4();
  });
  return {
    id: uuidv4(),
    sortOrder,
    elements,
  };
}
