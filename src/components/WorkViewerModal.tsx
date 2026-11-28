import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ArrowUpRight,
} from 'lucide-react';
import { Trabajo } from '../types/portfolio';
import {
  extractYouTubeId,
  formatVideoTime,
  isYouTubeShortsUrl,
} from '../utils/portfolioLogic';
import { resolvePlayableVideoUrl } from '../utils/demoVideoGenerator';

interface WorkViewerModalProps {
  trabajo: Trabajo | null;
  onClose: () => void;
}

export const WorkViewerModal: React.FC<WorkViewerModalProps> = ({ trabajo, onClose }) => {
  // Estado para galería de imágenes y zoom
  const [currentImageIdx, setCurrentImageIdx] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Estado para reproductor de video nativo minimalista (preload="none")
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const [videoStarted, setVideoStarted] = useState(false);
  const [resolvedVideoSrc, setResolvedVideoSrc] = useState<string>('');
  const [isLoadingVideo, setIsLoadingVideo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setCurrentImageIdx(0);
    setIsZoomed(false);
    setImgError(false);
    setVideoStarted(false);
    setResolvedVideoSrc('');
    setIsLoadingVideo(false);
    setIsPlaying(false);
    setIsMuted(false);
    setCurrentTime(0);
    setDuration(0);
  }, [trabajo]);

  const youtubeId =
    trabajo && trabajo.tipo === 'video' ? extractYouTubeId(trabajo.archivoUrl) : null;
  const isShorts =
    trabajo && trabajo.tipo === 'video' ? isYouTubeShortsUrl(trabajo.archivoUrl) : false;

  useEffect(() => {
    if (!trabajo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (trabajo.tipo === 'imagen') {
        const imgs = trabajo.imagenesUrls?.length ? trabajo.imagenesUrls : [trabajo.archivoUrl];
        if (e.key === 'ArrowRight' && imgs.length > 1) {
          setIsZoomed(false);
          setCurrentImageIdx((prev) => (prev + 1) % imgs.length);
        } else if (e.key === 'ArrowLeft' && imgs.length > 1) {
          setIsZoomed(false);
          setCurrentImageIdx((prev) => (prev - 1 + imgs.length) % imgs.length);
        }
      } else if (trabajo.tipo === 'video' && !youtubeId && e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [trabajo, videoStarted, isPlaying, youtubeId]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  if (!trabajo) return null;

  const images =
    trabajo.imagenesUrls && trabajo.imagenesUrls.length > 0
      ? trabajo.imagenesUrls
      : [trabajo.archivoUrl || trabajo.portadaUrl];

  const activeImage = images[currentImageIdx] || images[0];

  // El archivo de video MP4 se descarga únicamente cuando alguien toca play
  const handleStartAndPlayVideo = async () => {
    if (isLoadingVideo) return;
    setIsLoadingVideo(true);
    try {
      const playableUrl = await resolvePlayableVideoUrl(trabajo.archivoUrl);
      setResolvedVideoSrc(playableUrl);
      setVideoStarted(true);
      setIsLoadingVideo(false);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.load();
          videoRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
      });
    } catch {
      setIsLoadingVideo(false);
    }
  };

  const handleTogglePlay = () => {
    if (!videoStarted) {
      handleStartAndPlayVideo();
      return;
    }
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vid = videoRef.current;
    const newTime = Number(e.target.value);
    setCurrentTime(newTime);
    if (vid && Number.isFinite(newTime)) {
      vid.currentTime = newTime;
    }
  };

  const handleToggleFullscreen = async () => {
    const container = playerContainerRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignorar si el navegador restringe fullscreen en iframe
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Visor: ${trabajo.titulo}`}
      className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto"
      onContextMenu={(e) => {
        if (trabajo.tipo === 'video' && !youtubeId) {
          e.preventDefault();
        }
      }}
    >
      {/* Barra superior del visor */}
      <div className="flex items-center justify-between gap-4 border-b border-neutral-800 pb-4 shrink-0">
        <div className="flex items-center gap-3 text-xs text-neutral-400">
          <span>{youtubeId ? 'Video de YouTube' : trabajo.tipo === 'video' ? 'Video' : 'Imagen'}</span>
          {trabajo.tipo === 'imagen' && images.length > 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {currentImageIdx + 1} / {images.length}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {youtubeId && (
            <a
              href={`https://www.youtube.com/watch?v=${youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 border border-neutral-700 text-xs text-neutral-200 hover:border-white hover:text-white transition-colors inline-flex items-center gap-1.5"
            >
              <span>Ver en YouTube</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
          {trabajo.tipo === 'imagen' && (
            <button
              type="button"
              onClick={() => setIsZoomed((z) => !z)}
              aria-label={isZoomed ? 'Alejar imagen' : 'Acercar imagen'}
              className="px-3 py-1.5 border border-neutral-700 text-xs text-neutral-200 hover:border-white hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
              <span>{isZoomed ? 'Alejar' : 'Zoom'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar visor"
            className="p-2 border border-neutral-700 text-neutral-200 hover:border-white hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Área central del medio (Imágenes, Video de YouTube incrustado o Video MP4 nativo) */}
      <div className="relative flex-1 flex items-center justify-center my-4 min-h-[320px] select-none">
        {trabajo.tipo === 'imagen' ? (
          <div className="relative w-full h-full flex items-center justify-center">
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setIsZoomed(false);
                  setCurrentImageIdx((prev) => (prev - 1 + images.length) % images.length);
                }}
                aria-label="Imagen anterior"
                className="absolute left-1 sm:left-4 z-10 p-3 bg-black/80 border border-neutral-700 text-white hover:border-white hover:bg-white hover:text-black transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <div
              onClick={() => setIsZoomed((z) => !z)}
              className={`max-w-5xl max-h-[75vh] overflow-auto flex items-center justify-center transition-transform duration-300 ${
                isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            >
              {!imgError && activeImage ? (
                <img
                  src={activeImage}
                  alt={`${trabajo.titulo} (${currentImageIdx + 1})`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className={`transition-transform duration-300 object-contain ${
                    isZoomed ? 'scale-150 max-h-none' : 'max-h-[72vh] w-auto'
                  }`}
                />
              ) : (
                <div className="p-12 border border-neutral-800 text-neutral-400 text-sm">
                  Imagen no disponible
                </div>
              )}
            </div>

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setIsZoomed(false);
                  setCurrentImageIdx((prev) => (prev + 1) % images.length);
                }}
                aria-label="Siguiente imagen"
                className="absolute right-1 sm:right-4 z-10 p-3 bg-black/80 border border-neutral-700 text-white hover:border-white hover:bg-white hover:text-black transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        ) : youtubeId ? (
          /* Reproductor de YouTube incrustado bajo demanda (solo se carga al abrir este visor) */
          <div
            className={`w-full ${
              isShorts ? 'max-w-sm aspect-[9/16]' : 'max-w-4xl aspect-video'
            } bg-black border border-neutral-800 overflow-hidden`}
          >
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
              title={trabajo.titulo}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        ) : (
          /* Reproductor de video propio con <video> nativo para archivos MP4 directos */
          <div
            ref={playerContainerRef}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full max-w-4xl flex flex-col items-center justify-center bg-[#050505] border border-neutral-800"
          >
            <div className="relative w-full flex items-center justify-center bg-black min-h-[280px] sm:min-h-[420px] max-h-[74vh] overflow-hidden">
              <video
                ref={videoRef}
                src={videoStarted ? resolvedVideoSrc : undefined}
                poster={trabajo.portadaUrl}
                preload="none"
                playsInline
                controls={false}
                disablePictureInPicture
                controlsList="nodownload noplaybackrate"
                onContextMenu={(e) => e.preventDefault()}
                onClick={handleTogglePlay}
                onTimeUpdate={() => {
                  if (videoRef.current) {
                    setCurrentTime(videoRef.current.currentTime);
                  }
                }}
                onLoadedMetadata={() => {
                  if (videoRef.current && Number.isFinite(videoRef.current.duration)) {
                    setDuration(videoRef.current.duration);
                  }
                }}
                onDurationChange={() => {
                  if (videoRef.current && Number.isFinite(videoRef.current.duration)) {
                    setDuration(videoRef.current.duration);
                  }
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                className="max-h-[70vh] w-auto max-w-full object-contain cursor-pointer"
              />

              {(!videoStarted || !isPlaying) && (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? 'Pausar video' : 'Reproducir video'}
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 hover:bg-black/30 transition-colors cursor-pointer"
                >
                  <div className="w-16 h-16 rounded-full bg-black/85 border border-white text-white flex items-center justify-center hover:bg-white hover:text-black transition-colors">
                    <Play className="w-7 h-7 fill-current ml-0.5" />
                  </div>
                  {!videoStarted && (
                    <span className="mt-3 text-xs tracking-wider uppercase text-neutral-200 bg-black/80 px-3 py-1 border border-neutral-800">
                      {isLoadingVideo ? 'Cargando video...' : 'Toca para reproducir'}
                    </span>
                  )}
                </button>
              )}
            </div>

            <div
              onContextMenu={(e) => e.preventDefault()}
              className="w-full px-4 py-3 bg-[#0A0A0A] border-t border-neutral-800 flex items-center gap-3 sm:gap-4"
            >
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                className="p-1.5 text-white hover:text-neutral-300 transition-colors cursor-pointer shrink-0"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>

              <input
                type="range"
                aria-label="Barra de progreso del video"
                min={0}
                max={duration > 0 ? duration : 3}
                step={0.05}
                value={currentTime}
                onChange={handleScrub}
                className="flex-1 h-1 bg-neutral-700 accent-white appearance-none cursor-pointer"
              />

              <span className="text-xs text-neutral-300 font-mono tabular-nums shrink-0">
                {formatVideoTime(currentTime)} / {formatVideoTime(duration > 0 ? duration : 3)}
              </span>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
                className="p-1.5 text-white hover:text-neutral-300 transition-colors cursor-pointer shrink-0"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                className="p-1.5 text-white hover:text-neutral-300 transition-colors cursor-pointer shrink-0"
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Pie del visor: Título y descripción corta opcional */}
      <div className="border-t border-neutral-800 pt-4 max-w-3xl mx-auto w-full text-center space-y-1.5 shrink-0">
        <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
          {trabajo.titulo}
        </h2>
        {trabajo.descripcion && (
          <p className="text-sm text-neutral-400 leading-relaxed">{trabajo.descripcion}</p>
        )}
      </div>
    </div>
  );
};
