import test from 'node:test';
import assert from 'node:assert/strict';
import {
  slugify,
  parseMultilineUrls,
  validateClienteInput,
  validateCategoriaInput,
  validateTrabajoInput,
  filterStandaloneTrabajos,
  filterClienteTrabajos,
  reorderList,
  formatVideoTime,
} from './portfolioLogic';
import { Trabajo } from '../types/portfolio';

test('slugify normalizes Spanish accents and special characters cleanly', () => {
  assert.equal(slugify('Diseño & Animación 3D Perú!'), 'diseno-animacion-3d-peru');
  assert.equal(slugify('  Mateo Ríos — Filmmaker  '), 'mateo-rios-filmmaker');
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

test('validateTrabajoInput enforces mandatory cover image for videos and mutual exclusion for owner', () => {
  const missingCover = validateTrabajoInput({
    titulo: 'Reel Comercial',
    tipo: 'video',
    archivoRaw: 'https://res.cloudinary.com/demo/video/upload/reel.mp4',
    portadaUrl: '   ',
    perteneceTipo: 'cliente',
    clienteId: 'cliente-1',
  });
  assert.equal(missingCover.valid, false);

  const missingClient = validateTrabajoInput({
    titulo: 'Reel Comercial',
    tipo: 'video',
    archivoRaw: 'https://res.cloudinary.com/demo/video/upload/reel.mp4',
    portadaUrl: 'https://res.cloudinary.com/demo/image/upload/cover.jpg',
    perteneceTipo: 'cliente',
    clienteId: '',
  });
  assert.equal(missingClient.valid, false);

  const validVideo = validateTrabajoInput({
    titulo: 'Reel Comercial',
    tipo: 'video',
    archivoRaw: 'https://res.cloudinary.com/demo/video/upload/reel.mp4',
    portadaUrl: 'https://res.cloudinary.com/demo/image/upload/cover.jpg',
    perteneceTipo: 'cliente',
    clienteId: 'cliente-1',
  });
  assert.equal(validVideo.valid, true);
});

test('filterStandaloneTrabajos and filterClienteTrabajos strictly separate client vs category works', () => {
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
      archivoUrl: '/vid1.mp4',
      imagenesUrls: ['/vid1.mp4'],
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

  const standaloneAll = filterStandaloneTrabajos(sampleTrabajos, 'todo', true);
  assert.equal(standaloneAll.length, 1);
  assert.equal(standaloneAll[0].id, 't1');

  const clientVideos = filterClienteTrabajos(sampleTrabajos, 'cli-1', 'video', true);
  assert.equal(clientVideos.length, 1);
  assert.equal(clientVideos[0].id, 't2');

  const clientImages = filterClienteTrabajos(sampleTrabajos, 'cli-1', 'imagen', true);
  assert.equal(clientImages.length, 0);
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
