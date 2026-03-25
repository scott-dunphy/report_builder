export type PageNumberPosition =
  | 'header-left' | 'header-center' | 'header-right'
  | 'footer-left' | 'footer-center' | 'footer-right'
  | 'none';

export interface PageNumberConfig {
  position: PageNumberPosition;
  format: 'page-of-total' | 'page-only' | 'custom';
  customFormat?: string;
}

export interface ReportTemplate {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  pageSize: 'letter' | 'a4';
  orientation: 'portrait' | 'landscape';
  globalStyles: GlobalStyles;
  headerConfig: HeaderFooterConfig | null;
  footerConfig: HeaderFooterConfig | null;
  pageNumberConfig: PageNumberConfig;
  pages: Page[];
}

export interface GlobalStyles {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: string;
  headingFontFamily: string;
  baseFontSize: number;
  lineHeight: number;
  pageMargin: { top: number; right: number; bottom: number; left: number };
}

export interface HeaderFooterConfig {
  height: number;
  elements: PageElement[];
  startPage: number; // 1-indexed, default 1
}

export interface Page {
  id: string;
  sortOrder: number;
  elements: PageElement[];
}

export type PageElement =
  | TextElement
  | ImageElement
  | ChartElement
  | ShapeElement;

export interface BaseElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  locked: boolean;
  zIndex: number;
}

export interface TextElement extends BaseElement {
  type: 'text';
  content: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  backgroundColor?: string;
  padding?: number;
  fontWeight?: 'normal' | 'bold';
  columns?: 1 | 2 | 3;
  columnGap?: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  objectFit: 'cover' | 'contain' | 'fill';
  borderRadius?: number;
  opacity?: number;
}

export interface ChartElement extends BaseElement {
  type: 'chart';
  chartType: 'bar' | 'pie' | 'line' | 'stacked-bar' | 'donut';
  data: ChartDataRow[];
  config: ChartConfig;
}

export interface ChartDataRow {
  label: string;
  [key: string]: string | number;
}

export interface ChartConfig {
  title?: string;
  colors: string[];
  showLegend: boolean;
  showGrid: boolean;
  xAxisLabel?: string;
  yAxisLabel?: string;
  valuePrefix?: string;
  valueSuffix?: string;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shapeType: 'rectangle' | 'line' | 'divider';
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeStyle?: 'solid' | 'dashed' | 'dotted';
  borderRadius?: number;
}

export const PAGE_DIMENSIONS = {
  letter: { width: 816, height: 1056 },
  a4: { width: 794, height: 1123 },
} as const;
