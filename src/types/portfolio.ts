export interface Testimonio {
  texto: string;
  autor: string;
}

export interface Cliente {
  id: string;
  nombre: string;
  slug: string;
  fotoUrl: string;
  perfilUrl: string;
  descripcion: string;
  testimonios: Testimonio[];
  visible: boolean;
  orden: number;
  createdAt: number;
  updatedAt: number;
}

export interface Categoria {
  id: string;
  nombre: string;
  slug: string;
  visible: boolean;
  orden: number;
  createdAt: number;
  updatedAt: number;
}

export type TipoTrabajo = 'video' | 'imagen';
export type VideoOrigen = 'mp4' | 'tiktok' | 'youtube';
export type PerteneceTipo = 'cliente' | 'categoria';

export interface Trabajo {
  id: string;
  titulo: string;
  tipo: TipoTrabajo;
  videoOrigen?: VideoOrigen;
  archivoUrl: string;
  imagenesUrls: string[];
  portadaUrl: string;
  portadaWidth?: number;
  portadaHeight?: number;
  descripcion: string;
  perteneceTipo: PerteneceTipo;
  clienteId: string;
  categoriaId: string;
  visible: boolean;
  destacado: boolean;
  orden: number;
  createdAt: number;
  updatedAt: number;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
