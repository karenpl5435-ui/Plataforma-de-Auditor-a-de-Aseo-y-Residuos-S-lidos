import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  Recycle,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  ActiveModule,
  AreaEnvironment,
  AuditRecord,
  ChecklistTaskExecution,
  FloorZone,
  KitDeliveryRecord,
  PacReprocessRecord,
  ShiftId,
  ShiftSchedule,
  SupplyProduct,
  UserSession,
  WasteLogRecord,
} from '../types/cleanaudit';
import { formatSqm } from '../utils/format';

interface ExecutiveDashboardProps {
  session: UserSession;
  floors: FloorZone[];
  environments: AreaEnvironment[];
  shifts: ShiftSchedule[];
  audits: AuditRecord[];
  supplies: SupplyProduct[];
  kitDeliveries: KitDeliveryRecord[];
  wasteLogs: WasteLogRecord[];
  executions: ChecklistTaskExecution[];
  pacs: PacReprocessRecord[];
  onNavigate: (module: ActiveModule, floorId?: string) => void;
  onToggleShiftClose: (shiftId: ShiftId) => void;
  onOpenRoleModal: () => void;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  session,
  floors,
  environments,
  shifts,
  audits,
  supplies,
  kitDeliveries,
  wasteLogs,
  executions,
  pacs,
  onNavigate,
  onToggleShiftClose,
  onOpenRoleModal,
}) => {
  const stats = useMemo(() => {
    const officialEnvs = environments.filter((e) => e.countsInOfficial61);
    const officialSqm = officialEnvs.reduce((s, e) => s + e.areaSqm, 0);
    const allWithPhotos = environments.filter((e) => e.photos.length > 0).length;

    const approvedAudits = audits.filter((a) => a.status === 'conforme').length;
    const compliancePct =
      audits.length > 0 ? Math.round((approvedAudits / audits.length) * 1000) / 10 : 100;

    let totalAprovechable = 0;
    let totalOrganico = 0;
    let totalNoAprovechable = 0;
    let totalRespel = 0;
    let totalRaee = 0;
    for (const w of wasteLogs) {
      totalAprovechable += w.weightsKg.blanca;
      totalOrganico += w.weightsKg.verde;
      totalNoAprovechable += w.weightsKg.negra;
      totalRespel += w.weightsKg.roja;
      totalRaee += w.weightsKg.raee;
    }
    const totalWasteKg =
      totalAprovechable + totalOrganico + totalNoAprovechable + totalRespel + totalRaee;
    const utilizationPct =
      totalWasteKg > 0
        ? Math.round(((totalAprovechable + totalOrganico) / totalWasteKg) * 1000) / 10
        : 0;

    const totalProjected = supplies.reduce((s, p) => s + p.estimatedMonthlyMax, 0);
    const totalConsumed = supplies.reduce((s, p) => s + p.consumedThisMonth, 0);
    const efficiencyPct =
      totalProjected > 0 ? Math.round((totalConsumed / totalProjected) * 1000) / 10 : 0;

    const lowStockCount = supplies.filter((s) => s.currentStock <= s.minStockAlert).length;
    const openPacs = pacs.filter((p) => p.status !== 'cerrado');
    const eppVerifiedPct =
      kitDeliveries.length > 0
        ? Math.round(
            (kitDeliveries.filter((k) => k.eppVerified && k.fdsVerified).length /
              kitDeliveries.length) *
              100
          )
        : 100;

    return {
      officialCount: officialEnvs.length,
      officialSqm,
      totalLocations: environments.length,
      allWithPhotos,
      compliancePct,
      utilizationPct,
      totalWasteKg,
      efficiencyPct,
      lowStockCount,
      openPacs,
      eppVerifiedPct,
    };
  }, [environments, audits, wasteLogs, supplies, pacs, kitDeliveries]);

  const canCloseShift = session.role === 'coordinacion' || session.role === 'supervision';

  const workflowSteps: {
    step: string;
    title: string;
    desc: string;
    actionLabel: string;
    onClick: () => void;
  }[] = [
    {
      step: 'Paso 1',
      title: 'Sesión y Rol',
      desc: 'Credenciales SENA/CESGE y permisos por perfil',
      actionLabel: 'Cambiar rol',
      onClick: onOpenRoleModal,
    },
    {
      step: 'Paso 2',
      title: 'Jornadas y Cobertura',
      desc: 'Mañana, Tarde y Noche de Sótano a Piso 10',
      actionLabel: 'Programar',
      onClick: () => onNavigate('operacion'),
    },
    {
      step: 'Paso 3',
      title: 'Fichas y Medidas m²',
      desc: '61 ambientes (2.862,69 m²), baños y fotos estándar',
      actionLabel: 'Ver pisos',
      onClick: () => onNavigate('areas'),
    },
    {
      step: 'Paso 4',
      title: 'Dosificación e Insumos',
      desc: 'Cálculo por m², entrega de kits, EPP y FDS',
      actionLabel: 'Dosificar',
      onClick: () => onNavigate('insumos'),
    },
    {
      step: 'Paso 5',
      title: 'Ejecución y Residuos',
      desc: 'Check-list, fotos en vivo y pesaje Res. 2184',
      actionLabel: 'Registrar',
      onClick: () => onNavigate('residuos'),
    },
    {
      step: 'Paso 6',
      title: 'Auditoría y Cierre',
      desc: 'ISO 19011, reprocesos PAC y cierre de turno',
      actionLabel: 'Auditar',
      onClick: () => onNavigate('audits'),
    },
  ];

  return (
    <div className="space-y-7">
      {/* Hero Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-teal-700">
            Centro de Servicios y Gestión Empresarial (CESGE) · SENA · Proceso CESGE-GA-CP-01
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Plataforma de Auditoría de Aseo y Residuos Sólidos
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
            Control operativo integral en los 11 niveles (Sótano a Piso 10), cobertura de 61
            ambientes inventariados, baños y zonas comunes en jornadas Mañana, Tarde y Noche.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('operacion')}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ClipboardCheck className="w-4 h-4 text-teal-700" />
            Ejecutar Check-list
          </button>
          <button
            type="button"
            onClick={() => onNavigate('informes')}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            Informes PDF / Excel / Word
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Cobertura Locativa Oficial</div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold font-mono text-slate-900 tabular-nums">
              {formatSqm(stats.officialSqm)}
            </span>
            <span className="text-xs font-mono text-emerald-700 font-semibold tabular-nums">
              {stats.officialCount} amb. + Sótano
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {stats.totalLocations} espacios totales (baños, ambientes y zonas comunes) ·{' '}
            {stats.allWithPhotos} con registro fotográfico
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Cumplimiento Programa de Aseo</div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-xl font-bold font-mono tabular-nums ${
                stats.compliancePct >= 95
                  ? 'text-emerald-700'
                  : stats.compliancePct >= 75
                  ? 'text-amber-700'
                  : 'text-red-700'
              }`}
            >
              {stats.compliancePct.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500 font-mono">Meta ≥ 95%</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {audits.length} auditorías registradas · {executions.length} ejecuciones de turno
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Aprovechamiento Residuos (PGIRS)</div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-xl font-bold font-mono tabular-nums ${
                stats.utilizationPct >= 45 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {stats.utilizationPct.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500 font-mono">Meta ≥ 45%</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            Total pesado: {stats.totalWasteKg.toFixed(1)} kg (Res. 2184 de 2019)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Eficiencia Insumos y Seguridad SST</div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold font-mono text-slate-900 tabular-nums">
              {stats.efficiencyPct.toFixed(1)}%
            </span>
            <span className="text-xs font-mono text-emerald-700 font-semibold">
              0 incidentes
            </span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            EPP/FDS verificados: {stats.eppVerifiedPct}% · {stats.lowStockCount} insumos en alerta
          </div>
        </div>
      </div>

      {/* 6-Step Guided Platform Flow */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Flujo Operativo de la Plataforma (6 Pasos)
            </h2>
            <p className="text-xs text-slate-500">
              Ruta estandarizada desde la apertura de sesión hasta el cierre validado del turno.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Sesión actual: <strong className="text-slate-800">{session.name}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {workflowSteps.map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={item.onClick}
              className="group text-left p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-teal-600 transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-[11px] font-mono font-semibold text-teal-700">{item.step}</div>
                <div className="text-xs font-bold text-slate-900 mt-0.5">{item.title}</div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
              </div>
              <div className="text-[11px] font-semibold text-slate-800 group-hover:text-teal-700 inline-flex items-center gap-1 pt-1">
                <span>{item.actionLabel}</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Shifts Coverage & Shift Closure (Paso 2 y Paso 6) + Open Reprocess Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Cobertura de Jornadas Operativas y Cierre de Turno
              </h2>
              <p className="text-xs text-slate-500">
                Balanceo de cargas Mañana, Tarde y Noche para baños, ambientes y zonas comunes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('operacion')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer whitespace-nowrap"
            >
              Ir a operación
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {shifts.map((shift) => {
              const shiftExecs = executions.filter((ex) => ex.shiftId === shift.id);
              const pendingReprocess = pacs.filter(
                (p) => p.shiftId === shift.id && p.status !== 'cerrado'
              ).length;

              return (
                <div key={shift.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                      <div>
                        <span className="text-sm font-bold text-slate-900">
                          Jornada {shift.name}
                        </span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-xs text-slate-600">{shift.schedule}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {shift.closedToday ? (
                        <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Turno cerrado (100% validado)
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-amber-700 inline-flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          En ejecución ({shiftExecs.length} registros)
                        </span>
                      )}

                      {canCloseShift && (
                        <button
                          type="button"
                          onClick={() => onToggleShiftClose(shift.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                            shift.closedToday
                              ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              : 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {shift.closedToday ? 'Reabrir turno' : 'Validar y Cerrar Turno'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50/70 rounded-lg p-3 border border-slate-100">
                    <div>
                      <span className="font-semibold text-slate-800 block mb-0.5">Baños</span>
                      <p className="leading-relaxed">{shift.banosScope}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 block mb-0.5">Ambientes</span>
                      <p className="leading-relaxed">{shift.ambientesScope}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 block mb-0.5">
                        Zonas Comunes
                      </span>
                      <p className="leading-relaxed">{shift.zonasComunesScope}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      Operarios: <strong className="text-slate-700">{shift.assignedOperators.join(' · ')}</strong>
                    </span>
                    {pendingReprocess > 0 && (
                      <span className="text-red-700 font-semibold">
                        {pendingReprocess} hallazgo(s) abierto(s) requieren validación
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Reprocesses & Alerts */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Alertas de Reproceso y Novedades (Paso 6)
              </h2>
              <p className="text-xs text-slate-500">
                Hallazgos abiertos antes del cierre de turno y control de stock mínimo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('audits')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 cursor-pointer whitespace-nowrap"
            >
              Gestionar PAC
            </button>
          </div>

          {stats.openPacs.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              <ShieldCheck className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
              Sin reprocesos pendientes. Todos los niveles están conformes.
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.openPacs.map((pac) => {
                const floor = floors.find((f) => f.id === pac.floorId);
                return (
                  <div
                    key={pac.id}
                    className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {floor?.name ?? 'Nivel'} · {pac.severity}
                      </span>
                      <span className="text-[11px] font-mono text-amber-800 font-semibold">
                        {pac.status === 'en_reproceso' ? 'En reproceso' : 'Abierto'} · Vence{' '}
                        {pac.dueDate}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{pac.finding}</p>
                    <div className="text-[11px] text-slate-500">
                      Responsable: {pac.responsible}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick links to PGIRS and Supplies */}
          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('residuos')}
              className="p-3 rounded-lg border border-slate-200 hover:border-teal-600 bg-slate-50/60 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Recycle className="w-4 h-4 text-emerald-700" />
                <span>Báscula PGIRS</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Registro por colores Res. 2184 y RESPEL
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('insumos')}
              className="p-3 rounded-lg border border-slate-200 hover:border-teal-600 bg-slate-50/60 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <ShieldAlert className="w-4 h-4 text-amber-700" />
                <span>Insumos y FDS</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {stats.lowStockCount} en alerta de stock mínimo
              </p>
            </button>
          </div>
        </section>
      </div>

      {/* Floor-by-Floor Structure Table (Sótano a Piso 10) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Estructura Locativa por Nivel (Sótano a Piso 10 — 11 Niveles)
            </h2>
            <p className="text-xs text-slate-500">
              61 ambientes inventariados en Pisos 1 a 10 (2.862,69 m²) + Sótano, baños y zonas comunes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('areas', 'all')}
            className="text-xs font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            Explorar inventario completo
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Nivel / Piso</th>
                <th className="py-2.5 px-4 text-right">Ambientes</th>
                <th className="py-2.5 px-4 text-right">Baños</th>
                <th className="py-2.5 px-4 text-right">Zonas Comunes</th>
                <th className="py-2.5 px-4 text-right">Metraje Oficial</th>
                <th className="py-2.5 px-4">Requerimientos Especiales</th>
                <th className="py-2.5 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {floors
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((floor) => {
                  const items = environments.filter((e) => e.floorId === floor.id);
                  const ambs = items.filter((e) => e.areaType === 'ambiente');
                  const banos = items.filter((e) => e.areaType === 'bano');
                  const zc = items.filter((e) => e.areaType === 'zona_comun');
                  const sqm = ambs.reduce((s, e) => s + e.areaSqm, 0);

                  return (
                    <tr key={floor.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {floor.name}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {ambs.length}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {banos.length}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {zc.length}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-emerald-700 whitespace-nowrap">
                        {floor.id === 'sotano' && sqm === 0 ? 'N/A (Técnica)' : formatSqm(sqm)}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 max-w-md truncate">
                        {floor.specialRequirements}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onNavigate('areas', floor.id)}
                          className="font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                        >
                          Ver fichas
                        </button>
                      </td>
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
