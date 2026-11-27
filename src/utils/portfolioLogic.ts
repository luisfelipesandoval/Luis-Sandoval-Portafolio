import { Categoria, Cliente, PerteneceTipo, Testimonio, TipoTrabajo, Trabajo } from '../types/portfolio';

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
  const slug = (input.slug ? input.slug.trim() : slugify(nombre));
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
  if (urls.length === 0) {
    return {
      valid: false,
      error:
        input.tipo === 'video'
          ? 'El enlace directo del archivo .mp4 es obligatorio.'
          : 'Debes pegar al menos un enlace de imagen.',
    };
  }
  for (const u of urls) {
    if (u.length > 1000) {
      return { valid: false, error: 'Cada enlace no debe superar los 1000 caracteres.' };
    }
  }

  const portada = input.portadaUrl.trim();
  if (input.tipo === 'video' && !portada) {
    return { valid: false, error: 'El enlace de la imagen de portada es obligatorio para los videos.' };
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
 * Filtra los trabajos que NO pertenecen a ningún cliente (sección "Más trabajos")
 */
export function filterStandaloneTrabajos(
  trabajos: Trabajo[],
  activeCategoriaId: string = 'todo',
  onlyVisible: boolean = true
): Trabajo[] {
  return trabajos
    .filter((t) => {
      if (onlyVisible && !t.visible) return false;
      if (t.perteneceTipo !== 'categoria' || t.clienteId !== '') return false;
      if (activeCategoriaId !== 'todo' && t.categoriaId !== activeCategoriaId) return false;
      return true;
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
