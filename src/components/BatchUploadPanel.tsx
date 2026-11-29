import React, { useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { COMMON_CATEGORIES } from '../data/cesgeData';
import type { AreaEnvironment, FloorZone, PhotoAsset } from '../types/cleanaudit';
import { generateId } from '../utils/format';
import { processImageFile } from '../utils/storage';

interface StagedPhotoItem {
  id: string;
  dataUrl: string;
  dimensions: string;
  label: string;
  action: 'assign' | 'create';
  targetEnvironmentId: string;
  insertMode: 'replace_primary' | 'add';
  newCode: string;
  newName: string;
  newFloorId: string;
  newCategory: string;
  newAreaSqm: string;
  newRequirements: string;
}

interface BatchUploadPanelProps {
  floors: FloorZone[];
  environments: AreaEnvironment[];
  activeFloorId: string;
  onApplyBatch: (
    updates: { environmentId: string; photo: PhotoAsset; insertMode: 'replace_primary' | 'add' }[],
    creations: AreaEnvironment[]
  ) => void;
  onNavigateToAreas: (floorId?: string) => void;
}

export const BatchUploadPanel: React.FC<BatchUploadPanelProps> = ({
  floors,
  environments,
  activeFloorId,
  onApplyBatch,
  onNavigateToAreas,
}) => {
  const [queue, setQueue] = useState<StagedPhotoItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultFloorId =
    activeFloorId === 'all' ? floors[1]?.id ?? floors[0]?.id ?? 'piso-2' : activeFloorId;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setSuccessBanner(null);
    setIsProcessing(true);

    try {
      const processed = await Promise.all(Array.from(fileList).map((f) => processImageFile(f)));
      const newItems: StagedPhotoItem[] = processed.map((item, idx) => {
        const cleanName = item.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        // Try smart code match against existing environments
        const normalizedFile = cleanName.toLowerCase();
        const matchedEnv = environments.find(
          (env) =>
            normalizedFile.includes(env.code.toLowerCase().replace('.', '').trim()) ||
            normalizedFile.includes(env.name.toLowerCase())
        );

        return {
          id: generateId('staged'),
          dataUrl: item.dataUrl,
          dimensions: item.dimensions,
          label: cleanName || `Fotografía ${queue.length + idx + 1}`,
          action: matchedEnv || environments.length > 0 ? 'assign' : 'create',
          targetEnvironmentId: matchedEnv?.id ?? environments[0]?.id ?? '',
          insertMode: 'replace_primary',
          newCode: `Amb. ${205 + queue.length + idx}`,
          newName: cleanName || `Nuevo Ambiente ${queue.length + idx + 1}`,
          newFloorId: defaultFloorId,
          newCategory: COMMON_CATEGORIES[0],
          newAreaSqm: '35.00',
          newRequirements:
            'Aseo estándar de mobiliario, superficies, pisos y vaciado de punto ecológico.',
        };
      });
      setQueue((prev) => [...prev, ...newItems]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al procesar las imágenes.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const updateItem = (id: string, patch: Partial<StagedPhotoItem>) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const removeItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleApplyAll = () => {
    if (queue.length === 0) return;
    const now = new Date().toISOString();
    const updates: {
      environmentId: string;
      photo: PhotoAsset;
      insertMode: 'replace_primary' | 'add';
    }[] = [];
    const creations: AreaEnvironment[] = [];

    for (const item of queue) {
      const photoAsset: PhotoAsset = {
        id: generateId('photo'),
        url: item.dataUrl,
        label: item.label.trim() || 'Fotografía estándar',
        isPrimary: item.insertMode === 'replace_primary',
        uploadedAt: now,
        source: 'upload',
        dimensions: item.dimensions,
      };

      if (item.action === 'assign' && item.targetEnvironmentId) {
        updates.push({
          environmentId: item.targetEnvironmentId,
          photo: photoAsset,
          insertMode: item.insertMode,
        });
      } else {
        const parsedSqm = Number(item.newAreaSqm.replace(',', '.'));
        creations.push({
          id: generateId('env'),
          code: item.newCode.trim() || 'Amb. Nuevo',
          name: item.newName.trim() || 'Espacio sin nombre',
          floorId: item.newFloorId,
          areaType: 'ambiente',
          category: item.newCategory.trim() || 'Área General',
          areaSqm: Number.isFinite(parsedSqm) && parsedSqm >= 0 ? parsedSqm : 0,
          countsInOfficial61: false,
          requirements: item.newRequirements.trim(),
          photos: [{ ...photoAsset, isPrimary: true }],
          updatedAt: now,
        });
      }
    }

    onApplyBatch(updates, creations);
    const totalCount = queue.length;
    setQueue([]);
    setSuccessBanner(
      `Se guardaron ${totalCount} fotografía${totalCount === 1 ? '' : 's'} directamente en el panel.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Carga Directa de Imágenes desde Panel
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Sube una o múltiples fotografías de tus espacios, asígnalas a ambientes existentes o crea áreas nuevas al instante.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateToAreas()}
          className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          Volver a Áreas y Fotos
        </button>
      </div>

      {/* Main Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-colors bg-white ${
          isDragging ? 'border-teal-600 bg-teal-50/40' : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
        <div className="mx-auto w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
          <Upload className="w-6 h-6 text-slate-700" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          {isProcessing
            ? 'Optimizando y preparando imágenes...'
            : 'Arrastra aquí las fotografías de tus áreas o haz clic para explorar'}
        </h2>
        <p className="text-xs text-slate-500 mt-1.5 max-w-lg mx-auto">
          Puedes seleccionar varias fotos a la vez (JPG, PNG, WebP). Si el nombre del archivo coincide con un código (ej. Amb 201), se preselecciona automáticamente.
        </p>
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <ImagePlus className="w-4 h-4" />
          Cargar imágenes desde mi equipo
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {successBanner && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-900">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToAreas()}
            className="text-xs font-semibold text-teal-800 hover:text-teal-950 underline cursor-pointer"
          >
            Ver tarjetas actualizadas
          </button>
        </div>
      )}

      {/* Staging Queue */}
      {queue.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Imágenes listas para guardar ({queue.length})
            </h3>
            <button
              type="button"
              onClick={handleApplyAll}
              className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Guardar todas en la plataforma ({queue.length})
            </button>
          </div>

          <div className="space-y-3">
            {queue.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-4"
              >
                <div className="w-full lg:w-48 shrink-0">
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                    <img
                      src={item.dataUrl}
                      alt={item.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] font-mono text-slate-500 text-center">
                    {item.dimensions} px
                  </p>
                </div>

                <div className="flex-1 min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateItem(item.id, { action: 'assign' })}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          item.action === 'assign'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Asignar a ambiente existente
                      </button>
                      <button
                        type="button"
                        onClick={() => updateItem(item.id, { action: 'create' })}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer inline-flex items-center gap-1 ${
                          item.action === 'create'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Crear ambiente nuevo
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Quitar de la cola"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.action === 'assign' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Ambiente destino
                        </label>
                        <select
                          value={item.targetEnvironmentId}
                          onChange={(e) =>
                            updateItem(item.id, { targetEnvironmentId: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        >
                          {floors.map((floor) => {
                            const floorEnvs = environments.filter((e) => e.floorId === floor.id);
                            if (floorEnvs.length === 0) return null;
                            return (
                              <optgroup key={floor.id} label={floor.name}>
                                {floorEnvs.map((env) => (
                                  <option key={env.id} value={env.id}>
                                    {env.code} — {env.name}
                                  </option>
                                ))}
                              </optgroup>
                            );
                          })}
                        </select>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Modo de carga
                        </label>
                        <select
                          value={item.insertMode}
                          onChange={(e) =>
                            updateItem(item.id, {
                              insertMode: e.target.value as 'replace_primary' | 'add',
                            })
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        >
                          <option value="replace_primary">Fijar como foto principal</option>
                          <option value="add">Agregar a galería</option>
                        </select>
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Etiqueta de la foto
                        </label>
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => updateItem(item.id, { label: e.target.value })}
                          placeholder="Ej. Vista frontal"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Código
                        </label>
                        <input
                          type="text"
                          value={item.newCode}
                          onChange={(e) => updateItem(item.id, { newCode: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Nombre del espacio
                        </label>
                        <input
                          type="text"
                          value={item.newName}
                          onChange={(e) => updateItem(item.id, { newName: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Piso
                        </label>
                        <select
                          value={item.newFloorId}
                          onChange={(e) => updateItem(item.id, { newFloorId: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                        >
                          {floors.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          m²
                        </label>
                        <input
                          type="text"
                          value={item.newAreaSqm}
                          onChange={(e) => updateItem(item.id, { newAreaSqm: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Categoría
                        </label>
                        <input
                          type="text"
                          value={item.newCategory}
                          onChange={(e) => updateItem(item.id, { newCategory: e.target.value })}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-8">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Requerimientos técnicos
                        </label>
                        <input
                          type="text"
                          value={item.newRequirements}
                          onChange={(e) =>
                            updateItem(item.id, { newRequirements: e.target.value })
                          }
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
