import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { ISO_AUDIT_TEMPLATE } from '../data/cesgeData';
import type {
  AreaEnvironment,
  AuditRecord,
  FloorZone,
  IsoChecklistAnswer,
  IsoScore,
  PacReprocessRecord,
  ShiftId,
  UserSession,
} from '../types/cleanaudit';
import { formatShortDate, formatSqm, generateId } from '../utils/format';
import { processImageFile } from '../utils/storage';

interface AuditPanelProps {
  session: UserSession;
  floors: FloorZone[];
  environments: AreaEnvironment[];
  audits: AuditRecord[];
  pacs: PacReprocessRecord[];
  onAddAudit: (audit: AuditRecord, autoPacs?: PacReprocessRecord[]) => void;
  onUpdatePac: (pac: PacReprocessRecord) => void;
  onAddPac: (pac: PacReprocessRecord) => void;
}

const SCORE_POINTS: Record<IsoScore, number> = {
  C: 100,
  OM: 75,
  NCm: 40,
  NCM: 0,
};

export const AuditPanel: React.FC<AuditPanelProps> = ({
  session,
  floors,
  environments,
  audits,
  pacs,
  onAddAudit,
  onUpdatePac,
  onAddPac,
}) => {
  const [tab, setTab] = useState<'env' | 'iso' | 'pac'>('iso');
  const sortedFloors = useMemo(() => floors.slice().sort((a, b) => a.order - b.order), [floors]);

  // Env quick audit state
  const [selectedEnvId, setSelectedEnvId] = useState(environments[0]?.id ?? '');
  const [shiftId, setShiftId] = useState<ShiftId>(session.shiftId ?? 'manana');
  const [inspector, setInspector] = useState(session.name);
  const [status, setStatus] = useState<'conforme' | 'observacion' | 'no_conforme'>('conforme');
  const [notes, setNotes] = useState('');
  const [evidencePhotoUrl, setEvidencePhotoUrl] = useState<string | undefined>(undefined);
  const [checkItems, setCheckItems] = useState([
    { id: 'chk-1', label: 'Superficies y mobiliario conforme a requerimientos técnicos', done: true },
    { id: 'chk-2', label: 'Estado general coincide con fotografía estándar de referencia', done: true },
    { id: 'chk-3', label: 'Pisos, vidrios y punto ecológico en condición óptima', done: true },
  ]);
  const evidenceInputRef = useRef<HTMLInputElement>(null);

  // ISO 19011 12-item checklist state
  const [isoFloorId, setIsoFloorId] = useState<string>('piso-2');
  const [isoShiftId, setIsoShiftId] = useState<ShiftId>('manana');
  const [isoAnswers, setIsoAnswers] = useState<Record<string, { score: IsoScore; obs: string }>>(
    () => {
      const init: Record<string, { score: IsoScore; obs: string }> = {};
      for (const item of ISO_AUDIT_TEMPLATE) {
        init[item.id] = { score: 'C', obs: '' };
      }
      return init;
    }
  );
  const [isoNotes, setIsoNotes] = useState('');

  // PAC closure modal/inline edit
  const [editingPacId, setEditingPacId] = useState<string | null>(null);
  const [pacRootCause, setPacRootCause] = useState('');
  const [pacAction, setPacAction] = useState('');
  const [pacClosureNotes, setPacClosureNotes] = useState('');

  // Quick manual PAC creation
  const [newPacFloorId, setNewPacFloorId] = useState('piso-1');
  const [newPacFinding, setNewPacFinding] = useState('');
  const [newPacResponsible, setNewPacResponsible] = useState('Supervisión / Operario de Turno');

  const selectedEnv = environments.find((e) => e.id === selectedEnvId) ?? environments[0];
  const primaryPhoto = selectedEnv
    ? selectedEnv.photos.find((p) => p.isPrimary) ?? selectedEnv.photos[0]
    : undefined;

  const isoScoreAvg = useMemo(() => {
    const vals = Object.values(isoAnswers);
    if (vals.length === 0) return 100;
    const total = vals.reduce((s, v) => s + SCORE_POINTS[v.score], 0);
    return Math.round((total / vals.length) * 10) / 10;
  }, [isoAnswers]);

  const handleUploadEvidence = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    try {
      const processed = await processImageFile(fileList[0]);
      setEvidencePhotoUrl(processed.dataUrl);
    } catch {
      // ignore
    }
  };

  const handleSubmitEnvAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnv) return;
    const recordId = generateId('aud');
    const record: AuditRecord = {
      id: recordId,
      environmentId: selectedEnv.id,
      floorId: selectedEnv.floorId,
      shiftId,
      date: new Date().toISOString().slice(0, 10),
      inspector: inspector.trim() || session.name,
      status,
      globalScorePct: status === 'conforme' ? 100 : status === 'observacion' ? 75 : 40,
      checklist: checkItems,
      evidencePhotoUrl,
      notes: notes.trim() || 'Inspección registrada desde módulo de Auditoría.',
    };

    const autoPacs: PacReprocessRecord[] = [];
    if (status === 'no_conforme') {
      autoPacs.push({
        id: generateId('pac'),
        createdAt: new Date().toISOString(),
        auditId: recordId,
        floorId: selectedEnv.floorId,
        environmentId: selectedEnv.id,
        shiftId,
        severity: 'Reproceso Inmediato',
        finding: `No conformidad en ${selectedEnv.code} (${selectedEnv.name}): ${record.notes}`,
        rootCause: 'Pendiente análisis de causa raíz por supervisión.',
        correctiveAction: 'Ejecutar reproceso inmediato antes del cierre de turno.',
        responsible: 'Operario de turno / Supervisión CESGE',
        dueDate: new Date().toISOString().slice(0, 10),
        status: 'en_reproceso',
      });
    }

    onAddAudit(record, autoPacs);
    setNotes('');
    setEvidencePhotoUrl(undefined);
  };

  const handleSubmitIsoAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const floorEnvs = environments.filter((ev) => ev.floorId === isoFloorId);
    const targetEnv = floorEnvs[0] ?? environments[0];
    if (!targetEnv) return;

    const recordId = generateId('aud-iso');
    const answersList: IsoChecklistAnswer[] = ISO_AUDIT_TEMPLATE.map((tpl) => {
      const ans = isoAnswers[tpl.id] ?? { score: 'C' as IsoScore, obs: '' };
      return {
        itemId: tpl.id,
        code: tpl.code,
        component: tpl.component,
        question: tpl.question,
        criterion: tpl.criterion,
        score: ans.score,
        points: SCORE_POINTS[ans.score],
        observation: ans.obs,
      };
    });

    const hasNcm = answersList.some((a) => a.score === 'NCm' || a.score === 'NCM');
    const hasOm = answersList.some((a) => a.score === 'OM');

    const record: AuditRecord = {
      id: recordId,
      environmentId: targetEnv.id,
      floorId: isoFloorId,
      shiftId: isoShiftId,
      date: new Date().toISOString().slice(0, 10),
      inspector: inspector.trim() || session.name,
      status: hasNcm ? 'no_conforme' : hasOm ? 'observacion' : 'conforme',
      globalScorePct: isoScoreAvg,
      isoItems: answersList,
      checklist: answersList.map((a) => ({
        id: a.itemId,
        label: `${a.code} ${a.component} (${a.score})`,
        done: a.score === 'C' || a.score === 'OM',
      })),
      notes:
        isoNotes.trim() ||
        `Auditoría ISO 19011 (${isoScoreAvg}%) en ${
          floors.find((f) => f.id === isoFloorId)?.name ?? isoFloorId
        }.`,
    };

    const autoPacs: PacReprocessRecord[] = answersList
      .filter((a) => a.score === 'NCm' || a.score === 'NCM')
      .map((a) => ({
        id: generateId('pac'),
        createdAt: new Date().toISOString(),
        auditId: recordId,
        floorId: isoFloorId,
        shiftId: isoShiftId,
        severity: (a.score === 'NCM' ? 'NCM' : 'NCm') as PacReprocessRecord['severity'],
        finding: `[${a.code} ${a.component}] ${a.observation || a.question}`,
        rootCause: 'Por definir en análisis de causa raíz.',
        correctiveAction: 'Orden de reproceso inmediato y cierre de PAC (máx. 15 días).',
        responsible: 'Supervisión y Operario asignado',
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        status: 'en_reproceso',
      }));

    onAddAudit(record, autoPacs);
    setIsoNotes('');
  };

  const canAudit = session.role === 'coordinacion' || session.role === 'supervision';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pasos 5 y 6 · Auditoría ISO 19011, Validación y Reprocesos (PAC)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Evaluación objetiva bajo ISO 19011, semaforización por piso, órdenes de reproceso inmediato y Planes de Acción Correctiva.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('iso')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'iso' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Lista ISO 19011 (12 ítems)
          </button>
          <button
            type="button"
            onClick={() => setTab('env')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'env' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Inspección por Ambiente
          </button>
          <button
            type="button"
            onClick={() => setTab('pac')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'pac' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Reprocesos y PAC ({pacs.filter((p) => p.status !== 'cerrado').length})
          </button>
        </div>
      </div>

      {/* TAB 1: ISO 19011 12-item Checklist */}
      {tab === 'iso' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmitIsoAudit}
            className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Lista de Verificación de Auditoría en Campo (ISO 19011)
                </h2>
                <p className="text-xs text-slate-500">
                  C: Conforme (100 pts) · OM: Oportunidad Mejora (75 pts) · NCm: No Conformidad Menor (40 pts) · NCM: Mayor (0 pts)
                </p>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">Puntaje estimado</div>
                <div
                  className={`text-xl font-bold font-mono tabular-nums ${
                    isoScoreAvg >= 90
                      ? 'text-emerald-700'
                      : isoScoreAvg >= 75
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  {isoScoreAvg.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nivel / Piso</label>
                <select
                  value={isoFloorId}
                  onChange={(e) => setIsoFloorId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  {sortedFloors.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jornada</label>
                <select
                  value={isoShiftId}
                  onChange={(e) => setIsoShiftId(e.target.value as ShiftId)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  <option value="manana">Mañana</option>
                  <option value="tarde">Tarde</option>
                  <option value="noche">Noche</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Auditor</label>
                <input
                  type="text"
                  value={inspector}
                  onChange={(e) => setInspector(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {ISO_AUDIT_TEMPLATE.map((item) => {
                const current = isoAnswers[item.id] ?? { score: 'C' as IsoScore, obs: '' };
                return (
                  <div key={item.id} className="p-3.5 bg-white space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900">
                          {item.code} · {item.component}
                          <span className="ml-2 font-mono font-normal text-[11px] text-slate-500">
                            ({item.criterion})
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 mt-0.5">{item.question}</p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {(['C', 'OM', 'NCm', 'NCM'] as const).map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() =>
                              setIsoAnswers((prev) => ({
                                ...prev,
                                [item.id]: { ...current, score: sc },
                              }))
                            }
                            className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold border cursor-pointer transition-colors ${
                              current.score === sc
                                ? sc === 'C'
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : sc === 'OM'
                                  ? 'bg-amber-600 text-white border-amber-600'
                                  : 'bg-red-700 text-white border-red-700'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {sc}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(current.score !== 'C' || current.obs) && (
                      <input
                        type="text"
                        value={current.obs}
                        onChange={(e) =>
                          setIsoAnswers((prev) => ({
                            ...prev,
                            [item.id]: { ...current, obs: e.target.value },
                          }))
                        }
                        placeholder="Describe el hallazgo para activar PAC / Reproceso..."
                        className="w-full px-3 py-1.5 text-xs bg-amber-50/50 border border-amber-200 rounded-md"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={isoNotes}
              onChange={(e) => setIsoNotes(e.target.value)}
              placeholder="Conclusiones generales de auditoría ISO 19011..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            />

            {canAudit ? (
              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                Registrar Auditoría ISO 19011
              </button>
            ) : (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Solo Supervisión o Coordinación pueden emitir calificaciones de auditoría ISO 19011.
              </p>
            )}
          </form>

          {/* Recent Audits Side */}
          <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Historial de Auditorías ({audits.length})
            </h2>
            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto pr-1">
              {audits.map((aud) => {
                const env = environments.find((e) => e.id === aud.environmentId);
                const fl = floors.find((f) => f.id === (aud.floorId ?? env?.floorId));
                return (
                  <div key={aud.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {fl?.name ?? ''} · {env ? `${env.code} ${env.name}` : 'Nivel'}
                      </span>
                      <span
                        className={`text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${
                          aud.status === 'conforme'
                            ? 'text-emerald-700'
                            : aud.status === 'observacion'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        {aud.status === 'conforme' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {aud.status === 'observacion' && <AlertTriangle className="w-3.5 h-3.5" />}
                        {aud.status === 'no_conforme' && <XCircle className="w-3.5 h-3.5" />}
                        {aud.globalScorePct !== undefined ? `${aud.globalScorePct}%` : aud.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{aud.notes}</p>
                    <div className="text-[11px] text-slate-400">
                      {formatShortDate(aud.date)} · {aud.inspector}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Visual Environment Inspection */}
      {tab === 'env' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSubmitEnvAudit}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ambiente / Baño / Zona Común
                </label>
                <select
                  value={selectedEnv?.id ?? ''}
                  onChange={(e) => setSelectedEnvId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  {environments.map((env) => (
                    <option key={env.id} value={env.id}>
                      {env.code} — {env.name} ({env.areaSqm > 0 ? formatSqm(env.areaSqm) : 'N/A'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jornada</label>
                <select
                  value={shiftId}
                  onChange={(e) => setShiftId(e.target.value as ShiftId)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  <option value="manana">Mañana</option>
                  <option value="tarde">Tarde</option>
                  <option value="noche">Noche</option>
                </select>
              </div>
            </div>

            {selectedEnv && (
              <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70 flex flex-col sm:flex-row gap-4">
                <div className="w-full sm:w-36 aspect-[4/3] rounded-md overflow-hidden bg-slate-200 shrink-0">
                  {primaryPhoto ? (
                    <img
                      src={primaryPhoto.url}
                      alt={selectedEnv.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-500">
                      Sin foto base
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">
                    Fotografía estándar ·{' '}
                    <span className="font-mono font-semibold text-slate-700">{selectedEnv.code}</span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                    {selectedEnv.requirements}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-700">
                Lista de verificación
              </span>
              {checkItems.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer py-1"
                >
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() =>
                      setCheckItems((prev) =>
                        prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c))
                      )
                    }
                    className="mt-1 rounded border-slate-300 text-slate-900"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Resultado (Si es No Conforme genera Reproceso)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'conforme', label: 'Conforme' },
                      { id: 'observacion', label: 'Observación' },
                      { id: 'no_conforme', label: 'No conforme' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStatus(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        status === opt.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Evidencia fotográfica
                </span>
                <input
                  ref={evidenceInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadEvidence(e.target.files)}
                  className="hidden"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => evidenceInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {evidencePhotoUrl ? 'Cambiar evidencia' : 'Subir evidencia'}
                  </button>
                  {evidencePhotoUrl && (
                    <img
                      src={evidencePhotoUrl}
                      alt="Evidencia"
                      className="w-10 h-8 rounded object-cover border border-slate-200"
                    />
                  )}
                </div>
              </div>
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anotaciones de novedades o cumplimiento..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
            />

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              Registrar Inspección
            </button>
          </form>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Inspecciones recientes ({audits.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {audits.slice(0, 8).map((aud) => {
                const env = environments.find((e) => e.id === aud.environmentId);
                return (
                  <div key={aud.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {env ? `${env.code} · ${env.name}` : 'Ambiente'}
                      </span>
                      <span className="text-[11px] font-mono text-slate-600">{aud.status}</span>
                    </div>
                    <p className="text-xs text-slate-600">{aud.notes}</p>
                    <div className="text-[11px] text-slate-400">
                      {formatShortDate(aud.date)} · {aud.inspector}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Reprocesses & PAC */}
      {tab === 'pac' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 space-y-3">
            {pacs.map((pac) => {
              const fl = floors.find((f) => f.id === pac.floorId);
              const isEditing = editingPacId === pac.id;
              return (
                <div
                  key={pac.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert
                        className={`w-4 h-4 ${
                          pac.status === 'cerrado' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      />
                      <span className="text-sm font-bold text-slate-900">
                        {fl?.name ?? 'Nivel'} · {pac.severity}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-semibold ${
                        pac.status === 'cerrado'
                          ? 'text-emerald-700'
                          : pac.status === 'en_reproceso'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {pac.status === 'cerrado'
                        ? 'Cerrado eficazmente'
                        : pac.status === 'en_reproceso'
                        ? 'Reproceso Inmediato Activo'
                        : 'Abierto'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-800 font-medium">{pac.finding}</p>

                  {!isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
                      <div>
                        <strong className="text-slate-800">Causa raíz:</strong> {pac.rootCause}
                      </div>
                      <div>
                        <strong className="text-slate-800">Acción correctiva:</strong>{' '}
                        {pac.correctiveAction}
                      </div>
                      <div>
                        <strong className="text-slate-800">Responsable:</strong> {pac.responsible}
                      </div>
                      <div>
                        <strong className="text-slate-800">Fecha límite:</strong> {pac.dueDate}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                      <input
                        type="text"
                        value={pacRootCause}
                        onChange={(e) => setPacRootCause(e.target.value)}
                        placeholder="Análisis de causa raíz"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded"
                      />
                      <input
                        type="text"
                        value={pacAction}
                        onChange={(e) => setPacAction(e.target.value)}
                        placeholder="Acción correctiva ejecutada"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded"
                      />
                      <input
                        type="text"
                        value={pacClosureNotes}
                        onChange={(e) => setPacClosureNotes(e.target.value)}
                        placeholder="Evidencia de cierre y verificación"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdatePac({
                              ...pac,
                              rootCause: pacRootCause,
                              correctiveAction: pacAction,
                              closureNotes: pacClosureNotes,
                              status: 'cerrado',
                              closedAt: new Date().toISOString(),
                            });
                            setEditingPacId(null);
                          }}
                          className="px-3 py-1.5 rounded bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                        >
                          Validar y Cerrar PAC
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPacId(null)}
                          className="px-3 py-1.5 rounded border border-slate-200 bg-white text-slate-600 text-xs cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}

                  {pac.status !== 'cerrado' && canAudit && !isEditing && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPacId(pac.id);
                          setPacRootCause(pac.rootCause);
                          setPacAction(pac.correctiveAction);
                          setPacClosureNotes(pac.closureNotes ?? '');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
                      >
                        Gestionar / Cerrar PAC
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Emit quick Reproceso / PAC */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newPacFinding.trim()) return;
              onAddPac({
                id: generateId('pac'),
                createdAt: new Date().toISOString(),
                floorId: newPacFloorId,
                shiftId: session.shiftId ?? 'manana',
                severity: 'Reproceso Inmediato',
                finding: newPacFinding.trim(),
                rootCause: 'En análisis de turno',
                correctiveAction: 'Reproceso inmediato en área señalada antes de cierre de turno.',
                responsible: newPacResponsible.trim() || 'Operario de Turno',
                dueDate: new Date().toISOString().slice(0, 10),
                status: 'en_reproceso',
              });
              setNewPacFinding('');
            }}
            className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-red-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Emitir Alerta de Reproceso Inmediato
              </h2>
            </div>
            <select
              value={newPacFloorId}
              onChange={(e) => setNewPacFloorId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            >
              {sortedFloors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              required
              value={newPacFinding}
              onChange={(e) => setNewPacFinding(e.target.value)}
              placeholder="Hallazgo encontrado (ej. Falta reposición en Baño Piso 3 o derrame en pasillo)..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              value={newPacResponsible}
              onChange={(e) => setNewPacResponsible(e.target.value)}
              placeholder="Responsable"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
            />
            <button
              type="submit"
              className="w-full px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
            >
              Notificar Reproceso Inmediato
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
