import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Edit3,
  LogOut,
  Check,
  AlertCircle,
  Database,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { ADMIN_EMAIL } from '../firebase';
import {
  Categoria,
  Cliente,
  PerteneceTipo,
  Testimonio,
  TipoTrabajo,
  Trabajo,
  VideoOrigen,
} from '../types/portfolio';
import {
  parseMultilineUrls,
  resolveVideoOrigen,
  slugify,
  validateCategoriaInput,
  validateClienteInput,
  validateTrabajoInput,
} from '../utils/portfolioLogic';

type AdminTab = 'trabajos' | 'clientes' | 'categorias';

export const AdminPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isLocalPreview = searchParams.get('previewAdmin') === '1';

  const {
    clientes,
    categorias,
    trabajos,
    authReady,
    isAdmin,
    currentUser,
    unauthorizedEmail,
    usingDemoFallback,
    signInAdmin,
    signOutAdmin,
    seedInitialDataToFirestore,
    saveCliente,
    deleteCliente,
    moveCliente,
    saveCategoria,
    deleteCategoria,
    moveCategoria,
    saveTrabajo,
    deleteTrabajo,
    moveTrabajo,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState<AdminTab>('trabajos');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Estado formulario Trabajo
  const [editingTrabajoId, setEditingTrabajoId] = useState<string | null>(null);
  const [trabTitulo, setTrabTitulo] = useState('');
  const [trabTipo, setTrabTipo] = useState<TipoTrabajo>('video');
  const [trabVideoOrigen, setTrabVideoOrigen] = useState<VideoOrigen>('mp4');
  const [trabArchivoRaw, setTrabArchivoRaw] = useState('');
  const [trabPortadaUrl, setTrabPortadaUrl] = useState('');
  const [trabDescripcion, setTrabDescripcion] = useState('');
  const [trabPerteneceTipo, setTrabPerteneceTipo] = useState<PerteneceTipo>('cliente');
  const [trabClienteId, setTrabClienteId] = useState(clientes[0]?.id || '');
  const [trabCategoriaId, setTrabCategoriaId] = useState(categorias[0]?.id || '');
  const [trabVisible, setTrabVisible] = useState(true);
  const [trabDestacado, setTrabDestacado] = useState(false);
  const [savingTrabajo, setSavingTrabajo] = useState(false);

  // Estado formulario Cliente
  const [editingClienteId, setEditingClienteId] = useState<string | null>(null);
  const [cliNombre, setCliNombre] = useState('');
  const [cliFotoUrl, setCliFotoUrl] = useState('');
  const [cliPerfilUrl, setCliPerfilUrl] = useState('');
  const [cliDescripcion, setCliDescripcion] = useState('');
  const [cliTestimonios, setCliTestimonios] = useState<Testimonio[]>([]);
  const [cliVisible, setCliVisible] = useState(true);

  // Estado formulario Categoría
  const [editingCategoriaId, setEditingCategoriaId] = useState<string | null>(null);
  const [catNombre, setCatNombre] = useState('');
  const [catVisible, setCatVisible] = useState(true);

  const showFeedback = (msg: string) => {
    setErrorMsg(null);
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const resetTrabajoForm = () => {
    setEditingTrabajoId(null);
    setTrabTitulo('');
    setTrabTipo('video');
    setTrabVideoOrigen('mp4');
    setTrabArchivoRaw('');
    setTrabPortadaUrl('');
    setTrabDescripcion('');
    setTrabPerteneceTipo('cliente');
    setTrabClienteId(clientes[0]?.id || '');
    setTrabCategoriaId(categorias[0]?.id || '');
    setTrabVisible(true);
    setTrabDestacado(false);
    setErrorMsg(null);
  };

  const loadTrabajoForEdit = (t: Trabajo) => {
    setEditingTrabajoId(t.id);
    setTrabTitulo(t.titulo);
    setTrabTipo(t.tipo);
    setTrabVideoOrigen(t.tipo === 'video' ? resolveVideoOrigen(t) : 'mp4');
    setTrabArchivoRaw(
      t.tipo === 'imagen' && t.imagenesUrls?.length > 0
        ? t.imagenesUrls.join('\n')
        : t.archivoUrl
    );
    setTrabPortadaUrl(t.portadaUrl);
    setTrabDescripcion(t.descripcion);
    setTrabPerteneceTipo(t.perteneceTipo);
    setTrabClienteId(t.clienteId || clientes[0]?.id || '');
    setTrabCategoriaId(t.categoriaId || categorias[0]?.id || '');
    setTrabVisible(t.visible);
    setTrabDestacado(t.destacado);
    setErrorMsg(null);
  };

  const handleSaveTrabajo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingTrabajo) return;
    setErrorMsg(null);

    const validation = validateTrabajoInput({
      titulo: trabTitulo,
      tipo: trabTipo,
      videoOrigen: trabTipo === 'video' ? trabVideoOrigen : undefined,
      archivoRaw: trabArchivoRaw,
      portadaUrl: trabPortadaUrl,
      descripcion: trabDescripcion,
      perteneceTipo: trabPerteneceTipo,
      clienteId: trabClienteId,
      categoriaId: trabCategoriaId,
    });

    if (!validation.valid) {
      setErrorMsg(validation.error || 'Verifica los campos del trabajo.');
      return;
    }

    const parsedUrls = parseMultilineUrls(trabArchivoRaw);
    const primaryUrl = parsedUrls[0];
    const effectivePortada =
      trabTipo === 'video'
        ? trabPortadaUrl.trim()
        : trabPortadaUrl.trim() || primaryUrl;

    setSavingTrabajo(true);
    try {
      await saveTrabajo({
        id: editingTrabajoId || undefined,
        titulo: trabTitulo,
        tipo: trabTipo,
        videoOrigen: trabTipo === 'video' ? trabVideoOrigen : undefined,
        archivoUrl: primaryUrl,
        imagenesUrls: parsedUrls,
        portadaUrl: effectivePortada,
        descripcion: trabDescripcion,
        perteneceTipo: trabPerteneceTipo,
        clienteId: trabPerteneceTipo === 'cliente' ? trabClienteId : '',
        categoriaId: trabPerteneceTipo === 'categoria' ? trabCategoriaId : '',
        visible: trabVisible,
        destacado: trabDestacado,
      });

      resetTrabajoForm();
      showFeedback('Trabajo guardado correctamente.');
    } finally {
      setSavingTrabajo(false);
    }
  };

  const resetClienteForm = () => {
    setEditingClienteId(null);
    setCliNombre('');
    setCliFotoUrl('');
    setCliPerfilUrl('');
    setCliDescripcion('');
    setCliTestimonios([]);
    setCliVisible(true);
    setErrorMsg(null);
  };

  const loadClienteForEdit = (c: Cliente) => {
    setEditingClienteId(c.id);
    setCliNombre(c.nombre);
    setCliFotoUrl(c.fotoUrl);
    setCliPerfilUrl(c.perfilUrl);
    setCliDescripcion(c.descripcion);
    setCliTestimonios(c.testimonios || []);
    setCliVisible(c.visible);
    setErrorMsg(null);
  };

  const handleSaveCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validation = validateClienteInput({
      nombre: cliNombre,
      fotoUrl: cliFotoUrl,
      perfilUrl: cliPerfilUrl,
      descripcion: cliDescripcion,
      testimonios: cliTestimonios,
    });

    if (!validation.valid) {
      setErrorMsg(validation.error || 'Verifica los campos del cliente.');
      return;
    }

    await saveCliente({
      id: editingClienteId || undefined,
      nombre: cliNombre,
      slug: slugify(cliNombre),
      fotoUrl: cliFotoUrl,
      perfilUrl: cliPerfilUrl,
      descripcion: cliDescripcion,
      testimonios: cliTestimonios,
      visible: cliVisible,
    });

    resetClienteForm();
    showFeedback('Cliente guardado correctamente.');
  };

  const resetCategoriaForm = () => {
    setEditingCategoriaId(null);
    setCatNombre('');
    setCatVisible(true);
    setErrorMsg(null);
  };

  const loadCategoriaForEdit = (cat: Categoria) => {
    setEditingCategoriaId(cat.id);
    setCatNombre(cat.nombre);
    setCatVisible(cat.visible);
    setErrorMsg(null);
  };

  const handleSaveCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validation = validateCategoriaInput({
      nombre: catNombre,
    });

    if (!validation.valid) {
      setErrorMsg(validation.error || 'Verifica el nombre de la categoría.');
      return;
    }

    await saveCategoria({
      id: editingCategoriaId || undefined,
      nombre: catNombre,
      slug: slugify(catNombre),
      visible: catVisible,
    });

    resetCategoriaForm();
    showFeedback('Categoría guardada correctamente.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6">
        <p className="text-sm text-neutral-400">Verificando sesión...</p>
      </div>
    );
  }

  // Si no hay sesión iniciada, /admin muestra solo el botón "Iniciar sesión con Google".
  // Si la cuenta no es la autorizada, muestra "Sin acceso" y cierra la sesión.
  if (!isAdmin && !isLocalPreview) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 gap-4">
        {unauthorizedEmail && (
          <p role="alert" className="text-sm font-medium text-neutral-300">
            Sin acceso
          </p>
        )}
        <button
          type="button"
          onClick={signInAdmin}
          className="py-3 px-6 bg-white text-black text-sm font-medium hover:bg-neutral-200 transition-colors cursor-pointer"
        >
          Iniciar sesión con Google
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col">
      {/* Cabecera Admin */}
      <header className="sticky top-0 z-30 bg-[#050505]/95 backdrop-blur-md border-b border-neutral-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm text-neutral-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Ver sitio</span>
            </Link>
            <span className="text-neutral-700">|</span>
            <h1 className="text-sm sm:text-base font-semibold tracking-tight text-white">
              Panel de Admin
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {currentUser?.email && (
              <span className="hidden sm:inline text-xs text-neutral-400">
                {currentUser.email}
              </span>
            )}
            <button
              type="button"
              onClick={signOutAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-800 text-xs text-neutral-300 hover:border-white hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Aviso obligatorio arriba del formulario */}
        <div className="border border-neutral-700 bg-[#0A0A0A] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <AlertCircle className="w-5 h-5 text-white shrink-0 mt-0.5 sm:mt-0" />
            <p className="text-sm font-medium text-white">
              La portada es obligatoria para los videos de archivo directo; para los enlaces de TikTok es opcional.
            </p>
          </div>

          {isAdmin && usingDemoFallback && (
            <button
              type="button"
              onClick={async () => {
                await seedInitialDataToFirestore();
                showFeedback('Datos iniciales guardados en Firestore.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 border border-neutral-600 text-xs font-medium text-white hover:bg-white hover:text-black transition-colors shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Guardar base de ejemplo en Firestore</span>
            </button>
          )}
        </div>

        {/* Mensajes de estado */}
        {feedbackMsg && (
          <div className="border border-white bg-neutral-950 p-4 flex items-center gap-3 text-sm text-white">
            <Check className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="border border-neutral-500 bg-neutral-950 p-4 flex items-center gap-3 text-sm text-neutral-200"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Pestañas de navegación del Admin: Trabajos, Clientes, Categorías */}
        <div
          role="tablist"
          aria-label="Secciones de administración"
          className="flex items-center gap-2 border-b border-neutral-800 pb-4"
        >
          {(
            [
              { id: 'trabajos', label: `Trabajos (${trabajos.length})` },
              { id: 'clientes', label: `Clientes (${clientes.length})` },
              { id: 'categorias', label: `Categorías (${categorias.length})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMsg(null);
                }}
                className={`px-5 py-2.5 text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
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

        {/* SECCIÓN 1: TRABAJOS */}
        {activeTab === 'trabajos' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Formulario crear/editar trabajo */}
            <form
              onSubmit={handleSaveTrabajo}
              className="lg:col-span-5 border border-neutral-800 bg-[#0A0A0A] p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-neutral-900 pb-3">
                <h2 className="text-lg font-semibold text-white">
                  {editingTrabajoId ? 'Editar trabajo' : 'Nuevo trabajo'}
                </h2>
                {editingTrabajoId && (
                  <button
                    type="button"
                    onClick={resetTrabajoForm}
                    className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trab-titulo" className="block text-xs text-neutral-300">
                  Título
                </label>
                <input
                  id="trab-titulo"
                  type="text"
                  value={trabTitulo}
                  onChange={(e) => setTrabTitulo(e.target.value)}
                  placeholder="Ej. Spot Comercial 3D"
                  className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs text-neutral-300">Tipo</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTrabTipo('video')}
                    className={`py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      trabTipo === 'video'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-neutral-300 border-neutral-800'
                    }`}
                  >
                    Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrabTipo('imagen')}
                    className={`py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      trabTipo === 'imagen'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-neutral-300 border-neutral-800'
                    }`}
                  >
                    Imagen
                  </button>
                </div>
              </div>

              {trabTipo === 'video' && (
                <div className="space-y-1.5">
                  <span className="block text-xs text-neutral-300">Origen del video</span>
                  <div
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                    role="radiogroup"
                    aria-label="Origen del video"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={trabVideoOrigen === 'mp4'}
                      onClick={() => setTrabVideoOrigen('mp4')}
                      className={`py-2 px-2 text-xs font-medium border transition-colors cursor-pointer ${
                        trabVideoOrigen === 'mp4'
                          ? 'bg-white text-black border-white'
                          : 'bg-black text-neutral-300 border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      Archivo directo (.mp4)
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={trabVideoOrigen === 'tiktok'}
                      onClick={() => setTrabVideoOrigen('tiktok')}
                      className={`py-2 px-2 text-xs font-medium border transition-colors cursor-pointer ${
                        trabVideoOrigen === 'tiktok'
                          ? 'bg-white text-black border-white'
                          : 'bg-black text-neutral-300 border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      Enlace de TikTok
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={trabVideoOrigen === 'youtube'}
                      onClick={() => setTrabVideoOrigen('youtube')}
                      className={`py-2 px-2 text-xs font-medium border transition-colors cursor-pointer ${
                        trabVideoOrigen === 'youtube'
                          ? 'bg-white text-black border-white'
                          : 'bg-black text-neutral-300 border-neutral-800 hover:border-neutral-600'
                      }`}
                    >
                      Enlace de YouTube
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="trab-archivo" className="block text-xs text-neutral-300">
                  {trabTipo === 'video'
                    ? trabVideoOrigen === 'tiktok'
                      ? 'Enlace de TikTok'
                      : trabVideoOrigen === 'youtube'
                        ? 'Enlace de YouTube'
                        : 'Enlace del video (.mp4 directo)'
                    : 'Enlaces de imagen (uno por línea para galería)'}
                </label>
                {trabTipo === 'video' ? (
                  <input
                    id="trab-archivo"
                    type="text"
                    value={trabArchivoRaw}
                    onChange={(e) => setTrabArchivoRaw(e.target.value)}
                    placeholder={
                      trabVideoOrigen === 'tiktok'
                        ? 'https://www.tiktok.com/@usuario/video/...'
                        : trabVideoOrigen === 'youtube'
                          ? 'https://www.youtube.com/watch?v=... o youtu.be/... o /shorts/...'
                          : 'https://res.cloudinary.com/.../video.mp4'
                    }
                    className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                  />
                ) : (
                  <textarea
                    id="trab-archivo"
                    rows={3}
                    value={trabArchivoRaw}
                    onChange={(e) => setTrabArchivoRaw(e.target.value)}
                    placeholder={
                      'https://res.cloudinary.com/.../img1.jpg\nhttps://res.cloudinary.com/.../img2.jpg'
                    }
                    className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trab-portada" className="block text-xs text-neutral-300">
                  Enlace de la imagen de portada{' '}
                  {trabTipo === 'video' && trabVideoOrigen === 'mp4'
                    ? '(obligatorio)'
                    : '(opcional)'}
                </label>
                <input
                  id="trab-portada"
                  type="text"
                  value={trabPortadaUrl}
                  onChange={(e) => setTrabPortadaUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/.../portada.jpg"
                  className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trab-desc" className="block text-xs text-neutral-300">
                  Descripción corta (opcional)
                </label>
                <textarea
                  id="trab-desc"
                  rows={2}
                  value={trabDescripcion}
                  onChange={(e) => setTrabDescripcion(e.target.value)}
                  placeholder="Breve contexto o rol en el proyecto..."
                  className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                />
              </div>

              {/* "Pertenece a": un cliente O una categoría (uno de los dos) */}
              <div className="space-y-2 border-t border-neutral-900 pt-4">
                <span className="block text-xs text-neutral-300">
                  Pertenece a (elige Cliente o Categoría)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTrabPerteneceTipo('cliente');
                      if (!trabClienteId && clientes[0]) setTrabClienteId(clientes[0].id);
                    }}
                    className={`py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      trabPerteneceTipo === 'cliente'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-neutral-300 border-neutral-800'
                    }`}
                  >
                    Un cliente
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTrabPerteneceTipo('categoria');
                      if (!trabCategoriaId && categorias[0]) setTrabCategoriaId(categorias[0].id);
                    }}
                    className={`py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      trabPerteneceTipo === 'categoria'
                        ? 'bg-white text-black border-white'
                        : 'bg-black text-neutral-300 border-neutral-800'
                    }`}
                  >
                    Una categoría
                  </button>
                </div>

                {trabPerteneceTipo === 'cliente' ? (
                  <div className="pt-1">
                    <label htmlFor="trab-cliente-select" className="sr-only">
                      Seleccionar cliente
                    </label>
                    <select
                      id="trab-cliente-select"
                      value={trabClienteId}
                      onChange={(e) => setTrabClienteId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                    >
                      <option value="">-- Selecciona un cliente --</option>
                      {clientes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="pt-1">
                    <label htmlFor="trab-categoria-select" className="sr-only">
                      Seleccionar categoría
                    </label>
                    <select
                      id="trab-categoria-select"
                      value={trabCategoriaId}
                      onChange={(e) => setTrabCategoriaId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                    >
                      <option value="">-- Selecciona una categoría --</option>
                      {categorias.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Interruptores Visible y Destacado */}
              <div className="flex items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2.5 text-xs text-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trabVisible}
                    onChange={(e) => setTrabVisible(e.target.checked)}
                    className="w-4 h-4 accent-white"
                  />
                  <span>Visible</span>
                </label>

                <label className="inline-flex items-center gap-2.5 text-xs text-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trabDestacado}
                    onChange={(e) => setTrabDestacado(e.target.checked)}
                    className="w-4 h-4 accent-white"
                  />
                  <span>Destacado</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingTrabajo}
                className="w-full py-3 bg-white text-black text-sm font-medium hover:bg-neutral-200 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {savingTrabajo
                  ? 'Guardando...'
                  : editingTrabajoId
                    ? 'Guardar cambios'
                    : 'Crear trabajo'}
              </button>
            </form>

            {/* Lista de trabajos para editar, borrar y reordenar */}
            <div className="lg:col-span-7 space-y-3">
              {trabajos.map((t, idx) => {
                const ownerLabel =
                  t.perteneceTipo === 'cliente'
                    ? `Cliente: ${clientes.find((c) => c.id === t.clienteId)?.nombre || t.clienteId}`
                    : `Categoría: ${categorias.find((c) => c.id === t.categoriaId)?.nombre || t.categoriaId}`;
                const videoOrigin = t.tipo === 'video' ? resolveVideoOrigen(t) : null;
                const tipoLabel =
                  t.tipo === 'imagen'
                    ? 'Imagen'
                    : videoOrigin === 'tiktok'
                      ? 'Video · TikTok'
                      : videoOrigin === 'youtube'
                        ? 'Enlace de YouTube'
                        : 'Video';

                return (
                  <div
                    key={t.id}
                    className="border border-neutral-800 bg-[#0A0A0A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {videoOrigin === 'tiktok' && !t.portadaUrl ? (
                        <div
                          aria-label="Sin portada"
                          className="w-16 h-10 bg-[#0A0A0A] border border-neutral-800 shrink-0 flex items-center justify-center text-white"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            aria-hidden="true"
                            className="w-4 h-4"
                          >
                            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                          </svg>
                        </div>
                      ) : (
                        <img
                          src={t.portadaUrl || t.archivoUrl}
                          alt={t.titulo}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-16 h-10 object-cover bg-neutral-900 border border-neutral-800 shrink-0"
                        />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-xs text-neutral-400">
                          <span className="whitespace-nowrap shrink-0">{tipoLabel}</span>
                          <span>·</span>
                          <span className="truncate">{ownerLabel}</span>
                          <span>·</span>
                          <span className="shrink-0">{t.visible ? 'Visible' : 'Oculto'}</span>
                        </div>
                        <h3 className="text-sm font-medium text-white truncate">{t.titulo}</h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveTrabajo(idx, 'up')}
                        disabled={idx === 0}
                        aria-label={`Subir ${t.titulo}`}
                        className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveTrabajo(idx, 'down')}
                        disabled={idx === trabajos.length - 1}
                        aria-label={`Bajar ${t.titulo}`}
                        className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => loadTrabajoForEdit(t)}
                        aria-label={`Editar ${t.titulo}`}
                        className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {confirmDeleteId === t.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteTrabajo(t.id);
                            setConfirmDeleteId(null);
                            showFeedback('Trabajo eliminado.');
                          }}
                          className="px-2.5 py-1.5 bg-white text-black text-xs font-medium cursor-pointer"
                        >
                          Confirmar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(t.id)}
                          aria-label={`Borrar ${t.titulo}`}
                          className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECCIÓN 2: CLIENTES */}
        {activeTab === 'clientes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveCliente}
              className="lg:col-span-5 border border-neutral-800 bg-[#0A0A0A] p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-neutral-900 pb-3">
                <h2 className="text-lg font-semibold text-white">
                  {editingClienteId ? 'Editar cliente' : 'Nuevo cliente'}
                </h2>
                {editingClienteId && (
                  <button
                    type="button"
                    onClick={resetClienteForm}
                    className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cli-nombre" className="block text-xs text-neutral-300">
                  Nombre del cliente
                </label>
                <input
                  id="cli-nombre"
                  type="text"
                  value={cliNombre}
                  onChange={(e) => setCliNombre(e.target.value)}
                  placeholder="Ej. Mateo Ríos"
                  className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cli-foto" className="block text-xs text-neutral-300">
                  Foto o logo (enlace directo a imagen)
                </label>
                <input
                  id="cli-foto"
                  type="text"
                  value={cliFotoUrl}
                  onChange={(e) => setCliFotoUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/.../avatar.jpg"
                  className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cli-perfil" className="block text-xs text-neutral-300">
                  Enlace al perfil (YouTube, Instagram, etc.)
                </label>
                <input
                  id="cli-perfil"
                  type="text"
                  value={cliPerfilUrl}
                  onChange={(e) => setCliPerfilUrl(e.target.value)}
                  placeholder="https://youtube.com/@cliente"
                  className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cli-desc" className="block text-xs text-neutral-300">
                  Descripción corta
                </label>
                <textarea
                  id="cli-desc"
                  rows={2}
                  value={cliDescripcion}
                  onChange={(e) => setCliDescripcion(e.target.value)}
                  placeholder="Sobre el cliente o canal..."
                  className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                />
              </div>

              {/* Lista de Testimonios (texto + autor opcional) */}
              <div className="space-y-3 border-t border-neutral-900 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-300">
                    Testimonios ({cliTestimonios.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCliTestimonios((prev) => [...prev, { texto: '', autor: '' }])
                    }
                    className="inline-flex items-center gap-1 text-xs text-white hover:text-neutral-300 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Añadir testimonio</span>
                  </button>
                </div>

                {cliTestimonios.map((testimonio, tIdx) => (
                  <div key={tIdx} className="p-3 border border-neutral-800 bg-black space-y-2">
                    <textarea
                      rows={2}
                      aria-label={`Texto del testimonio ${tIdx + 1}`}
                      value={testimonio.texto}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCliTestimonios((prev) =>
                          prev.map((item, i) => (i === tIdx ? { ...item, texto: val } : item))
                        );
                      }}
                      placeholder="Comentario del cliente..."
                      className="w-full px-3 py-2 bg-[#0A0A0A] border border-neutral-800 text-xs text-white focus:outline-none focus:border-white"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`Autor del testimonio ${tIdx + 1}`}
                        value={testimonio.autor}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCliTestimonios((prev) =>
                            prev.map((item, i) => (i === tIdx ? { ...item, autor: val } : item))
                          );
                        }}
                        placeholder="Autor (opcional)"
                        className="flex-1 px-3 py-1.5 bg-[#0A0A0A] border border-neutral-800 text-xs text-white focus:outline-none focus:border-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setCliTestimonios((prev) => prev.filter((_, i) => i !== tIdx))
                        }
                        aria-label={`Eliminar testimonio ${tIdx + 1}`}
                        className="p-1.5 border border-neutral-800 text-neutral-400 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <label className="inline-flex items-center gap-2.5 text-xs text-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cliVisible}
                    onChange={(e) => setCliVisible(e.target.checked)}
                    className="w-4 h-4 accent-white"
                  />
                  <span>Visible</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-white text-black text-sm font-medium hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                {editingClienteId ? 'Guardar cambios' : 'Crear cliente'}
              </button>
            </form>

            {/* Lista de clientes */}
            <div className="lg:col-span-7 space-y-3">
              {clientes.map((c, idx) => (
                <div
                  key={c.id}
                  className="border border-neutral-800 bg-[#0A0A0A] p-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={c.fotoUrl}
                      alt={c.nombre}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover grayscale bg-neutral-900 border border-neutral-800 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <span>/cliente/{c.slug}</span>
                        <span>·</span>
                        <span>{c.visible ? 'Visible' : 'Oculto'}</span>
                      </div>
                      <h3 className="text-sm font-medium text-white truncate">{c.nombre}</h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveCliente(idx, 'up')}
                      disabled={idx === 0}
                      aria-label={`Subir ${c.nombre}`}
                      className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCliente(idx, 'down')}
                      disabled={idx === clientes.length - 1}
                      aria-label={`Bajar ${c.nombre}`}
                      className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => loadClienteForEdit(c)}
                      aria-label={`Editar ${c.nombre}`}
                      className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === c.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCliente(c.id);
                          setConfirmDeleteId(null);
                          showFeedback('Cliente eliminado.');
                        }}
                        className="px-2.5 py-1.5 bg-white text-black text-xs font-medium cursor-pointer"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(c.id)}
                        aria-label={`Borrar ${c.nombre}`}
                        className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECCIÓN 3: CATEGORÍAS */}
        {activeTab === 'categorias' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveCategoria}
              className="lg:col-span-5 border border-neutral-800 bg-[#0A0A0A] p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-neutral-900 pb-3">
                <h2 className="text-lg font-semibold text-white">
                  {editingCategoriaId ? 'Editar categoría' : 'Nueva categoría'}
                </h2>
                {editingCategoriaId && (
                  <button
                    type="button"
                    onClick={resetCategoriaForm}
                    className="text-xs text-neutral-400 hover:text-white cursor-pointer"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cat-nombre" className="block text-xs text-neutral-300">
                  Nombre de la categoría
                </label>
                <input
                  id="cat-nombre"
                  type="text"
                  value={catNombre}
                  onChange={(e) => setCatNombre(e.target.value)}
                  placeholder="Ej. Miniaturas, Flyers, Videos promocionales"
                  className="w-full px-3.5 py-2.5 bg-black border border-neutral-800 text-sm text-white focus:outline-none focus:border-white"
                />
              </div>

              <div className="pt-2">
                <label className="inline-flex items-center gap-2.5 text-xs text-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={catVisible}
                    onChange={(e) => setCatVisible(e.target.checked)}
                    className="w-4 h-4 accent-white"
                  />
                  <span>Visible</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-white text-black text-sm font-medium hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                {editingCategoriaId ? 'Guardar cambios' : 'Crear categoría'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {categorias.map((cat, idx) => (
                <div
                  key={cat.id}
                  className="border border-neutral-800 bg-[#0A0A0A] p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-neutral-400">
                      {cat.visible ? 'Visible' : 'Oculta'} · Slug: {cat.slug}
                    </div>
                    <h3 className="text-sm font-medium text-white">{cat.nombre}</h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveCategoria(idx, 'up')}
                      disabled={idx === 0}
                      aria-label={`Subir ${cat.nombre}`}
                      className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCategoria(idx, 'down')}
                      disabled={idx === categorias.length - 1}
                      aria-label={`Bajar ${cat.nombre}`}
                      className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => loadCategoriaForEdit(cat)}
                      aria-label={`Editar ${cat.nombre}`}
                      className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === cat.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCategoria(cat.id);
                          setConfirmDeleteId(null);
                          showFeedback('Categoría eliminada.');
                        }}
                        className="px-2.5 py-1.5 bg-white text-black text-xs font-medium cursor-pointer"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(cat.id)}
                        aria-label={`Borrar ${cat.nombre}`}
                        className="p-2 border border-neutral-800 text-neutral-300 hover:border-white hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
