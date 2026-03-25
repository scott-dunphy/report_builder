import type { ChartDataRow } from './types';

export function parseTSV(text: string): ChartDataRow[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];

  const headers = lines[0].split('\t').map(h => h.trim());
  const rows: ChartDataRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split('\t').map(c => c.trim());
    if (cells.length === 0 || (cells.length === 1 && cells[0] === '')) continue;

    const row: ChartDataRow = { label: cells[0] || `Row ${i}` };
    for (let j = 1; j < headers.length; j++) {
      const val = cells[j] || '0';
      const num = Number(val.replace(/[$,%]/g, ''));
      row[headers[j]] = isNaN(num) ? val : num;
    }
    rows.push(row);
  }

  return rows;
}

export function parseCSV(text: string): ChartDataRow[] {
  return parseTSV(text.replace(/,/g, '\t'));
}

export function detectAndParse(text: string): ChartDataRow[] {
  const firstLine = text.split('\n')[0];
  if (firstLine.includes('\t')) {
    return parseTSV(text);
  }
  return parseCSV(text);
}
