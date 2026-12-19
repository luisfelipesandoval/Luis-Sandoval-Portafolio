import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isAuthorizedAdminUser,
  testConnection,
} from '../firebase';
import {
  INITIAL_CATEGORIAS,
  INITIAL_CLIENTES,
  INITIAL_TRABAJOS,
} from '../data/seedData';
import {
  Categoria,
  Cliente,
  OperationType,
  Trabajo,
} from '../types/portfolio';
import {
  extractYouTubeId,
  getYouTubeCardDimensions,
  getYouTubeFallbackThumbnailUrl,
  getYouTubeThumbnailUrl,
  isAutoYouTubeThumbnailUrl,
  isTikTokUrl,
  reorderList,
  slugify,
} from '../utils/portfolioLogic';
import { measureImageDimensions } from '../utils/imageDimensions';

interface PortfolioContextValue {
  clientes: Cliente[];
  categorias: Categoria[];
  trabajos: Trabajo[];
  loading: boolean;
  usingDemoFallback: boolean;
  currentUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  unauthorizedEmail: string | null;
  signInAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  seedInitialDataToFirestore: () => Promise<void>;
  saveCliente: (input: Omit<Cliente, 'id' | 'createdAt' | 'updatedAt' | 'orden'> & { id?: string; orden?: number }) => Promise<void>;
  deleteCliente: (id: string) => Promise<void>;
  moveCliente: (index: number, direction: 'up' | 'down') => Promise<void>;
  saveCategoria: (input: Omit<Categoria, 'id' | 'createdAt' | 'updatedAt' | 'orden'> & { id?: string; orden?: number }) => Promise<void>;
  deleteCategoria: (id: string) => Promise<void>;
  moveCategoria: (index: number, direction: 'up' | 'down') => Promise<void>;
  saveTrabajo: (input: Omit<Trabajo, 'id' | 'createdAt' | 'updatedAt' | 'orden'> & { id?: string; orden?: number }) => Promise<void>;
  deleteTrabajo: (id: string) => Promise<void>;
  moveTrabajo: (index: number, direction: 'up' | 'down') => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | undefined>(undefined);

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [trabajos, setTrabajos] = useState<Trabajo[]>([]);

  const [clientesLoaded, setClientesLoaded] = useState(false);
  const [categoriasLoaded, setCategoriasLoaded] = useState(false);
  const [trabajosLoaded, setTrabajosLoaded] = useState(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);

  useEffect(() => {
    testConnection();
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        if (isAuthorizedAdminUser(user)) {
          setCurrentUser(user);
          setUnauthorizedEmail(null);
        } else {
          // Cualquier otra cuenta ve "Sin acceso" y se le cierra la sesión
          const rejectedEmail = user.email || 'Cuenta no autorizada';
          setUnauthorizedEmail(rejectedEmail);
          setCurrentUser(null);
          await firebaseSignOut(auth);
        }
      } else {
        setCurrentUser(null);
      }
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  const isAdmin = isAuthorizedAdminUser(currentUser);

  // Suscripción inmediata a Firestore (sin esperar ni mostrar datos de prueba eliminados):
  // - Público: consulta estrictamente con where('visible', '==', true) según las reglas de Firestore.
  // - Admin autenticado: consulta todos los documentos para poder gestionar visibles y ocultos.
  useEffect(() => {
    const clientesQuery = isAdmin
      ? collection(db, 'clientes')
      : query(collection(db, 'clientes'), where('visible', '==', true));

    const categoriasQuery = isAdmin
      ? collection(db, 'categorias')
      : query(collection(db, 'categorias'), where('visible', '==', true));

    const trabajosQuery = isAdmin
      ? collection(db, 'trabajos')
      : query(collection(db, 'trabajos'), where('visible', '==', true));

    const unsubClientes = onSnapshot(
      clientesQuery,
      (snap) => {
        const items: Cliente[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Cliente, 'id'>),
        }));
        items.sort((a, b) => a.orden - b.orden || a.createdAt - b.createdAt);
        setClientes(items);
        setClientesLoaded(true);
      },
      (err) => {
        setClientesLoaded(true);
        handleFirestoreError(err, OperationType.LIST, 'clientes');
      }
    );

    const unsubCategorias = onSnapshot(
      categoriasQuery,
      (snap) => {
        const items: Categoria[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Categoria, 'id'>),
        }));
        items.sort((a, b) => a.orden - b.orden || a.createdAt - b.createdAt);
        setCategorias(items);
        setCategoriasLoaded(true);
      },
      (err) => {
        setCategoriasLoaded(true);
        handleFirestoreError(err, OperationType.LIST, 'categorias');
      }
    );

    const unsubTrabajos = onSnapshot(
      trabajosQuery,
      (snap) => {
        const items: Trabajo[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Trabajo, 'id'>),
        }));
        items.sort((a, b) => a.orden - b.orden || b.createdAt - a.createdAt);
        setTrabajos(items);
        setTrabajosLoaded(true);
      },
      (err) => {
        setTrabajosLoaded(true);
        handleFirestoreError(err, OperationType.LIST, 'trabajos');
      }
    );

    return () => {
      unsubClientes();
      unsubCategorias();
      unsubTrabajos();
    };
  }, [isAdmin]);

  const loading = !clientesLoaded || !categoriasLoaded || !trabajosLoaded;

  const signInAdmin = async () => {
    setUnauthorizedEmail(null);
    const result = await signInWithPopup(auth, googleProvider);
    if (!isAuthorizedAdminUser(result.user)) {
      const rejected = result.user.email || 'Cuenta no autorizada';
      setUnauthorizedEmail(rejected);
      await firebaseSignOut(auth);
    }
  };

  const signOutAdmin = async () => {
    setUnauthorizedEmail(null);
    await firebaseSignOut(auth);
  };

  const seedInitialDataToFirestore = async () => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      for (const c of INITIAL_CLIENTES) {
        const { id, ...data } = c;
        batch.set(doc(db, 'clientes', id), data);
      }
      for (const cat of INITIAL_CATEGORIAS) {
        const { id, ...data } = cat;
        batch.set(doc(db, 'categorias', id), data);
      }
      for (const t of INITIAL_TRABAJOS) {
        const { id, ...data } = t;
        batch.set(doc(db, 'trabajos', id), data);
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
    }
  };

  const saveCliente = async (
    input: Omit<Cliente, 'id' | 'createdAt' | 'updatedAt' | 'orden'> & { id?: string; orden?: number }
  ) => {
    const now = Date.now();
    const existing = clientes.find((c) => c.id === input.id);
    const cleanSlug = slugify(input.slug || input.nombre);
    const docId = input.id || `cli-${cleanSlug}-${now.toString(36)}`;

    const payload: Omit<Cliente, 'id'> = {
      nombre: input.nombre.trim().slice(0, 120),
      slug: cleanSlug.slice(0, 120),
      fotoUrl: input.fotoUrl.trim().slice(0, 1000),
      perfilUrl: (input.perfilUrl || '').trim().slice(0, 1000),
      descripcion: (input.descripcion || '').trim().slice(0, 1000),
      testimonios: (input.testimonios || []).slice(0, 20).map((t) => ({
        texto: t.texto.trim().slice(0, 600),
        autor: (t.autor || '').trim().slice(0, 120),
      })),
      visible: Boolean(input.visible),
      orden: existing ? existing.orden : input.orden ?? clientes.length + 1,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    if (!isAdmin) {
      setClientes((prev) => {
        const idx = prev.findIndex((c) => c.id === docId);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { id: docId, ...payload };
          return copy;
        }
        return [...prev, { id: docId, ...payload }];
      });
      return;
    }

    try {
      if (existing) {
        const { createdAt, ...updateFields } = payload;
        await updateDoc(doc(db, 'clientes', docId), updateFields);
      } else {
        await setDoc(doc(db, 'clientes', docId), payload);
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existing ? OperationType.UPDATE : OperationType.CREATE,
        `clientes/${docId}`
      );
    }
  };

  const deleteCliente = async (id: string) => {
    if (!isAdmin) {
      setClientes((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'clientes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `clientes/${id}`);
    }
  };

  const moveCliente = async (index: number, direction: 'up' | 'down') => {
    const reordered = reorderList(clientes, index, direction);
    if (!isAdmin) {
      setClientes(reordered);
      return;
    }
    try {
      const batch = writeBatch(db);
      const now = Date.now();
      for (const item of reordered) {
        batch.update(doc(db, 'clientes', item.id), {
          orden: item.orden,
          updatedAt: now,
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'clientes');
    }
  };

  const saveCategoria = async (
    input: Omit<Categoria, 'id' | 'createdAt' | 'updatedAt' | 'orden'> & { id?: string; orden?: number }
  ) => {
    const now = Date.now();
    const existing = categorias.find((c) => c.id === input.id);
    const cleanSlug = slugify(input.slug || input.nombre);
    const docId = input.id || `cat-${cleanSlug}-${now.toString(36)}`;

    const payload: Omit<Categoria, 'id'> = {
      nombre: input.nombre.trim().slice(0, 100),
      slug: cleanSlug.slice(0, 100),
      visible: Boolean(input.visible),
      orden: existing ? existing.orden : input.orden ?? categorias.length + 1,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    if (!isAdmin) {
      setCategorias((prev) => {
        const idx = prev.findIndex((c) => c.id === docId);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { id: docId, ...payload };
          return copy;
        }
        return [...prev, { id: docId, ...payload }];
      });
      return;
    }

    try {
      if (existing) {
        const { createdAt, ...updateFields } = payload;
        await updateDoc(doc(db, 'categorias', docId), updateFields);
      } else {
        await setDoc(doc(db, 'categorias', docId), payload);
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existing ? OperationType.UPDATE : OperationType.CREATE,
        `categorias/${docId}`
      );
    }
  };

  const deleteCategoria = async (id: string) => {
    if (!isAdmin) {
      setCategorias((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'categorias', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `categorias/${id}`);
    }
  };

  const moveCategoria = async (index: number, direction: 'up' | 'down') => {
    const reordered = reorderList(categorias, index, direction);
    if (!isAdmin) {
      setCategorias(reordered);
      return;
    }
    try {
      const batch = writeBatch(db);
      const now = Date.now();
      for (const item of reordered) {
        batch.update(doc(db, 'categorias', item.id), {
          orden: item.orden,
          updatedAt: now,
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'categorias');
    }
  };

  const saveTrabajo = async (
    input: Omit<Trabajo, 'id' | 'createdAt' | 'updatedAt' | 'orden'> & { id?: string; orden?: number }
  ) => {
    const now = Date.now();
    const existing = trabajos.find((t) => t.id === input.id);
    const cleanSlug = slugify(input.titulo);
    const docId = input.id || `trab-${cleanSlug}-${now.toString(36)}`;

    const safeImagenes = (input.imagenesUrls.length > 0 ? input.imagenesUrls : [input.archivoUrl])
      .map((u) => u.trim().slice(0, 1000))
      .filter(Boolean)
      .slice(0, 20);

    const primaryUrl = input.archivoUrl.trim().slice(0, 1000) || safeImagenes[0];
    const ytId = input.tipo === 'video' ? extractYouTubeId(primaryUrl) : null;
    const resolvedVideoOrigen =
      input.tipo === 'video'
        ? input.videoOrigen === 'youtube' || ytId
          ? 'youtube'
          : input.videoOrigen === 'tiktok' || isTikTokUrl(primaryUrl)
            ? 'tiktok'
            : 'mp4'
        : undefined;
    const ytMaxThumb = ytId ? getYouTubeThumbnailUrl(ytId) : '';
    const ytFallbackThumb = ytId ? getYouTubeFallbackThumbnailUrl(ytId) : '';
    const trimmedPortada = input.portadaUrl.trim();
    const shouldUseAutoYtThumb =
      resolvedVideoOrigen === 'youtube' &&
      ytId &&
      (!trimmedPortada || isAutoYouTubeThumbnailUrl(trimmedPortada));

    let safePortada =
      input.tipo === 'video'
        ? resolvedVideoOrigen === 'tiktok'
          ? trimmedPortada.slice(0, 1000)
          : resolvedVideoOrigen === 'youtube'
            ? (trimmedPortada || ytMaxThumb).slice(0, 1000)
            : (trimmedPortada || primaryUrl).slice(0, 1000)
        : (trimmedPortada || primaryUrl).slice(0, 1000);

    // Si es miniatura automática de YouTube, probar maxresdefault y caer a mqdefault si devuelve 120x90 o falla
    if (shouldUseAutoYtThumb) {
      const measuredMax = await measureImageDimensions(ytMaxThumb);
      if (measuredMax && measuredMax.width > 120 && measuredMax.height > 90) {
        safePortada = ytMaxThumb;
      } else {
        safePortada = ytFallbackThumb;
      }
    }

    // Guardar 1280x720 (o 720x1280 para Shorts) en YouTube; en el resto detectar dimensiones reales
    let portadaWidth: number | undefined;
    let portadaHeight: number | undefined;

    if (resolvedVideoOrigen === 'youtube') {
      const ytDims = getYouTubeCardDimensions(primaryUrl);
      portadaWidth = ytDims.width;
      portadaHeight = ytDims.height;
    } else {
      portadaWidth =
        safePortada &&
        typeof input.portadaWidth === 'number' &&
        input.portadaWidth > 0 &&
        input.portadaWidth <= 20000
          ? Math.round(input.portadaWidth)
          : undefined;
      portadaHeight =
        safePortada &&
        typeof input.portadaHeight === 'number' &&
        input.portadaHeight > 0 &&
        input.portadaHeight <= 20000
          ? Math.round(input.portadaHeight)
          : undefined;

      if (safePortada && (!portadaWidth || !portadaHeight)) {
        if (
          existing &&
          existing.portadaUrl === safePortada &&
          existing.portadaWidth &&
          existing.portadaHeight
        ) {
          portadaWidth = existing.portadaWidth;
          portadaHeight = existing.portadaHeight;
        } else {
          const measured = await measureImageDimensions(safePortada);
          if (measured) {
            portadaWidth = measured.width;
            portadaHeight = measured.height;
          }
        }
      }
    }

    const payload: Omit<Trabajo, 'id'> = {
      titulo: input.titulo.trim().slice(0, 160),
      tipo: input.tipo,
      ...(resolvedVideoOrigen ? { videoOrigen: resolvedVideoOrigen } : {}),
      archivoUrl: primaryUrl,
      imagenesUrls: safeImagenes,
      portadaUrl: safePortada,
      ...(portadaWidth && portadaHeight ? { portadaWidth, portadaHeight } : {}),
      descripcion: (input.descripcion || '').trim().slice(0, 1000),
      perteneceTipo: input.perteneceTipo,
      clienteId: input.perteneceTipo === 'cliente' ? input.clienteId.trim().slice(0, 128) : '',
      categoriaId: input.perteneceTipo === 'categoria' ? input.categoriaId.trim().slice(0, 128) : '',
      visible: Boolean(input.visible),
      destacado: Boolean(input.destacado),
      orden: existing ? existing.orden : input.orden ?? trabajos.length + 1,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    if (!isAdmin) {
      setTrabajos((prev) => {
        const idx = prev.findIndex((t) => t.id === docId);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { id: docId, ...payload };
          return copy;
        }
        return [...prev, { id: docId, ...payload }];
      });
      return;
    }

    try {
      if (existing) {
        const { createdAt, ...updateFields } = payload;
        await updateDoc(doc(db, 'trabajos', docId), updateFields);
      } else {
        await setDoc(doc(db, 'trabajos', docId), payload);
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existing ? OperationType.UPDATE : OperationType.CREATE,
        `trabajos/${docId}`
      );
    }
  };

  const deleteTrabajo = async (id: string) => {
    if (!isAdmin) {
      setTrabajos((prev) => prev.filter((t) => t.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'trabajos', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `trabajos/${id}`);
    }
  };

  const moveTrabajo = async (index: number, direction: 'up' | 'down') => {
    const reordered = reorderList(trabajos, index, direction);
    if (!isAdmin) {
      setTrabajos(reordered);
      return;
    }
    try {
      const batch = writeBatch(db);
      const now = Date.now();
      for (const item of reordered) {
        batch.update(doc(db, 'trabajos', item.id), {
          orden: item.orden,
          updatedAt: now,
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'trabajos');
    }
  };

  return (
    <PortfolioContext.Provider
      value={{
        clientes,
        categorias,
        trabajos,
        loading,
        usingDemoFallback: false,
        currentUser,
        authReady,
        isAdmin,
        unauthorizedEmail,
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
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio debe usarse dentro de un PortfolioProvider');
  }
  return ctx;
}
