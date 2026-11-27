import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, MessageCircle } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { SITE_CONFIG } from '../data/seedData';
import { Trabajo } from '../types/portfolio';
import { filterStandaloneTrabajos } from '../utils/portfolioLogic';
import { WorkCard } from '../components/WorkCard';
import { WorkViewerModal } from '../components/WorkViewerModal';

export const HomePage: React.FC = () => {
  const { clientes, categorias, trabajos } = usePortfolio();
  const [selectedCategoriaId, setSelectedCategoriaId] = useState<string>('todo');
  const [activeWork, setActiveWork] = useState<Trabajo | null>(null);
  const [avatarErrors, setAvatarErrors] = useState<Record<string, boolean>>({});

  const visibleClientes = clientes
    .filter((c) => c.visible)
    .sort((a, b) => a.orden - b.orden || a.createdAt - b.createdAt);

  const visibleCategorias = categorias
    .filter((cat) => cat.visible)
    .sort((a, b) => a.orden - b.orden || a.createdAt - b.createdAt);

  const standaloneTrabajos = filterStandaloneTrabajos(trabajos, selectedCategoriaId, true);

  const categoriaNameMap = new Map(visibleCategorias.map((c) => [c.id, c.nombre]));

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col">
      {/* Top Bar Contract: 3 zonas limpias sin enlaces a /admin */}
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

        {/* 2. SECCIÓN "CLIENTES" */}
        <section
          id="clientes"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-b border-neutral-900"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-14">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                Clientes
              </h2>
              <p className="text-sm text-neutral-400">
                Toca el perfil de cada cliente para ver sus testimonios y trabajos realizados.
              </p>
            </div>
            <span className="text-xs text-neutral-400 tabular-nums">
              {visibleClientes.length} {visibleClientes.length === 1 ? 'cliente' : 'clientes'}
            </span>
          </div>

          {visibleClientes.length === 0 ? (
            <div className="border border-neutral-900 bg-[#0A0A0A] p-10 text-center text-neutral-400 text-sm">
              Aún no hay clientes visibles publicados.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 sm:gap-10">
              {visibleClientes.map((cliente) => {
                const hasError = avatarErrors[cliente.id];
                return (
                  <Link
                    key={cliente.id}
                    to={`/cliente/${cliente.slug}`}
                    aria-label={`Ver cliente ${cliente.nombre}`}
                    className="group flex flex-col items-center text-center space-y-4 focus-visible:outline-none"
                  >
                    <div className="w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full overflow-hidden border border-neutral-800 group-hover:border-white group-focus-visible:border-white transition-colors duration-300 bg-neutral-950 shrink-0">
                      {!hasError && cliente.fotoUrl ? (
                        <img
                          src={cliente.fotoUrl}
                          alt={cliente.nombre}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setAvatarErrors((prev) => ({ ...prev, [cliente.id]: true }))
                          }
                          className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-active:grayscale-0 group-focus-visible:grayscale-0 transition-all duration-500 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl font-semibold text-neutral-400">
                          {cliente.nombre.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-medium text-neutral-200 group-hover:text-white transition-colors">
                        {cliente.nombre}
                      </h3>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. SECCIÓN "MÁS TRABAJOS" (Trabajos que no pertenecen a ningún cliente) */}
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
                  Proyectos independientes, miniaturas, flyers y piezas audiovisuales.
                </p>
              </div>
              <span className="text-xs text-neutral-400 tabular-nums">
                {standaloneTrabajos.length}{' '}
                {standaloneTrabajos.length === 1 ? 'trabajo' : 'trabajos'}
              </span>
            </div>

            {/* Filtros por categoría */}
            <div
              role="tablist"
              aria-label="Filtrar trabajos por categoría"
              className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategoriaId === 'todo'}
                onClick={() => setSelectedCategoriaId('todo')}
                className={`px-4 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategoriaId === 'todo'
                    ? 'bg-white text-black border-white'
                    : 'bg-transparent text-neutral-300 border-neutral-800 hover:border-neutral-500 hover:text-white'
                }`}
              >
                Todo
              </button>

              {visibleCategorias.map((cat) => {
                const isSelected = selectedCategoriaId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedCategoriaId(cat.id)}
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
            </div>
          </div>

          {standaloneTrabajos.length === 0 ? (
            <div className="border border-neutral-900 bg-[#0A0A0A] p-12 text-center text-neutral-400 text-sm">
              No hay trabajos en esta categoría por el momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {standaloneTrabajos.map((trabajo) => (
                <WorkCard
                  key={trabajo.id}
                  trabajo={trabajo}
                  subtitle={categoriaNameMap.get(trabajo.categoriaId)}
                  onSelect={(t) => setActiveWork(t)}
                />
              ))}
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
