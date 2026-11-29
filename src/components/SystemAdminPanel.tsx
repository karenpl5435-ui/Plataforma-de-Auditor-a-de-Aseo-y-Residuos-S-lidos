import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  History,
  Pencil,
  RotateCcw,
  Settings2,
  Terminal,
  Trash2,
} from 'lucide-react';
import type {
  ChangeHistoryEntry,
  FloorZone,
  ShiftSchedule,
  UserSession,
} from '../types/cleanaudit';
import { downloadTextFile } from '../utils/exporters';
import { formatShortDate } from '../utils/format';

interface SystemAdminPanelProps {
  session: UserSession;
  floors: FloorZone[];
  shifts: ShiftSchedule[];
  changeHistory: ChangeHistoryEntry[];
  installedAt: string;
  environmentsCount: number;
  totalOfficialSqm: number;
  auditsCount: number;
  wasteLogsCount: number;
  onUpdateFloor: (floor: FloorZone) => void;
  onUpdateShift: (shift: ShiftSchedule) => void;
  onExportFullJson: () => void;
  onExportFullExcel: () => void;
  onReinitializeBaseData: () => void;
  onCleanUninstall: () => Promise<void>;
}

const INSTALL_SH_SCRIPT = `#!/usr/bin/env bash
# Instalador Oficial — Plataforma de Auditoría de Aseo y Residuos Sólidos CESGE (SENA)
set -e
echo "=== 1. Verificando Node.js y npm ==="
node -v
npm -v

echo "=== 2. Instalando dependencias de la plataforma ==="
npm install

echo "=== 3. Generando compilación de producción ==="
npm run build

echo "=== 4. Iniciando servidor en puerto 3000 ==="
echo "Accede en http://localhost:3000 — Los datos maestros CESGE (11 niveles, 61 ambientes, 2.862,69 m2) se cargan automaticamente."
npm run dev
`;

const INSTALL_PS1_SCRIPT = `# Instalador PowerShell — Plataforma de Auditoría CESGE (SENA)
Write-Host "=== 1. Verificando Node.js y npm ===" -ForegroundColor Cyan
node -v
npm -v

Write-Host "=== 2. Instalando dependencias ===" -ForegroundColor Cyan
npm install

Write-Host "=== 3. Compilando aplicación ===" -ForegroundColor Cyan
npm run build

Write-Host "=== 4. Iniciando plataforma en http://localhost:3000 ===" -ForegroundColor Green
npm run dev
`;

const UNINSTALL_SH_SCRIPT = `#!/usr/bin/env bash
# Desinstalador Limpio — Plataforma de Auditoría CESGE (SENA)
set -e
echo "IMPORTANTE: Asegurate de haber descargado el Respaldo Completo (.json y .xlsx) desde la interfaz web."
echo "=== 1. Deteniendo procesos activos en puerto 3000 ==="
pkill -f "vite" || true

echo "=== 2. Eliminando compilaciones, dependencias y caché temporal ==="
rm -rf dist node_modules .vite

echo "=== Desinstalación limpia completada sin residuos corruptos. ==="
`;

const UNINSTALL_PS1_SCRIPT = `# Desinstalador Limpio PowerShell — Plataforma de Auditoría CESGE (SENA)
Write-Host "IMPORTANTE: Asegurate de haber exportado tu respaldo completo (.json y .xlsx) antes de continuar." -ForegroundColor Yellow
Write-Host "=== 1. Limpiando compilaciones y caché ===" -ForegroundColor Cyan
if (Test-Path dist) { Remove-Item -Recurse -Force dist }
if (Test-Path node_modules) { Remove-Item -Recurse -Force node_modules }
if (Test-Path .vite) { Remove-Item -Recurse -Force .vite }
Write-Host "Desinstalación limpia completada." -ForegroundColor Green
`;

export const SystemAdminPanel: React.FC<SystemAdminPanelProps> = ({
  session,
  floors,
  shifts,
  changeHistory,
  installedAt,
  environmentsCount,
  totalOfficialSqm,
  auditsCount,
  wasteLogsCount,
  onUpdateFloor,
  onUpdateShift,
  onExportFullJson,
  onExportFullExcel,
  onReinitializeBaseData,
  onCleanUninstall,
}) => {
  const [tab, setTab] = useState<'edicion' | 'historial' | 'instalacion' | 'desinstalacion'>(
    'edicion'
  );
  const [editingFloorId, setEditingFloorId] = useState<string | null>(null);
  const [floorDraft, setFloorDraft] = useState<FloorZone | null>(null);
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);
  const [shiftDraft, setShiftDraft] = useState<ShiftSchedule | null>(null);

  const [backupConfirmed, setBackupConfirmed] = useState(false);
  const [uninstallConfirmText, setUninstallConfirmText] = useState('');
  const [uninstalledDone, setUninstalledDone] = useState(false);

  const canAdmin = session.role === 'coordinacion';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Edición en Tiempo Real, Historial e Instalación / Desinstalación
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Configuración parametrizable de niveles, jornadas y datos maestros sin afectar registros históricos operativos, más guías y scripts de instalación/desinstalación limpia.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('edicion')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
            tab === 'edicion' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          Edición Niveles y Jornadas
        </button>
        <button
          type="button"
          onClick={() => setTab('historial')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
            tab === 'historial' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          Historial de Cambios ({changeHistory.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('instalacion')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
            tab === 'instalacion' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          Instalación y Datos Base
        </button>
        <button
          type="button"
          onClick={() => setTab('desinstalacion')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
            tab === 'desinstalacion' ? 'bg-white text-red-700 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Desinstalación Segura
        </button>
      </div>

      {/* TAB 1: Real-Time Editing */}
      {tab === 'edicion' && (
        <div className="space-y-6">
          {!canAdmin && (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-900">
              Estás en modo <strong>{session.role}</strong>. Inicia sesión como{' '}
              <strong>Coordinación / Administrador</strong> para guardar cambios de configuración maestra.
            </div>
          )}

          {/* Shifts Editor */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Jornadas, Horarios y Operarios Asignados
            </h2>
            <div className="space-y-3">
              {shifts.map((sh) => {
                const isEd = editingShiftId === sh.id && shiftDraft;
                return (
                  <div
                    key={sh.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
                  >
                    {isEd ? (
                      <div className="space-y-2.5 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            value={shiftDraft.schedule}
                            onChange={(e) =>
                              setShiftDraft({ ...shiftDraft, schedule: e.target.value })
                            }
                            placeholder="Horario"
                            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-mono"
                          />
                          <input
                            type="text"
                            value={shiftDraft.assignedOperators.join(', ')}
                            onChange={(e) =>
                              setShiftDraft({
                                ...shiftDraft,
                                assignedOperators: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="Operarios separados por coma"
                            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={shiftDraft.controlProtocol}
                          onChange={(e) =>
                            setShiftDraft({ ...shiftDraft, controlProtocol: e.target.value })
                          }
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateShift(shiftDraft);
                              setEditingShiftId(null);
                            }}
                            className="px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-medium cursor-pointer"
                          >
                            Guardar Jornada
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingShiftId(null)}
                            className="px-3 py-1.5 rounded border border-slate-200 bg-white text-xs cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-slate-900">
                            {sh.name} · <span className="font-mono text-teal-800">{sh.schedule}</span>
                          </div>
                          <div className="text-xs text-slate-600">
                            Operarios: {sh.assignedOperators.join(' · ')}
                          </div>
                          <div className="text-[11px] text-slate-500">{sh.controlProtocol}</div>
                        </div>
                        {canAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingShiftId(sh.id);
                              setShiftDraft(sh);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Editar
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Floors Editor */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Configuración de Niveles (Sótano a Piso 10)
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {floors
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((fl) => {
                  const isEd = editingFloorId === fl.id && floorDraft;
                  return (
                    <div key={fl.id} className="p-4">
                      {isEd ? (
                        <div className="space-y-2.5 text-xs">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={floorDraft.name}
                              onChange={(e) =>
                                setFloorDraft({ ...floorDraft, name: e.target.value })
                              }
                              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-bold"
                            />
                            <input
                              type="text"
                              value={floorDraft.photoStandardSummary}
                              onChange={(e) =>
                                setFloorDraft({
                                  ...floorDraft,
                                  photoStandardSummary: e.target.value,
                                })
                              }
                              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={floorDraft.specialRequirements}
                            onChange={(e) =>
                              setFloorDraft({ ...floorDraft, specialRequirements: e.target.value })
                            }
                            className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateFloor(floorDraft);
                                setEditingFloorId(null);
                              }}
                              className="px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-medium cursor-pointer"
                            >
                              Guardar Nivel
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingFloorId(null)}
                              className="px-3 py-1.5 rounded border border-slate-200 bg-white text-xs cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-0.5 max-w-3xl">
                            <div className="text-xs font-bold text-slate-900">{fl.name}</div>
                            <div className="text-xs text-slate-600">{fl.description}</div>
                            <div className="text-[11px] text-slate-500">
                              Requerimientos: {fl.specialRequirements}
                            </div>
                          </div>
                          {canAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingFloorId(fl.id);
                                setFloorDraft(fl);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Editar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Change History */}
      {tab === 'historial' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Historial Inmutable de Cambios de Configuración
            </h2>
            <p className="text-xs text-slate-500">
              Cada edición en pisos, ambientes, medidas, insumos, KPIs o manuales queda registrada sin borrar históricos operativos.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Fecha / Hora</th>
                  <th className="py-2.5 px-4">Usuario / Rol</th>
                  <th className="py-2.5 px-4">Módulo</th>
                  <th className="py-2.5 px-4">Acción</th>
                  <th className="py-2.5 px-4">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {changeHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString('es-CO')}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {entry.actorName} ({entry.actorRole})
                    </td>
                    <td className="py-2.5 px-4 text-teal-800 font-medium">{entry.module}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">{entry.action}</td>
                    <td className="py-2.5 px-4 text-slate-600">{entry.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: Installation & Initial Seed */}
      {tab === 'instalacion' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Guía Paso a Paso de Instalación y Despliegue
                </h2>
                <p className="text-xs text-slate-500">
                  Instalada el {formatShortDate(installedAt)} · Base local IndexedDB + respaldo JSON/Excel.
                </p>
              </div>
            </div>

            <ol className="space-y-3 text-xs text-slate-700">
              <li className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <strong className="text-slate-900 block mb-1">
                  Paso 1 · Requisitos y Configuración Inicial
                </strong>
                Instalar Node.js ≥ 18 LTS y navegador moderno (Chrome, Edge o Firefox). Ejecutar{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  npm install
                </code>{' '}
                para instalar React, Tailwind, jsPDF, SheetJS (Excel) y docx (Word).
              </li>
              <li className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <strong className="text-slate-900 block mb-1">
                  Paso 2 · Creación de Base de Datos Local / Respaldo en la Nube
                </strong>
                Al abrir la plataforma en el puerto 3000, el motor inicializa automáticamente la base de datos{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  cesge_aseo_pgirs_db_v2
                </code>{' '}
                en IndexedDB con respaldo automático en localStorage y exportación portable en JSON.
              </li>
              <li className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <strong className="text-slate-900 block mb-1">
                  Paso 3 · Carga Automática de Datos Maestros CESGE
                </strong>
                Se precargan los 11 niveles (Sótano a Piso 10), 61 ambientes (2.862,69 m²), baños, zonas comunes, las 3 jornadas, los 8 insumos, los 12 ítems ISO 19011, la caracterización CESGE-GA-CP-01 y los 5 manuales de funciones.
              </li>
            </ol>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => downloadTextFile(INSTALL_SH_SCRIPT, 'instalar-cesge.sh')}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                Descargar instalar-cesge.sh (Linux/Mac)
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(INSTALL_PS1_SCRIPT, 'instalar-cesge.ps1')}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                Descargar instalar-cesge.ps1 (Windows)
              </button>
              {canAdmin && (
                <button
                  type="button"
                  onClick={onReinitializeBaseData}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Recargar Datos Maestros CESGE
                </button>
              )}
            </div>
          </div>

          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Estado de Verificación del Sistema
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Niveles operativos activos</span>
                <span className="font-mono font-bold text-slate-900">{floors.length} (Sótano–P10)</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Espacios inventariados totales</span>
                <span className="font-mono font-bold text-slate-900">{environmentsCount}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Metraje oficial ambientes P1–P10</span>
                <span className="font-mono font-bold text-emerald-700">
                  {totalOfficialSqm.toLocaleString('es-CO', { minimumFractionDigits: 2 })} m²
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600">Auditorías y registros PGIRS</span>
                <span className="font-mono font-bold text-slate-900">
                  {auditsCount} aud. · {wasteLogsCount} pesajes
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Clean Uninstall */}
      {tab === 'desinstalacion' && (
        <div className="bg-white border border-red-200 rounded-xl p-6 space-y-5 max-w-3xl">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Desinstalación Limpia y Segura de la Plataforma
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Sigue estos pasos para respaldar el 100% de los datos históricos y eliminar archivos locales, IndexedDB y caché sin dejar residuos corruptos.
              </p>
            </div>
          </div>

          {uninstalledDone ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-900">
              <div className="font-bold">Purga local completada limpiamente</div>
              <p>
                Se eliminaron las bases IndexedDB, almacenamiento local y cachés del navegador sin residuos corruptos. Ya puedes cerrar esta pestaña o ejecutar el script de limpieza en el servidor.
              </p>
              <button
                type="button"
                onClick={() => {
                  setUninstalledDone(false);
                  onReinitializeBaseData();
                }}
                className="px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-medium cursor-pointer"
              >
                Reinstalar Datos Base CESGE
              </button>
            </div>
          ) : (
            <>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-900">
                  Paso 1 · Exportar Respaldo Completo Obligatorio
                </div>
                <p className="text-xs text-slate-600">
                  Antes de purgar la plataforma, descarga el respaldo íntegro en JSON (reimportable) y en Excel (.xlsx).
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onExportFullJson();
                      setBackupConfirmed(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    1A. Descargar Respaldo Total (.JSON)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExportFullExcel();
                      setBackupConfirmed(true);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    1B. Descargar Consolidado (.XLSX)
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-red-50/50 border border-red-200 space-y-3">
                <div className="text-xs font-bold text-red-900">
                  Paso 2 · Eliminar Base de Datos Local, Caché y Datos de Sesión
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={backupConfirmed}
                    onChange={(e) => setBackupConfirmed(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Confirmo que ya exporté el respaldo completo del sistema.</span>
                </label>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={uninstallConfirmText}
                    onChange={(e) => setUninstallConfirmText(e.target.value)}
                    placeholder="Escribe DESINSTALAR para confirmar"
                    className="px-3 py-2 text-xs font-mono bg-white border border-red-200 rounded-lg"
                  />
                  <button
                    type="button"
                    disabled={
                      !canAdmin ||
                      !backupConfirmed ||
                      uninstallConfirmText.trim().toUpperCase() !== 'DESINSTALAR'
                    }
                    onClick={async () => {
                      await onCleanUninstall();
                      setUninstalledDone(true);
                    }}
                    className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                  >
                    Ejecutar Desinstalación Limpia
                  </button>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadTextFile(UNINSTALL_SH_SCRIPT, 'desinstalar-cesge.sh')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Script desinstalar-cesge.sh
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(UNINSTALL_PS1_SCRIPT, 'desinstalar-cesge.ps1')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Script desinstalar-cesge.ps1
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
