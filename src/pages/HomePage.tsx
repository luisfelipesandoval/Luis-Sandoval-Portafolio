import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  MessageSquareQuote,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { SITE_CONFIG } from '../data/seedData';
import { Cliente, Trabajo } from '../types/portfolio';
import {
  filterStandaloneTrabajos,
  getClienteComments,
  getNextCommentIndex,
} from '../utils/portfolioLogic';
import { WorkCard } from '../components/WorkCard';
import { WorkViewerModal } from '../components/WorkViewerModal';

export const HomePage: React.FC = () => {
  const { clientes, categorias, trabajos, loading } = usePortfolio();
  const [selectedFilterId, setSelectedFilterId] = useState<string>('todo');
  const [activeWork, setActiveWork] = useState<Trabajo | null>(null);
  const [avatarErrors, setAvatarErrors] = useState<Record<string, boolean>>({});
  const [selectedCardKey, setSelectedCardKey] = useState<string | null>(null);
  const [selectedClienteId, setSelectedClienteId] = useState<string | null>(null);
  const [activeCommentByCliente, setActiveCommentByCliente] = useState<Record<string, number>>({});
  const [isDraggingMouse, setIsDraggingMouse] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  // Referencias para desplazamiento táctil (celular), arrastre con mouse (PC) e inercia sin bloqueos
  const accumulatedScrollRef = useRef<number>(0);
  const isTouchingRef = useRef<boolean>(false);
  const touchStartXRef = useRef<number>(0);
  const isNativeMomentumRef = useRef<boolean>(false);
  const momentumTimeoutRef = useRef<number | null>(null);
  const isProgrammaticScrollRef = useRef<boolean>(false);

  const isMouseDownRef = useRef<boolean>(false);
  const hasDraggedRef = useRef<boolean>(false);
  const mouseStartXRef = useRef<number>(0);
  const mouseStartScrollRef = useRef<number>(0);
  const lastMouseXRef = useRef<number>(0);
  const lastMouseTimeRef = useRef<number>(0);
  const dragVelocityRef = useRef<number>(0);

  const visibleClientes = clientes
    .filter((c) => c.visible)
    .sort((a, b) => a.orden - b.orden || a.createdAt - b.createdAt);

  const visibleCategorias = categorias
    .filter((cat) => cat.visible)
    .sort((a, b) => a.orden - b.orden || a.createdAt - b.createdAt);

  const displayedTrabajos = filterStandaloneTrabajos(trabajos, selectedFilterId, true);

  const categoriaNameMap = new Map(visibleCategorias.map((c) => [c.id, c.nombre]));
  const clienteMap = new Map<string, Cliente>(visibleClientes.map((c) => [c.id, c]));

  // Triplicamos la lista cuando hay más de 1 cliente para lograr un desplazamiento continuo e infinito en ambas direcciones
  const carouselClientes =
    visibleClientes.length > 1
      ? [...visibleClientes, ...visibleClientes, ...visibleClientes]
      : visibleClientes;

  const selectedCardKeyRef = useRef<string | null>(null);
  selectedCardKeyRef.current = selectedCardKey;

  // Cerrar comentarios seleccionados al hacer clic fuera de las tarjetas de cliente
  useEffect(() => {
    if (!selectedCardKey) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest('[data-cliente-card]')) {
        setSelectedCardKey(null);
        setSelectedClienteId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [selectedCardKey]);

  // Movimiento continuo + soporte de inercia al deslizar con el dedo o arrastrar con el mouse
  useEffect(() => {
    const container = carouselRef.current;
    if (!container || visibleClientes.length <= 1) return;

    let animationFrameId: number;

    // Posicionar inicialmente en el bloque central para permitir deslizar tanto a izquierda como a derecha
    const initSingleWidth = container.scrollWidth / 3;
    if (initSingleWidth > 0 && container.scrollLeft < 10) {
      container.scrollLeft = initSingleWidth;
      accumulatedScrollRef.current = initSingleWidth;
    } else {
      accumulatedScrollRef.current = container.scrollLeft;
    }

    const wrapScrollPosition = (pos: number, singleWidth: number): number => {
      if (singleWidth <= 0) return pos;
      if (pos >= singleWidth * 2) {
        return pos - singleWidth;
      }
      if (pos <= 4) {
        return pos + singleWidth;
      }
      return pos;
    };

    const step = () => {
      if (container) {
        const singleSetWidth = container.scrollWidth / 3;

        if (isTouchingRef.current || isNativeMomentumRef.current) {
          // El usuario está deslizando con el dedo o con la rueda/trackpad: respetamos el scroll nativo rápido
          const currentPos = container.scrollLeft;
          const wrapped = wrapScrollPosition(currentPos, singleSetWidth);
          if (wrapped !== currentPos) {
            isProgrammaticScrollRef.current = true;
            container.scrollLeft = wrapped;
          }
          accumulatedScrollRef.current = container.scrollLeft;
        } else if (isMouseDownRef.current) {
          // El usuario está arrastrando con el mouse en PC
          accumulatedScrollRef.current = container.scrollLeft;
        } else if (Math.abs(dragVelocityRef.current) > 0.25) {
          // Inercia suave después de soltar el arrastre con el mouse
          const nextPos = wrapScrollPosition(
            accumulatedScrollRef.current + dragVelocityRef.current,
            singleSetWidth
          );
          dragVelocityRef.current *= 0.94;
          accumulatedScrollRef.current = nextPos;
          isProgrammaticScrollRef.current = true;
          container.scrollLeft = nextPos;
        } else if (!selectedCardKeyRef.current) {
          // Movimiento automático continuo cuando no hay ningún cliente seleccionado ni gesto activo
          const nextPos = wrapScrollPosition(
            accumulatedScrollRef.current + 0.65,
            singleSetWidth
          );
          accumulatedScrollRef.current = nextPos;
          isProgrammaticScrollRef.current = true;
          container.scrollLeft = nextPos;
        } else {
          accumulatedScrollRef.current = container.scrollLeft;
        }
      }
      animationFrameId = window.requestAnimationFrame(step);
    };

    animationFrameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [visibleClientes.length]);

  const handleCarouselNativeScroll = () => {
    if (isProgrammaticScrollRef.current) {
      isProgrammaticScrollRef.current = false;
      return;
    }
    const container = carouselRef.current;
    if (!container) return;
    accumulatedScrollRef.current = container.scrollLeft;
    isNativeMomentumRef.current = true;
    if (momentumTimeoutRef.current) {
      window.clearTimeout(momentumTimeoutRef.current);
    }
    momentumTimeoutRef.current = window.setTimeout(() => {
      isNativeMomentumRef.current = false;
    }, 450);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    isTouchingRef.current = true;
    dragVelocityRef.current = 0;
    touchStartXRef.current = e.touches[0]?.clientX ?? 0;
    if (momentumTimeoutRef.current) {
      window.clearTimeout(momentumTimeoutRef.current);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const currentX = e.touches[0]?.clientX ?? 0;
    if (Math.abs(currentX - touchStartXRef.current) > 10 && selectedCardKey) {
      setSelectedCardKey(null);
      setSelectedClienteId(null);
    }
  };

  const handleTouchEnd = () => {
    isTouchingRef.current = false;
    isNativeMomentumRef.current = true;
    if (momentumTimeoutRef.current) {
      window.clearTimeout(momentumTimeoutRef.current);
    }
    momentumTimeoutRef.current = window.setTimeout(() => {
      isNativeMomentumRef.current = false;
    }, 550);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const container = carouselRef.current;
    if (!container) return;
    isMouseDownRef.current = true;
    hasDraggedRef.current = false;
    dragVelocityRef.current = 0;
    mouseStartXRef.current = e.clientX;
    mouseStartScrollRef.current = container.scrollLeft;
    lastMouseXRef.current = e.clientX;
    lastMouseTimeRef.current = performance.now();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMouseDownRef.current) return;
    const container = carouselRef.current;
    if (!container) return;

    const deltaX = e.clientX - mouseStartXRef.current;
    if (Math.abs(deltaX) > 6) {
      if (!hasDraggedRef.current) {
        hasDraggedRef.current = true;
        setIsDraggingMouse(true);
        if (selectedCardKey) {
          setSelectedCardKey(null);
          setSelectedClienteId(null);
        }
      }
      e.preventDefault();
      const now = performance.now();
      const dt = Math.max(now - lastMouseTimeRef.current, 8);
      const instantVelocity = ((lastMouseXRef.current - e.clientX) / dt) * 15;
      dragVelocityRef.current = instantVelocity;
      lastMouseXRef.current = e.clientX;
      lastMouseTimeRef.current = now;

      const singleSetWidth = container.scrollWidth / 3;
      let targetScroll = mouseStartScrollRef.current - deltaX;
      if (singleSetWidth > 0) {
        if (targetScroll >= singleSetWidth * 2) {
          targetScroll -= singleSetWidth;
          mouseStartScrollRef.current -= singleSetWidth;
        } else if (targetScroll <= 4) {
          targetScroll += singleSetWidth;
          mouseStartScrollRef.current += singleSetWidth;
        }
      }
      isProgrammaticScrollRef.current = true;
      container.scrollLeft = targetScroll;
      accumulatedScrollRef.current = targetScroll;
    }
  };

  const handleMouseUpOrLeave = () => {
    if (isMouseDownRef.current) {
      isMouseDownRef.current = false;
      setIsDraggingMouse(false);
    }
  };

  // Rotación automática al siguiente comentario cada 4 segundos mientras un cliente está seleccionado
  useEffect(() => {
    if (!selectedClienteId) return;
    const targetCliente = visibleClientes.find((c) => c.id === selectedClienteId);
    if (!targetCliente) return;
    const comments = getClienteComments(targetCliente);
    if (comments.length <= 1) return;

    const timer = window.setInterval(() => {
      setActiveCommentByCliente((prev) => {
        const currentIdx = prev[selectedClienteId] ?? 0;
        return {
          ...prev,
          [selectedClienteId]: getNextCommentIndex(currentIdx, comments.length, 1),
        };
      });
    }, 4000);

    return () => window.clearInterval(timer);
  }, [selectedClienteId, visibleClientes]);

  const handleAdvanceComment = (clienteId: string, totalComments: number, targetIdx?: number) => {
    setActiveCommentByCliente((prev) => {
      const currentIdx = prev[clienteId] ?? 0;
      const nextIdx =
        typeof targetIdx === 'number' && targetIdx !== currentIdx
          ? targetIdx
          : getNextCommentIndex(currentIdx, totalComments, 1);
      return {
        ...prev,
        [clienteId]: nextIdx,
      };
    });
  };

  const handleClienteCardClick = (
    e: React.MouseEvent,
    cardKey: string,
    cliente: Cliente
  ) => {
    // Si el usuario estaba arrastrando el carrusel para desplazarse rápido, ignoramos el clic
    if (hasDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      hasDraggedRef.current = false;
      return;
    }
    if (selectedCardKey !== cardKey) {
      // Primer clic: muestra los comentarios del cliente y detiene el carrusel
      e.preventDefault();
      e.stopPropagation();
      setSelectedCardKey(cardKey);
      setSelectedClienteId(cliente.id);
    }
    // Segundo clic en el mismo cliente: permite que el Link navegue a /cliente/:slug
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    const container = carouselRef.current;
    if (!container) return;
    dragVelocityRef.current = direction === 'left' ? -14 : 14;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col">
      {/* Top Bar Contract: 3 zonas limpias */}
      <header className="sticky top-0 z-30 bg-[#050505]/90 backdrop-blur-md border-b border-neutral-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-base sm:text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {SITE_CONFIG.nombre}
          </a>

          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-8 text-sm text-neutral-400">
            <a
              href="#clientes"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('clientes');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Clientes
            </a>
            <a
              href="#mas-trabajos"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('mas-trabajos');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Más trabajos
            </a>
            <a
              href="#contacto"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('contacto');
              }}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Contacto
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('contacto')}
              className="px-4 py-2 text-xs sm:text-sm font-medium border border-neutral-700 text-white hover:border-white hover:bg-white hover:text-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Contacto
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. PORTADA */}
        <section
          id="inicio"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-b border-neutral-900"
        >
          <div className="max-w-3xl space-y-5">
            <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-neutral-400">
              Portafolio Audiovisual & Diseño
            </p>
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white leading-[1.05] text-balance">
              {SITE_CONFIG.nombre}
            </h1>
            <p className="text-lg sm:text-2xl text-neutral-300 font-normal tracking-tight max-w-2xl leading-relaxed">
              {SITE_CONFIG.rol}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => scrollToSection('clientes')}
                className="inline-flex items-center gap-3 px-6 py-3.5 bg-white text-black text-sm sm:text-base font-medium hover:bg-neutral-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Ver trabajos</span>
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 2. SECCIÓN "CLIENTES" (Carrusel en movimiento: deslizable con el dedo o mouse, 1er clic muestra comentarios, 2do clic abre proyectos) */}
        <section
          id="clientes"
          className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-b border-neutral-900"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                Clientes
              </h2>
              <p className="text-sm text-neutral-400">
                Desliza para recorrer los clientes, toca uno para ver sus comentarios y toca de nuevo para abrir sus proyectos.
              </p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-end">
              <span className="text-xs text-neutral-400 tabular-nums mr-1">
                {visibleClientes.length} {visibleClientes.length === 1 ? 'cliente' : 'clientes'}
              </span>
              <button
                type="button"
                onClick={() => scrollCarousel('left')}
                aria-label="Desplazar clientes a la izquierda"
                className="p-2.5 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('right')}
                aria-label="Desplazar clientes a la derecha"
                className="p-2.5 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {loading && visibleClientes.length === 0 ? (
            <div className="flex items-start gap-8 sm:gap-10 overflow-hidden pt-16 pb-8 px-6 sm:px-8 -mx-4 sm:-mx-6">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="shrink-0 w-44 sm:w-48 flex flex-col items-center space-y-3 animate-pulse"
                >
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-neutral-900 border border-neutral-800" />
                  <div className="h-4 w-24 bg-neutral-900" />
                  <div className="h-3 w-16 bg-neutral-900" />
                </div>
              ))}
            </div>
          ) : visibleClientes.length === 0 ? (
            <div className="border border-neutral-900 bg-[#0A0A0A] p-10 text-center text-neutral-400 text-sm">
              Aún no hay clientes visibles publicados.
            </div>
          ) : (
            <div
              ref={carouselRef}
              aria-label="Carrusel de clientes en movimiento"
              onScroll={handleCarouselNativeScroll}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onMouseLeave={handleMouseUpOrLeave}
              className={`flex items-start gap-8 sm:gap-10 overflow-x-auto no-scrollbar pt-16 pb-8 px-6 sm:px-8 -mx-4 sm:-mx-6 select-none touch-pan-x ${
                isDraggingMouse ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {carouselClientes.map((cliente, idx) => {
                const cardKey = `${cliente.id}-${idx}`;
                const hasError = avatarErrors[cliente.id];
                const isSelected = selectedCardKey === cardKey;
                const comments = getClienteComments(cliente);
                const activeIdx =
                  comments.length > 0
                    ? (activeCommentByCliente[cliente.id] ?? 0) % comments.length
                    : 0;
                const activeComment = comments[activeIdx];

                // Posiciones de los pequeños iconos de comentarios alrededor del círculo (sin texto)
                const iconPositions = [
                  '-left-1.5 top-3 delay-75',
                  '-right-1.5 top-4 delay-100',
                  '-left-1 bottom-3 delay-150',
                  '-right-1 bottom-4 delay-200',
                ];

                // Otros comentarios representados únicamente por iconos pequeños
                const otherCommentIndices = comments
                  .map((_, i) => i)
                  .filter((i) => i !== activeIdx)
                  .slice(0, 4);

                return (
                  <div
                    key={cardKey}
                    data-cliente-card={cardKey}
                    className={`group relative shrink-0 w-44 sm:w-48 flex flex-col items-center text-center space-y-3 ${
                      isSelected ? 'z-30' : 'hover:z-20'
                    }`}
                  >
                    {/* Contenedor de la foto + comentario principal compacto + iconos de comentarios */}
                    <div className="relative flex items-center justify-center pt-2">
                      {/* Comentario principal compacto con tamaño fijo y texto en movimiento (aparece al hacer 1er clic) */}
                      {activeComment && (
                        <div
                          aria-hidden={!isSelected}
                          className={`absolute -top-11 left-1/2 -translate-x-1/2 z-30 w-40 sm:w-44 pb-2 transition-all duration-200 ease-out ${
                            isSelected
                              ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                              : 'opacity-0 translate-y-2 scale-90 pointer-events-none'
                          }`}
                        >
                          <div className="border border-white/80 bg-[#080808]/95 px-2.5 py-1.5 text-left shadow-xl">
                            <div className="flex items-center justify-between gap-1 mb-0.5">
                              <span className="inline-flex items-center gap-1 text-[9px] text-neutral-400 truncate">
                                <MessageSquareQuote className="w-2.5 h-2.5 text-white shrink-0" />
                                <span className="truncate">
                                  {activeComment.autor || cliente.nombre}
                                </span>
                                {comments.length > 1 && (
                                  <span
                                    data-testid={`comment-counter-${cardKey}`}
                                    className="tabular-nums text-neutral-400"
                                  >
                                    ({activeIdx + 1}/{comments.length})
                                  </span>
                                )}
                              </span>

                              {comments.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleAdvanceComment(cliente.id, comments.length);
                                  }}
                                  aria-label="Siguiente comentario"
                                  title="Siguiente comentario"
                                  className="p-0.5 text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                                >
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>

                            {/* Recuadro predeterminado donde el texto se desplaza suavemente para leerse completo */}
                            <div className="w-full overflow-hidden whitespace-nowrap">
                              <div
                                key={`${cliente.id}-${activeIdx}`}
                                className="animate-comment-ticker text-[10px] sm:text-[11px] text-neutral-100 leading-tight"
                              >
                                <span className="pr-8">“{activeComment.texto}”</span>
                                <span className="pr-8" aria-hidden="true">
                                  “{activeComment.texto}”
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Iconos pequeños de comentarios (sin texto): al hacer clic, muestran el siguiente comentario */}
                      {otherCommentIndices.map((commentIdx, badgePosIdx) => (
                        <button
                          key={commentIdx}
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleAdvanceComment(cliente.id, comments.length, commentIdx);
                          }}
                          aria-label={`Ver comentario ${commentIdx + 1}`}
                          title={`Ver comentario ${commentIdx + 1}`}
                          className={`absolute z-30 w-6 h-6 rounded-full border border-white/75 bg-[#080808]/95 text-white hover:bg-white hover:text-black flex items-center justify-center shadow-md transition-all duration-200 cursor-pointer ${
                            iconPositions[badgePosIdx] || iconPositions[0]
                          } ${
                            isSelected
                              ? 'opacity-100 scale-100 pointer-events-auto'
                              : 'opacity-0 scale-50 pointer-events-none'
                          }`}
                        >
                          <MessageCircle className="w-3 h-3" />
                        </button>
                      ))}

                      {/* Foto circular del cliente: 1er clic muestra comentarios, 2do clic entra a sus proyectos */}
                      <Link
                        to={`/cliente/${cliente.slug}`}
                        draggable={false}
                        aria-label={`Ver cliente ${cliente.nombre}`}
                        onClick={(e) => handleClienteCardClick(e, cardKey, cliente)}
                        className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border transition-all duration-300 bg-neutral-950 shrink-0 block ${
                          isSelected
                            ? 'border-white'
                            : 'border-neutral-800 group-hover:border-white focus-visible:border-white'
                        }`}
                      >
                        {!hasError && cliente.fotoUrl ? (
                          <img
                            src={cliente.fotoUrl}
                            alt={cliente.nombre}
                            draggable={false}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setAvatarErrors((prev) => ({ ...prev, [cliente.id]: true }))
                            }
                            className={`w-full h-full object-cover transition-all duration-500 ease-out group-hover:scale-105 ${
                              isSelected
                                ? 'grayscale-0 scale-105'
                                : 'grayscale group-hover:grayscale-0 group-active:grayscale-0'
                            }`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl font-semibold text-neutral-400">
                            {cliente.nombre.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </Link>
                    </div>

                    <Link
                      to={`/cliente/${cliente.slug}`}
                      draggable={false}
                      onClick={(e) => handleClienteCardClick(e, cardKey, cliente)}
                      className="space-y-0.5 pt-0.5 block focus-visible:outline-none"
                    >
                      <h3 className="text-sm sm:text-base font-medium text-neutral-200 group-hover:text-white transition-colors">
                        {cliente.nombre}
                      </h3>
                      {isSelected ? (
                        <p className="text-[11px] text-white font-medium">
                          Ver proyectos →
                        </p>
                      ) : (
                        comments.length > 0 && (
                          <p className="text-[11px] text-neutral-400">
                            {comments.length}{' '}
                            {comments.length === 1 ? 'comentario' : 'comentarios'}
                          </p>
                        )
                      )}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. SECCIÓN "MÁS TRABAJOS" (Incluye trabajos independientes, trabajos hechos para clientes y acceso a clientes) */}
        <section
          id="mas-trabajos"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 border-b border-neutral-900"
        >
          <div className="space-y-6 mb-10 sm:mb-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                  Más trabajos
                </h2>
                <p className="text-sm text-neutral-400">
                  Explora proyectos por categoría, producciones en YouTube, videos y trabajos realizados para clientes.
                </p>
              </div>
              <span className="text-xs text-neutral-400 tabular-nums">
                {displayedTrabajos.length}{' '}
                {displayedTrabajos.length === 1 ? 'trabajo' : 'trabajos'}
              </span>
            </div>

            {/* Filtros por categoría y por clientes */}
            <div
              role="tablist"
              aria-label="Filtrar trabajos por categoría o cliente"
              className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedFilterId === 'todo'}
                onClick={() => setSelectedFilterId('todo')}
                className={`px-4 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedFilterId === 'todo'
                    ? 'bg-white text-black border-white'
                    : 'bg-transparent text-neutral-300 border-neutral-800 hover:border-neutral-500 hover:text-white'
                }`}
              >
                Todo
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={selectedFilterId === 'clientes'}
                onClick={() => setSelectedFilterId('clientes')}
                className={`px-4 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedFilterId === 'clientes'
                    ? 'bg-white text-black border-white'
                    : 'bg-transparent text-neutral-300 border-neutral-800 hover:border-neutral-500 hover:text-white'
                }`}
              >
                Trabajos de clientes
              </button>

              {visibleCategorias.map((cat) => {
                const isSelected = selectedFilterId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedFilterId(cat.id)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-white text-black border-white'
                        : 'bg-transparent text-neutral-300 border-neutral-800 hover:border-neutral-500 hover:text-white'
                    }`}
                  >
                    {cat.nombre}
                  </button>
                );
              })}

              {visibleClientes.map((cli) => {
                const filterKey = `cliente:${cli.id}`;
                const isSelected = selectedFilterId === filterKey;
                return (
                  <button
                    key={filterKey}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedFilterId(filterKey)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-white text-black border-white'
                        : 'bg-transparent text-neutral-300 border-neutral-800 hover:border-neutral-500 hover:text-white'
                    }`}
                  >
                    {cli.nombre}
                  </button>
                );
              })}
            </div>
          </div>

          {loading && displayedTrabajos.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="border border-neutral-900 bg-[#0A0A0A] animate-pulse"
                >
                  <div className="aspect-video bg-neutral-900" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 w-24 bg-neutral-900" />
                    <div className="h-4 w-40 bg-neutral-900" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayedTrabajos.length === 0 ? (
            <div className="border border-neutral-900 bg-[#0A0A0A] p-12 text-center text-neutral-400 text-sm">
              No hay trabajos en este filtro por el momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedTrabajos.map((trabajo) => {
                const ownerCliente =
                  trabajo.perteneceTipo === 'cliente'
                    ? clienteMap.get(trabajo.clienteId)
                    : undefined;
                const subtitle = ownerCliente
                  ? `Cliente: ${ownerCliente.nombre}`
                  : categoriaNameMap.get(trabajo.categoriaId);

                return (
                  <WorkCard
                    key={trabajo.id}
                    trabajo={trabajo}
                    subtitle={subtitle}
                    onSelect={(t) => setActiveWork(t)}
                  />
                );
              })}
            </div>
          )}

          {/* Tarjetas rápidas de clientes destacados dentro de "Más trabajos" */}
          {visibleClientes.length > 0 && (
            <div className="mt-14 pt-10 border-t border-neutral-900 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg sm:text-xl font-semibold tracking-tight text-white">
                  Clientes y colaboraciones destacadas
                </h3>
                <span className="text-xs text-neutral-400">Ver portafolio por cliente</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleClientes.map((cli) => {
                  const clientWorkCount = trabajos.filter(
                    (t) => t.visible && t.perteneceTipo === 'cliente' && t.clienteId === cli.id
                  ).length;
                  return (
                    <Link
                      key={cli.id}
                      to={`/cliente/${cli.slug}`}
                      className="group border border-neutral-800 bg-[#0A0A0A] hover:border-white p-4 flex items-center justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={cli.fotoUrl}
                          alt={cli.nombre}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 border border-neutral-800 shrink-0"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <h4 className="text-sm font-medium text-white truncate">
                            {cli.nombre}
                          </h4>
                          <p className="text-xs text-neutral-400 tabular-nums">
                            {clientWorkCount}{' '}
                            {clientWorkCount === 1 ? 'trabajo publicado' : 'trabajos publicados'}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-white shrink-0 transition-colors" />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 4. SECCIÓN "CONTACTO" */}
        <section id="contacto" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="border border-neutral-800 bg-[#0A0A0A] p-6 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs uppercase tracking-[0.2em] text-neutral-400">Contacto directo</p>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white text-balance">
                ¿Tienes un proyecto o canal por potenciar?
              </h2>
              <p className="text-sm sm:text-base text-neutral-400 leading-relaxed">
                Escríbeme por WhatsApp o revisa mis redes oficiales para cotizar edición de video, miniaturas o diseño gráfico.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-4 shrink-0">
              <a
                href={SITE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-white text-black text-sm font-medium hover:bg-neutral-200 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Escribir por WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Enlaces a redes: Instagram, TikTok, LinkedIn, Behance */}
          <div className="mt-10 pt-8 border-t border-neutral-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-6">
              {SITE_CONFIG.redes.map((red) => (
                <a
                  key={red.nombre}
                  href={red.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-neutral-300 hover:text-white transition-colors whitespace-nowrap"
                >
                  <span>{red.nombre}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400" />
                </a>
              ))}
            </div>

            <div className="flex items-center gap-4">
              <p className="text-xs text-neutral-400">
                © {new Date().getFullYear()} {SITE_CONFIG.nombre}
              </p>
              <Link
                to="/admin"
                className="text-[11px] text-neutral-700 hover:text-neutral-500 transition-colors"
              >
                Admin
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Visor a pantalla completa */}
      <WorkViewerModal trabajo={activeWork} onClose={() => setActiveWork(null)} />
    </div>
  );
};
