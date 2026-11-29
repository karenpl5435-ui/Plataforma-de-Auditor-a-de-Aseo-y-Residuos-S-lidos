import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Pencil,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { PHVA_FLOW_DATA } from '../data/cesgeData';
import type {
  KpiIndicator,
  ProcessCharacterization,
  UserSession,
} from '../types/cleanaudit';
import type { ExportDocumentPayload } from '../utils/exporters';
import { ExportButtons } from './ExportButtons';

interface PhvaCharacterizationPanelProps {
  session: UserSession;
  characterization: ProcessCharacterization;
  kpis: KpiIndicator[];
  onUpdateCharacterization: (updated: ProcessCharacterization) => void;
  onUpdateKpi: (updated: KpiIndicator) => void;
  onExported?: (fmt: string) => void;
}

export const PhvaCharacterizationPanel: React.FC<PhvaCharacterizationPanelProps> = ({
  session,
  characterization,
  kpis,
  onUpdateCharacterization,
  onUpdateKpi,
  onExported,
}) => {
  const [selectedStepCode, setSelectedStepCode] = useState<string>('V4');
  const [tab, setTab] = useState<'phva' | 'mapeo' | 'caracterizacion'>('phva');
  const [editingChar, setEditingChar] = useState(false);
  const [charDraft, setCharDraft] = useState(characterization);
  const [editingKpiId, setEditingKpiId] = useState<string | null>(null);
  const [kpiDraft, setKpiDraft] = useState<KpiIndicator | null>(null);

  const canEdit = session.role === 'coordinacion';

  const selectedDetail = (() => {
    for (const phase of PHVA_FLOW_DATA) {
      const found = phase.steps.find((s) => s.code === selectedStepCode);
      if (found) return { phase: phase.title, ...found };
    }
    return {
      phase: 'Verificar',
      code: 'V4',
      title: 'Evaluación de cumplimiento (SÍ / NO)',
      detail:
        'Bifurcación crítica antes de cerrar turno: si NO cumple, regresa inmediatamente a Hacer (Reproceso); si SÍ cumple, pasa a Actuar.',
    };
  })();

  const buildCharacterizationPayload = (): ExportDocumentPayload => ({
    fileNameBase: `Caracterizacion-${characterization.code}`,
    documentTitle: `Caracterización del Proceso ${characterization.code} (${characterization.version})`,
    subtitle: characterization.processName,
    metadataLines: [
      `Clasificación: ${characterization.classification}`,
      `Líder / Responsable: ${characterization.leader}`,
      `Fecha de exportación: ${new Date().toLocaleDateString('es-CO')}`,
    ],
    sections: [
      {
        title: 'Ficha Técnica',
        headers: ['Elemento', 'Descripción'],
        rows: [
          ['Código y Versión', `${characterization.code} · ${characterization.version}`],
          ['Objetivo', characterization.objective],
          ['Alcance', characterization.scope],
          ['Infraestructura y Dotación', characterization.infrastructureSummary],
          ['Ambiente de Trabajo', characterization.workEnvironment],
        ],
      },
      {
        title: 'Despliegue SIPOC',
        headers: ['Proveedores', 'Entradas', 'Ciclo PHVA', 'Salidas', 'Clientes'],
        rows: [0, 1, 2, 3].map((i) => [
          characterization.sipoc.suppliers[i] ?? '',
          characterization.sipoc.inputs[i] ?? '',
          characterization.sipoc.phvaActivities[i] ?? '',
          characterization.sipoc.outputs[i] ?? '',
          characterization.sipoc.clients[i] ?? '',
        ]),
      },
      {
        title: 'Indicadores de Gestión (KPI)',
        headers: ['Indicador', 'Fórmula', 'Meta', 'Frecuencia', 'Control'],
        rows: kpis.map((k) => [
          k.name,
          k.formula,
          k.targetLabel,
          k.frequency,
          k.riskAndControl,
        ]),
      },
      {
        title: 'Normatividad Aplicable',
        headers: ['Categoría', 'Norma', 'Emisor', 'Aplicación en CESGE'],
        rows: characterization.normativity.map((n) => [
          n.category,
          n.norm,
          n.issuer,
          n.application,
        ]),
      },
    ],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Ciclo PHVA, Mapeo de Procesos y Caracterización ({characterization.code})
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Flujograma interactivo de 4 actividades por fase con bucle de reproceso, despliegue SIPOC, normatividad y los 6 indicadores de gestión.
          </p>
        </div>

        <ExportButtons
          buildPayload={buildCharacterizationPayload}
          onExported={(fmt) => onExported?.(`Caracterización ${characterization.code} exportada en ${fmt}.`)}
        />
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('phva')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'phva' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Flujograma Interactivo PHVA
        </button>
        <button
          type="button"
          onClick={() => setTab('mapeo')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'mapeo' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Mapeo del Proceso
        </button>
        <button
          type="button"
          onClick={() => setTab('caracterizacion')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'caracterizacion' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          Caracterización {characterization.code} y KPIs
        </button>
      </div>

      {/* TAB 1: Interactive PHVA Flowchart */}
      {tab === 'phva' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Flujograma del Proceso de Aseo y Residuos (Ciclo PHVA)
              </h2>
              <span className="text-xs text-slate-500">
                Haz clic en cualquier actividad para consultar su protocolo
              </span>
            </div>

            {/* 4 Phases Flow */}
            <div className="space-y-4">
              {PHVA_FLOW_DATA.map((phase, phaseIdx) => (
                <div key={phase.phase} className="space-y-2">
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center">
                          {phase.phase}
                        </span>
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {phase.phase} – {phase.title}
                          </div>
                          <div className="text-[11px] text-slate-500">{phase.subtitle}</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {phase.steps.map((st) => {
                        const active = selectedStepCode === st.code;
                        return (
                          <button
                            key={st.code}
                            type="button"
                            onClick={() => setSelectedStepCode(st.code)}
                            className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-teal-700 bg-teal-50 ring-1 ring-teal-700/20'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="font-mono text-[11px] font-bold text-teal-800">
                              {st.code}
                            </div>
                            <div className="text-xs font-semibold text-slate-900 mt-1 leading-snug">
                              {st.title}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Decision Bifurcation after Verificar (V4) */}
                    {phase.phase === 'V' && (
                      <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                          <GitBranch className="w-4 h-4 text-amber-700 shrink-0" />
                          <span>Bifurcación V4: ¿Cumple estándares y normativa?</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <div className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-800 font-semibold inline-flex items-center gap-1.5">
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>NO → Reproceso inmediato en área hallada (Regresa a Hacer)</span>
                          </div>
                          <div className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>SÍ → Avanza a Actuar y cierre de turno</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {phaseIdx < PHVA_FLOW_DATA.length - 1 ? (
                    <div className="flex justify-center">
                      <ArrowDown className="w-4 h-4 text-slate-400" />
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 text-xs font-semibold text-teal-800 bg-teal-50/70 border border-teal-200 rounded-lg py-2 px-3">
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>
                        Retroalimentación continua PHVA: Actuar (A4) actualiza estándares y programación hacia Planear (P1)
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Selected Step Detail Inspector */}
          <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 sticky top-24">
            <div className="text-xs font-mono font-bold text-teal-700">
              Actividad Seleccionada · {selectedDetail.phase} ({selectedDetail.code})
            </div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {selectedDetail.title}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">{selectedDetail.detail}</p>

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
              <div className="font-semibold text-slate-800">Controles clave asociados:</div>
              <ul className="space-y-1 list-disc list-inside">
                <li>Trazabilidad en tiempo real por usuario, fecha y jornada.</li>
                <li>Cobertura de Sótano a Piso 10 (61 ambientes / 2.862,69 m²).</li>
                <li>Cumplimiento Res. 2184/2019, Decreto 1496/2018 (SGA) e ISO 19011.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Process Mapping */}
      {tab === 'mapeo' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Mapa Institucional de Procesos — CESGE (SENA)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Articulación del proceso focal de Aseo y Residuos Sólidos con la cadena de valor del Centro.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Inputs */}
            <div className="lg:col-span-3 border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold text-slate-900 mb-2">Entradas del Sistema</div>
                <ul className="space-y-2 text-xs text-slate-700">
                  <li>• Comunidad SENA (aprendices, instructores y administrativos)</li>
                  <li>• Infraestructura Sótano a Piso 10 (61 ambientes / 2.862,69 m²)</li>
                  <li>• Normatividad Ambiental (Res. 2184) y SST (Dec. 1072 / SGA)</li>
                  <li>• Lineamientos administrativos y programación académica CESGE</li>
                </ul>
              </div>
              <div className="mt-4 hidden lg:flex justify-end text-slate-400">
                <ArrowRight className="w-5 h-5" />
              </div>
            </div>

            {/* 3 Process Tiers */}
            <div className="lg:col-span-6 space-y-3">
              <div className="border border-slate-200 rounded-xl p-4 bg-white">
                <div className="text-xs font-bold text-slate-900 mb-1.5">
                  Procesos Estratégicos (Dirección CESGE)
                </div>
                <p className="text-xs text-slate-600">
                  Planeación de cobertura y turnos · Gestión normativa y ambiental PGIRS · Control de calidad, indicadores y mejora continua.
                </p>
              </div>

              <div className="border border-teal-600 rounded-xl p-4 bg-teal-50/50">
                <div className="text-xs font-bold text-teal-900 mb-1.5">
                  Procesos Misionales / Operativos (Core Aseo y Residuos)
                </div>
                <p className="text-xs text-slate-700">
                  Limpieza y desinfección de baños y zonas comunes · Aseo de ambientes de formación (especializados y aulas) · Recolección, separación en fuente y pesaje de residuos · Evidencia fotográfica y registro en plataforma.
                </p>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-white">
                <div className="text-xs font-bold text-slate-900 mb-1.5">
                  Procesos de Apoyo Articulados
                </div>
                <p className="text-xs text-slate-600">
                  Gestión de insumos, químicos y volúmenes (Almacén) · Talento humano, turnos, SST y EPP · Soporte de plataforma digital, archivo y Mantenimiento Locativo.
                </p>
              </div>
            </div>

            {/* Outputs */}
            <div className="lg:col-span-3 border border-slate-200 rounded-xl p-4 bg-emerald-50/40 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold text-emerald-950 mb-2">Salidas y Resultados</div>
                <ul className="space-y-2 text-xs text-slate-700">
                  <li>• Ambientes, baños y zonas comunes limpios, seguros y desinfectados</li>
                  <li>• Aprovechamiento (≥ 45%) y disposición final certificada (RESPEL/RAEE)</li>
                  <li>• Cumplimiento legal, sanitario (Ley 9/1979) y ambiental (ISO 14001)</li>
                  <li>• Satisfacción de usuarios CESGE y soporte auditable en plataforma</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Characterization CESGE-GA-CP-01 + SIPOC + Normativity + 6 KPIs */}
      {tab === 'caracterizacion' && (
        <div className="space-y-6">
          {/* Ficha Técnica */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Ficha Técnica de Caracterización · {characterization.code} ({characterization.version})
                </h2>
                <p className="text-xs text-slate-500">{characterization.classification}</p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    if (editingChar) {
                      onUpdateCharacterization(charDraft);
                      setEditingChar(false);
                    } else {
                      setCharDraft(characterization);
                      setEditingChar(true);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {editingChar ? 'Guardar Caracterización' : 'Editar Ficha'}
                </button>
              )}
            </div>

            {editingChar ? (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Objetivo</label>
                  <textarea
                    rows={2}
                    value={charDraft.objective}
                    onChange={(e) => setCharDraft({ ...charDraft, objective: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Alcance</label>
                  <textarea
                    rows={2}
                    value={charDraft.scope}
                    onChange={(e) => setCharDraft({ ...charDraft, scope: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Líder / Responsable</label>
                  <input
                    type="text"
                    value={charDraft.leader}
                    onChange={(e) => setCharDraft({ ...charDraft, leader: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="font-bold text-slate-900 mb-1">Objetivo del Proceso</div>
                  <p className="text-slate-600 leading-relaxed">{characterization.objective}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="font-bold text-slate-900 mb-1">Alcance y Responsable</div>
                  <p className="text-slate-600 leading-relaxed">{characterization.scope}</p>
                  <p className="text-slate-700 font-semibold mt-2">
                    Responsable: {characterization.leader}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="font-bold text-slate-900 mb-1">Infraestructura y Dotación</div>
                  <p className="text-slate-600 leading-relaxed">
                    {characterization.infrastructureSummary}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="font-bold text-slate-900 mb-1">Ambiente de Trabajo (SST)</div>
                  <p className="text-slate-600 leading-relaxed">
                    {characterization.workEnvironment}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* SIPOC */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Despliegue SIPOC (Proveedores – Entradas – Ciclo PHVA – Salidas – Clientes)
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-xs">
              {[
                { title: 'Proveedores (P)', items: characterization.sipoc.suppliers },
                { title: 'Entradas (I)', items: characterization.sipoc.inputs },
                { title: 'Ciclo PHVA (P)', items: characterization.sipoc.phvaActivities },
                { title: 'Salidas (O)', items: characterization.sipoc.outputs },
                { title: 'Clientes (C)', items: characterization.sipoc.clients },
              ].map((col) => (
                <div key={col.title} className="p-4 space-y-2">
                  <div className="font-bold text-slate-900">{col.title}</div>
                  <ul className="space-y-1.5 text-slate-600">
                    {col.items.map((it, idx) => (
                      <li key={idx}>• {it}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* 6 KPIs */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Los 6 Indicadores de Gestión (KPI) y Fórmulas
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Indicador</th>
                    <th className="py-3 px-4">Fórmula de Cálculo</th>
                    <th className="py-3 px-4">Meta</th>
                    <th className="py-3 px-4">Frecuencia</th>
                    <th className="py-3 px-4">Riesgo y Control</th>
                    {canEdit && <th className="py-3 px-4 text-right">Editar</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {kpis.map((kpi) => {
                    const isEd = editingKpiId === kpi.id && kpiDraft;
                    return (
                      <tr key={kpi.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 font-bold text-slate-900">{kpi.name}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                          {isEd ? (
                            <input
                              type="text"
                              value={kpiDraft.formula}
                              onChange={(e) =>
                                setKpiDraft({ ...kpiDraft, formula: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-slate-300 rounded"
                            />
                          ) : (
                            kpi.formula
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-teal-800 whitespace-nowrap">
                          {isEd ? (
                            <input
                              type="text"
                              value={kpiDraft.targetLabel}
                              onChange={(e) =>
                                setKpiDraft({ ...kpiDraft, targetLabel: e.target.value })
                              }
                              className="w-24 px-2 py-1 border border-slate-300 rounded"
                            />
                          ) : (
                            kpi.targetLabel
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{kpi.frequency}</td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs">{kpi.riskAndControl}</td>
                        {canEdit && (
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {isEd ? (
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateKpi(kpiDraft);
                                    setEditingKpiId(null);
                                  }}
                                  className="px-2 py-1 rounded bg-slate-900 text-white text-[11px] cursor-pointer"
                                >
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingKpiId(null)}
                                  className="px-2 py-1 rounded border border-slate-200 text-[11px] cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingKpiId(kpi.id);
                                  setKpiDraft(kpi);
                                }}
                                className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                title="Editar indicador"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Normativity */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Marco Normativo y Referentes Aplicables (SIGA / SST / Ambiental)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Categoría</th>
                    <th className="py-3 px-4">Norma Vigente</th>
                    <th className="py-3 px-4">Emisor</th>
                    <th className="py-3 px-4">Aplicación Obligatoria en CESGE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {characterization.normativity.map((n, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{n.category}</td>
                      <td className="py-2.5 px-4 font-mono text-teal-800 font-semibold">{n.norm}</td>
                      <td className="py-2.5 px-4 text-slate-600">{n.issuer}</td>
                      <td className="py-2.5 px-4 text-slate-700">{n.application}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
