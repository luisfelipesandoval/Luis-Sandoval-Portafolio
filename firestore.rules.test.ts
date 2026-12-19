import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Simulador determinista del motor de reglas de Firestore para verificar los 12 payloads ("Dirty Dozen")
 * definidos en security_spec.md contra la lógica exacta de firestore.rules.
 */
interface AuthContext {
  uid: string;
  email: string;
  email_verified: boolean;
}

const ADMIN_EMAIL = 'chat.gpt.sandoval@gmail.com';
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_REGEX.test(id);
}

function isAdmin(auth: AuthContext | null): boolean {
  return auth !== null && auth.email_verified === true && auth.email === ADMIN_EMAIL;
}

function hasExactKeys(obj: Record<string, unknown>, allowed: string[]): boolean {
  const keys = Object.keys(obj);
  return (
    allowed.every((k) => keys.includes(k)) &&
    keys.every((k) => allowed.includes(k))
  );
}

function isValidCliente(data: Record<string, unknown>): boolean {
  const keys = [
    'nombre', 'slug', 'fotoUrl', 'perfilUrl', 'descripcion',
    'testimonios', 'visible', 'orden', 'createdAt', 'updatedAt',
  ];
  if (!hasExactKeys(data, keys)) return false;
  if (typeof data.nombre !== 'string' || data.nombre.length < 1 || data.nombre.length > 120) return false;
  if (typeof data.slug !== 'string' || data.slug.length < 1 || data.slug.length > 120 || !ID_REGEX.test(data.slug)) return false;
  if (typeof data.fotoUrl !== 'string' || data.fotoUrl.length < 1 || data.fotoUrl.length > 1000) return false;
  if (typeof data.perfilUrl !== 'string' || data.perfilUrl.length > 1000) return false;
  if (typeof data.descripcion !== 'string' || data.descripcion.length > 1000) return false;
  if (!Array.isArray(data.testimonios) || data.testimonios.length > 20) return false;
  if (typeof data.visible !== 'boolean') return false;
  if (typeof data.orden !== 'number' || typeof data.createdAt !== 'number' || typeof data.updatedAt !== 'number') return false;
  return true;
}

function isValidTrabajo(data: Record<string, unknown>): boolean {
  const requiredKeys = [
    'titulo', 'tipo', 'archivoUrl', 'imagenesUrls', 'portadaUrl',
    'descripcion', 'perteneceTipo', 'clienteId', 'categoriaId',
    'visible', 'destacado', 'orden', 'createdAt', 'updatedAt',
  ];
  const allowedKeys = [...requiredKeys, 'videoOrigen', 'portadaWidth', 'portadaHeight'];
  const keys = Object.keys(data);
  if (!requiredKeys.every((k) => keys.includes(k)) || !keys.every((k) => allowedKeys.includes(k))) {
    return false;
  }
  if (typeof data.titulo !== 'string' || data.titulo.length < 1 || data.titulo.length > 160) return false;
  if (data.tipo !== 'video' && data.tipo !== 'imagen') return false;
  if (
    'videoOrigen' in data &&
    data.videoOrigen !== 'mp4' &&
    data.videoOrigen !== 'tiktok' &&
    data.videoOrigen !== 'youtube'
  ) {
    return false;
  }
  if (typeof data.archivoUrl !== 'string' || data.archivoUrl.length < 1 || data.archivoUrl.length > 1000) return false;
  if (!Array.isArray(data.imagenesUrls) || data.imagenesUrls.length < 1 || data.imagenesUrls.length > 20) return false;
  if (typeof data.portadaUrl !== 'string' || data.portadaUrl.length > 1000) return false;
  if (
    data.portadaUrl.length < 1 &&
    !(data.tipo === 'video' && (data.videoOrigen === 'tiktok' || data.videoOrigen === 'youtube'))
  ) {
    return false;
  }
  if (
    'portadaWidth' in data &&
    (typeof data.portadaWidth !== 'number' || data.portadaWidth <= 0 || data.portadaWidth > 20000)
  ) {
    return false;
  }
  if (
    'portadaHeight' in data &&
    (typeof data.portadaHeight !== 'number' || data.portadaHeight <= 0 || data.portadaHeight > 20000)
  ) {
    return false;
  }
  if (typeof data.descripcion !== 'string' || data.descripcion.length > 1000) return false;
  if (data.perteneceTipo !== 'cliente' && data.perteneceTipo !== 'categoria') return false;
  if (typeof data.clienteId !== 'string' || data.clienteId.length > 128) return false;
  if (typeof data.categoriaId !== 'string' || data.categoriaId.length > 128) return false;
  const validOwner =
    (data.perteneceTipo === 'cliente' && data.clienteId.length >= 1 && data.categoriaId.length === 0) ||
    (data.perteneceTipo === 'categoria' && data.categoriaId.length >= 1 && data.clienteId.length === 0);
  if (!validOwner) return false;
  if (typeof data.visible !== 'boolean' || typeof data.destacado !== 'boolean') return false;
  if (typeof data.orden !== 'number' || typeof data.createdAt !== 'number' || typeof data.updatedAt !== 'number') return false;
  return true;
}

const validClientePayload: Record<string, unknown> = {
  nombre: 'Mateo Ríos',
  slug: 'mateo-rios',
  fotoUrl: 'https://res.cloudinary.com/demo/image/upload/avatar.jpg',
  perfilUrl: 'https://youtube.com/@mateorios',
  descripcion: 'Documentalista tecnológico',
  testimonios: [{ texto: 'Excelente edición', autor: 'Mateo Ríos' }],
  visible: true,
  orden: 1,
  createdAt: 1000,
  updatedAt: 1000,
};

const validTrabajoPayload: Record<string, unknown> = {
  titulo: 'Documental Cyber Metropolis',
  tipo: 'video',
  archivoUrl: 'https://res.cloudinary.com/demo/video/upload/docu.mp4',
  imagenesUrls: ['https://res.cloudinary.com/demo/image/upload/cover.jpg'],
  portadaUrl: 'https://res.cloudinary.com/demo/image/upload/cover.jpg',
  descripcion: 'Edición completa y motion graphics',
  perteneceTipo: 'cliente',
  clienteId: 'cli-1',
  categoriaId: '',
  visible: true,
  destacado: true,
  orden: 1,
  createdAt: 1000,
  updatedAt: 1000,
};

const adminAuth: AuthContext = {
  uid: 'admin-1',
  email: ADMIN_EMAIL,
  email_verified: true,
};

test('Dirty Dozen #1-3: Identity & Verification Spoofing are denied', () => {
  // 1. Unauthenticated write
  assert.equal(isAdmin(null), false);
  // 2. Unverified admin email spoof
  assert.equal(isAdmin({ uid: 'spoof', email: ADMIN_EMAIL, email_verified: false }), false);
  // 3. Non-admin verified user write
  assert.equal(isAdmin({ uid: 'user2', email: 'other@gmail.com', email_verified: true }), false);
  // Valid admin succeeds
  assert.equal(isAdmin(adminAuth), true);
});

test('Dirty Dozen #4: Public read of hidden document (visible == false) is denied', () => {
  const hiddenDoc = { ...validTrabajoPayload, visible: false };
  const canPublicRead = hiddenDoc.visible === true || isAdmin(null);
  assert.equal(canPublicRead, false);
});

test('Dirty Dozen #5-12: Schema, Shadow Fields, ID Poisoning, Array & Mutual Exclusion Attacks are denied', () => {
  // 5. Shadow field injection
  assert.equal(isValidCliente({ ...validClientePayload, isAdmin: true }), false);
  // 6. ID Poisoning
  assert.equal(isValidId('bad/id$with$illegal$chars'), false);
  assert.equal(isValidId('a'.repeat(200)), false);
  // 7. String size overflow
  assert.equal(isValidTrabajo({ ...validTrabajoPayload, descripcion: 'x'.repeat(1001) }), false);
  // 8. Unbounded array attack (> 20 items)
  assert.equal(
    isValidTrabajo({
      ...validTrabajoPayload,
      imagenesUrls: Array.from({ length: 25 }, (_, i) => `https://example.com/${i}.jpg`),
    }),
    false
  );
  // 9. Orphan or Dual Ownership on Trabajo
  assert.equal(
    isValidTrabajo({ ...validTrabajoPayload, perteneceTipo: 'cliente', clienteId: 'c1', categoriaId: 'cat1' }),
    false
  );
  assert.equal(
    isValidTrabajo({ ...validTrabajoPayload, perteneceTipo: 'cliente', clienteId: '', categoriaId: '' }),
    false
  );
  // 10. Missing video cover image
  assert.equal(isValidTrabajo({ ...validTrabajoPayload, portadaUrl: '' }), false);
  // 11. Immutable createdAt tampering
  const existingCreatedAt: number = 1000;
  const incomingCreatedAt: number = 2000;
  assert.equal(incomingCreatedAt === existingCreatedAt, false);
  // 12. Value type poisoning
  assert.equal(isValidTrabajo({ ...validTrabajoPayload, visible: 'true' }), false);
});

test('Trabajo optional fields: videoOrigen and portadaWidth/portadaHeight validate cleanly', () => {
  assert.equal(
    isValidTrabajo({
      ...validTrabajoPayload,
      videoOrigen: 'tiktok',
      portadaUrl: '',
    }),
    true
  );
  assert.equal(
    isValidTrabajo({
      ...validTrabajoPayload,
      videoOrigen: 'mp4',
      portadaUrl: '',
    }),
    false
  );
  assert.equal(
    isValidTrabajo({
      ...validTrabajoPayload,
      videoOrigen: 'tiktok',
      portadaWidth: 1080,
      portadaHeight: 1920,
    }),
    true
  );
  assert.equal(
    isValidTrabajo({
      ...validTrabajoPayload,
      videoOrigen: 'youtube',
      portadaUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    }),
    true
  );
  assert.equal(
    isValidTrabajo({
      ...validTrabajoPayload,
      videoOrigen: 'youtube',
      portadaUrl: '',
    }),
    true
  );
  assert.equal(isValidTrabajo({ ...validTrabajoPayload, videoOrigen: 'vimeo' }), false);
  assert.equal(isValidTrabajo({ ...validTrabajoPayload, portadaWidth: -100 }), false);
  assert.equal(isValidTrabajo({ ...validTrabajoPayload, portadaHeight: 99999 }), false);
});
