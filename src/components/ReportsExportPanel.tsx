import React, { useMemo, useState } from 'react';
import { FileBarChart2, Filter, Layers } from 'lucide-react';
import type {
  AreaEnvironment,
  AreaType,
  AuditRecord,
  ChecklistTaskExecution,
  FloorZone,
  KitDeliveryRecord,
  KpiIndicator,
  PacReprocessRecord,
  ShiftId,
  ShiftSchedule,
  SupplyProduct,
  WasteLogRecord,
} from '../types/cleanaudit';
import type { ExportDocumentPayload } from '../utils/exporters';
import { formatSqm } from '../utils/format';
import { ExportButtons } from './ExportButtons';

interface ReportsExportPanelProps {
  floors: FloorZone[];
  environments: AreaEnvironment[];
  shifts: ShiftSchedule[];
  executions: ChecklistTaskExecution[];
  audits: AuditRecord[];
  supplies: SupplyProduct[];
  kitDeliveries: KitDeliveryRecord[];
  wasteLogs: WasteLogRecord[];
  pacs: PacReprocessRecord[];
  kpis: KpiIndicator[];
  onExported?: (msg: string) => void;
}

type ReportId =
  | 'diario_turno'
  | 'evidencia_foto'
  | 'consumo_insumos'
  | 'pgirs_residuos'
  | 'sst_bioseguridad'
  | 'kpi_phva'
  | 'inventario_pisos'
  | 'consolidado_general';

export const ReportsExportPanel: React.FC<ReportsExportPanelProps> = ({
  floors,
  environments,
  shifts,
  executions,
  audits,
  supplies,
  kitDeliveries,
  wasteLogs,
  pacs,
  kpis,
  onExported,
}) => {
  const sortedFloors = useMemo(() => floors.slice().sort((a, b) => a.order - b.order), [floors]);

  const [dateFrom, setDateFrom] = useState('2026-11-01');
  const [dateTo, setDateTo] = useState('2026-12-31');
  const [shiftFilter, setShiftFilter] = useState<'all' | ShiftId>('all');
  const [floorFilter, setFloorFilter] = useState<string>('all');
  const [areaTypeFilter, setAreaTypeFilter] = useState<'all' | AreaType>('all');
  const [responsibleFilter, setResponsibleFilter] = useState('');
  const [selectedReport, setSelectedReport] = useState<ReportId>('diario_turno');

  const filteredEnvs = useMemo(() => {
    return environments.filter((e) => {
      if (floorFilter !== 'all' && e.floorId !== floorFilter) return false;
      if (areaTypeFilter !== 'all' && e.areaType !== areaTypeFilter) return false;
      return true;
    });
  }, [environments, floorFilter, areaTypeFilter]);

  const filteredExecutions = useMemo(() => {
    const resp = responsibleFilter.trim().toLowerCase();
    return executions.filter((ex) => {
      if (ex.date < dateFrom || ex.date > dateTo) return false;
      if (shiftFilter !== 'all' && ex.shiftId !== shiftFilter) return false;
      if (floorFilter !== 'all' && ex.floorId !== floorFilter) return false;
      if (areaTypeFilter !== 'all' && ex.areaType !== areaTypeFilter) return false;
      if (resp && !ex.operatorName.toLowerCase().includes(resp)) return false;
      return true;
    });
  }, [executions, dateFrom, dateTo, shiftFilter, floorFilter, areaTypeFilter, responsibleFilter]);

  const filteredWaste = useMemo(() => {
    const resp = responsibleFilter.trim().toLowerCase();
    return wasteLogs.filter((w) => {
      if (w.date < dateFrom || w.date > dateTo) return false;
      if (shiftFilter !== 'all' && w.shiftId !== shiftFilter) return false;
      if (floorFilter !== 'all' && w.floorId !== floorFilter) return false;
      if (resp && !w.operatorName.toLowerCase().includes(resp)) return false;
      return true;
    });
  }, [wasteLogs, dateFrom, dateTo, shiftFilter, floorFilter, responsibleFilter]);

  const filteredAudits = useMemo(() => {
    const resp = responsibleFilter.trim().toLowerCase();
    return audits.filter((a) => {
      if (a.date < dateFrom || a.date > dateTo) return false;
      if (shiftFilter !== 'all' && a.shiftId && a.shiftId !== shiftFilter) return false;
      if (floorFilter !== 'all' && a.floorId && a.floorId !== floorFilter) return false;
      if (resp && !a.inspector.toLowerCase().includes(resp)) return false;
      return true;
    });
  }, [audits, dateFrom, dateTo, shiftFilter, floorFilter, responsibleFilter]);

  const filterSummaryLines = [
    `Rango de fechas: ${dateFrom} a ${dateTo}`,
    `Jornada: ${shiftFilter === 'all' ? 'Todas (Mañana, Tarde, Noche)' : shiftFilter.toUpperCase()}`,
    `Nivel / Piso: ${
      floorFilter === 'all'
        ? 'Todos (Sótano a Piso 10)'
        : floors.find((f) => f.id === floorFilter)?.name ?? floorFilter
    }`,
    `Tipología: ${areaTypeFilter === 'all' ? 'Todas (Baños, Ambientes, Zonas Comunes)' : areaTypeFilter}`,
    `Responsable filtrado: ${responsibleFilter.trim() || 'Todos'}`,
  ];

  const buildPayloadForReport = (reportId: ReportId): ExportDocumentPayload => {
    switch (reportId) {
      case 'diario_turno': {
        return {
          fileNameBase: `Informe-Diario-Turno-CESGE-${dateTo}`,
          documentTitle: '1. Informe Diario de Cumplimiento por Turno',
          subtitle: 'Destinatarios: Supervisor de Aseo y Coordinación de Servicios Generales',
          metadataLines: filterSummaryLines,
          sections: [
            {
              title: 'Resumen de Jornadas y Cobertura',
              headers: ['Jornada', 'Horario', 'Estado Turno', 'Operarios Asignados', 'Control'],
              rows: shifts.map((s) => [
                s.name,
                s.schedule,
                s.closedToday ? 'Cerrado 100% Validado' : 'En Operación',
                s.assignedOperators.join('; '),
                s.controlProtocol,
              ]),
            },
            {
              title: 'Registros de Check-list y Novedades en Turno',
              headers: ['Fecha', 'Jornada', 'Piso', 'Espacio', 'Operario', 'Estado', 'Novedad'],
              rows: filteredExecutions.map((ex) => {
                const env = environments.find((e) => e.id === ex.environmentId);
                const fl = floors.find((f) => f.id === ex.floorId);
                return [
                  ex.date,
                  ex.shiftId.toUpperCase(),
                  fl?.name ?? ex.floorId,
                  env ? `${env.code} ${env.name}` : ex.environmentId,
                  ex.operatorName,
                  ex.status,
                  ex.hasNovelty ? ex.noveltyDescription ?? 'Sí' : 'Sin novedad',
                ];
              }),
            },
          ],
        };
      }

      case 'evidencia_foto': {
        return {
          fileNameBase: `Informe-Evidencia-Fotografica-CESGE-${dateTo}`,
          documentTitle: '2. Informe de Evidencia Fotográfica por Piso',
          subtitle: 'Destinatarios: Líder de Servicios Generales y Equipo de Auditoría',
          metadataLines: filterSummaryLines,
          sections: [
            {
              title: 'Cobertura Fotográfica por Nivel y Espacio',
              headers: ['Nivel', 'Código', 'Espacio', 'Tipología', 'Metraje', 'Fotos Estándar', 'Estado'],
              rows: filteredEnvs.map((env) => {
                const fl = floors.find((f) => f.id === env.floorId);
                return [
                  fl?.name ?? env.floorId,
                  env.code,
                  env.name,
                  env.areaType,
                  env.areaSqm > 0 ? formatSqm(env.areaSqm) : 'N/A',
                  env.photos.length,
                  env.photos.length > 0 ? 'Con estándar visual' : 'Pendiente foto',
                ];
              }),
            },
          ],
        };
      }

      case 'consumo_insumos': {
        return {
          fileNameBase: `Informe-Consumo-Insumos-CESGE-${dateTo}`,
          documentTitle: '3. Informe de Consumo y Stock de Insumos',
          subtitle: 'Destinatarios: Almacén, Compras y Coordinación Administrativa',
          metadataLines: filterSummaryLines,
          sections: [
            {
              title: 'Consumo Real vs. Proyección Mensual',
              headers: ['Insumo', 'Dosificación', 'Proyección Mes', 'Consumo Real', 'Stock Actual', 'Alerta'],
              rows: supplies.map((s) => [
                s.name,
                s.dosageFormula,
                `${s.estimatedMonthlyMin}–${s.estimatedMonthlyMax} ${s.unit}`,
                `${s.consumedThisMonth} ${s.unit}`,
                `${s.currentStock} ${s.unit}`,
                s.currentStock <= s.minStockAlert ? 'STOCK MÍNIMO' : 'Normal',
              ]),
            },
            {
              title: 'Entregas de Kits Dosificados',
              headers: ['Fecha', 'Jornada', 'Operario', 'Cobertura m²', 'EPP OK', 'FDS OK'],
              rows: kitDeliveries.map((k) => [
                k.date,
                k.shiftId.toUpperCase(),
                k.operatorName,
                formatSqm(k.totalSqmCovered),
                k.eppVerified ? 'Sí' : 'No',
                k.fdsVerified ? 'Sí' : 'No',
              ]),
            },
          ],
        };
      }

      case 'pgirs_residuos': {
        return {
          fileNameBase: `Informe-PGIRS-Residuos-CESGE-${dateTo}`,
          documentTitle: '4. Informe de Gestión y Pesaje de Residuos (PGIRS)',
          subtitle: 'Destinatarios: Referente Ambiental (SIGA) y Subdirección de Centro',
          metadataLines: filterSummaryLines,
          sections: [
            {
              title: 'Bitácora de Pesaje por Código de Colores (Res. 2184 / PGIRASA / RAEE)',
              headers: ['Fecha', 'Jornada', 'Origen', 'Blanca (kg)', 'Verde (kg)', 'Negra (kg)', 'Roja (kg)', 'RAEE (kg)', '% Aprov.', 'Manifiesto'],
              rows: filteredWaste.map((w) => {
                const tot =
                  w.weightsKg.blanca +
                  w.weightsKg.verde +
                  w.weightsKg.negra +
                  w.weightsKg.roja +
                  w.weightsKg.raee;
                const pct =
                  tot > 0
                    ? `${(((w.weightsKg.blanca + w.weightsKg.verde) / tot) * 100).toFixed(1)}%`
                    : '0%';
                return [
                  w.date,
                  w.shiftId.toUpperCase(),
                  w.originArea,
                  w.weightsKg.blanca.toFixed(1),
                  w.weightsKg.verde.toFixed(1),
                  w.weightsKg.negra.toFixed(1),
                  w.weightsKg.roja.toFixed(1),
                  w.weightsKg.raee.toFixed(1),
                  pct,
                  w.manifestCode ?? (w.deliveredToManager ? 'Entregado' : 'En acopio'),
                ];
              }),
            },
          ],
        };
      }

      case 'sst_bioseguridad': {
        return {
          fileNameBase: `Informe-SST-Bioseguridad-CESGE-${dateTo}`,
          documentTitle: '5. Informe de Inspección SST y Bioseguridad',
          subtitle: 'Destinatarios: Equipo SST y Comité SIGA',
          metadataLines: filterSummaryLines,
          sections: [
            {
              title: 'Control de FDS, SGA y EPP por Producto',
              headers: ['Producto', 'Código FDS', 'FDS Disponible', 'Requisitos SST / Bioseguridad'],
              rows: supplies.map((s) => [
                s.name,
                s.fdsCode,
                s.fdsAvailable ? 'Disponible en español' : 'Faltante',
                s.sstNotes,
              ]),
            },
            {
              title: 'Hallazgos y Planes de Acción Correctiva (PAC)',
              headers: ['Fecha', 'Piso', 'Severidad', 'Hallazgo', 'Acción Correctiva', 'Estado'],
              rows: pacs.map((p) => [
                p.createdAt.slice(0, 10),
                floors.find((f) => f.id === p.floorId)?.name ?? p.floorId,
                p.severity,
                p.finding,
                p.correctiveAction,
                p.status,
              ]),
            },
          ],
        };
      }

      case 'kpi_phva': {
        return {
          fileNameBase: `Tablero-Ejecutivo-KPI-PHVA-CESGE-${dateTo}`,
          documentTitle: '6. Tablero Ejecutivo de Indicadores (KPI) y PHVA',
          subtitle: 'Destinatarios: Subdirección, Comité SIGA y Auditoría Interna',
          metadataLines: filterSummaryLines,
          sections: [
            {
              title: 'Indicadores de Gestión (KPI)',
              headers: ['Indicador', 'Fórmula', 'Meta', 'Frecuencia', 'Control Preventivo'],
              rows: kpis.map((k) => [
                k.name,
                k.formula,
                k.targetLabel,
                k.frequency,
                k.riskAndControl,
              ]),
            },
            {
              title: 'Auditorías Recientes ISO 19011',
              headers: ['Fecha', 'Piso', 'Inspector', 'Puntaje', 'Estado', 'Observaciones'],
              rows: filteredAudits.map((a) => [
                a.date,
                floors.find((f) => f.id === a.floorId)?.name ?? 'General',
                a.inspector,
                a.globalScorePct !== undefined ? `${a.globalScorePct}%` : '-',
                a.status,
                a.notes,
              ]),
            },
          ],
        };
      }

      case 'inventario_pisos': {
        return {
          fileNameBase: `Inventario-Pisos-Medidas-CESGE-${dateTo}`,
          documentTitle: 'Inventario Maestro de Pisos, Ambientes y Medidas (Sótano a Piso 10)',
          subtitle: '61 Ambientes inventariados (2.862,69 m²) + Sótano, Baños y Zonas Comunes',
          metadataLines: filterSummaryLines,
          sections: [
            {
              title: 'Detalle Completo por Nivel y Tipología',
              headers: ['Nivel', 'Código', 'Nombre del Espacio', 'Tipología', 'Categoría', 'Área (m²)', 'Requerimientos Especiales'],
              rows: filteredEnvs.map((e) => [
                floors.find((f) => f.id === e.floorId)?.name ?? e.floorId,
                e.code,
                e.name,
                e.areaType,
                e.category,
                e.areaSqm > 0 ? e.areaSqm.toFixed(2) : 'N/A',
                e.requirements,
              ]),
            },
          ],
        };
      }

      case 'consolidado_general':
      default: {
        return {
          fileNameBase: `Consolidado-General-CESGE-${dateTo}`,
          documentTitle: 'Consolidado General de la Plataforma — Aseo y Residuos Sólidos CESGE',
          subtitle: 'Reporte integral: Inventario, Turnos, Insumos, PGIRS, Auditorías y KPIs',
          metadataLines: filterSummaryLines,
          sections: [
            {
              title: '1. Resumen de Niveles (Sótano a Piso 10)',
              headers: ['Nivel', 'Ambientes', 'Baños', 'Zonas Comunes', 'Metraje (m²)'],
              rows: sortedFloors.map((fl) => {
                const items = environments.filter((e) => e.floorId === fl.id);
                const ambs = items.filter((e) => e.areaType === 'ambiente');
                const sqm = ambs.reduce((s, e) => s + e.areaSqm, 0);
                return [
                  fl.name,
                  ambs.length,
                  items.filter((e) => e.areaType === 'bano').length,
                  items.filter((e) => e.areaType === 'zona_comun').length,
                  sqm > 0 ? sqm.toFixed(2) : 'N/A',
                ];
              }),
            },
            {
              title: '2. Insumos y Stock',
              headers: ['Producto', 'Dosificación', 'Consumo Mes', 'Stock Actual'],
              rows: supplies.map((s) => [
                s.name,
                s.dosageFormula,
                `${s.consumedThisMonth} ${s.unit}`,
                `${s.currentStock} ${s.unit}`,
              ]),
            },
            {
              title: '3. Pesaje de Residuos PGIRS',
              headers: ['Fecha', 'Blanca (kg)', 'Verde (kg)', 'Negra (kg)', 'Roja (kg)', 'RAEE (kg)'],
              rows: filteredWaste.map((w) => [
                w.date,
                w.weightsKg.blanca.toFixed(1),
                w.weightsKg.verde.toFixed(1),
                w.weightsKg.negra.toFixed(1),
                w.weightsKg.roja.toFixed(1),
                w.weightsKg.raee.toFixed(1),
              ]),
            },
            {
              title: '4. Indicadores KPI',
              headers: ['Indicador', 'Fórmula', 'Meta'],
              rows: kpis.map((k) => [k.name, k.formula, k.targetLabel]),
            },
          ],
        };
      }
    }
  };

  const REPORTS_META: {
    id: ReportId;
    title: string;
    cadence: string;
    audience: string;
  }[] = [
    {
      id: 'diario_turno',
      title: '1. Informe Diario de Cumplimiento por Turno',
      cadence: 'Diaria — Cierre de jornada',
      audience: 'Supervisor de Aseo y Coordinación de Servicios Generales',
    },
    {
      id: 'evidencia_foto',
      title: '2. Informe de Evidencia Fotográfica por Piso',
      cadence: 'Semanal / Bajo demanda',
      audience: 'Líder de Servicios Generales y Equipo de Auditoría',
    },
    {
      id: 'consumo_insumos',
      title: '3. Informe de Consumo y Stock de Insumos',
      cadence: 'Quincenal / Mensual',
      audience: 'Almacén, Compras y Coordinación Administrativa',
    },
    {
      id: 'pgirs_residuos',
      title: '4. Informe de Gestión y Pesaje de Residuos (PGIRS)',
      cadence: 'Mensual',
      audience: 'Referente Ambiental (SIGA) y Subdirección de Centro',
    },
    {
      id: 'sst_bioseguridad',
      title: '5. Informe de Inspección SST y Bioseguridad',
      cadence: 'Mensual',
      audience: 'Equipo SST',
    },
    {
      id: 'kpi_phva',
      title: '6. Tablero Ejecutivo de Indicadores (KPI) y PHVA',
      cadence: 'Trimestral / Semestral',
      audience: 'Subdirección, Comité SIGA y Auditoría Interna',
    },
    {
      id: 'inventario_pisos',
      title: 'Inventario General de Pisos, Ambientes y Medidas (m²)',
      cadence: 'Bajo demanda',
      audience: 'Coordinación y Auditoría',
    },
    {
      id: 'consolidado_general',
      title: 'Consolidado General del Sistema CESGE',
      cadence: 'Integral',
      audience: 'Dirección / Auditoría Externa',
    },
  ];

  const activePayload = buildPayloadForReport(selectedReport);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Módulo de Informes y Descarga (PDF, Excel, Word)
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Filtra por fecha, jornada, piso, tipología de área y responsable para previsualizar y exportar cualquiera de los informes oficiales del CESGE.
        </p>
      </div>

      {/* Filters Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
          <Filter className="w-3.5 h-3.5 text-teal-700" />
          <span>Filtros Dinámicos de Reporte</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Fecha desde
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Fecha hasta
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jornada</label>
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value as 'all' | ShiftId)}
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
            >
              <option value="all">Todas las jornadas</option>
              <option value="manana">Mañana</option>
              <option value="tarde">Tarde</option>
              <option value="noche">Noche</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nivel / Piso
            </label>
            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
            >
              <option value="all">Todos (Sótano a Piso 10)</option>
              {sortedFloors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Tipología / Responsable
            </label>
            <div className="flex gap-1.5">
              <select
                value={areaTypeFilter}
                onChange={(e) => setAreaTypeFilter(e.target.value as 'all' | AreaType)}
                className="w-1/2 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="all">Todas</option>
                <option value="bano">Baños</option>
                <option value="ambiente">Ambientes</option>
                <option value="zona_comun">Z. Comunes</option>
              </select>
              <input
                type="text"
                value={responsibleFilter}
                onChange={(e) => setResponsibleFilter(e.target.value)}
                placeholder="Responsable..."
                className="w-1/2 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Report Selector Grid + Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-4 space-y-2.5">
          {REPORTS_META.map((rep) => {
            const active = selectedReport === rep.id;
            return (
              <div
                key={rep.id}
                onClick={() => setSelectedReport(rep.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedReport(rep.id);
                  }
                }}
                className={`p-3.5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                  active
                    ? 'border-teal-700 bg-teal-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900">{rep.title}</div>
                  <FileBarChart2 className="w-4 h-4 text-teal-700 shrink-0" />
                </div>
                <div className="text-[11px] text-slate-500">
                  {rep.cadence} · {rep.audience}
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <ExportButtons
                    compact
                    buildPayload={() => buildPayloadForReport(rep.id)}
                    onExported={(fmt) => onExported?.(`${rep.title} descargado en ${fmt}.`)}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Preview of Selected Report */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
            <div>
              <div className="text-[11px] font-semibold text-teal-800 inline-flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" />
                Vista Previa en Tiempo Real
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-0.5">
                {activePayload.documentTitle}
              </h2>
              <p className="text-xs text-slate-500">{activePayload.subtitle}</p>
            </div>

            <ExportButtons
              buildPayload={() => activePayload}
              onExported={(fmt) => onExported?.(`Informe exportado en formato ${fmt}.`)}
            />
          </div>

          <div className="p-5 space-y-6">
            {activePayload.sections.map((sec, sIdx) => (
              <div key={sIdx} className="space-y-2">
                <h3 className="text-xs font-bold text-slate-900">{sec.title}</h3>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        {sec.headers.map((h, i) => (
                          <th key={i} className="py-2 px-3 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {sec.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={sec.headers.length}
                            className="py-6 text-center text-slate-500"
                          >
                            No hay registros que coincidan con los filtros seleccionados.
                          </td>
                        </tr>
                      ) : (
                        sec.rows.slice(0, 25).map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-50/60">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="py-2 px-3 text-slate-700">
                                {String(cell)}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                {sec.rows.length > 25 && (
                  <p className="text-[11px] text-slate-500">
                    Mostrando 25 de {sec.rows.length} filas en vista previa. La descarga en PDF, Excel y Word incluye el 100% de registros.
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
