import React from 'react';
import type { AreaEnvironment, FloorZone } from '../types/cleanaudit';
import { formatSqm } from '../utils/format';

interface SummaryPanelProps {
  floors: FloorZone[];
  environments: AreaEnvironment[];
  onSelectFloor: (floorId: string) => void;
}

export const SummaryPanel: React.FC<SummaryPanelProps> = ({
  floors,
  environments,
  onSelectFloor,
}) => {
  const totalSqm = environments.reduce((acc, e) => acc + e.areaSqm, 0);
  const totalPhotos = environments.reduce((acc, e) => acc + e.photos.length, 0);
  const coveredCount = environments.filter((e) => e.photos.length > 0).length;
  const coveragePct =
    environments.length > 0 ? Math.round((coveredCount / environments.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Resumen de Áreas y Cobertura Fotográfica
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Consolidado de metros cuadrados (m²) y registro visual estándar por piso y categoría.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Superficie total</div>
          <div className="mt-1 text-xl font-bold font-mono text-emerald-700 tabular-nums">
            {formatSqm(totalSqm)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Ambientes registrados</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {environments.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Fotografías cargadas</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {totalPhotos}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Cobertura visual</div>
          <div className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {coveragePct}% ({coveredCount}/{environments.length})
          </div>
        </div>
      </div>

      {/* Floor breakdown table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">Distribución por piso / zona</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Piso / Zona</th>
                <th className="py-3 px-5 text-right">Ambientes</th>
                <th className="py-3 px-5 text-right">Con foto</th>
                <th className="py-3 px-5 text-right">Total fotos</th>
                <th className="py-3 px-5 text-right">Área total</th>
                <th className="py-3 px-5 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {floors.map((floor) => {
                const items = environments.filter((e) => e.floorId === floor.id);
                const sqm = items.reduce((s, e) => s + e.areaSqm, 0);
                const withPhoto = items.filter((e) => e.photos.length > 0).length;
                const photoSum = items.reduce((s, e) => s + e.photos.length, 0);
                return (
                  <tr key={floor.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-semibold text-slate-900">{floor.name}</td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                      {items.length}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                      {withPhoto} / {items.length}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                      {photoSum}
                    </td>
                    <td className="py-3 px-5 text-right font-mono font-semibold tabular-nums text-emerald-700">
                      {formatSqm(sqm)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectFloor(floor.id)}
                        className="text-xs font-medium text-teal-700 hover:text-teal-900 cursor-pointer"
                      >
                        Abrir módulo
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
