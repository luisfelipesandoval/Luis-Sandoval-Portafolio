import test from 'node:test';
import assert from 'node:assert/strict';
import {
  slugify,
  extractYouTubeId,
  getYouTubeThumbnailUrl,
  parseMultilineUrls,
  validateTrabajoInput,
  filterStandaloneTrabajos,
  filterClienteTrabajos,
  reorderList,
  formatVideoTime,
  getClienteComments,
  getNextCommentIndex,
} from './portfolioLogic';
import { Trabajo } from '../types/portfolio';

test('slugify normalizes Spanish accents and special characters cleanly', () => {
  assert.equal(slugify('Diseño & Animación 3D Perú!'), 'diseno-animacion-3d-peru');
  assert.equal(slugify('  Mateo Ríos — Filmmaker  '), 'mateo-rios-filmmaker');
});

test('extractYouTubeId parses standard, short, embed, and Shorts YouTube URLs', () => {
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ?si=12345'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://res.cloudinary.com/demo/video/upload/reel.mp4'), null);
  assert.equal(
    getYouTubeThumbnailUrl('dQw4w9WgXcQ'),
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
  );
});

test('parseMultilineUrls splits lines, trims whitespace, and ignores empty lines', () => {
  const raw = `
    https://res.cloudinary.com/demo/image/upload/v1/img1.jpg
    
    https://res.cloudinary.com/demo/image/upload/v1/img2.jpg  
  `;
  const parsed = parseMultilineUrls(raw);
  assert.deepEqual(parsed, [
    'https://res.cloudinary.com/demo/image/upload/v1/img1.jpg',
    'https://res.cloudinary.com/demo/image/upload/v1/img2.jpg',
  ]);
});

test('validateTrabajoInput allows YouTube videos without manual cover image and requires cover for raw MP4', () => {
  const missingCoverMp4 = validateTrabajoInput({
    titulo: 'Reel Comercial',
    tipo: 'video',
    archivoRaw: 'https://res.cloudinary.com/demo/video/upload/reel.mp4',
    portadaUrl: '   ',
    perteneceTipo: 'cliente',
    clienteId: 'cliente-1',
  });
  assert.equal(missingCoverMp4.valid, false);

  const validYouTubeWithoutManualCover = validateTrabajoInput({
    titulo: 'Documental YouTube',
    tipo: 'video',
    archivoRaw: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    portadaUrl: '',
    perteneceTipo: 'cliente',
    clienteId: 'cliente-1',
  });
  assert.equal(validYouTubeWithoutManualCover.valid, true);

  const missingClient = validateTrabajoInput({
    titulo: 'Reel Comercial',
    tipo: 'video',
    archivoRaw: 'https://res.cloudinary.com/demo/video/upload/reel.mp4',
    portadaUrl: 'https://res.cloudinary.com/demo/image/upload/cover.jpg',
    perteneceTipo: 'cliente',
    clienteId: '',
  });
  assert.equal(missingClient.valid, false);
});

test('filterStandaloneTrabajos includes both category and client works under "todo" and filters by category or client', () => {
  const sampleTrabajos: Trabajo[] = [
    {
      id: 't1',
      titulo: 'Miniatura Documental',
      tipo: 'imagen',
      archivoUrl: '/img1.jpg',
      imagenesUrls: ['/img1.jpg'],
      portadaUrl: '/img1.jpg',
      descripcion: '',
      perteneceTipo: 'categoria',
      clienteId: '',
      categoriaId: 'cat-miniaturas',
      visible: true,
      destacado: true,
      orden: 2,
      createdAt: 100,
      updatedAt: 100,
    },
    {
      id: 't2',
      titulo: 'Video para Cliente',
      tipo: 'video',
      archivoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      imagenesUrls: ['/cover1.jpg'],
      portadaUrl: '/cover1.jpg',
      descripcion: '',
      perteneceTipo: 'cliente',
      clienteId: 'cli-1',
      categoriaId: '',
      visible: true,
      destacado: false,
      orden: 1,
      createdAt: 200,
      updatedAt: 200,
    },
    {
      id: 't3',
      titulo: 'Trabajo Oculto',
      tipo: 'imagen',
      archivoUrl: '/img3.jpg',
      imagenesUrls: ['/img3.jpg'],
      portadaUrl: '/img3.jpg',
      descripcion: '',
      perteneceTipo: 'categoria',
      clienteId: '',
      categoriaId: 'cat-miniaturas',
      visible: false,
      destacado: false,
      orden: 1,
      createdAt: 300,
      updatedAt: 300,
    },
  ];

  // "todo" devuelve trabajos de categoría + trabajos hechos para clientes
  const allVisible = filterStandaloneTrabajos(sampleTrabajos, 'todo', true);
  assert.equal(allVisible.length, 2);

  // Filtrar por categoría
  const onlyMiniaturas = filterStandaloneTrabajos(sampleTrabajos, 'cat-miniaturas', true);
  assert.equal(onlyMiniaturas.length, 1);
  assert.equal(onlyMiniaturas[0].id, 't1');

  // Filtrar por trabajos de clientes
  const onlyClients = filterStandaloneTrabajos(sampleTrabajos, 'clientes', true);
  assert.equal(onlyClients.length, 1);
  assert.equal(onlyClients[0].id, 't2');

  const clientVideos = filterClienteTrabajos(sampleTrabajos, 'cli-1', 'video', true);
  assert.equal(clientVideos.length, 1);
  assert.equal(clientVideos[0].id, 't2');
});

test('reorderList swaps items and normalizes orden values', () => {
  const items = [
    { id: 'a', orden: 1 },
    { id: 'b', orden: 2 },
    { id: 'c', orden: 3 },
  ];
  const moved = reorderList(items, 1, 'up');
  assert.deepEqual(
    moved.map((i) => ({ id: i.id, orden: i.orden })),
    [
      { id: 'b', orden: 1 },
      { id: 'a', orden: 2 },
      { id: 'c', orden: 3 },
    ]
  );
});

test('formatVideoTime formats seconds accurately', () => {
  assert.equal(formatVideoTime(0), '0:00');
  assert.equal(formatVideoTime(9), '0:09');
  assert.equal(formatVideoTime(75.8), '1:15');
});

test('getClienteComments and getNextCommentIndex cycle through client testimonials cleanly', () => {
  const comments = getClienteComments({
    nombre: 'Staryuuki',
    descripcion: 'Creadora de contenido',
    testimonios: [
      { texto: 'Primer comentario excelente', autor: 'Staryuuki' },
      { texto: 'Segundo comentario genial', autor: 'Staryuuki' },
      { texto: 'Tercer comentario', autor: 'Staryuuki' },
    ],
  });
  assert.equal(comments.length, 3);
  assert.equal(getNextCommentIndex(0, comments.length, 1), 1);
  assert.equal(getNextCommentIndex(2, comments.length, 1), 0);
  assert.equal(getNextCommentIndex(0, comments.length, -1), 2);
});

