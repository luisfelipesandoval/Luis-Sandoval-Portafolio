import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { Trabajo } from '../types/portfolio';
import {
  extractYouTubeId,
  getYouTubeCardDimensions,
  getYouTubeFallbackThumbnailUrl,
  getYouTubeThumbnailUrl,
  isAutoYouTubeThumbnailUrl,
  resolveVideoOrigen,
} from '../utils/portfolioLogic';

interface WorkCardProps {
  trabajo: Trabajo;
  subtitle?: string;
  onSelect: (trabajo: Trabajo) => void;
}

const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

const YouTubeIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.6V8.4L15.8 12l-6.2 3.6z" />
  </svg>
);

export const WorkCard: React.FC<WorkCardProps> = ({ trabajo, onSelect }) => {
  const [imgError, setImgError] = useState(false);
  const [useYtFallback, setUseYtFallback] = useState(false);

  const videoOrigin = trabajo.tipo === 'video' ? resolveVideoOrigen(trabajo) : null;
  const isTikTok = videoOrigin === 'tiktok';
  const isYouTube = videoOrigin === 'youtube';
  const youtubeId = isYouTube ? extractYouTubeId(trabajo.archivoUrl) : null;

  const rawPortada = (trabajo.portadaUrl || '').trim();
  const hasCustomPortada =
    Boolean(rawPortada) && (!isYouTube || !isAutoYouTubeThumbnailUrl(rawPortada));

  const ytMaxThumb = youtubeId ? getYouTubeThumbnailUrl(youtubeId) : '';
  const ytFallbackThumb = youtubeId ? getYouTubeFallbackThumbnailUrl(youtubeId) : '';
  const ytAutoSrc = useYtFallback ? ytFallbackThumb : ytMaxThumb;

  useEffect(() => {
    setImgError(false);
    setUseYtFallback(false);
  }, [trabajo.id, trabajo.portadaUrl, trabajo.archivoUrl]);

  const coverSrc = isTikTok
    ? rawPortada
    : isYouTube
      ? hasCustomPortada
        ? rawPortada
        : ytAutoSrc || rawPortada
      : rawPortada || trabajo.imagenesUrls[0] || trabajo.archivoUrl;

  const isTikTokWithoutCover = isTikTok && !coverSrc;
  const galleryCount = trabajo.imagenesUrls?.length || 1;

  const ytDims = isYouTube ? getYouTubeCardDimensions(trabajo.archivoUrl) : null;
  const effectiveWidth = ytDims
    ? ytDims.width
    : typeof trabajo.portadaWidth === 'number' && trabajo.portadaWidth > 0
      ? trabajo.portadaWidth
      : undefined;
  const effectiveHeight = ytDims
    ? ytDims.height
    : typeof trabajo.portadaHeight === 'number' && trabajo.portadaHeight > 0
      ? trabajo.portadaHeight
      : undefined;
  const hasDimensions = Boolean(effectiveWidth && effectiveHeight);

  if (isTikTokWithoutCover) {
    return (
      <button
        type="button"
        onClick={() => onSelect(trabajo)}
        aria-label={`Ver trabajo: ${trabajo.titulo}`}
        data-testid={`work-card-${trabajo.id}`}
        className="group relative block w-full text-left break-inside-avoid mb-3 sm:mb-4 rounded-lg border border-neutral-800 bg-[#0A0A0A] hover:border-neutral-500 focus-visible:outline-none focus-visible:border-white transition-colors duration-300 overflow-hidden cursor-pointer"
      >
        <div
          data-testid="tiktok-placeholder-9-16"
          className="relative w-full aspect-[9/16] bg-[#0A0A0A] flex flex-col justify-between p-4"
        >
          <div className="h-4" aria-hidden="true" />

          <div className="flex flex-col items-center justify-center gap-3">
            <TikTokIcon className="w-8 h-8 sm:w-9 sm:h-9 text-white" />
            <span
              data-testid="badge-play"
              className="w-11 h-11 rounded-full bg-black/80 border border-neutral-500 group-hover:bg-white group-hover:text-black group-hover:border-white text-white flex items-center justify-center transition-colors duration-200"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </span>
          </div>

          <h3 className="text-xs sm:text-sm font-medium text-white tracking-tight leading-snug line-clamp-2 text-center">
            {trabajo.titulo}
          </h3>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(trabajo)}
      aria-label={`Ver trabajo: ${trabajo.titulo}`}
      data-testid={`work-card-${trabajo.id}`}
      className="group relative block w-full text-left break-inside-avoid mb-3 sm:mb-4 rounded-lg border border-neutral-800 bg-[#0A0A0A] hover:border-neutral-500 focus-visible:outline-none focus-visible:border-white transition-colors duration-300 overflow-hidden cursor-pointer"
    >
      {/* Contenedor multimedia: YouTube usa 16:9 (o 9:16 para Shorts) lleno con object-cover; el resto respeta su proporción natural */}
      <div
        className="relative w-full bg-neutral-950 overflow-hidden"
        style={
          hasDimensions
            ? { aspectRatio: `${effectiveWidth} / ${effectiveHeight}` }
            : undefined
        }
      >
        {!imgError && coverSrc ? (
          <img
            src={coverSrc}
            alt={trabajo.titulo}
            width={effectiveWidth}
            height={effectiveHeight}
            loading="lazy"
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              if (
                isYouTube &&
                !hasCustomPortada &&
                !useYtFallback &&
                e.currentTarget.naturalWidth <= 120 &&
                e.currentTarget.naturalHeight <= 90
              ) {
                setUseYtFallback(true);
              }
            }}
            onError={() => {
              if (isYouTube && !hasCustomPortada && !useYtFallback && ytFallbackThumb) {
                setUseYtFallback(true);
                return;
              }
              setImgError(true);
            }}
            className={`${
              isYouTube ? 'w-full h-full object-cover' : 'w-full h-auto'
            } block transition-transform duration-500 ease-out group-hover:scale-[1.02]`}
          />
        ) : (
          <div className="w-full h-full aspect-[4/3] flex flex-col items-center justify-center p-5 text-center bg-neutral-950 text-neutral-400">
            <span className="text-[11px] uppercase tracking-widest mb-1">
              {isTikTok ? 'TikTok' : isYouTube ? 'YouTube' : trabajo.tipo === 'video' ? 'Video' : 'Imagen'}
            </span>
            <span className="text-xs sm:text-sm font-medium text-neutral-200 line-clamp-2">
              {trabajo.titulo}
            </span>
          </div>
        )}

        {/* Indicadores discretos en la esquina superior derecha */}
        {trabajo.tipo === 'video' && (
          <div
            className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5 pointer-events-none"
            aria-hidden="true"
          >
            {isTikTok && (
              <span
                data-testid="badge-tiktok"
                className="w-6 h-6 rounded-md bg-black/80 border border-white/25 text-white flex items-center justify-center"
              >
                <TikTokIcon className="w-3.5 h-3.5" />
              </span>
            )}
            {isYouTube && (
              <span
                data-testid="badge-youtube"
                className="w-6 h-6 rounded-md bg-black/80 border border-white/25 text-white flex items-center justify-center"
              >
                <YouTubeIcon className="w-3.5 h-3.5" />
              </span>
            )}
            <span
              data-testid="badge-play"
              className="w-6 h-6 rounded-md bg-black/80 border border-white/25 text-white flex items-center justify-center"
            >
              <Play className="w-3 h-3 fill-current ml-0.5" />
            </span>
          </div>
        )}

        {trabajo.tipo === 'imagen' && galleryCount > 1 && (
          <div
            data-testid="badge-gallery-counter"
            aria-hidden="true"
            className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-md bg-black/80 border border-white/25 text-[11px] font-medium text-white tabular-nums pointer-events-none"
          >
            1/{galleryCount}
          </div>
        )}

        {/* Oscurecimiento sutil y título visible al pasar el mouse o tocar en celular */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15 opacity-0 group-hover:opacity-100 group-active:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 flex items-end p-3 sm:p-3.5 pointer-events-none">
          <h3 className="text-xs sm:text-sm font-medium text-white tracking-tight leading-snug line-clamp-2">
            {trabajo.titulo}
          </h3>
        </div>
      </div>
    </button>
  );
};
