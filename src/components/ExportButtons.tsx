import React, { useState } from 'react';
import { FileSpreadsheet, FileText, FileType } from 'lucide-react';
import {
  exportToExcel,
  exportToPdf,
  exportToWord,
  type ExportDocumentPayload,
} from '../utils/exporters';

interface ExportButtonsProps {
  buildPayload: () => ExportDocumentPayload;
  onExported?: (format: 'PDF' | 'Excel' | 'Word') => void;
  compact?: boolean;
}

export const ExportButtons: React.FC<ExportButtonsProps> = ({
  buildPayload,
  onExported,
  compact = false,
}) => {
  const [busy, setBusy] = useState<'pdf' | 'excel' | 'word' | null>(null);

  const handlePdf = () => {
    setBusy('pdf');
    try {
      exportToPdf(buildPayload());
      onExported?.('PDF');
    } finally {
      setBusy(null);
    }
  };

  const handleExcel = () => {
    setBusy('excel');
    try {
      exportToExcel(buildPayload());
      onExported?.('Excel');
    } finally {
      setBusy(null);
    }
  };

  const handleWord = async () => {
    setBusy('word');
    try {
      await exportToWord(buildPayload());
      onExported?.('Word');
    } finally {
      setBusy(null);
    }
  };

  const btnBase = compact
    ? 'px-2.5 py-1.5 rounded-md text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50'
    : 'px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50';

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={busy !== null}
        onClick={handlePdf}
        className={`${btnBase} border-red-200 bg-red-50/70 hover:bg-red-100 text-red-800`}
        title="Descargar en PDF (.pdf)"
      >
        <FileText className="w-3.5 h-3.5 shrink-0" />
        <span>{busy === 'pdf' ? 'Generando...' : 'PDF'}</span>
      </button>

      <button
        type="button"
        disabled={busy !== null}
        onClick={handleExcel}
        className={`${btnBase} border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800`}
        title="Descargar en Excel (.xlsx)"
      >
        <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
        <span>{busy === 'excel' ? 'Generando...' : 'Excel'}</span>
      </button>

      <button
        type="button"
        disabled={busy !== null}
        onClick={handleWord}
        className={`${btnBase} border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-sky-800`}
        title="Descargar en Word (.docx)"
      >
        <FileType className="w-3.5 h-3.5 shrink-0" />
        <span>{busy === 'word' ? 'Generando...' : 'Word'}</span>
      </button>
    </div>
  );
};
