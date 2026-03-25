import type { ReportTemplate } from './types';

/**
 * Export to PDF by opening the preview page.
 * The user uses the browser's print dialog (Ctrl+P / Cmd+P)
 * with "Save as PDF" selected as the destination.
 */
export function exportViaPrint(reportId: string) {
  window.open(`/preview/${reportId}?print=1`, '_blank');
}

/**
 * Export PDF — opens preview and auto-triggers print dialog.
 */
export async function exportPDF(report: ReportTemplate): Promise<void> {
  exportViaPrint(report.id);
}
