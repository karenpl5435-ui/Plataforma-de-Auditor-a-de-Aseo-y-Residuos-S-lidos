import React, { useState } from 'react';
import { Camera, ImagePlus, Pencil, Upload } from 'lucide-react';
import type { AreaEnvironment } from '../types/cleanaudit';
import { formatSqm } from '../utils/format';

interface EnvironmentCardProps {
  environment: AreaEnvironment;
  canEdit?: boolean;
  onOpenPhotoManager: (env: AreaEnvironment) => void;
  onOpenEditModal: (env: AreaEnvironment) => void;
  onOpenLightbox: (env: AreaEnvironment, photoIndex?: number) => void;
  onQuickDropFiles: (env: AreaEnvironment, files: FileList) => void;
}

const AREA_TYPE_LABEL: Record<AreaEnvironment['areaType'], string> = {
  ambiente: 'Ambiente',
  bano: 'Baño',
  zona_comun: 'Zona Común',
};

export const EnvironmentCard: React.FC<EnvironmentCardProps> = ({
  environment,
  canEdit = true,
  onOpenPhotoManager,
  onOpenEditModal,
  onOpenLightbox,
  onQuickDropFiles,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [imgError, setImgError] = useState(false);

  const primaryPhoto =
    environment.photos.find((p) => p.isPrimary) ?? environment.photos[0] ?? null;
  const primaryIndex = primaryPhoto
    ? Math.max(
        0,
        environment.photos.findIndex((p) => p.id === primaryPhoto.id)
      )
    : 0;

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onQuickDropFiles(environment, e.dataTransfer.files);
    }
  };

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 transition-colors hover:border-slate-300">
      {/* Left photo & camera action column */}
      <div className="w-full sm:w-[196px] shrink-0 flex flex-col">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => {
            if (primaryPhoto && !imgError) {
              onOpenLightbox(environment, primaryIndex);
            } else {
              onOpenPhotoManager(environment);
            }
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (primaryPhoto && !imgError) {
                onOpenLightbox(environment, primaryIndex);
              } else {
                onOpenPhotoManager(environment);
              }
            }
          }}
          aria-label={`Ver o cambiar fotografía de ${environment.name}`}
          className={`group relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-100 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
            isDragOver ? 'border-teal-600 ring-2 ring-teal-500/30' : 'border-slate-200/80'
          }`}
        >
          {primaryPhoto && !imgError ? (
            <img
              src={primaryPhoto.url}
              alt={`${environment.code} - ${environment.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-500 px-3 text-center">
              <ImagePlus className="w-6 h-6 text-slate-400 mb-1.5" />
              <span className="text-xs font-medium text-slate-600">Sin fotografía</span>
              <span className="text-[11px] text-slate-400 mt-0.5">
                Haz clic o arrastra aquí
              </span>
            </div>
          )}

          {/* Measured bottom scrim */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

          {/* Bottom-left environment code overlay */}
          <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium text-white tracking-tight drop-shadow-sm truncate">
              {environment.code}
            </span>
            {environment.photos.length > 1 && (
              <span className="font-mono text-[11px] text-white/90 bg-black/45 px-1.5 py-0.5 rounded backdrop-blur-[2px] whitespace-nowrap shrink-0">
                +{environment.photos.length - 1} foto{environment.photos.length - 1 > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {isDragOver && (
            <div className="absolute inset-0 bg-teal-950/75 flex flex-col items-center justify-center text-white px-3 text-center">
              <Upload className="w-6 h-6 mb-1" />
              <span className="text-xs font-semibold">Soltar para cargar foto</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenPhotoManager(environment)}
          className="mt-2.5 w-full py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
        >
          <Camera className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span>{primaryPhoto ? 'Cambiar Foto' : 'Cargar Foto'}</span>
        </button>
      </div>

      {/* Right information & technical requirements column */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="text-xs leading-5 min-w-0">
              <span className="font-mono font-semibold text-slate-700">
                {environment.code}
              </span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="font-medium text-teal-800">
                {AREA_TYPE_LABEL[environment.areaType]}
              </span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-500">{environment.category}</span>
            </div>
            <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums whitespace-nowrap shrink-0">
              {environment.areaSqm > 0 ? formatSqm(environment.areaSqm) : 'N/A'}
            </span>
          </div>

          <h3 className="mt-1 text-[17px] font-bold text-slate-900 leading-snug tracking-tight">
            {environment.name}
          </h3>

          <p className="mt-2 text-[13.5px] text-slate-600 leading-relaxed">
            {environment.requirements}
          </p>
        </div>

        <div className="mt-3.5 pt-1 flex flex-wrap items-center justify-between gap-3">
          {canEdit ? (
            <button
              type="button"
              onClick={() => onOpenEditModal(environment)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded"
            >
              <Pencil className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Editar medidas / requerimientos</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">Solo lectura de ficha técnica</span>
          )}

          {environment.photos.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenPhotoManager(environment)}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 py-1"
            >
              Galería ({environment.photos.length})
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
