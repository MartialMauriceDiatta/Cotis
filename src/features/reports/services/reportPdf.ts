import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { AppError } from '@/core/utils/errors';
import type { ReportData } from './reportService';
import { renderReportHtml } from './reportService';

export async function generateReportPdf(report: ReportData): Promise<string> {
  const { uri } = await Print.printToFileAsync({ html: renderReportHtml(report) });
  return uri;
}

export async function sharePdf(uri: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new AppError("Le partage n'est pas disponible sur cet appareil.");
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Partager le rapport', UTI: 'com.adobe.pdf' });
}

export async function printReport(report: ReportData): Promise<void> {
  await Print.printAsync({ html: renderReportHtml(report) });
}
