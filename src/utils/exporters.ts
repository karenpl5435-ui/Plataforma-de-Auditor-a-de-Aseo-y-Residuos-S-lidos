import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export interface ExportTableSection {
  title: string;
  headers: string[];
  rows: (string | number)[][];
}

export interface ExportDocumentPayload {
  fileNameBase: string;
  documentTitle: string;
  subtitle: string;
  metadataLines: string[];
  sections: ExportTableSection[];
  notes?: string[];
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  triggerBlobDownload(blob, filename);
}

export function exportToPdf(payload: ExportDocumentPayload) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Institutional header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 64, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('SENA — Centro de Servicios y Gestión Empresarial (CESGE)', 32, 26);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(payload.documentTitle, 32, 44);

  let y = 84;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text(payload.subtitle, 32, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  for (const line of payload.metadataLines) {
    doc.text(line, 32, y);
    y += 12;
  }
  y += 6;

  for (const section of payload.sections) {
    if (y > doc.internal.pageSize.getHeight() - 100) {
      doc.addPage();
      y = 40;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(section.title, 32, y);
    y += 8;

    autoTable(doc, {
      startY: y,
      head: [section.headers],
      body: section.rows.map((r) => r.map((c) => String(c))),
      margin: { left: 32, right: 32 },
      styles: {
        fontSize: 7.5,
        cellPadding: 4,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.5,
      },
      headStyles: {
        fillColor: [13, 148, 136],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });

    const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
    y = (lastY ?? y + 40) + 20;
  }

  if (payload.notes && payload.notes.length > 0) {
    if (y > doc.internal.pageSize.getHeight() - 80) {
      doc.addPage();
      y = 40;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Notas y Observaciones Técnicas', 32, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    for (const note of payload.notes) {
      const split = doc.splitTextToSize(`• ${note}`, pageWidth - 64);
      doc.text(split, 32, y);
      y += split.length * 11 + 4;
    }
  }

  doc.save(`${payload.fileNameBase}.pdf`);
}

export function exportToExcel(payload: ExportDocumentPayload) {
  const wb = XLSX.utils.book_new();

  // Summary / Cover sheet
  const summaryRows: (string | number)[][] = [
    ['SENA — Centro de Servicios y Gestión Empresarial (CESGE)'],
    [payload.documentTitle],
    [payload.subtitle],
    ...payload.metadataLines.map((m) => [m]),
    [],
    ['Generado el', new Date().toLocaleString('es-CO')],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Resumen');

  payload.sections.forEach((section, index) => {
    const cleanSheetName =
      section.title
        .replace(/[\\/*?:[\]]/g, '')
        .trim()
        .slice(0, 28) || `Hoja_${index + 1}`;
    const data = [section.headers, ...section.rows];
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, cleanSheetName);
  });

  XLSX.writeFile(wb, `${payload.fileNameBase}.xlsx`);
}

export async function exportToWord(payload: ExportDocumentPayload) {
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      text: 'SENA — Centro de Servicios y Gestión Empresarial (CESGE)',
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.LEFT,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: payload.documentTitle,
          bold: true,
          size: 26,
          color: '0F766E',
        }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [new TextRun({ text: payload.subtitle, bold: true, size: 20 })],
      spacing: { after: 120 },
    }),
    ...payload.metadataLines.map(
      (line) =>
        new Paragraph({
          children: [new TextRun({ text: line, size: 18, color: '475569' })],
          spacing: { after: 60 },
        })
    ),
    new Paragraph({ text: '', spacing: { after: 160 } }),
  ];

  for (const section of payload.sections) {
    children.push(
      new Paragraph({
        text: section.title,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 120 },
      })
    );

    const headerRow = new TableRow({
      tableHeader: true,
      children: section.headers.map(
        (h) =>
          new TableCell({
            shading: { fill: '0F172A' },
            children: [
              new Paragraph({
                children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 17 })],
              }),
            ],
          })
      ),
    });

    const bodyRows = section.rows.map(
      (row) =>
        new TableRow({
          children: row.map(
            (cell) =>
              new TableCell({
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: String(cell), size: 17, color: '1E293B' })],
                  }),
                ],
              })
          ),
        })
    );

    const table = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' },
        insideVertical: { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' },
      },
      rows: [headerRow, ...bodyRows],
    });

    children.push(table);
    children.push(new Paragraph({ text: '', spacing: { after: 140 } }));
  }

  if (payload.notes && payload.notes.length > 0) {
    children.push(
      new Paragraph({
        text: 'Observaciones y Criterios Técnicos',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
      })
    );
    for (const note of payload.notes) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `• ${note}`, size: 18, color: '334155' })],
          spacing: { after: 60 },
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, `${payload.fileNameBase}.docx`);
}
