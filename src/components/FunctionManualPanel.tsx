import React, { useState } from 'react';
import { BookOpen, FileText, Pencil, Printer, Shield, Users } from 'lucide-react';
import type { RoleFunctionManual, UserSession } from '../types/cleanaudit';
import type { ExportDocumentPayload } from '../utils/exporters';
import { ExportButtons } from './ExportButtons';

interface FunctionManualPanelProps {
  session: UserSession;
  manuals: RoleFunctionManual[];
  onUpdateManual: (updated: RoleFunctionManual) => void;
  onExported?: (msg: string) => void;
}

export const FunctionManualPanel: React.FC<FunctionManualPanelProps> = ({
  session,
  manuals,
  onUpdateManual,
  onExported,
}) => {
  const [selectedId, setSelectedId] = useState<string>(manuals[0]?.id ?? '');
  const [editing, setEditing] = useState(false);
  const [showPdfRef, setShowPdfRef] = useState(false);

  const activeManual = manuals.find((m) => m.id === selectedId) ?? manuals[0];
  const [draft, setDraft] = useState<RoleFunctionManual | null>(null);

  const canEdit = session.role === 'coordinacion';

  const buildManualPayload = (): ExportDocumentPayload => ({
    fileNameBase: 'Manual-de-Funciones-Aseo-Residuos-CESGE',
    documentTitle: 'Manual de Funciones Integrado — Proceso de Aseo y Residuos Sólidos CESGE',
    subtitle: 'Responsabilidades diarias, por jornada, por área y de seguridad (SST/SIGA)',
    metadataLines: [
      'Centro de Servicios y Gestión Empresarial (CESGE) — SENA',
      `Roles incluidos: ${manuals.length} perfiles institucionales`,
      `Fecha de emisión: ${new Date().toLocaleDateString('es-CO')}`,
    ],
    sections: manuals.map((m) => ({
      title: m.roleTitle,
      headers: ['Dimensión de Responsabilidad', 'Detalle Operativo'],
      rows: [
        ['Objetivo del Cargo', m.objective],
        ['Responsabilidades Diarias', m.dailyResponsibilities.join(' | ')],
        ['Jornada Mañana (06:00–14:00)', m.shiftResponsibilities.manana],
        ['Jornada Tarde (14:00–22:00)', m.shiftResponsibilities.tarde],
        ['Jornada Noche (22:00–06:00)', m.shiftResponsibilities.noche],
        ['Área: Baños', m.areaResponsibilities.banos],
        ['Área: Ambientes (61 espacios)', m.areaResponsibilities.ambientes],
        ['Área: Zonas Comunes y Acopio', m.areaResponsibilities.zonasComunes],
        ['Seguridad SST / Bioseguridad / SGA', m.safetyResponsibilities.join(' | ')],
      ],
    })),
  });

  const startEdit = () => {
    if (!activeManual) return;
    setDraft(JSON.parse(JSON.stringify(activeManual)) as RoleFunctionManual);
    setEditing(true);
  };

  const saveEdit = () => {
    if (!draft) return;
    onUpdateManual(draft);
    setEditing(false);
    setDraft(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Manual de Funciones Integrado por Rol (CESGE — SENA)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Responsabilidades diarias, por jornada (Mañana/Tarde/Noche), por área (Baños/Ambientes/Zonas Comunes) y de seguridad SST.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPdfRef((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-teal-700" />
            {showPdfRef ? 'Ocultar Manual PDF Base' : 'Ver Manual PDF Base'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>

          <ExportButtons
            buildPayload={buildManualPayload}
            onExported={(fmt) => onExported?.(`Manual de Funciones descargado en ${fmt}.`)}
          />
        </div>
      </div>

      {showPdfRef && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Documento Maestro Institucional Adjunto (PDF)
            </span>
            <a
              href="/assets/aistudio/Plataforma_uditoria_cesge_7d91a023.pdf"
              download="Manual_Auditoria_CESGE_SENA.pdf"
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Descargar PDF Original
            </a>
          </div>
          <iframe
            src="/assets/aistudio/Plataforma_uditoria_cesge_7d91a023.pdf"
            title="Manual Integral CESGE"
            className="w-full h-[460px] border-0"
          />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Role List */}
        <div className="xl:col-span-4 space-y-2">
          {manuals.map((m) => {
            const active = m.id === activeManual?.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedId(m.id);
                  setEditing(false);
                }}
                className={`w-full p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-teal-700 bg-teal-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <Users className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{m.roleTitle}</div>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{m.objective}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Manual Detail */}
        {activeManual && (
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Perfil de Cargo y Funciones
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-1">{activeManual.roleTitle}</h2>
              </div>

              {canEdit && !editing && (
                <button
                  type="button"
                  onClick={startEdit}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar funciones
                </button>
              )}
            </div>

            {editing && draft ? (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Objetivo</label>
                  <textarea
                    rows={3}
                    value={draft.objective}
                    onChange={(e) => setDraft({ ...draft, objective: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Responsabilidades Diarias (una por línea)
                  </label>
                  <textarea
                    rows={4}
                    value={draft.dailyResponsibilities.join('\n')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        dailyResponsibilities: e.target.value.split('\n').filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Mañana</label>
                    <textarea
                      rows={3}
                      value={draft.shiftResponsibilities.manana}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          shiftResponsibilities: {
                            ...draft.shiftResponsibilities,
                            manana: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Tarde</label>
                    <textarea
                      rows={3}
                      value={draft.shiftResponsibilities.tarde}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          shiftResponsibilities: {
                            ...draft.shiftResponsibilities,
                            tarde: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Noche</label>
                    <textarea
                      rows={3}
                      value={draft.shiftResponsibilities.noche}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          shiftResponsibilities: {
                            ...draft.shiftResponsibilities,
                            noche: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Responsabilidades de Seguridad SST (una por línea)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.safetyResponsibilities.join('\n')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        safetyResponsibilities: e.target.value.split('\n').filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={saveEdit}
                    className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
                  >
                    Guardar cambios del Manual
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-xs font-bold text-slate-900 mb-1">Objetivo del Rol</div>
                  <p className="text-sm text-slate-700 leading-relaxed">{activeManual.objective}</p>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">
                    Responsabilidades Diarias
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {activeManual.dailyResponsibilities.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono text-xs text-teal-700 font-bold mt-0.5">
                          0{i + 1}.
                        </span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">
                    Responsabilidades por Jornada Operativa
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Mañana (06:00–14:00)</div>
                      <p className="text-slate-600 leading-relaxed">
                        {activeManual.shiftResponsibilities.manana}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Tarde (14:00–22:00)</div>
                      <p className="text-slate-600 leading-relaxed">
                        {activeManual.shiftResponsibilities.tarde}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Noche (22:00–06:00)</div>
                      <p className="text-slate-600 leading-relaxed">
                        {activeManual.shiftResponsibilities.noche}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-900 mb-2">
                    Responsabilidades por Tipología de Área
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="font-bold text-slate-900 mb-1">Baños</div>
                      <p className="text-slate-600 leading-relaxed">
                        {activeManual.areaResponsibilities.banos}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="font-bold text-slate-900 mb-1">Ambientes</div>
                      <p className="text-slate-600 leading-relaxed">
                        {activeManual.areaResponsibilities.ambientes}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="font-bold text-slate-900 mb-1">Zonas Comunes</div>
                      <p className="text-slate-600 leading-relaxed">
                        {activeManual.areaResponsibilities.zonasComunes}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40">
                  <div className="text-xs font-bold text-slate-900 mb-1.5 inline-flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-amber-700" />
                    Responsabilidades de Seguridad (SST, EPP, FDS y SGA)
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {activeManual.safetyResponsibilities.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
