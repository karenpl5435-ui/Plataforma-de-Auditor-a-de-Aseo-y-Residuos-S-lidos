import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  Link2,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AreaEnvironment, PhotoAsset } from '../types/cleanaudit';
import { formatShortDate, generateId } from '../utils/format';
import { processImageFile } from '../utils/storage';

interface PhotoManagerModalProps {
  environment: AreaEnvironment;
  onClose: () => void;
  onSavePhotos: (environmentId: string, photos: PhotoAsset[]) => void;
}

export const PhotoManagerModal: React.FC<PhotoManagerModalProps> = ({
  environment,
  onClose,
  onSavePhotos,
}) => {
  const [photos, setPhotos] = useState<PhotoAsset[]>(environment.photos);
  const [uploadMode, setUploadMode] = useState<'add' | 'replace_primary'>('replace_primary');
  const [urlInput, setUrlInput] = useState('');
  const [urlLabel, setUrlLabel] = useState('');
  const [activeTab, setActiveTab] = useState<'device' | 'url'>('device');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const normalizePrimary = (list: PhotoAsset[]): PhotoAsset[] => {
    if (list.length === 0) return list;
    const hasPrimary = list.some((p) => p.isPrimary);
    if (hasPrimary) return list;
    return list.map((p, idx) => ({ ...p, isPrimary: idx === 0 }));
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setIsProcessing(true);

    try {
      const files = Array.from(fileList);
      const processed = await Promise.all(files.map((f) => processImageFile(f)));
      const now = new Date().toISOString();

      const newAssets: PhotoAsset[] = processed.map((item, idx) => ({
        id: generateId('photo'),
        url: item.dataUrl,
        label: item.fileName.replace(/\.[^.]+$/, '') || `Fotografía ${photos.length + idx + 1}`,
        isPrimary: false,
        uploadedAt: now,
        source: 'upload',
        dimensions: item.dimensions,
      }));

      setPhotos((prev) => {
        if (uploadMode === 'replace_primary') {
          const clearedPrev = prev.map((p) => ({ ...p, isPrimary: false }));
          const markedNew = newAssets.map((p, i) => ({
            ...p,
            isPrimary: i === 0,
          }));
          return [...markedNew, ...clearedPrev];
        } else {
          const hasAnyPrimary = prev.some((p) => p.isPrimary);
          const markedNew = newAssets.map((p, i) => ({
            ...p,
            isPrimary: !hasAnyPrimary && i === 0,
          }));
          return [...prev, ...markedNew];
        }
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al procesar las imágenes.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddByUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    try {
      const parsed = new URL(trimmed);
      if (!['http:', 'https:', 'data:'].includes(parsed.protocol)) {
        setErrorMsg('Ingresa una URL válida que inicie con http:// o https://');
        return;
      }
    } catch {
      setErrorMsg('La URL ingresada no tiene un formato válido.');
      return;
    }

    setErrorMsg(null);
    const now = new Date().toISOString();
    const newAsset: PhotoAsset = {
      id: generateId('photo'),
      url: trimmed,
      label: urlLabel.trim() || `Fotografía externa`,
      isPrimary: uploadMode === 'replace_primary' || photos.length === 0,
      uploadedAt: now,
      source: 'url',
    };

    setPhotos((prev) => {
      if (uploadMode === 'replace_primary') {
        return [newAsset, ...prev.map((p) => ({ ...p, isPrimary: false }))];
      }
      return normalizePrimary([...prev, newAsset]);
    });
    setUrlInput('');
    setUrlLabel('');
  };

  const handleSetPrimary = (photoId: string) => {
    setPhotos((prev) =>
      prev.map((p) => ({
        ...p,
        isPrimary: p.id === photoId,
      }))
    );
  };

  const handleUpdateLabel = (photoId: string, label: string) => {
    setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, label } : p)));
  };

  const handleDeletePhoto = (photoId: string) => {
    setPhotos((prev) => normalizePrimary(prev.filter((p) => p.id !== photoId)));
  };

  const handleMovePhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleCommit = () => {
    onSavePhotos(environment.id, normalizePrimary(photos));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-manager-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <span className="font-mono font-semibold text-slate-700">{environment.code}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{environment.category}</span>
            </div>
            <h2 id="photo-manager-title" className="text-lg font-bold text-slate-900 truncate">
              Fotografías de {environment.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gestor de fotos"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Upload control section */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveTab('device')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                    activeTab === 'device'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Subir desde equipo
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('url')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                    activeTab === 'url'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Agregar por enlace (URL)
                </button>
              </div>

              {/* Mode toggle */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setUploadMode('replace_primary')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    uploadMode === 'replace_primary'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Fijar como foto principal
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('add')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    uploadMode === 'add'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Añadir a galería
                </button>
              </div>
            </div>

            {activeTab === 'device' ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-teal-600 bg-teal-50/70'
                    : 'border-slate-300 bg-white hover:border-slate-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleFilesSelected(e.target.files)}
                  className="hidden"
                />
                <div className="mx-auto w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-2.5">
                  <Camera className="w-5 h-5 text-slate-600" />
                </div>
                <p className="text-sm font-medium text-slate-800">
                  {isProcessing
                    ? 'Procesando imágenes...'
                    : 'Arrastra una o varias imágenes aquí'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Soporta JPG, PNG y WebP. Se optimizan automáticamente para almacenamiento local rápido.
                </p>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Seleccionar imágenes del dispositivo
                </button>
              </div>
            ) : (
              <form onSubmit={handleAddByUrl} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://ejemplo.com/foto-ambiente.jpg"
                  className="sm:col-span-6 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <input
                  type="text"
                  value={urlLabel}
                  onChange={(e) => setUrlLabel(e.target.value)}
                  placeholder="Etiqueta (ej. Vista lateral)"
                  className="sm:col-span-4 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Agregar
                </button>
              </form>
            )}

            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Photo gallery list */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Fotografías cargadas ({photos.length})
              </h3>
              <span className="text-xs text-slate-500">
                La foto marcada como principal se muestra en la tarjeta del ambiente.
              </span>
            </div>

            {photos.length === 0 ? (
              <div className="border border-slate-200 rounded-xl py-10 px-4 text-center bg-slate-50/50">
                <p className="text-sm font-medium text-slate-700">
                  Este ambiente aún no tiene fotografías cargadas.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Sube una o más imágenes arriba para establecer su fotografía estándar.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {photos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className={`border rounded-xl p-3 flex flex-col gap-2.5 bg-white transition-colors ${
                      photo.isPrimary ? 'border-teal-600 ring-1 ring-teal-600/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200/70">
                      <img
                        src={photo.url}
                        alt={photo.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {photo.isPrimary && (
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-teal-700 text-white text-[11px] font-medium inline-flex items-center gap-1">
                          <Star className="w-3 h-3 fill-current" />
                          Principal
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <input
                        type="text"
                        value={photo.label}
                        onChange={(e) => handleUpdateLabel(photo.id, e.target.value)}
                        placeholder="Descripción o ángulo de la foto"
                        className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                      />

                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          {formatShortDate(photo.uploadedAt)}
                          {photo.dimensions ? ` · ${photo.dimensions}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-100">
                        <div className="flex items-center gap-1">
                          {!photo.isPrimary ? (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(photo.id)}
                              className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Usar como principal
                            </button>
                          ) : (
                            <span className="px-2 py-1 text-xs font-medium text-teal-700 inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Portada activa
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(index, -1)}
                            disabled={index === 0}
                            aria-label="Mover antes"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMovePhoto(index, 1)}
                            disabled={index === photos.length - 1}
                            aria-label="Mover después"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(photo.id)}
                            aria-label="Eliminar fotografía"
                            className="p-1.5 rounded-md text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleCommit}
            className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Guardar cambios ({photos.length} foto{photos.length === 1 ? '' : 's'})
          </button>
        </div>
      </div>
    </div>
  );
};
