import {
  Categoria,
  Cliente,
  PerteneceTipo,
  Testimonio,
  TipoTrabajo,
  Trabajo,
  VideoOrigen,
} from '../types/portfolio';

export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

/**
 * Convierte un nombre en un slug limpio compatible con URLs y reglas de Firestore (^[a-zA-Z0-9_\-]+$)
 */
export function slugify(text: string): string {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s\-_]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return (normalized || 'item').slice(0, 100);
}

/**
 * Extrae el ID de 11 caracteres de un enlace de YouTube (watch?v=, youtu.be/, shorts/, embed/).
 * Devuelve null si no es un enlace de YouTube válido.
 */
export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube-nocookie\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  // Solo usar el segundo patrón si no parece una ruta o URL normal
  if (/https?:\/\/(www\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)/i.test(trimmed)) {
    const match = trimmed.match(patterns[0]);
    if (match && match[1]) return match[1];
    try {
      const parsed = new URL(trimmed);
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function isYouTubeShortsUrl(url: string): boolean {
  return /youtube\.com\/shorts\//i.test(url || '');
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
}

export function getYouTubeFallbackThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
}

/**
 * Detecta si una URL es una miniatura automática de YouTube (por ejemplo, la antigua hqdefault.jpg con franjas negras).
 */
export function isAutoYouTubeThumbnailUrl(url: string): boolean {
  if (!url) return false;
  return /^https?:\/\/(?:img\.youtube\.com|i\.ytimg\.com)\/vi\/[a-zA-Z0-9_-]{11}\/(?:hqdefault|sddefault|default|mqdefault|maxresdefault)\.jpg(?:\?.*)?$/i.test(
    url.trim()
  );
}

/**
 * Devuelve las dimensiones de referencia exactas para evitar huecos en el mosaico:
 * 1280x720 para videos normales (16:9) y 720x1280 para Shorts (9:16).
 */
export function getYouTubeCardDimensions(url: string): { width: number; height: number } {
  return isYouTubeShortsUrl(url) ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
}

/**
 * Comprueba si una URL corresponde a un enlace de TikTok.
 */
export function isTikTokUrl(url: string): boolean {
  if (!url) return false;
  return /https?:\/\/([a-z0-9-]+\.)?tiktok\.com\//i.test(url.trim());
}

/**
 * Extrae el ID numérico del video desde un enlace de TikTok
 * (ej. https://www.tiktok.com/@usuario/video/7123456789012345678).
 */
export function extractTikTokVideoId(url: string): string | null {
  if (!isTikTokUrl(url)) return null;
  const trimmed = url.trim();
  const match = trimmed.match(/\/(?:video|photo|v|embed\/v2)\/(\d{6,25})/i);
  return match && match[1] ? match[1] : null;
}

/**
 * Determina el origen efectivo de reproducción de un trabajo de tipo video.
 * Prioriza la detección por URL de YouTube/TikTok para compatibilidad con trabajos existentes.
 */
export function resolveVideoOrigen(
  trabajo: Pick<Trabajo, 'tipo' | 'archivoUrl' | 'videoOrigen'>
): VideoOrigen {
  if (trabajo.videoOrigen === 'youtube' || extractYouTubeId(trabajo.archivoUrl)) {
    return 'youtube';
  }
  if (trabajo.videoOrigen === 'tiktok' || isTikTokUrl(trabajo.archivoUrl)) {
    return 'tiktok';
  }
  return 'mp4';
}

/**
 * Procesa múltiples enlaces pegados uno por línea para galerías de imágenes.
 */
export function parseMultilineUrls(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 20);
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateClienteInput(input: {
  nombre: string;
  slug?: string;
  fotoUrl: string;
  perfilUrl?: string;
  descripcion?: string;
  testimonios?: Testimonio[];
}): ValidationResult {
  const nombre = input.nombre.trim();
  if (!nombre || nombre.length > 120) {
    return { valid: false, error: 'El nombre del cliente es obligatorio (máx. 120 caracteres).' };
  }
  const slug = input.slug ? input.slug.trim() : slugify(nombre);
  if (!slug || slug.length > 120 || !ID_REGEX.test(slug)) {
    return { valid: false, error: 'El identificador URL (slug) contiene caracteres no válidos.' };
  }
  const fotoUrl = input.fotoUrl.trim();
  if (!fotoUrl || fotoUrl.length > 1000) {
    return { valid: false, error: 'El enlace de la foto o logo es obligatorio (máx. 1000 caracteres).' };
  }
  if (input.perfilUrl && input.perfilUrl.trim().length > 1000) {
    return { valid: false, error: 'El enlace al perfil es demasiado largo (máx. 1000 caracteres).' };
  }
  if (input.descripcion && input.descripcion.trim().length > 1000) {
    return { valid: false, error: 'La descripción corta no puede superar los 1000 caracteres.' };
  }
  if (input.testimonios) {
    if (input.testimonios.length > 20) {
      return { valid: false, error: 'Máximo 20 testimonios por cliente.' };
    }
    for (const t of input.testimonios) {
      if (!t.texto || !t.texto.trim() || t.texto.trim().length > 600) {
        return { valid: false, error: 'Cada testimonio debe tener texto (máx. 600 caracteres).' };
      }
      if (t.autor && t.autor.trim().length > 120) {
        return { valid: false, error: 'El autor del testimonio no puede superar los 120 caracteres.' };
      }
    }
  }
  return { valid: true };
}

export function validateCategoriaInput(input: {
  nombre: string;
  slug?: string;
}): ValidationResult {
  const nombre = input.nombre.trim();
  if (!nombre || nombre.length > 100) {
    return { valid: false, error: 'El nombre de la categoría es obligatorio (máx. 100 caracteres).' };
  }
  const slug = input.slug ? input.slug.trim() : slugify(nombre);
  if (!slug || slug.length > 100 || !ID_REGEX.test(slug)) {
    return { valid: false, error: 'El slug de la categoría no es válido.' };
  }
  return { valid: true };
}

export function validateTrabajoInput(input: {
  titulo: string;
  tipo: TipoTrabajo;
  videoOrigen?: VideoOrigen;
  archivoRaw: string;
  portadaUrl: string;
  descripcion?: string;
  perteneceTipo: PerteneceTipo;
  clienteId?: string;
  categoriaId?: string;
}): ValidationResult {
  const titulo = input.titulo.trim();
  if (!titulo || titulo.length > 160) {
    return { valid: false, error: 'El título del trabajo es obligatorio (máx. 160 caracteres).' };
  }
  if (input.tipo !== 'video' && input.tipo !== 'imagen') {
    return { valid: false, error: 'El tipo de trabajo debe ser Video o Imagen.' };
  }

  const urls = parseMultilineUrls(input.archivoRaw);
  const videoOrigen: VideoOrigen =
    input.videoOrigen === 'tiktok' || input.videoOrigen === 'youtube'
      ? input.videoOrigen
      : 'mp4';

  if (urls.length === 0) {
    return {
      valid: false,
      error:
        input.tipo === 'video'
          ? videoOrigen === 'tiktok'
            ? 'El enlace de TikTok es obligatorio.'
            : videoOrigen === 'youtube'
              ? 'El enlace de YouTube es obligatorio.'
              : 'El enlace del video (.mp4 directo) es obligatorio.'
          : 'Debes pegar al menos un enlace de imagen.',
    };
  }
  for (const u of urls) {
    if (u.length > 1000) {
      return { valid: false, error: 'Cada enlace no debe superar los 1000 caracteres.' };
    }
  }

  if (input.tipo === 'video' && videoOrigen === 'tiktok' && !isTikTokUrl(urls[0])) {
    return {
      valid: false,
      error: 'Pega un enlace válido de TikTok (https://www.tiktok.com/@usuario/video/...).',
    };
  }

  if (input.tipo === 'video' && videoOrigen === 'youtube' && !extractYouTubeId(urls[0])) {
    return {
      valid: false,
      error: 'Pega un enlace válido de YouTube (youtube.com/watch?v=..., youtu.be/... o youtube.com/shorts/...).',
    };
  }

  const portada = input.portadaUrl.trim();
  if (input.tipo === 'video' && videoOrigen === 'mp4' && !portada) {
    return {
      valid: false,
      error: 'El enlace de la imagen de portada es obligatorio para los videos de archivo directo (.mp4).',
    };
  }
  if (portada.length > 1000) {
    return { valid: false, error: 'El enlace de la portada no debe superar los 1000 caracteres.' };
  }

  if (input.descripcion && input.descripcion.trim().length > 1000) {
    return { valid: false, error: 'La descripción no debe superar los 1000 caracteres.' };
  }

  const clienteId = (input.clienteId || '').trim();
  const categoriaId = (input.categoriaId || '').trim();

  if (input.perteneceTipo === 'cliente') {
    if (!clienteId) {
      return { valid: false, error: 'Debes seleccionar a qué cliente pertenece este trabajo.' };
    }
  } else if (input.perteneceTipo === 'categoria') {
    if (!categoriaId) {
      return { valid: false, error: 'Debes seleccionar a qué categoría pertenece este trabajo.' };
    }
  } else {
    return { valid: false, error: 'Selecciona si el trabajo pertenece a un cliente o a una categoría.' };
  }

  return { valid: true };
}

/**
 * Filtra los trabajos para la sección "Más trabajos", incluyendo tanto trabajos por categoría
 * como trabajos hechos para clientes.
 * - activeFilterId === 'todo': muestra todos los trabajos visibles (de clientes y de categorías)
 * - activeFilterId === 'clientes': muestra todos los trabajos realizados para clientes
 * - activeFilterId.startsWith('cliente:'): muestra los trabajos de ese cliente específico
 * - cualquier otro ID: filtra por categoriaId
 */
export function filterStandaloneTrabajos(
  trabajos: Trabajo[],
  activeFilterId: string = 'todo',
  onlyVisible: boolean = true
): Trabajo[] {
  return trabajos
    .filter((t) => {
      if (onlyVisible && !t.visible) return false;
      if (activeFilterId === 'todo') return true;
      if (activeFilterId === 'clientes') {
        return t.perteneceTipo === 'cliente' && t.clienteId !== '';
      }
      if (activeFilterId.startsWith('cliente:')) {
        const targetCliId = activeFilterId.replace('cliente:', '');
        return t.perteneceTipo === 'cliente' && t.clienteId === targetCliId;
      }
      return t.perteneceTipo === 'categoria' && t.categoriaId === activeFilterId;
    })
    .sort((a, b) => a.orden - b.orden || b.createdAt - a.createdAt);
}

/**
 * Filtra los trabajos de un cliente específico por tipo (Todo, Videos, Imágenes)
 */
export function filterClienteTrabajos(
  trabajos: Trabajo[],
  clienteId: string,
  tipoFilter: 'todo' | 'video' | 'imagen' = 'todo',
  onlyVisible: boolean = true
): Trabajo[] {
  return trabajos
    .filter((t) => {
      if (onlyVisible && !t.visible) return false;
      if (t.perteneceTipo !== 'cliente' || t.clienteId !== clienteId) return false;
      if (tipoFilter !== 'todo' && t.tipo !== tipoFilter) return false;
      return true;
    })
    .sort((a, b) => a.orden - b.orden || b.createdAt - a.createdAt);
}

/**
 * Reordena una lista moviendo un elemento hacia arriba o abajo y recalcula el campo `orden`.
 */
export function reorderList<T extends { id: string; orden: number }>(
  items: T[],
  index: number,
  direction: 'up' | 'down'
): T[] {
  const sorted = [...items].sort((a, b) => a.orden - b.orden);
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= sorted.length || targetIndex < 0 || targetIndex >= sorted.length) {
    return sorted;
  }
  const temp = sorted[index];
  sorted[index] = sorted[targetIndex];
  sorted[targetIndex] = temp;
  return sorted.map((item, idx) => ({
    ...item,
    orden: idx + 1,
  }));
}

/**
 * Formatea segundos en M:SS para el reproductor de video minimalista.
 */
export function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSeconds = Math.floor(seconds);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * Obtiene la lista de comentarios/testimonios de un cliente para mostrar en el carrusel.
 * Si no tiene testimonios explícitos pero sí descripción corta, usa la descripción como comentario único.
 */
export function getClienteComments(
  cliente: Pick<Cliente, 'nombre' | 'descripcion' | 'testimonios'>
): Testimonio[] {
  if (cliente.testimonios && cliente.testimonios.length > 0) {
    return cliente.testimonios;
  }
  if (cliente.descripcion && cliente.descripcion.trim().length > 0) {
    return [{ texto: cliente.descripcion.trim(), autor: cliente.nombre }];
  }
  return [];
}

/**
 * Calcula el siguiente índice de comentario de forma circular.
 */
export function getNextCommentIndex(
  currentIndex: number,
  totalComments: number,
  step: number = 1
): number {
  if (totalComments <= 0) return 0;
  return ((currentIndex + step) % totalComments + totalComments) % totalComments;
}

