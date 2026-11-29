import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardList,
  ImagePlus,
  RotateCcw,
} from 'lucide-react';
import type {
  AreaEnvironment,
  ChecklistTaskExecution,
  FloorZone,
  ShiftId,
  ShiftSchedule,
  UserSession,
} from '../types/cleanaudit';
import { formatShortDate, formatSqm, generateId } from '../utils/format';
import { processImageFile } from '../utils/storage';

interface OperationsChecklistPanelProps {
  session: UserSession;
  floors: FloorZone[];
  environments: AreaEnvironment[];
  shifts: ShiftSchedule[];
  executions: ChecklistTaskExecution[];
  onAddExecution: (execution: ChecklistTaskExecution) => void;
  onUpdateExecutionStatus: (
    executionId: string,
    status: ChecklistTaskExecution['status'],
    validatorName?: string
  ) => void;
  onOpenBatchUpload: () => void;
}

function getDefaultTasksForEnv(env: AreaEnvironment): { id: string; label: string; done: boolean }[] {
  if (env.areaType === 'bano') {
    return [
      { id: 't1', label: 'Desinfección de sanitarios, orinales y lavamanos con paño rojo exclusivo', done: true },
      { id: 't2', label: 'Reposición 100% de papel higiénico jumbo, toallas y jabón antibacterial', done: true },
      { id: 't3', label: 'Control de olores, limpieza de sifones/rejillas y pisos completamente secos', done: true },
      { id: 't4', label: 'Vaciado de papeleras y registro de ronda cada 2 horas', done: true },
    ];
  }
  if (env.code.includes('101')) {
    return [
      { id: 't1', label: 'Desengrase profundo de mesones, campanas y estufas con producto grado alimentario', done: true },
      { id: 't2', label: 'Lavado y verificación de trampa de grasa (Res. 2674/2013)', done: true },
      { id: 't3', label: 'Uso exclusivo de paño verde para área de alimentos', done: true },
      { id: 't4', label: 'Evacuación de residuos orgánicos en bolsa verde al acopio', done: true },
    ];
  }
  if (env.code.includes('408')) {
    return [
      { id: 't1', label: 'Recolección especial de residuos capilares y cosméticos', done: true },
      { id: 't2', label: 'Verificación de caneca/bolsa roja y guardián rígido rotulado (cortopunzantes)', done: true },
      { id: 't3', label: 'Desinfección de estaciones de trabajo, espejos y lavacabezas', done: true },
    ];
  }
  if (
    env.category.includes('Cómputo') ||
    env.category.includes('Simulador') ||
    env.category.includes('Tecnológico') ||
    env.category.includes('Gráfico')
  ) {
    return [
      { id: 't1', label: 'Limpieza en seco de pantallas, teclados y consolas con paño microfibra', done: true },
      { id: 't2', label: 'Desinfección de superficies de contacto y mobiliario (sin humedad directa)', done: true },
      { id: 't3', label: 'Trapeado controlado de pisos y vaciado de punto ecológico (Blanca/Negra/Verde)', done: true },
    ];
  }
  if (env.areaType === 'zona_comun') {
    return [
      { id: 't1', label: 'Barrido y mopeado húmedo con aviso preventivo de "Piso Húmedo"', done: true },
      { id: 't2', label: 'Desinfección de pasamanos, barandas, puertas y botoneras de ascensor', done: true },
      { id: 't3', label: 'Vaciado y verificación de bolsas en puntos ecológicos (Blanca/Negra/Verde)', done: true },
    ];
  }
  return [
    { id: 't1', label: 'Limpieza de escritorios, sillas, archivadores y tablero acrílico con paño azul', done: true },
    { id: 't2', label: 'Barrido y trapeado desinfectante con detergente líquido neutro', done: true },
    { id: 't3', label: 'Vaciado y separación en punto ecológico según código de colores Res. 2184', done: true },
  ];
}

export const OperationsChecklistPanel: React.FC<OperationsChecklistPanelProps> = ({
  session,
  floors,
  environments,
  shifts,
  executions,
  onAddExecution,
  onUpdateExecutionStatus,
  onOpenBatchUpload,
}) => {
  const sortedFloors = useMemo(() => floors.slice().sort((a, b) => a.order - b.order), [floors]);
  const [shiftId, setShiftId] = useState<ShiftId>(session.shiftId ?? 'manana');
  const [floorId, setFloorId] = useState<string>(sortedFloors[1]?.id ?? sortedFloors[0]?.id ?? 'piso-1');

  const floorEnvs = useMemo(
    () => environments.filter((e) => e.floorId === floorId),
    [environments, floorId]
  );

  const [envId, setEnvId] = useState<string>(floorEnvs[0]?.id ?? environments[0]?.id ?? '');
  const activeEnv = floorEnvs.find((e) => e.id === envId) ?? floorEnvs[0] ?? environments[0];

  const [operatorName, setOperatorName] = useState(session.name);
  const [tasks, setTasks] = useState(() =>
    activeEnv ? getDefaultTasksForEnv(activeEnv) : []
  );
  const [hasNovelty, setHasNovelty] = useState(false);
  const [noveltyDescription, setNoveltyDescription] = useState('');
  const [evidencePhotoUrl, setEvidencePhotoUrl] = useState<string | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFloorChange = (newFloorId: string) => {
    setFloorId(newFloorId);
    const first = environments.find((e) => e.floorId === newFloorId);
    if (first) {
      setEnvId(first.id);
      setTasks(getDefaultTasksForEnv(first));
    }
  };

  const handleEnvChange = (newEnvId: string) => {
    setEnvId(newEnvId);
    const target = environments.find((e) => e.id === newEnvId);
    if (target) {
      setTasks(getDefaultTasksForEnv(target));
    }
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      const processed = await processImageFile(files[0]);
      setEvidencePhotoUrl(processed.dataUrl);
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEnv) return;
    const exec: ChecklistTaskExecution = {
      id: generateId('exec'),
      date: new Date().toISOString().slice(0, 10),
      shiftId,
      floorId: activeEnv.floorId,
      environmentId: activeEnv.id,
      areaType: activeEnv.areaType,
      operatorName: operatorName.trim() || session.name,
      tasks,
      evidencePhotoUrl,
      hasNovelty,
      noveltyDescription: hasNovelty ? noveltyDescription.trim() || 'Novedad reportada en turno.' : undefined,
      status: hasNovelty ? 'reproceso' : 'pendiente_validacion',
    };
    onAddExecution(exec);
    setHasNovelty(false);
    setNoveltyDescription('');
    setEvidencePhotoUrl(undefined);
  };

  const primaryPhoto = activeEnv
    ? activeEnv.photos.find((p) => p.isPrimary) ?? activeEnv.photos[0]
    : undefined;
  const activeShift = shifts.find((s) => s.id === shiftId);
  const canValidate = session.role === 'coordinacion' || session.role === 'supervision';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pasos 2 y 5 · Ejecución de Jornadas, Check-list y Evidencia Fotográfica
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Registro operativo por jornada (Mañana, Tarde, Noche), verificación de estándar visual y reporte de novedades.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenBatchUpload}
          className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <ImagePlus className="w-4 h-4 text-teal-700" />
          Carga Directa Masiva de Fotos
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5"
        >
          {/* Shift selector */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              1. Jornada Operativa
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {shifts.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => setShiftId(sh.id)}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    shiftId === sh.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold">{sh.name}</div>
                  <div
                    className={`text-[11px] font-mono mt-0.5 ${
                      shiftId === sh.id ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {sh.schedule}
                  </div>
                </button>
              ))}
            </div>
            {activeShift && (
              <p className="mt-2 text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                <strong className="text-slate-700">Control de turno:</strong> {activeShift.controlProtocol}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                2. Nivel (Sótano–P10)
              </label>
              <select
                value={floorId}
                onChange={(e) => handleFloorChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {sortedFloors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                3. Área / Ambiente
              </label>
              <select
                value={activeEnv?.id ?? ''}
                onChange={(e) => handleEnvChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {floorEnvs.map((env) => (
                  <option key={env.id} value={env.id}>
                    {env.code} — {env.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Operario responsable
              </label>
              <input
                type="text"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* Reference Photo & Requirements */}
          {activeEnv && (
            <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70 flex flex-col sm:flex-row gap-4">
              <div className="w-full sm:w-36 aspect-[4/3] rounded-md overflow-hidden bg-slate-200 shrink-0">
                {primaryPhoto ? (
                  <img
                    src={primaryPhoto.url}
                    alt={activeEnv.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-500 px-2 text-center">
                    Sin foto de referencia
                  </div>
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="text-xs text-slate-500">
                  <span className="font-mono font-bold text-slate-800">{activeEnv.code}</span>
                  <span className="mx-1.5">·</span>
                  <span>{activeEnv.category}</span>
                  <span className="mx-1.5">·</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {activeEnv.areaSqm > 0 ? formatSqm(activeEnv.areaSqm) : 'N/A'}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{activeEnv.requirements}</p>
              </div>
            </div>
          )}

          {/* Checklist */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              4. Lista de chequeo digital
            </span>
            {tasks.map((task) => (
              <label
                key={task.id}
                className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer py-1"
              >
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() =>
                    setTasks((prev) =>
                      prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t))
                    )
                  }
                  className="mt-1 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span>{task.label}</span>
              </label>
            ))}
          </div>

          {/* Photo upload + Novelty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start pt-2 border-t border-slate-100">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                5. Fotografía de evidencia en tiempo real
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handlePhotoUpload(e.target.files)}
                className="hidden"
              />
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {evidencePhotoUrl ? 'Cambiar fotografía' : 'Adjuntar foto de ejecución'}
                </button>
                {evidencePhotoUrl && (
                  <img
                    src={evidencePhotoUrl}
                    alt="Evidencia ejecución"
                    className="w-12 h-9 rounded object-cover border border-slate-200"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer mb-1.5">
                <input
                  type="checkbox"
                  checked={hasNovelty}
                  onChange={(e) => setHasNovelty(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-600"
                />
                <span>Reportar novedad locativa o hallazgo</span>
              </label>
              {hasNovelty && (
                <textarea
                  rows={2}
                  value={noveltyDescription}
                  onChange={(e) => setNoveltyDescription(e.target.value)}
                  placeholder="Describe fuga de agua, daño sanitario, falta de insumo..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
                />
              )}
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" />
            Registrar Ejecución en Turno
          </button>
        </form>

        {/* Execution History & Supervisor Validation */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Bitácora de Ejecución en Tiempo Real ({executions.length})
            </h2>
          </div>

          <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto pr-1">
            {executions.map((ex) => {
              const env = environments.find((e) => e.id === ex.environmentId);
              const fl = floors.find((f) => f.id === ex.floorId);
              const doneCount = ex.tasks.filter((t) => t.done).length;
              return (
                <div key={ex.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {fl?.name} · {env ? `${env.code} — ${env.name}` : 'Área'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Jornada {ex.shiftId.toUpperCase()} · {ex.operatorName} ·{' '}
                        {formatShortDate(ex.date)}
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${
                        ex.status === 'validado'
                          ? 'text-emerald-700'
                          : ex.status === 'reproceso'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {ex.status === 'validado' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {ex.status === 'reproceso' && <RotateCcw className="w-3.5 h-3.5" />}
                      {ex.status === 'pendiente_validacion' && (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {ex.status === 'validado'
                        ? 'Validado'
                        : ex.status === 'reproceso'
                        ? 'Reproceso / Novedad'
                        : 'Pendiente validar'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-600">
                    Tareas cumplidas: <span className="font-mono font-semibold">{doneCount}/{ex.tasks.length}</span>
                  </div>

                  {ex.hasNovelty && ex.noveltyDescription && (
                    <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
                      Novedad: {ex.noveltyDescription}
                    </div>
                  )}

                  {ex.evidencePhotoUrl && (
                    <img
                      src={ex.evidencePhotoUrl}
                      alt="Evidencia"
                      className="w-24 h-16 rounded object-cover border border-slate-200"
                    />
                  )}

                  {canValidate && ex.status !== 'validado' && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateExecutionStatus(ex.id, 'validado', session.name)
                        }
                        className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-medium cursor-pointer"
                      >
                        Aprobar y Validar
                      </button>
                      {ex.status !== 'reproceso' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateExecutionStatus(ex.id, 'reproceso', session.name)
                          }
                          className="px-2.5 py-1 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-medium cursor-pointer"
                        >
                          Ordenar Reproceso
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
