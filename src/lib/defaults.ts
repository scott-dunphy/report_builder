import { v4 as uuidv4 } from 'uuid';
import {
  PAGE_DIMENSIONS,
} from './types';
import type {
  GlobalStyles,
  ReportTemplate,
  Page,
  TextElement,
  ImageElement,
  ChartElement,
  ShapeElement,
  ChartDataRow,
  PageNumberConfig,
} from './types';

export const DEFAULT_GLOBAL_STYLES: GlobalStyles = {
  primaryColor: '#1a365d',
  secondaryColor: '#2d5f9a',
  accentColor: '#e2a72e',
  backgroundColor: '#ffffff',
  fontFamily: 'Inter, system-ui, sans-serif',
  headingFontFamily: 'Inter, system-ui, sans-serif',
  baseFontSize: 14,
  lineHeight: 1.5,
  pageMargin: { top: 48, right: 48, bottom: 48, left: 48 },
};

export const DEFAULT_CHART_COLORS = [
  '#1a365d', '#2d5f9a', '#e2a72e', '#4a9c6d', '#c4432b',
  '#7b5ea7', '#d4813e', '#3a8fb7',
];

export function createPage(sortOrder: number): Page {
  return {
    id: uuidv4(),
    sortOrder,
    elements: [],
  };
}

export const DEFAULT_PAGE_NUMBER_CONFIG: PageNumberConfig = {
  position: 'header-right',
  format: 'page-of-total',
};

export function createReport(name: string): ReportTemplate {
  return {
    id: uuidv4(),
    name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    pageSize: 'letter',
    orientation: 'portrait',
    globalStyles: { ...DEFAULT_GLOBAL_STYLES },
    headerConfig: null,
    footerConfig: null,
    pageNumberConfig: { ...DEFAULT_PAGE_NUMBER_CONFIG },
    pages: [createPage(0)],
  };
}

let nextZIndex = 1;
export function getNextZIndex(): number {
  return nextZIndex++;
}
export function setNextZIndex(z: number) {
  nextZIndex = z;
}

export function createTextElement(overrides?: Partial<TextElement>): TextElement {
  return {
    id: uuidv4(),
    type: 'text',
    x: 50,
    y: 50,
    width: 300,
    height: 100,
    rotation: 0,
    locked: false,
    zIndex: getNextZIndex(),
    content: '<p>Enter text here</p>',
    fontSize: 14,
    textAlign: 'left',
    padding: 8,
    ...overrides,
  };
}

export function createImageElement(overrides?: Partial<ImageElement>): ImageElement {
  return {
    id: uuidv4(),
    type: 'image',
    x: 50,
    y: 50,
    width: 300,
    height: 200,
    rotation: 0,
    locked: false,
    zIndex: getNextZIndex(),
    src: '',
    objectFit: 'contain',
    ...overrides,
  };
}

const SAMPLE_CHART_DATA: ChartDataRow[] = [
  { label: 'Q1', value: 125000 },
  { label: 'Q2', value: 148000 },
  { label: 'Q3', value: 162000 },
  { label: 'Q4', value: 189000 },
];

export function createChartElement(
  chartType: 'bar' | 'pie' | 'line' | 'stacked-bar' | 'donut' = 'bar',
  overrides?: Partial<ChartElement>
): ChartElement {
  return {
    id: uuidv4(),
    type: 'chart',
    x: 50,
    y: 50,
    width: 400,
    height: 280,
    rotation: 0,
    locked: false,
    zIndex: getNextZIndex(),
    chartType,
    data: [...SAMPLE_CHART_DATA],
    config: {
      colors: [...DEFAULT_CHART_COLORS],
      showLegend: true,
      showGrid: true,
    },
    ...overrides,
  };
}

export function createShapeElement(
  shapeType: 'rectangle' | 'line' | 'divider' = 'rectangle',
  overrides?: Partial<ShapeElement>
): ShapeElement {
  const isLine = shapeType === 'line' || shapeType === 'divider';
  const m = DEFAULT_GLOBAL_STYLES.pageMargin;
  const contentWidth = PAGE_DIMENSIONS.letter.width - m.left - m.right;
  return {
    id: uuidv4(),
    type: 'shape',
    x: isLine ? m.left : 50,
    y: 50,
    width: isLine ? contentWidth : 200,
    height: isLine ? 2 : 150,
    rotation: 0,
    locked: false,
    zIndex: getNextZIndex(),
    shapeType,
    fill: isLine ? undefined : '#1a365d',
    stroke: isLine ? '#1a365d' : undefined,
    strokeWidth: isLine ? 2 : undefined,
    ...overrides,
  };
}
