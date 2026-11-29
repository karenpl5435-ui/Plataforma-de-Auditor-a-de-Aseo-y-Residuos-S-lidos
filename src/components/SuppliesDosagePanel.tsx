import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  FlaskConical,
  PackageCheck,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import type {
  AreaEnvironment,
  FloorZone,
  KitDeliveryRecord,
  ShiftId,
  SupplyProduct,
  UserSession,
} from '../types/cleanaudit';
import { formatShortDate, formatSqm, generateId } from '../utils/format';

interface SuppliesDosagePanelProps {
  session: UserSession;
  floors: FloorZone[];
  environments: AreaEnvironment[];
  supplies: SupplyProduct[];
  kitDeliveries: KitDeliveryRecord[];
  onRegisterKit: (kit: KitDeliveryRecord) => void;
  onUpdateSupply: (updated: SupplyProduct) => void;
}

const EPP_ITEMS = [
  'Guantes de nitrilo / caucho',
  'Gafas de seguridad antisalpicadura',
  'Tapabocas / protección respiratoria',
  'Calzado cerrado antideslizante',
  'Paños diferenciados por color (Rojo/Verde/Azul/Amarillo)',
  'Aviso preventivo "Piso Húmedo"',
];

export const SuppliesDosagePanel: React.FC<SuppliesDosagePanelProps> = ({
  session,
  floors,
  environments,
  supplies,
  kitDeliveries,
  onRegisterKit,
  onUpdateSupply,
}) => {
  const sortedFloors = useMemo(() => floors.slice().sort((a, b) => a.order - b.order), [floors]);
  const [calcFloorId, setCalcFloorId] = useState<string>('all');
  const [calcShift, setCalcShift] = useState<ShiftId>('manana');
  const [calcDays, setCalcDays] = useState<number>(1);
  const [operatorName, setOperatorName] = useState(session.name);
  const [selectedEpp, setSelectedEpp] = useState<string[]>(EPP_ITEMS);
  const [fdsVerified, setFdsVerified] = useState(true);
  const [notes, setNotes] = useState('');
  const [editingSupplyId, setEditingSupplyId] = useState<string | null>(null);
  const [editStockText, setEditStockText] = useState('');
  const [editConsumedText, setEditConsumedText] = useState('');

  const canEdit = session.role === 'coordinacion';

  const calculatedSqm = useMemo(() => {
    const scoped =
      calcFloorId === 'all'
        ? environments
        : environments.filter((e) => e.floorId === calcFloorId);
    const baseSqm = scoped.reduce((s, e) => s + e.areaSqm, 0);
    // Add technical projection for Sotano / baños / zonas comunes (~28% when 0 m²)
    return baseSqm > 0 ? baseSqm : 120;
  }, [environments, calcFloorId]);

  const shiftMultiplier = calcShift === 'noche' ? 1.25 : calcShift === 'tarde' ? 0.9 : 1.0;

  const calculatedDosages = useMemo(() => {
    return supplies.map((sup) => {
      let amount = 0;
      let unitLabel = sup.unit;
      if (sup.dosageMlPerSqm > 0) {
        const liters = (calculatedSqm * sup.dosageMlPerSqm * shiftMultiplier * calcDays) / 1000;
        amount = Math.round(liters * 100) / 100;
        unitLabel = 'L';
      } else {
        // Monthly estimate divided by 30 days and scaled by floor fraction
        const ratio = Math.min(1, calculatedSqm / 2862.69);
        const daily = ((sup.estimatedMonthlyMin + sup.estimatedMonthlyMax) / 2 / 30) * ratio;
        amount = Math.max(1, Math.round(daily * (shiftMultiplier / 3) * calcDays * 10) / 10);
      }
      return {
        product: sup,
        quantity: amount,
        unitLabel,
      };
    });
  }, [supplies, calculatedSqm, shiftMultiplier, calcDays]);

  const handleDeliverKit = (e: React.FormEvent) => {
    e.preventDefault();
    const floorIds =
      calcFloorId === 'all' ? sortedFloors.map((f) => f.id) : [calcFloorId];

    const record: KitDeliveryRecord = {
      id: generateId('kit'),
      date: new Date().toISOString().slice(0, 10),
      shiftId: calcShift,
      operatorName: operatorName.trim() || session.name,
      floorIds,
      totalSqmCovered: Math.round(calculatedSqm * 100) / 100,
      itemsDelivered: calculatedDosages.slice(0, 5).map((d) => ({
        productId: d.product.id,
        productName: d.product.name,
        quantity: `${d.quantity} ${d.unitLabel}`,
      })),
      eppVerified: selectedEpp.length >= 4,
      eppChecklist: selectedEpp,
      fdsVerified,
      notes:
        notes.trim() ||
        `Kit dosificado automáticamente para ${formatSqm(calculatedSqm)} (${calcDays} día/s).`,
    };
    onRegisterKit(record);
    setNotes('');
  };

  const startEditSupply = (sup: SupplyProduct) => {
    setEditingSupplyId(sup.id);
    setEditStockText(String(sup.currentStock));
    setEditConsumedText(String(sup.consumedThisMonth));
  };

  const saveEditSupply = (sup: SupplyProduct) => {
    const newStock = Number(editStockText.replace(',', '.'));
    const newConsumed = Number(editConsumedText.replace(',', '.'));
    if (Number.isFinite(newStock) && Number.isFinite(newConsumed)) {
      onUpdateSupply({
        ...sup,
        currentStock: Math.max(0, newStock),
        consumedThisMonth: Math.max(0, newConsumed),
      });
    }
    setEditingSupplyId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Paso 4 · Solicitud, Dosificación de Insumos, EPP y FDS (SGA)
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Cálculo técnico según metraje (m²) y jornada, control de consumo mensual vs. estándar y verificación obligatoria de EPP/FDS.
        </p>
      </div>

      {/* Interactive Calculator & Kit Delivery */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleDeliverKit}
          className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5"
        >
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-teal-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Calculadora Automática de Dosificación y Entrega de Kit
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nivel / Cobertura
              </label>
              <select
                value={calcFloorId}
                onChange={(e) => setCalcFloorId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="all">Todos los pisos (2.862,69 m²)</option>
                {sortedFloors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jornada operativa
              </label>
              <select
                value={calcShift}
                onChange={(e) => setCalcShift(e.target.value as ShiftId)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="manana">Mañana (Estándar 1.0x)</option>
                <option value="tarde">Tarde (Repaso 0.9x)</option>
                <option value="noche">Noche (Profundo 1.25x)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Días a dosificar
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={calcDays}
                onChange={(e) => setCalcDays(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* Calculated quantities preview */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                Volumen calculado para {formatSqm(calculatedSqm)}
              </span>
              <span className="font-mono text-teal-700 font-semibold">
                {calcDays} día(s) · Jornada {calcShift}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {calculatedDosages.map(({ product, quantity, unitLabel }) => (
                <div
                  key={product.id}
                  className="px-4 py-2 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 truncate">{product.name}</div>
                    <div className="text-[11px] text-slate-500">{product.dosageFormula}</div>
                  </div>
                  <span className="font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
                    {quantity} {unitLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* EPP & FDS Verification */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Verificación obligatoria de EPP
              </span>
              <div className="space-y-1.5">
                {EPP_ITEMS.map((epp) => (
                  <label key={epp} className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedEpp.includes(epp)}
                      onChange={() =>
                        setSelectedEpp((prev) =>
                          prev.includes(epp) ? prev.filter((i) => i !== epp) : [...prev, epp]
                        )
                      }
                      className="mt-0.5 rounded border-slate-300 text-slate-900"
                    />
                    <span>{epp}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Operario que recibe el kit
                </label>
                <input
                  type="text"
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-slate-800 font-medium cursor-pointer bg-emerald-50/70 border border-emerald-200 rounded-lg p-3">
                <input
                  type="checkbox"
                  checked={fdsVerified}
                  onChange={(e) => setFdsVerified(e.target.checked)}
                  className="mt-0.5 rounded border-emerald-400 text-emerald-700"
                />
                <span>
                  Confirmo envases rotulados bajo SGA y Fichas de Seguridad (FDS) en español disponibles en Bodega 608 y carro de aseo.
                </span>
              </label>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observaciones de entrega (opcional)"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PackageCheck className="w-4 h-4" />
            Registrar Entrega de Kit y Verificación EPP/FDS
          </button>
        </form>

        {/* Recent Kit Deliveries */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            Historial de Entregas de Kits ({kitDeliveries.length})
          </h2>

          <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto pr-1">
            {kitDeliveries.map((kit) => (
              <div key={kit.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {kit.operatorName} · Jornada {kit.shiftId.toUpperCase()}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {formatShortDate(kit.date)}
                  </span>
                </div>

                <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                  <span>Cobertura: {formatSqm(kit.totalSqmCovered)}</span>
                  <span className={kit.eppVerified ? 'text-emerald-700 font-semibold' : 'text-red-700'}>
                    {kit.eppVerified ? 'EPP Verificado' : 'EPP Incompleto'}
                  </span>
                  <span className={kit.fdsVerified ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                    {kit.fdsVerified ? 'FDS/SGA OK' : 'Revisar FDS'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-700">
                  {kit.itemsDelivered.map((it) => (
                    <span
                      key={it.productId}
                      className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono"
                    >
                      {it.productName.split(' ')[0]}: {it.quantity}
                    </span>
                  ))}
                </div>
                {kit.notes && <p className="text-[11px] text-slate-500">{kit.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Master Supplies & Stock Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-teal-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Catálogo Técnico de Productos, Dosificación y Stock Mensual
              </h2>
              <p className="text-xs text-slate-500">
                Comparativo de consumo real vs. proyección estándar mensual y requisitos SST / SGA / INVIMA.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Producto / Categoría</th>
                <th className="py-3 px-4">Dosificación Estándar</th>
                <th className="py-3 px-4 text-right">Proyección Mes</th>
                <th className="py-3 px-4 text-right">Consumo Real</th>
                <th className="py-3 px-4 text-right">Stock Actual</th>
                <th className="py-3 px-4">SST / FDS / SGA</th>
                {canEdit && <th className="py-3 px-4 text-right">Editar</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {supplies.map((sup) => {
                const isLow = sup.currentStock <= sup.minStockAlert;
                const isEditing = editingSupplyId === sup.id;

                return (
                  <tr key={sup.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-bold text-slate-900">{sup.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{sup.category}</div>
                    </td>
                    <td className="py-3 px-4 max-w-xs text-slate-700">{sup.dosageFormula}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {sup.estimatedMonthlyMin}–{sup.estimatedMonthlyMax} {sup.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editConsumedText}
                          onChange={(e) => setEditConsumedText(e.target.value)}
                          className="w-20 px-2 py-1 text-right border border-slate-300 rounded font-mono"
                        />
                      ) : (
                        <span className="text-slate-900 font-semibold">
                          {sup.consumedThisMonth} {sup.unit}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editStockText}
                          onChange={(e) => setEditStockText(e.target.value)}
                          className="w-20 px-2 py-1 text-right border border-slate-300 rounded font-mono"
                        />
                      ) : (
                        <span
                          className={`font-semibold inline-flex items-center gap-1 ${
                            isLow ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {isLow ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {sup.currentStock} {sup.unit}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-xs text-slate-600">
                      <div className="inline-flex items-center gap-1 font-mono text-[11px] text-teal-800 font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {sup.fdsCode}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{sup.sstNotes}</p>
                    </td>
                    {canEdit && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEditSupply(sup)}
                              className="px-2 py-1 rounded bg-slate-900 text-white text-[11px] cursor-pointer"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSupplyId(null)}
                              className="px-2 py-1 rounded border border-slate-200 text-slate-600 text-[11px] cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditSupply(sup)}
                            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                            title="Editar stock y consumo"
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
    </div>
  );
};
