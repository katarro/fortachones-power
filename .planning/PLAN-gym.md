# PLAN — Fortachones Power (app de rutinas de gimnasio)

Estado: plan aprobado. Fase 0 implementada, pendiente de aprobacion de la muestra /estilo por el usuario.

## 0. Contexto verificado

- `package.json`: next 16.5.1, react 19.3.1, tailwindcss 4.3.3 (con `@tailwindcss/turbopack`), eslint 10, TS strict ya activo. No hay Supabase, Zod, Recharts ni next-themes instalados. No hay `src/`; `app/` está en la raíz y el alias es `@/* -> ./*`.
- `next.config.ts` tiene `cacheComponents: true` y `partialPrefetching: true` (este último requiere el primero).
- Docs locales de Next 16 (`node_modules/next/dist/docs`):
  - `middleware` está **deprecado**: ahora es `proxy.ts` con `export function proxy` y runtime Node por defecto. Solo debe hacer comprobaciones optimistas; la autorización real va en una capa de acceso a datos (DAL).
  - Con Cache Components, leer `cookies()` (el cliente Supabase de servidor lo hace) **fuera de `<Suspense>` da error de build**. Los layouts no deben hacer `await` de la sesión a nivel superior.
  - Formularios: Server Actions + Zod + `useActionState`; tras mutar se usa `refresh()` / `revalidatePath`.
  - Flash de tema: script inline en `<head>` + `suppressHydrationWarning` en `<html>` (es lo que hace next-themes).
- Supabase (docs actuales + changelog):
  - Variables de entorno `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; `createServerClient`/`createBrowserClient` con `getAll`/`setAll`. La sesión se verifica con `auth.getClaims()`, nunca con `getSession()`.
  - **Cambio que rompe compatibilidad (2026-04-28):** las tablas nuevas de `public` ya no se exponen solas a la Data API, así que hacen falta `GRANT` explícitos a `authenticated`.
  - **2026-06-03:** en el plan Free con SMTP por defecto no se pueden editar las plantillas de email. Esto afecta al flujo de confirmación (ver Riesgos).

## 1. Fases

Al cerrar cada fase se ejecutan `npm run lint`, `npm run typecheck` y `npm test`, y se entrega un "Cómo probar". Después de la fase 0 se espera aprobación.

| Fase | Alcance | Criterios de aceptación | Cómo probar |
|---|---|---|---|
| **0. Base + muestra de estilo** | Mover a `src/`, instalar dependencias fijadas, tokens, fuentes, ThemeProvider, Button/Input/NumberStepper/Card/Chart, página `/estilo` | Selector Claro/Oscuro/Sistema persistente; sin flash al recargar; todos los componentes y variantes en ambos temas; gráfico de ejemplo; botones ≥44px; sin scroll horizontal a 360px; test de contraste AA sobre los tokens pasa | `npm run dev` → `/estilo`; recargar con tema oscuro y CPU 6x más lenta (no debe parpadear); DevTools a 360/430/1280 px; `npm test` (contrast.test) |
| **1. Registro y login** | Migración 0001 (profiles + trigger), clientes Supabase, `proxy.ts`, DAL `requireUser`, páginas Crear cuenta / Entrar / Recuperar / Nueva contraseña, ruta `/auth/confirm`, Salir, shell con navegación inferior | Registro con nombre, email, contraseña y confirmación (Zod: email válido, ≥8 caracteres, coinciden); email de confirmación; se crea el perfil automáticamente; errores en español (email ya usado, credenciales inválidas, email no confirmado, límite de envíos); `/hoy` sin sesión redirige a `/entrar?next=`; logout limpia la sesión | Crear cuenta → email → enlace → llega a `/hoy` autenticado; comprobar la fila en `profiles`; probar login con contraseña incorrecta; recuperar contraseña de punta a punta; tests de schemas y del mapeo de errores |
| **2. Ejercicios** | Migración 0002, CRUD + archivar/restaurar | Listar activos (con filtro "archivados"), crear, editar y archivar; nombre único por usuario entre los activos; validación en servidor; otro usuario no ve nada | Crear 3 ejercicios, editar uno, archivarlo, ver el filtro; segundo usuario ve la lista vacía; tests de casos de uso con repositorio en memoria; test RLS (pgTAP) |
| **3. Rutinas** | Migración 0003, rutina por día de la semana con ejercicios ordenados | Crear rutina, asignarla a un día L-D, agregar, quitar y reordenar ejercicios (solo activos); objetivos heredados del ejercicio | Armar Lunes/Miércoles/Viernes; ver orden; tests de reglas (sin duplicados, día único) |
| **4. Registro de entrenamiento** | Migración 0004, pantalla Hoy: iniciar sesión de entrenamiento desde la rutina del día o libre; series con reps/kg, +/-, repetir anterior, dropsets, editar y borrar | Teclado numérico (`inputMode` decimal/numeric); +/- con paso configurable; "Repetir serie" precarga valores; agregar y quitar dropsets en una serie; borrar una serie borra sus drops; fecha local de Santiago calculada en el servidor | Registrar un entrenamiento en móvil (o emulación) de 3 ejercicios con un dropset; editar y borrar; tests de dominio (volumen, siguiente posición, repetir) y del hook del formulario |
| **5. Semana actual** | Vista lunes-domingo (America/Santiago): planificado vs realizado por día | Lunes correcto incluso a las 23:30 del domingo en Chile y en el cambio de horario; marca hecho/parcial/pendiente; hoy destacado | Tests unitarios de `getWeekRange` con fechas fijas (incl. cambios DST abril/septiembre); revisión visual |
| **6. Progreso** | Gráfico semanal por ejercicio: peso máximo (línea) y volumen (barras) | Selector de ejercicio; semanas sin datos se muestran como vacío, no como cero; leyenda y patrones distinguibles sin color; contraste ≥3:1 en ambos temas; estado vacío | Datos de prueba de 6 semanas (seed); tests de agregación; revisión visual en ambos temas |
| **7. Detalle de ejercicio** | Historial por sesión, última marca, récord | Récord = mayor peso (desempate por reps); última marca = mejor serie de la última sesión; historial paginado; 404 si no es tuyo o no existe | Navegar desde Ejercicios y Progreso; tests de `computeRecord`/`lastMark`; URL de otro usuario → 404 |

## 2. Modelo de datos (Postgres / Supabase)

Migraciones SQL versionadas en `supabase/migrations/` (se crean con `supabase migration new`, nunca con nombres inventados). Convenciones:
- PK `uuid default gen_random_uuid()`.
- `user_id uuid not null default auth.uid()`.
- `created_at`/`updated_at timestamptz default now()`, con `updated_at` mantenido por trigger.
- `CHECK` en el servidor, reflejados en Zod.

**Aislamiento:** cada tabla hija lleva `user_id` y una **FK compuesta `(parent_id, user_id) → parent(id, user_id)`** (el padre declara `unique (id, user_id)`). Así un usuario no puede colgar datos de una fila ajena, porque las FK no pasan por RLS.

| Tabla | Columnas | Constraints / FKs | Índices |
|---|---|---|---|
| `profiles` | `id uuid pk → auth.users(id) on delete cascade`, `display_name text not null`, timestamps | `char_length(display_name) between 1 and 60` | (pk) |
| `exercises` | `id`, `user_id → profiles(id) cascade`, `name text`, `muscle_group text`, `target_sets smallint`, `target_reps smallint`, `archived_at timestamptz null`, timestamps | nombre 1-80; `muscle_group in (...)` (lista cerrada, ver preguntas); sets 1-20; reps 1-100; `unique (id,user_id)` | `unique (user_id, lower(name)) where archived_at is null`; `(user_id, archived_at)` |
| `routines` | `id`, `user_id`, `name text`, `weekday smallint null` (ISO 1=lunes..7), timestamps | nombre 1-60; `weekday between 1 and 7`; `unique (id,user_id)` | `unique (user_id, weekday) where weekday is not null`; `(user_id)` |
| `routine_exercises` | `id`, `user_id`, `routine_id`, `exercise_id`, `position smallint`, `target_sets/target_reps smallint null` (override opcional) | FK compuestas a routines (cascade) y exercises (restrict); `unique (routine_id, exercise_id)`; `unique (routine_id, position) deferrable initially deferred` | `(routine_id)`, `(exercise_id)`, `(user_id)` |
| `workout_sessions` | `id`, `user_id`, `routine_id null`, `performed_on date not null` (fecha local de Santiago), `started_at timestamptz`, `notes text null`, timestamps | FK `(routine_id,user_id)` on delete set null (solo `routine_id`); `unique (id,user_id)` | `(user_id, performed_on desc)`; `(routine_id)` |
| `workout_sets` | `id`, `user_id`, `session_id`, `exercise_id`, `position smallint`, `reps smallint`, `weight_kg numeric(6,2)`, timestamps | FK compuestas: session (cascade), exercise (restrict); reps 1-999; peso 0-999.99; `unique (session_id, exercise_id, position) deferrable`; `unique (id,user_id)` | `(session_id)`; `(user_id, exercise_id, created_at desc)` (progreso, historial) |
| `set_drops` (dropsets) | `id`, `user_id`, `set_id`, `position smallint`, `reps`, `weight_kg`, timestamps | FK compuesta a `workout_sets` cascade; position 1-10; mismos checks; `unique (set_id, position)` | `(set_id)`, `(user_id)` |

- **Trigger de perfil:** función `private.handle_new_user()` `security definer set search_path = ''` en el esquema **no expuesto** `private`, `after insert on auth.users`. Inserta `profiles(id, display_name)` con `coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''), split_part(new.email,'@',1))`. Ese metadato solo se usa para mostrar el nombre, nunca para autorizar. Se hace `revoke execute` a public/anon/authenticated.
- **Archivado:** soft-delete con `archived_at`. Un ejercicio archivado sigue en el historial y en el progreso, desaparece de los selectores y queda fuera de "planificado" (ver pregunta). No hay `DELETE` desde la UI. La FK `restrict` impide perder historial.
- **Semana:** `performed_on` se calcula en el servidor con `Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago'})`, sin depender de la fecha del cliente. `date_trunc('week', performed_on)` sobre un `date` devuelve el lunes ISO. Dominio puro en `shared/lib/dates/santiago.ts`: `todayInSantiago()`, `weekRange(date)`.
- **Progreso:** función SQL `public.exercise_weekly_progress(p_exercise_id uuid, p_weeks int)`, `security invoker`, `stable`, `set search_path=''`. Devuelve `week_start date, max_weight numeric, volume numeric`. El volumen es `Σ reps*kg` de series y drops. Respeta RLS por ser invoker. Alternativa: agregar en TypeScript (decidir en la fase 6).
- **RLS:** `enable row level security` en las 7 tablas. Políticas separadas por operación, `to authenticated`, con `(select auth.uid()) = user_id`; en `profiles`, `= id`. UPDATE lleva `using` y `with check`.
  - `profiles`: solo select y update propios; sin insert (lo hace el trigger) ni delete (cascade).
  - Resto: select/insert/update/delete propios.
  - `anon`: sin acceso.
- **Grants (obligatorios por el cambio de 2026):** `grant select, insert, update, delete on <tablas> to authenticated;` `revoke all on <tablas> from anon;` `grant execute on function exercise_weekly_progress to authenticated`.
- **Verificación:** tests pgTAP en `supabase/tests/` (usuario A no ve, edita ni referencia filas de B; el trigger crea el perfil) + `supabase db advisors` antes de cerrar cada migración.
- Tipos: `supabase gen types typescript` → `src/shared/lib/supabase/database.types.ts`.

## 3. Estructura de carpetas (Screaming Architecture)

```
src/
  app/                              # solo enrutamiento; nada de lógica
    layout.tsx                      # html lang="es", fuentes, ThemeProvider
    estilo/page.tsx                 # fase 0
    (public)/entrar | crear-cuenta | recuperar | nueva-clave /page.tsx
    auth/confirm/route.ts           # verifyOtp(token_hash) o exchangeCodeForSession(code)
    (app)/layout.tsx                # BottomNav estático + <Suspense> para lo que lee sesión
    (app)/hoy | semana | ejercicios | ejercicios/[id] | rutinas | progreso /page.tsx
  proxy.ts                          # refresca la sesión + redirección optimista
  modules/
    auth/        domain/ (schemas Zod, authErrors.ts: código→mensaje ES)
                 application/ (signUp, signIn, signOut, requestReset, updatePassword: dependen de AuthGateway)
                 infrastructure/ (SupabaseAuthGateway.ts, requireUser.ts = DAL con getClaims)
                 presentation/ (actions.ts 'use server', components/SignUpForm…)
    exercises/   domain/ (Exercise.ts, exercise.schema.ts, MuscleGroup.ts, ExerciseRepository.ts ← interfaz)
                 application/ (listExercises, createExercise, updateExercise, archiveExercise, restoreExercise)
                 infrastructure/ (SupabaseExerciseRepository.ts, exerciseMapper.ts)
                 presentation/ (actions.ts, components/ExerciseForm, ExerciseList…)
    routines/    mismo patrón (RoutineRepository, reorder, assignWeekday)
    workouts/    domain/ (WorkoutSession, WorkoutSet, SetDrop, volume.ts, nextPosition.ts, repeatPrevious.ts)
                 application/ (startSession, logSet, editSet, deleteSet, addDrop, removeDrop, getCurrentWeek)
                 infrastructure/ (SupabaseWorkoutRepository)
                 presentation/ (SetLogger, SetRow, DropList, hooks/useSetDraft)
    progress/    domain/ (WeeklyPoint, computeRecord, lastMark)
                 application/ (getWeeklyProgress, getExerciseDetail)
                 infrastructure/ (SupabaseProgressRepository → rpc)
                 presentation/ (ProgressChart, ExerciseHistory)
  shared/
    ui/          Button, Input, NumberStepper, Card, Chart, Badge, BottomNav, ThemeToggle, FieldError
    theme/       ThemeProvider.tsx ('use client', next-themes), tokens documentados
    lib/supabase/ server.ts, client.ts, proxy.ts (updateSession), database.types.ts
    lib/dates/   santiago.ts
    lib/result.ts  Result<T,E> + ActionState
    config/env.ts  validación Zod de las variables de entorno
  styles/globals.css                # @theme + tokens (único lugar con colores)
supabase/ migrations/ tests/ seed.sql config.toml
```

- **Inversión de dependencias:** los casos de uso reciben su puerto por parámetro, por ejemplo `createExercise(deps: { repo: ExerciseRepository; userId: string }, input)`. `actions.ts` es la raíz de composición: `requireUser()` → `createServerClient` → `new SupabaseExerciseRepository(client)` → caso de uso. En los tests se usa un repositorio en memoria.
- **Lecturas:** las páginas Server Component llaman directamente a un caso de uso (sin `fetch` a `/api`) dentro de `<Suspense>`.
- **Escrituras:** Server Actions con Zod (`safeParse`) que devuelven `ActionState`.
- **Route Handlers:** solo `/auth/confirm`.
- **Client Components:** solo formularios, steppers, selector de tema, gráfico y navegación con estado activo (`usePathname`).

## 4. Decisiones técnicas

- **Tokens de tema** (CSS vars en `globals.css`, expuestas vía `@theme inline` para clases como `bg-bg`, `text-fg`, `border-border`, `bg-accent`):
  - Tokens: `--bg --fg --surface --surface-2 --border --muted-fg --accent --accent-fg --danger --success --focus --shadow-hard --chart-1 --chart-2 --chart-grid --grain-opacity`.
  - Dark (por defecto): bg `#0D0D0D`, fg `#F2F2F2`, accent `#C6FF00`, accent-fg `#0D0D0D`.
  - Light: bg `#EDEAE0`, fg `#111111`, accent `#C81E1E`, accent-fg `#FFFFFF`.
  - Ratios calculados: rojo sobre hueso ≈ 4.76:1 (AA justo), blanco sobre rojo ≈ 5.7:1, verde sobre negro ≈ 16:1.
  - Un test unitario recalcula los ratios: ≥4.5 para texto y ≥3 para bordes y series de gráfico.
  - Los componentes solo usan clases semánticas. Una regla de ESLint (`no-restricted-syntax`) prohíbe hex y `bg-[#…]` fuera de `globals.css`.
- **next-themes:** `attribute="data-theme"`, `defaultTheme="dark"`, `enableSystem`, `disableTransitionOnChange`, `<html suppressHydrationWarning>`. La persistencia en localStorage y el script anti-flash los hace la propia librería. ThemeToggle con 3 opciones; se monta en el cliente para evitar desajustes de hidratación.
- **Estética:**
  - Bordes de 2-3px, `rounded-none`, sombra dura `4px 4px 0 var(--shadow-hard)`, que en `:active` se desplaza 2px.
  - Grano y concreto: SVG `feTurbulence` inline como data URI con opacidad baja y un token por tema.
  - Detalles stencil: etiquetas numeradas, cintas con `repeating-linear-gradient` a rayas duras (sin degradados suaves).
  - Números con `tabular-nums`.
- **Fuentes:** `next/font/google`: **Anton** para títulos (siempre en mayúsculas, latin y latin-ext para tildes y Ñ) y **Archivo** para texto (sans legible con carácter industrial). Se cargan como variables `--font-display`/`--font-sans` y sustituyen a Geist.
- **Componentes base:**
  - Variantes con `class-variance-authority` + `tailwind-merge` (versiones fijadas). Se extienden agregando entradas al mapa de variantes sin tocar la lógica (abierto/cerrado).
  - `Button`: `variant` primary/secondary/ghost/danger, `size` md (44px)/lg (56px), `loading`, `asChild` opcional.
  - `Input`: label, error, `inputMode`.
  - `NumberStepper`: controlado, `step`, `min`/`max`, botones +/- de 44px.
  - `Card`: compound component con Header/Body/Footer y variante `stamped`.
  - `Chart`: wrapper cliente de Recharts. Lee los tokens con `getComputedStyle` según `resolvedTheme`, porque `var()` no es fiable en atributos SVG.
- **Validación:** schemas Zod en `domain/*.schema.ts`, compartidos entre cliente (feedback inmediato) y servidor. **El servidor siempre revalida.** Los números del form se convierten con `z.coerce`, con coma decimal tolerada (`"62,5"`).
- **Errores:**
  - Validación → `fieldErrors` (equivale a un 400).
  - Sin sesión → `redirect('/entrar')` (401).
  - Fila inexistente o ajena (RLS devuelve vacío) → `notFound()` (404/403, indistinguibles a propósito).
  - Error inesperado → mensaje genérico en español + `console.error` en el servidor (500). `error.tsx` por segmento.
- **Variables de entorno:** `.env.example` con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `NEXT_PUBLIC_SITE_URL`. Sin service role (no hace falta). Se validan en `shared/config/env.ts` (accediendo a `process.env.NEXT_PUBLIC_*` de forma literal). `.env*.local` está en `.gitignore`.
- **Supabase SSR y protección de rutas (Next 16):**
  - `src/proxy.ts`: `updateSession` (`createServerClient` + `getClaims()`, aplica cookies y cabeceras de caché a la respuesta) y redirige a `/entrar` si no hay claims en rutas `(app)`. Matcher excluye `_next/static`, `_next/image` y assets.
  - Defensa en profundidad: `requireUser()` (DAL, `getClaims`) en cada página y acción + RLS.
  - Las páginas que leen la sesión van dentro de `<Suspense>`, que Cache Components exige. Al principio no se cachean datos de usuario (sin `use cache`).
- **Tests y calidad:**
  - Scripts: `typecheck` (`tsc --noEmit`), `lint` (`eslint`), `test` (`vitest run`), `test:db` (`supabase test db`, pgTAP), `e2e` opcional con Playwright a 390px.
  - Vitest + Testing Library + jsdom para dominio, casos de uso (repositorios en memoria), schemas, hooks (`useSetDraft`) y componentes (Button, NumberStepper).
  - Casos por acción: feliz, validación (400), sin sesión (401), recurso ajeno/inexistente (404), fallo del repositorio (500) y bordes (peso 0, coma decimal, máximos, cambio de semana y DST).
- **Dependencias nuevas** (versiones exactas al instalar; lockfile commiteado): `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `next-themes`, `recharts`, `class-variance-authority`, `tailwind-merge`, `clsx`. Dev: `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `supabase` (CLI), y `@playwright/test` opcional.

## 5. Riesgos y deuda

1. **Cache Components + sesión:** cualquier `cookies()` fuera de `<Suspense>` rompe el build, y la validación de navegación instantánea puede marcar rutas. Mitigación: patrón Suspense desde la fase 1. Si bloquea, usar `export const instant = false` por ruta (documentado en las guías de Next).
2. **Email de confirmación con plan Free/SMTP por defecto:** no se puede editar la plantilla para usar `token_hash`. `/auth/confirm` soportará ambos flujos (`code` PKCE y `token_hash`). Hay que configurar Site URL y Redirect URLs en el dashboard. El límite de envíos del SMTP por defecto es bajo (unos pocos por hora): conviene SMTP propio en producción.
3. **next-themes con React 19.3:** puede avisar por el `<script>` renderizado. Alternativa: el script inline propio de la guía de Next (fallback ya identificado).
4. **Recharts y tokens:** requiere resolver colores en el cliente y volver a renderizar al cambiar de tema.
5. **Zona horaria:** la fecha de la sesión se fija al crearla. Si el usuario entrena pasada la medianoche, cae en el día siguiente (aceptable; pregunta abajo).
6. **Migrar `app/` a `src/app/`** cambia el alias `@/*` en tsconfig.
7. Rojo de acento en el tema claro con AA justo (4.76:1): no usarlo para texto pequeño sobre `surface` si `surface` es más oscuro que el fondo.
8. Deuda observada: `layout.tsx` usa `lang="en"` y la metadata por defecto (se corrige en la fase 0). `AGENTS.md` lo regenera `next dev` (commitearlo).

## 6. Decisiones finales del usuario (cerradas)

1. Codigo en `src/` (hecho en fase 0; alias `@/*` -> `./src/*`).
2. Rutas en espanol: /hoy, /semana, /ejercicios, /progreso, /entrar, /crear-cuenta.
3. Grupo muscular: lista cerrada propuesta (Pecho, Espalda, Hombros, Biceps, Triceps, Antebrazo, Cuadriceps, Isquios, Gluteos, Pantorrilla, Core, Cardio, Otro).
4. Reps objetivo como rango (min-max): `target_reps_min`/`target_reps_max`.
5. Sin limite fijo de rutinas por semana: una rutina se asigna a uno o varios dias libremente (0..7). Cambia el modelo: tabla `routine_days(routine_id, user_id, weekday 1..7, unique(routine_id, weekday))` en vez de `routines.weekday`; se elimina el unique (user_id, weekday) de rutinas.
6. Varios entrenamientos el mismo dia: si ("Hoy" retoma la ultima abierta).
7. "Repetir serie anterior": copia la serie previa de la sesion actual; si es la primera, la del ultimo entrenamiento de ese ejercicio.
8. Paso +/- del peso configurable por usuario: `profiles.weight_step_kg numeric(4,2) not null default 2.5` (check > 0).
9. Volumen incluye dropsets; peso maximo cuenta series principales Y dropsets.
10. Record = mayor peso, desempate por reps (sin 1RM).
11. Ejercicio archivado dentro de una rutina: se oculta de lo planificado; se permite archivar.
12. Fuentes: Anton (titulos) + Archivo (texto) via next/font (hecho).
13. Sin Docker: backend en Supabase remoto (proyecto mwyfshhavnljuwtqrcci), despliegue en Vercel. Estrategia RLS sin pgTAP local: tests de integracion contra el remoto con dos usuarios reales (script/Vitest con clientes supabase-js, usuarios de prueba creados y borrados) y verificacion por SQL via MCP de Supabase (set local role authenticated + request.jwt.claims) mas `get_advisors` tras cada migracion. Se elimina `test:db` (pgTAP).
14. SMTP por defecto de Supabase (limite bajo de envios; ver riesgo 2).
15. Tests end-to-end con Playwright ademas de Vitest (se instala cuando haya flujos que probar, desde fase 1).

Riesgos 7 y 8 de la fase 0: resueltos (lang="es", metadata propia). Nota fase 0: Button sin `asChild` (no se necesita aun); @types/node subido a 24 por peer de vitest.
