import React, { useRef, useState } from 'react';
import { ImagePlus, Star, Trash2, Upload, X } from 'lucide-react';
import { COMMON_CATEGORIES } from '../data/cesgeData';
import type { AreaEnvironment, AreaType, FloorZone, PhotoAsset } from '../types/cleanaudit';
import { generateId } from '../utils/format';
import { processImageFile } from '../utils/storage';

interface EnvironmentFormModalProps {
  mode: 'create' | 'edit';
  initialFloorId: string;
  floors: FloorZone[];
  environment?: AreaEnvironment;
  onClose: () => void;
  onSave: (env: AreaEnvironment) => void;
  onDelete?: (environmentId: string) => void;
}

export const EnvironmentFormModal: React.FC<EnvironmentFormModalProps> = ({
  mode,
  initialFloorId,
  floors,
  environment,
  onClose,
  onSave,
  onDelete,
}) => {
  const [code, setCode] = useState(environment?.code ?? '');
  const [name, setName] = useState(environment?.name ?? '');
  const [floorId, setFloorId] = useState(
    environment?.floorId ?? (initialFloorId === 'all' ? floors[1]?.id ?? floors[0]?.id ?? 'piso-2' : initialFloorId)
  );
  const [areaType, setAreaType] = useState<AreaType>(environment?.areaType ?? 'ambiente');
  const [category, setCategory] = useState(environment?.category ?? COMMON_CATEGORIES[0]);
  const [areaText, setAreaText] = useState(
    environment ? String(environment.areaSqm) : '0'
  );
  const [countsInOfficial61, setCountsInOfficial61] = useState(
    environment?.countsInOfficial61 ?? (areaType === 'ambiente')
  );
  const [requirements, setRequirements] = useState(environment?.requirements ?? '');
  const [photos, setPhotos] = useState<PhotoAsset[]>(environment?.photos ?? []);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setIsProcessing(true);
    try {
      const processed = await Promise.all(Array.from(fileList).map((f) => processImageFile(f)));
      const now = new Date().toISOString();
      setPhotos((prev) => {
        const hasPrimary = prev.some((p) => p.isPrimary);
        const created: PhotoAsset[] = processed.map((item, idx) => ({
          id: generateId('photo'),
          url: item.dataUrl,
          label: item.fileName.replace(/\.[^.]+$/, '') || `Foto ${prev.length + idx + 1}`,
          isPrimary: !hasPrimary && idx === 0,
          uploadedAt: now,
          source: 'upload',
          dimensions: item.dimensions,
        }));
        return [...prev, ...created];
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudieron procesar las imágenes.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedArea = Number(areaText.replace(',', '.'));
    if (!code.trim() || !name.trim()) {
      setErrorMsg('El código y el nombre del espacio son obligatorios.');
      return;
    }
    if (!Number.isFinite(parsedArea) || parsedArea < 0) {
      setErrorMsg('Ingresa una medida válida en m² (ej. 64.53 o 0 para áreas técnicas/baños).');
      return;
    }

    const normalizedPhotos =
      photos.length > 0 && !photos.some((p) => p.isPrimary)
        ? photos.map((p, idx) => ({ ...p, isPrimary: idx === 0 }))
        : photos;

    const result: AreaEnvironment = {
      id: environment?.id ?? generateId('env'),
      code: code.trim(),
      name: name.trim(),
      floorId,
      areaType,
      category: category.trim() || 'Área General',
      areaSqm: Math.round(parsedArea * 100) / 100,
      countsInOfficial61: areaType === 'ambiente' ? countsInOfficial61 : false,
      requirements:
        requirements.trim() || 'Aseo estándar de mobiliario, superficies y pisos.',
      photos: normalizedPhotos,
      updatedAt: new Date().toISOString(),
    };

    onSave(result);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="env-form-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="env-form-title" className="text-lg font-bold text-slate-900">
            {mode === 'create'
              ? 'Agregar Nuevo Espacio / Ambiente'
              : `Editar ${environment?.code} · ${environment?.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Código
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ej. Amb. 205 o Baño P2"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nivel / Piso
              </label>
              <select
                value={floorId}
                onChange={(e) => setFloorId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {floors
                  .slice()
                  .sort((a, b) => a.order - b.order)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tipología de área
              </label>
              <select
                value={areaType}
                onChange={(e) => {
                  const val = e.target.value as AreaType;
                  setAreaType(val);
                  if (val !== 'ambiente') setCountsInOfficial61(false);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="ambiente">Ambiente</option>
                <option value="bano">Baño</option>
                <option value="zona_comun">Zona Común / Acopio</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nombre del espacio
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Laboratorio Electrónica"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Categoría
              </label>
              <input
                type="text"
                list="clean-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Ej. Sala de Cómputo"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <datalist id="clean-categories">
                {COMMON_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Medida (m²)
              </label>
              <input
                type="text"
                required
                inputMode="decimal"
                value={areaText}
                onChange={(e) => setAreaText(e.target.value)}
                placeholder="64.53"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {areaType === 'ambiente' && (
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={countsInOfficial61}
                onChange={(e) => setCountsInOfficial61(e.target.checked)}
                className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <span>Incluir en el inventario oficial de metraje de ambientes (Pisos 1 a 10)</span>
            </label>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Requerimientos especiales de aseo y residuos
            </label>
            <textarea
              rows={3}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Describe el protocolo de limpieza, insumos permitidos o precauciones técnicas del área..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 resize-y"
            />
          </div>

          {/* Direct photo upload inside form */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-800">
                  Fotografías estándar del espacio ({photos.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Puedes cargar una o varias imágenes directamente aquí.
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                {isProcessing ? 'Cargando...' : 'Cargar imágenes'}
              </button>
            </div>

            {photos.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-5 border border-dashed border-slate-300 rounded-lg bg-white hover:border-slate-400 text-slate-500 text-xs flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <ImagePlus className="w-5 h-5 text-slate-400" />
                <span>Haz clic para subir fotografías estándar de este ambiente</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className={`relative rounded-lg overflow-hidden border bg-white ${
                      photo.isPrimary ? 'border-teal-600 ring-1 ring-teal-600/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-slate-100">
                      <img
                        src={photo.url}
                        alt={photo.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-1.5 flex items-center justify-between gap-1 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setPhotos((prev) =>
                            prev.map((p) => ({ ...p, isPrimary: p.id === photo.id }))
                          )
                        }
                        className={`text-[11px] font-medium px-1.5 py-0.5 rounded inline-flex items-center gap-1 cursor-pointer ${
                          photo.isPrimary
                            ? 'text-teal-700 bg-teal-50'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Star className={`w-3 h-3 ${photo.isPrimary ? 'fill-current' : ''}`} />
                        {photo.isPrimary ? 'Principal' : 'Fijar'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                        }
                        aria-label="Quitar imagen"
                        className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              {mode === 'edit' && environment && onDelete && (
                <>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="px-3 py-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Eliminar ambiente
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-red-700 font-medium">¿Confirmar?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(environment.id);
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                      >
                        Sí, eliminar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 text-xs font-medium cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                {mode === 'create' ? 'Crear Espacio' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
