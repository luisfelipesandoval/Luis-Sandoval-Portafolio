# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default Deny**: Todo documento fuera de `/clientes/{clienteId}`, `/categorias/{categoriaId}` y `/trabajos/{trabajoId}` tiene lectura y escritura bloqueadas (`allow read, write: if false`).
2. **Lectura Pública Condicionada (`visible == true`)**: Cualquier visitante (autenticado o no) puede leer (`get` y `list`) únicamente documentos donde `resource.data.visible == true`. Las consultas del cliente deben filtrar con `where('visible', '==', true)`. El administrador verificado puede leer todos los documentos (`visible == true` o `visible == false`).
3. **Escritura Exclusiva de Administrador Verificado**: Solo el usuario autenticado con `request.auth.token.email_verified == true` y `request.auth.token.email == 'chat.gpt.sandoval@gmail.com'` puede crear, actualizar o eliminar documentos en `clientes`, `categorias` y `trabajos`.
4. **Exclusión Mutua Cliente vs Categoría en Trabajos**: Todo documento en `/trabajos/{trabajoId}` debe tener `perteneceTipo == 'cliente'` (con `clienteId` no vacío y `categoriaId == ''`) o `perteneceTipo == 'categoria'` (con `categoriaId` no vacío y `clienteId == ''`).
5. **Inmutabilidad de Creación**: El campo `createdAt` no puede modificarse durante `update`.
6. **Límites Volumétricos y Anti-Poisoning**: Todos los IDs cumplen `^[a-zA-Z0-9_\-]+$` con longitud `<= 128`, todas las cadenas tienen límite `.size()`, y las listas (`testimonios`, `imagenesUrls`) están acotadas a un máximo de 20 elementos.

## 2. The "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Write**: `auth = null` intentando crear un documento en `/clientes/c1`.
2. **Unverified Admin Email Spoof**: `auth = { email: 'chat.gpt.sandoval@gmail.com', email_verified: false }` intentando crear en `/clientes/c1`.
3. **Non-Admin Verified User Write**: `auth = { email: 'intruso@gmail.com', email_verified: true }` intentando editar `/trabajos/t1`.
4. **Public Read of Hidden Document (`visible: false`)**: `auth = null` intentando leer (`get` o `list`) un trabajo con `visible == false`.
5. **Shadow Field Injection on Cliente**: Admin enviando un campo fantasma `isAdmin: true` en `/clientes/c1`.
6. **ID Poisoning Attack**: Admin intentando crear un documento con ID de 300 caracteres o caracteres especiales inválidos.
7. **String Size Overflow ("Denial of Wallet")**: Admin enviando `descripcion` de 5000 caracteres (> 1000 max) en `/trabajos/t1`.
8. **Unbounded Array Attack**: Admin enviando 50 URLs en `imagenesUrls` (> 20 max) en `/trabajos/t1`.
9. **Orphan Dual Ownership on Trabajo**: Admin enviando `perteneceTipo: 'cliente'` pero con `clienteId: ''` o con `categoriaId: 'cat1'` simultáneamente.
10. **Missing Video Cover Image**: Admin enviando un trabajo con `tipo: 'video'` y `portadaUrl: ''`.
11. **Immutable `createdAt` Tampering on Update**: Admin intentando cambiar `createdAt` al actualizar `/categorias/cat1`.
12. **Value Type Poisoning on Update**: Admin intentando actualizar `visible` con un string `"true"` en lugar de un booleano.
