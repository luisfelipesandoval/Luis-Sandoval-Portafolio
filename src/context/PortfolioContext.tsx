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
import { reorderList, slugify } from '../utils/portfolioLogic';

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
  const [fsClientes, setFsClientes] = useState<Cliente[]>([]);
  const [fsCategorias, setFsCategorias] = useState<Categoria[]>([]);
  const [fsTrabajos, setFsTrabajos] = useState<Trabajo[]>([]);
  const [hasLoadedFirestore, setHasLoadedFirestore] = useState(false);

  const [localClientes, setLocalClientes] = useState<Cliente[]>(INITIAL_CLIENTES);
  const [localCategorias, setLocalCategorias] = useState<Categoria[]>(INITIAL_CATEGORIAS);
  const [localTrabajos, setLocalTrabajos] = useState<Trabajo[]>(INITIAL_TRABAJOS);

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

  // Suscripción a Firestore:
  // - Público: consulta estrictamente con where('visible', '==', true) según las reglas de Firestore.
  // - Admin autenticado: consulta todos los documentos para poder gestionar visibles y ocultos.
  useEffect(() => {
    if (!authReady) return;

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
        setFsClientes(items);
        setHasLoadedFirestore(true);
      },
      (err) => {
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
        setFsCategorias(items);
        setHasLoadedFirestore(true);
      },
      (err) => {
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
        setFsTrabajos(items);
        setHasLoadedFirestore(true);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'trabajos');
      }
    );

    return () => {
      unsubClientes();
      unsubCategorias();
      unsubTrabajos();
    };
  }, [authReady, isAdmin]);

  // Si Firestore aún no tiene documentos guardados, mostramos los datos de muestra iniciales
  const hasFirestoreData =
    fsClientes.length > 0 || fsCategorias.length > 0 || fsTrabajos.length > 0;

  const clientes = hasFirestoreData ? fsClientes : localClientes;
  const categorias = hasFirestoreData ? fsCategorias : localCategorias;
  const trabajos = hasFirestoreData ? fsTrabajos : localTrabajos;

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
      // Actualización en memoria para pruebas locales sin sesión
      setLocalClientes((prev) => {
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
      if (!hasFirestoreData) {
        await seedInitialDataToFirestore();
      }
      if (existing && fsClientes.some((c) => c.id === docId)) {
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
      setLocalClientes((prev) => prev.filter((c) => c.id !== id));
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
      setLocalClientes(reordered);
      return;
    }
    try {
      if (!hasFirestoreData) {
        await seedInitialDataToFirestore();
      }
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
      setLocalCategorias((prev) => {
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
      if (!hasFirestoreData) {
        await seedInitialDataToFirestore();
      }
      if (existing && fsCategorias.some((c) => c.id === docId)) {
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
      setLocalCategorias((prev) => prev.filter((c) => c.id !== id));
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
      setLocalCategorias(reordered);
      return;
    }
    try {
      if (!hasFirestoreData) {
        await seedInitialDataToFirestore();
      }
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
    const safePortada =
      input.tipo === 'video'
        ? input.portadaUrl.trim().slice(0, 1000)
        : (input.portadaUrl.trim() || primaryUrl).slice(0, 1000);

    const payload: Omit<Trabajo, 'id'> = {
      titulo: input.titulo.trim().slice(0, 160),
      tipo: input.tipo,
      archivoUrl: primaryUrl,
      imagenesUrls: safeImagenes,
      portadaUrl: safePortada,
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
      setLocalTrabajos((prev) => {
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
      if (!hasFirestoreData) {
        await seedInitialDataToFirestore();
      }
      if (existing && fsTrabajos.some((t) => t.id === docId)) {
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
      setLocalTrabajos((prev) => prev.filter((t) => t.id !== id));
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
      setLocalTrabajos(reordered);
      return;
    }
    try {
      if (!hasFirestoreData) {
        await seedInitialDataToFirestore();
      }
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
        loading: !hasLoadedFirestore && !authReady,
        usingDemoFallback: !hasFirestoreData,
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
