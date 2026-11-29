import React, { useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { AreaEnvironment } from '../types/cleanaudit';
import { formatSqm } from '../utils/format';

interface PhotoLightboxModalProps {
  environment: AreaEnvironment;
  initialIndex?: number;
  onClose: () => void;
  onManagePhotos: (env: AreaEnvironment) => void;
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({
  environment,
  initialIndex = 0,
  onClose,
  onManagePhotos,
}) => {
  const [index, setIndex] = useState(
    Math.min(initialIndex, Math.max(0, environment.photos.length - 1))
  );

  const photos = environment.photos;
  const active = photos[index];

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col justify-between p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Galería de ${environment.name}`}
    >
      <div className="flex items-center justify-between gap-4 text-white">
        <div className="min-w-0">
          <div className="text-xs text-slate-300 flex items-center gap-2">
            <span className="font-mono font-semibold text-white">{environment.code}</span>
            <span aria-hidden="true">·</span>
            <span>{environment.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-emerald-300 tabular-nums">
              {formatSqm(environment.areaSqm)}
            </span>
          </div>
          <h2 className="text-lg font-bold truncate">{environment.name}</h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onManagePhotos(environment);
            }}
            className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5" />
            Modificar / Agregar Fotos
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista ampliada"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)}
            aria-label="Foto anterior"
            className="absolute left-2 sm:left-4 z-10 p-2.5 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <img
          src={active.url}
          alt={active.label}
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
        />

        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % photos.length)}
            aria-label="Siguiente foto"
            className="absolute right-2 sm:right-4 z-10 p-2.5 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
        <div>
          <span className="font-medium text-white">{active.label}</span>
          {active.isPrimary && (
            <span className="ml-2 text-emerald-300 font-medium">· Foto principal</span>
          )}
        </div>
        {photos.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1">
            {photos.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setIndex(idx)}
                className={`w-14 h-10 rounded overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                  idx === index ? 'border-white opacity-100' : 'border-transparent opacity-55 hover:opacity-85'
                }`}
              >
                <img
                  src={p.url}
                  alt={p.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
