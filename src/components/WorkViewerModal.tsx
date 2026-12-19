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
  extractTikTokVideoId,
  extractYouTubeId,
  formatVideoTime,
  isYouTubeShortsUrl,
  resolveVideoOrigen,
} from '../utils/portfolioLogic';
import { resolvePlayableVideoUrl } from '../utils/demoVideoGenerator';

interface WorkViewerModalProps {
  trabajo: Trabajo | null;
  onClose: () => void;
}

const TikTokLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

const YouTubeLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.6V8.4L15.8 12l-6.2 3.6z" />
  </svg>
);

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

  // Estado para incrustado oficial de TikTok (script cargado bajo demanda únicamente al abrir)
  const tiktokContainerRef = useRef<HTMLDivElement | null>(null);
  const [tiktokStatus, setTiktokStatus] = useState<'idle' | 'loading' | 'loaded' | 'failed'>('idle');
  const [youtubeStatus, setYoutubeStatus] = useState<'idle' | 'loading' | 'loaded' | 'failed'>('idle');

  const videoOrigin = trabajo && trabajo.tipo === 'video' ? resolveVideoOrigen(trabajo) : null;
  const isTikTok = videoOrigin === 'tiktok';
  const isYouTube = videoOrigin === 'youtube';
  const tiktokVideoId =
    trabajo && isTikTok ? extractTikTokVideoId(trabajo.archivoUrl) : null;
  const youtubeId =
    trabajo && isYouTube ? extractYouTubeId(trabajo.archivoUrl) : null;
  const isShorts =
    trabajo && isYouTube ? isYouTubeShortsUrl(trabajo.archivoUrl) : false;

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
    setTiktokStatus('idle');
    setYoutubeStatus('idle');
  }, [trabajo]);

  useEffect(() => {
    if (!trabajo || !isYouTube) return;
    if (!youtubeId) {
      setYoutubeStatus('failed');
      return;
    }
    setYoutubeStatus('loading');
    const timer = window.setTimeout(() => {
      setYoutubeStatus((prev) => (prev === 'loaded' ? prev : 'failed'));
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [trabajo, isYouTube, youtubeId]);

  // Carga bajo demanda del script oficial de TikTok únicamente al abrir un video de TikTok
  useEffect(() => {
    if (!trabajo || !isTikTok) {
      return;
    }

    if (!tiktokVideoId) {
      setTiktokStatus('failed');
      return;
    }

    let cancelled = false;
    setTiktokStatus('loading');

    const checkIframeReady = () => {
      if (cancelled) return false;
      const container = tiktokContainerRef.current;
      if (container && container.querySelector('iframe')) {
        setTiktokStatus('loaded');
        return true;
      }
      return false;
    };

    const observer = new MutationObserver(() => {
      if (checkIframeReady()) {
        observer.disconnect();
      }
    });

    if (tiktokContainerRef.current) {
      observer.observe(tiktokContainerRef.current, {
        childList: true,
        subtree: true,
      });
    }

    const existingTikTokEmbed = (
      window as unknown as {
        tiktokEmbed?: { lib?: { render?: (nodes: Element[]) => void } };
      }
    ).tiktokEmbed;

    let script: HTMLScriptElement | null = null;
    const blockquoteEl = tiktokContainerRef.current?.querySelector('blockquote.tiktok-embed');

    if (existingTikTokEmbed?.lib?.render && blockquoteEl) {
      try {
        existingTikTokEmbed.lib.render([blockquoteEl]);
      } catch {
        if (!cancelled) setTiktokStatus('failed');
      }
    } else {
      const previousScripts = document.querySelectorAll('script[data-tiktok-embed="true"]');
      previousScripts.forEach((node) => node.remove());

      script = document.createElement('script');
      script.src = 'https://www.tiktok.com/embed.js';
      script.async = true;
      script.setAttribute('data-tiktok-embed', 'true');
      script.onerror = () => {
        if (!cancelled) {
          setTiktokStatus('failed');
        }
      };
      document.body.appendChild(script);
    }

    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled && !checkIframeReady()) {
        setTiktokStatus('failed');
      }
    }, 4500);

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
      if (script) {
        script.remove();
      }
    };
  }, [trabajo, isTikTok, tiktokVideoId]);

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
      } else if (trabajo.tipo === 'video' && videoOrigin === 'mp4' && e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [trabajo, videoStarted, isPlaying, videoOrigin]);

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
        if (trabajo.tipo === 'video' && videoOrigin === 'mp4') {
          e.preventDefault();
        }
      }}
    >
      {/* Barra superior del visor */}
      <div className="flex items-center justify-between gap-4 border-b border-neutral-800 pb-4 shrink-0">
        <div className="flex items-center gap-3 text-xs text-neutral-400">
          <span>
            {isTikTok
              ? 'Video de TikTok'
              : youtubeId
                ? 'Video de YouTube'
                : trabajo.tipo === 'video'
                  ? 'Video'
                  : 'Imagen'}
          </span>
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
          {isTikTok && (
            <a
              href={trabajo.archivoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 border border-neutral-700 text-xs text-neutral-200 hover:border-white hover:text-white transition-colors inline-flex items-center gap-1.5"
            >
              <span>Ver en TikTok</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
          {isYouTube && (
            <a
              href={trabajo.archivoUrl}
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

      {/* Área central del medio: sin recortes, horizontales al ancho y verticales al alto */}
      <div className="relative flex-1 flex items-center justify-center my-4 min-h-0 select-none">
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
              className={`w-full max-w-6xl max-h-[76vh] flex items-center justify-center ${
                isZoomed ? 'overflow-auto cursor-zoom-out' : 'overflow-hidden cursor-zoom-in'
              }`}
            >
              {!imgError && activeImage ? (
                <img
                  src={activeImage}
                  alt={`${trabajo.titulo} (${currentImageIdx + 1})`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className={`transition-transform duration-300 block object-contain ${
                    isZoomed
                      ? 'scale-150 max-h-none max-w-none'
                      : 'max-w-full max-h-[76vh] w-auto h-auto'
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
        ) : isTikTok ? (
          /* Incrustado oficial de TikTok centrado en formato vertical, con respaldo si falla */
          <div className="w-full flex flex-col items-center justify-center max-h-[78vh]">
            {tiktokStatus === 'failed' ? (
              <div
                data-testid="tiktok-fallback"
                className="w-full max-w-sm rounded-lg border border-neutral-800 bg-[#0A0A0A] p-6 sm:p-8 flex flex-col items-center text-center gap-5"
              >
                {trabajo.portadaUrl && (
                  <img
                    src={trabajo.portadaUrl}
                    alt={trabajo.titulo}
                    referrerPolicy="no-referrer"
                    className="max-h-56 w-auto max-w-full object-contain rounded-md border border-neutral-800"
                  />
                )}
                <div className="flex flex-col items-center gap-2">
                  <TikTokLogo className="w-6 h-6 text-white" />
                  <p className="text-sm text-neutral-300">
                    No se pudo cargar el video incrustado de TikTok.
                  </p>
                </div>
                <a
                  href={trabajo.archivoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-black text-sm font-medium rounded-md hover:bg-neutral-200 transition-colors"
                >
                  <span>Ver en TikTok</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            ) : (
              <div className="w-full max-w-[360px] max-h-[78vh] overflow-y-auto flex flex-col items-center justify-center">
                {tiktokStatus === 'loading' && (
                  <div className="flex flex-col items-center gap-3 py-6 text-neutral-400">
                    <TikTokLogo className="w-6 h-6 text-white animate-pulse" />
                    <p className="text-xs">Cargando video de TikTok...</p>
                  </div>
                )}
                <div
                  ref={tiktokContainerRef}
                  data-testid="tiktok-embed-container"
                  className="w-full flex items-center justify-center"
                >
                  <blockquote
                    key={tiktokVideoId || trabajo.id}
                    className="tiktok-embed"
                    cite={trabajo.archivoUrl}
                    data-video-id={tiktokVideoId || undefined}
                    style={{ maxWidth: '325px', minWidth: '280px', margin: '0 auto' }}
                  >
                    <section>
                      <a
                        target="_blank"
                        rel="noopener noreferrer"
                        href={trabajo.archivoUrl}
                        className="sr-only"
                      >
                        {trabajo.titulo}
                      </a>
                    </section>
                  </blockquote>
                </div>
              </div>
            )}
          </div>
        ) : isYouTube ? (
          /* Reproductor de YouTube incrustado bajo demanda con respaldo si falla */
          <div className="w-full flex flex-col items-center justify-center max-h-[78vh]">
            {!youtubeId || youtubeStatus === 'failed' ? (
              <div
                data-testid="youtube-fallback"
                className="w-full max-w-sm rounded-lg border border-neutral-800 bg-[#0A0A0A] p-6 sm:p-8 flex flex-col items-center text-center gap-5"
              >
                {trabajo.portadaUrl && (
                  <img
                    src={trabajo.portadaUrl}
                    alt={trabajo.titulo}
                    referrerPolicy="no-referrer"
                    className="max-h-56 w-auto max-w-full object-contain rounded-md border border-neutral-800"
                  />
                )}
                <div className="flex flex-col items-center gap-2">
                  <YouTubeLogo className="w-7 h-7 text-white" />
                  <p className="text-sm text-neutral-300">
                    No se pudo cargar el video incrustado de YouTube.
                  </p>
                </div>
                <a
                  href={trabajo.archivoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-black text-sm font-medium rounded-md hover:bg-neutral-200 transition-colors"
                >
                  <span>Ver en YouTube</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            ) : (
              <div
                data-testid="youtube-embed-container"
                className={`${
                  isShorts
                    ? 'h-[74vh] max-h-[74vh] w-auto aspect-[9/16] max-w-full'
                    : 'w-full max-w-5xl aspect-video max-h-[74vh]'
                } bg-black border border-neutral-800 rounded-lg overflow-hidden`}
              >
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                  title={trabajo.titulo}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  onLoad={() => setYoutubeStatus('loaded')}
                  onError={() => setYoutubeStatus('failed')}
                  className="w-full h-full border-0"
                />
              </div>
            )}
          </div>
        ) : (
          /* Reproductor de video propio para archivos MP4 directos, ajustado sin recortes */
          <div
            ref={playerContainerRef}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full max-w-5xl flex flex-col items-center justify-center gap-3"
          >
            <div className="relative inline-flex items-center justify-center max-w-full max-h-[68vh] bg-black border border-neutral-800 rounded-lg overflow-hidden">
              {!videoStarted && trabajo.portadaUrl && (
                <img
                  src={trabajo.portadaUrl}
                  alt={trabajo.titulo}
                  referrerPolicy="no-referrer"
                  onClick={handleTogglePlay}
                  className="max-w-full max-h-[68vh] w-auto h-auto object-contain block cursor-pointer"
                />
              )}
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
                className={
                  videoStarted || !trabajo.portadaUrl
                    ? 'max-w-full max-h-[68vh] w-auto h-auto object-contain block cursor-pointer'
                    : 'hidden'
                }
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
              className="w-full max-w-3xl px-4 py-3 bg-[#0A0A0A] border border-neutral-800 rounded-lg flex items-center gap-3 sm:gap-4"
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
