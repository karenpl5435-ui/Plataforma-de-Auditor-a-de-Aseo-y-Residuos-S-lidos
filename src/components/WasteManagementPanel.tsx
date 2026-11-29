import React, { useMemo, useState } from 'react';
import { CheckCircle2, Recycle, Scale, Truck } from 'lucide-react';
import type {
  FloorZone,
  ShiftId,
  UserSession,
  WasteLogRecord,
} from '../types/cleanaudit';
import { formatShortDate, generateId } from '../utils/format';

interface WasteManagementPanelProps {
  session: UserSession;
  floors: FloorZone[];
  wasteLogs: WasteLogRecord[];
  onAddWasteLog: (log: WasteLogRecord) => void;
  onMarkDelivered: (id: string, managerName: string, manifestCode: string) => void;
}

export const WasteManagementPanel: React.FC<WasteManagementPanelProps> = ({
  session,
  floors,
  wasteLogs,
  onAddWasteLog,
  onMarkDelivered,
}) => {
  const sortedFloors = useMemo(() => floors.slice().sort((a, b) => a.order - b.order), [floors]);
  const [shiftId, setShiftId] = useState<ShiftId>(session.shiftId ?? 'noche');
  const [floorId, setFloorId] = useState<string>('sotano');
  const [originArea, setOriginArea] = useState('Cuarto de Acopio Sótano — Ruta Completa');
  const [operatorName, setOperatorName] = useState(session.name);
  const [blanca, setBlanca] = useState('42.5');
  const [negra, setNegra] = useState('48.0');
  const [verde, setVerde] = useState('24.0');
  const [roja, setRoja] = useState('2.8');
  const [raee, setRaee] = useState('1.5');
  const [deliveredToManager, setDeliveredToManager] = useState(false);
  const [managerName, setManagerName] = useState('Cooperativa Recicladores & Gestor RESPEL');
  const [manifestCode, setManifestCode] = useState('');
  const [notes, setNotes] = useState('');

  const totals = useMemo(() => {
    const acc = { blanca: 0, negra: 0, verde: 0, roja: 0, raee: 0 };
    for (const log of wasteLogs) {
      acc.blanca += log.weightsKg.blanca;
      acc.negra += log.weightsKg.negra;
      acc.verde += log.weightsKg.verde;
      acc.roja += log.weightsKg.roja;
      acc.raee += log.weightsKg.raee;
    }
    const total = acc.blanca + acc.negra + acc.verde + acc.roja + acc.raee;
    const aprovechado = acc.blanca + acc.verde;
    const rate = total > 0 ? Math.round((aprovechado / total) * 1000) / 10 : 0;
    return { ...acc, total, aprovechado, rate };
  }, [wasteLogs]);

  const parseKg = (val: string) => {
    const n = Number(val.replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const record: WasteLogRecord = {
      id: generateId('waste'),
      date: new Date().toISOString().slice(0, 10),
      shiftId,
      floorId,
      originArea: originArea.trim() || 'Cuarto de Acopio Sótano',
      operatorName: operatorName.trim() || session.name,
      weightsKg: {
        blanca: parseKg(blanca),
        negra: parseKg(negra),
        verde: parseKg(verde),
        roja: parseKg(roja),
        raee: parseKg(raee),
      },
      deliveredToManager,
      managerName: deliveredToManager ? managerName.trim() : undefined,
      manifestCode: deliveredToManager ? manifestCode.trim() || `MAN-${Date.now().toString().slice(-6)}` : undefined,
      notes: notes.trim() || 'Pesaje registrado en báscula digital según Res. 2184 de 2019.',
    };
    onAddWasteLog(record);
    setNotes('');
    setManifestCode('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Paso 5 · Gestión y Pesaje de Residuos Sólidos (PGIRS / Res. 2184 de 2019)
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Control diario en báscula por código de colores (Blanca, Negra, Verde, Roja RESPEL y RAEE) en el Cuarto de Acopio del Sótano.
        </p>
      </div>

      {/* Color-coded totals strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-slate-500">Bolsa Blanca (Aprovechables)</div>
          <div className="mt-1 text-lg font-bold font-mono text-slate-900 tabular-nums">
            {totals.blanca.toFixed(1)} kg
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-slate-500">Bolsa Verde (Orgánicos)</div>
          <div className="mt-1 text-lg font-bold font-mono text-emerald-700 tabular-nums">
            {totals.verde.toFixed(1)} kg
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-slate-500">Bolsa Negra (Ordinarios)</div>
          <div className="mt-1 text-lg font-bold font-mono text-slate-700 tabular-nums">
            {totals.negra.toFixed(1)} kg
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-red-700">Bolsa Roja (RESPEL 408)</div>
          <div className="mt-1 text-lg font-bold font-mono text-red-700 tabular-nums">
            {totals.roja.toFixed(1)} kg
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-amber-700">RAEE / Especiales</div>
          <div className="mt-1 text-lg font-bold font-mono text-amber-700 tabular-nums">
            {totals.raee.toFixed(1)} kg
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-teal-800">Tasa Aprovechamiento</div>
          <div className="mt-1 text-lg font-bold font-mono text-teal-700 tabular-nums">
            {totals.rate.toFixed(1)}%
          </div>
          <div className="text-[10px] text-slate-500 font-mono">Meta SIGA ≥ 45%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-teal-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Registrar Pesaje Diario en Báscula
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jornada</label>
              <select
                value={shiftId}
                onChange={(e) => setShiftId(e.target.value as ShiftId)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="manana">Mañana (1ª Ruta)</option>
                <option value="tarde">Tarde (2ª Ruta)</option>
                <option value="noche">Noche (Consolidación)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nivel origen</label>
              <select
                value={floorId}
                onChange={(e) => setFloorId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              >
                {sortedFloors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Punto / Ruta de origen
              </label>
              <input
                type="text"
                value={originArea}
                onChange={(e) => setOriginArea(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Operario</label>
              <input
                type="text"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Blanca (kg) · Aprovechable
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={blanca}
                onChange={(e) => setBlanca(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-emerald-800 mb-1">
                Verde (kg) · Orgánicos
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={verde}
                onChange={(e) => setVerde(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-emerald-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-800 mb-1">
                Negra (kg) · Ordinarios
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={negra}
                onChange={(e) => setNegra(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-red-700 mb-1">
                Roja (kg) · RESPEL 408
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={roja}
                onChange={(e) => setRoja(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-red-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-amber-800 mb-1">
                RAEE (kg) · Cable/Electr.
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={raee}
                onChange={(e) => setRaee(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-amber-300 rounded-lg"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={deliveredToManager}
              onChange={(e) => setDeliveredToManager(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Entregado a gestor externo / reciclador autorizado</span>
          </label>

          {deliveredToManager && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="Gestor autorizado"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={manifestCode}
                onChange={(e) => setManifestCode(e.target.value)}
                placeholder="Código de manifiesto (ej. MAN-2026-01)"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
          )}

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Observaciones de separación en fuente o estado del cuarto de acopio..."
            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
          />

          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Recycle className="w-4 h-4" />
            Guardar Pesaje PGIRS
          </button>
        </form>

        {/* History table */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Bitácora de Pesaje y Entregas a Gestores ({wasteLogs.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Fecha / Ruta</th>
                  <th className="py-2.5 px-3 text-right">Blanca</th>
                  <th className="py-2.5 px-3 text-right">Verde</th>
                  <th className="py-2.5 px-3 text-right">Negra</th>
                  <th className="py-2.5 px-3 text-right">Roja</th>
                  <th className="py-2.5 px-3 text-right">RAEE</th>
                  <th className="py-2.5 px-3 text-right">% Aprov.</th>
                  <th className="py-2.5 px-3">Gestor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {wasteLogs.map((log) => {
                  const sum =
                    log.weightsKg.blanca +
                    log.weightsKg.verde +
                    log.weightsKg.negra +
                    log.weightsKg.roja +
                    log.weightsKg.raee;
                  const aprovPct =
                    sum > 0
                      ? Math.round(((log.weightsKg.blanca + log.weightsKg.verde) / sum) * 1000) /
                        10
                      : 0;

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">
                          {formatShortDate(log.date)} · {log.shiftId.toUpperCase()}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {log.originArea}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {log.weightsKg.blanca.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">
                        {log.weightsKg.verde.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {log.weightsKg.negra.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-red-700">
                        {log.weightsKg.roja.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-700">
                        {log.weightsKg.raee.toFixed(1)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-teal-700">
                        {aprovPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-3">
                        {log.deliveredToManager ? (
                          <div className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{log.manifestCode || 'Entregado'}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onMarkDelivered(
                                log.id,
                                'Gestor Autorizado CESGE',
                                `MAN-${log.date.replace(/-/g, '')}`
                              )
                            }
                            className="text-[11px] font-medium text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            Registrar entrega
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
