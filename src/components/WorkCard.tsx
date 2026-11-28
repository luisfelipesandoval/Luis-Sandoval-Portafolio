import React, { useState } from 'react';
import { Play, Images } from 'lucide-react';
import { Trabajo } from '../types/portfolio';
import { extractYouTubeId, getYouTubeThumbnailUrl } from '../utils/portfolioLogic';

interface WorkCardProps {
  trabajo: Trabajo;
  subtitle?: string;
  onSelect: (trabajo: Trabajo) => void;
}

export const WorkCard: React.FC<WorkCardProps> = ({ trabajo, subtitle, onSelect }) => {
  const [imgError, setImgError] = useState(false);

  const youtubeId = trabajo.tipo === 'video' ? extractYouTubeId(trabajo.archivoUrl) : null;
  const fallbackYoutubeThumb = youtubeId ? getYouTubeThumbnailUrl(youtubeId) : '';

  const coverSrc =
    trabajo.tipo === 'video'
      ? trabajo.portadaUrl || fallbackYoutubeThumb || trabajo.imagenesUrls[0] || trabajo.archivoUrl
      : trabajo.portadaUrl || trabajo.imagenesUrls[0] || trabajo.archivoUrl;

  const galleryCount = trabajo.imagenesUrls?.length || 1;

  return (
    <button
      type="button"
      onClick={() => onSelect(trabajo)}
      aria-label={`Ver trabajo: ${trabajo.titulo}`}
      className="group text-left w-full border border-neutral-800 bg-[#0A0A0A] hover:border-neutral-500 focus-visible:outline-none focus-visible:border-white transition-colors duration-300 flex flex-col overflow-hidden cursor-pointer"
    >
      {/* Contenedor multimedia: solo imagen de portada con loading="lazy", jamás descarga el video aquí */}
      <div className="relative w-full aspect-video bg-neutral-950 overflow-hidden">
        {!imgError && coverSrc ? (
          <img
            src={coverSrc}
            alt={trabajo.titulo}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-neutral-950 text-neutral-400">
            <span className="text-xs uppercase tracking-widest mb-1">
              {youtubeId ? 'YouTube' : trabajo.tipo === 'video' ? 'Video' : 'Imagen'}
            </span>
            <span className="text-sm font-medium text-neutral-200 line-clamp-2">{trabajo.titulo}</span>
          </div>
        )}

        {/* Scrim sutil e indicador de medio */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-80 group-hover:opacity-60 transition-opacity duration-300" />

        {trabajo.tipo === 'video' && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-black/80 border border-white/60 text-white flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:bg-white group-hover:text-black">
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </div>
          </div>
        )}

        {trabajo.tipo === 'imagen' && galleryCount > 1 && (
          <div className="absolute bottom-3 right-3 bg-black/85 border border-neutral-700 px-2.5 py-1 text-xs text-neutral-200 flex items-center gap-1.5 tabular-nums">
            <Images className="w-3.5 h-3.5" />
            <span>{galleryCount}</span>
          </div>
        )}
      </div>

      {/* Información en blanco, negro y gris (sin píldoras estáticas) */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-2 border-t border-neutral-900">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span>{youtubeId ? 'YouTube' : trabajo.tipo === 'video' ? 'Video' : 'Imagen'}</span>
            {trabajo.tipo === 'imagen' && galleryCount > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{galleryCount} imágenes</span>
              </>
            )}
            {subtitle && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{subtitle}</span>
              </>
            )}
            {trabajo.destacado && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-neutral-200">Destacado</span>
              </>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-medium text-white tracking-tight group-hover:text-neutral-200 transition-colors line-clamp-2">
            {trabajo.titulo}
          </h3>
        </div>

        {trabajo.descripcion && (
          <p className="text-xs sm:text-sm text-neutral-400 line-clamp-2 leading-relaxed">
            {trabajo.descripcion}
          </p>
        )}
      </div>
    </button>
  );
};
