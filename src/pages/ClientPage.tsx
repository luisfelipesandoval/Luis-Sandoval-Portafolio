import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { SITE_CONFIG } from '../data/seedData';
import { Trabajo } from '../types/portfolio';
import { filterClienteTrabajos } from '../utils/portfolioLogic';
import { WorkCard } from '../components/WorkCard';
import { WorkViewerModal } from '../components/WorkViewerModal';

export const ClientPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { clientes, trabajos, loading } = usePortfolio();
  const [tipoFilter, setTipoFilter] = useState<'todo' | 'video' | 'imagen'>('todo');
  const [activeWork, setActiveWork] = useState<Trabajo | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  const cliente = clientes.find((c) => c.visible && c.slug === slug);

  if (loading && !cliente) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6">
        <div className="w-24 h-24 rounded-full bg-neutral-900 border border-neutral-800 animate-pulse" />
      </div>
    );
  }

  if (!cliente) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full border border-neutral-800 bg-[#0A0A0A] p-8 text-center space-y-6">
          <h1 className="text-2xl font-semibold tracking-tight">Cliente no encontrado</h1>
          <p className="text-sm text-neutral-400">
            El perfil que buscas no existe o no está disponible públicamente.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-black text-sm font-medium hover:bg-neutral-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al inicio</span>
          </Link>
        </div>
      </div>
    );
  }

  const clienteTrabajos = filterClienteTrabajos(trabajos, cliente.id, tipoFilter, true);

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col">
      {/* Barra superior con botón para volver al inicio */}
      <header className="sticky top-0 z-30 bg-[#050505]/90 backdrop-blur-md border-b border-neutral-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-neutral-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al inicio</span>
          </Link>

          <span className="text-sm font-medium text-neutral-400 truncate">
            {SITE_CONFIG.nombre}
          </span>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. CABECERA DEL CLIENTE */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 border-b border-neutral-900">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-10 text-center sm:text-left">
            <div className="group w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden border border-neutral-800 hover:border-white transition-colors bg-neutral-950 shrink-0">
              {!avatarError && cliente.fotoUrl ? (
                <img
                  src={cliente.fotoUrl}
                  alt={cliente.nombre}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-full h-full object-cover grayscale hover:grayscale-0 active:grayscale-0 transition-all duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl font-semibold text-neutral-400">
                  {cliente.nombre.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="space-y-4 max-w-2xl">
              <p className="text-xs uppercase tracking-[0.2em] text-neutral-400">Cliente</p>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
                {cliente.nombre}
              </h1>
              {cliente.descripcion && (
                <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
                  {cliente.descripcion}
                </p>
              )}

              {cliente.perfilUrl && (
                <div className="pt-2">
                  <a
                    href={cliente.perfilUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-neutral-700 text-xs sm:text-sm font-medium text-white hover:border-white hover:bg-white hover:text-black transition-colors whitespace-nowrap"
                  >
                    <span>Ver perfil del cliente</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. SECCIÓN "LO QUE DIJO" (Testimonios) */}
        {cliente.testimonios && cliente.testimonios.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 border-b border-neutral-900">
            <div className="space-y-2 mb-8">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                Lo que dijo
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {cliente.testimonios.map((testimonio, index) => (
                <blockquote
                  key={index}
                  className="border border-neutral-800 bg-[#0A0A0A] p-6 sm:p-8 flex flex-col justify-between gap-4"
                >
                  <p className="text-sm sm:text-base text-neutral-200 leading-relaxed">
                    “{testimonio.texto}”
                  </p>
                  {testimonio.autor && (
                    <footer className="text-xs text-neutral-400">
                      — {testimonio.autor}
                    </footer>
                  )}
                </blockquote>
              ))}
            </div>
          </section>
        )}

        {/* 3. SECCIÓN "TRABAJOS" (Con filtro por tipo: Todo, Videos, Imágenes) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Trabajos
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400">
                Piezas producidas para {cliente.nombre}
              </p>
            </div>

            {/* Filtro por tipo: Todo, Videos, Imágenes */}
            <div
              role="tablist"
              aria-label="Filtrar trabajos del cliente por tipo"
              className="flex items-center gap-2"
            >
              {(
                [
                  { id: 'todo', label: 'Todo' },
                  { id: 'video', label: 'Videos' },
                  { id: 'imagen', label: 'Imágenes' },
                ] as const
              ).map((tab) => {
                const active = tipoFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTipoFilter(tab.id)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-black border-white'
                        : 'bg-transparent text-neutral-300 border-neutral-800 hover:border-neutral-500 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {clienteTrabajos.length === 0 ? (
            <div className="border border-neutral-900 bg-[#0A0A0A] p-12 text-center text-neutral-400 text-sm">
              No hay trabajos de este tipo para {cliente.nombre}.
            </div>
          ) : (
            <div
              data-testid="masonry-grid"
              className="columns-2 md:columns-3 lg:columns-4 gap-3 sm:gap-4"
            >
              {clienteTrabajos.map((trabajo) => (
                <WorkCard
                  key={trabajo.id}
                  trabajo={trabajo}
                  subtitle={cliente.nombre}
                  onSelect={(t) => setActiveWork(t)}
                />
              ))}
            </div>
          )}

          <div className="mt-14 pt-8 border-t border-neutral-900">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-neutral-700 text-sm font-medium text-white hover:border-white hover:bg-white hover:text-black transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver al inicio</span>
            </Link>
          </div>
        </section>
      </main>

      <WorkViewerModal trabajo={activeWork} onClose={() => setActiveWork(null)} />
    </div>
  );
};
