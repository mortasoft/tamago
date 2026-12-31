# Tamago — Mascota virtual en 3D (Web + Móvil PWA)

Aplicación web y móvil responsiva inspirada en el clásico Tamagotchi, construida en español con **Next.js (App Router + TypeScript)**, **MariaDB + Drizzle ORM**, **Google OAuth**, **Web Push (VAPID)** y lista para desplegar detrás de **Nginx Proxy Manager (`npm-network`)** sin exponer puertos al host.

## Características principales
- **Mundo 3D (Three.js)** con 5 islas para viajar (pradera, playa, bosque de setas, nieve y luna) y una Guardería. La luz sigue la hora local y la isla se gira arrastrando.
- **Mascotas con movimiento propio:** caminan, saltan, parpadean, te siguen con la mirada y reaccionan si las tocas. Cada especie se esculpe con piezas articuladas a partir de su ficha en `src/lib/world/looks.ts`.
- **6 colores para los mandos** (`Sakura`, `Cyber`, `Matcha`, `Medianoche`, `Solar`, `Cristal`). Sin WebGL se muestran los sprites originales.
- **48 criaturas evolutivas en 5 linajes** y 5 etapas (`Huevo → Bebé → Niño → Adolescente → Adulto`): Fantasía (16) y Aves, Conejos, Roedores y Cachorros (8 cada uno).
- **Indicadores completos:** Saciedad, Felicidad, Higiene (cacas acumulables), Energía/Sueño, Salud (enfermedad/medicina) y XP/Nivel.
- **Ciclo de sueño inteligente + Guardería (Pausa):** duerme automáticamente en tu horario nocturno (por defecto 22:00–07:00) para no morir mientras duermes; el botón de Pausa congela tiempo y alertas sin límite.
- **8 minijuegos:** tres clásicos y uno 3D por isla (fruta, pesca, setas, trineo y saltos lunares). Las reglas están en `src/lib/world/games/logic.ts`.
- **Carácter y vínculo:** rasgo, comida favorita, comida que rechaza e isla preferida, que se descubren jugando y cambian el cuidado.
- **Huevos y graduación:** una adulta feliz y sana puede poner hasta 2 huevos heredados (color raro en 1 de cada 4). Tras 3 días de vida adulta con buen vínculo, el jugador decide cuándo se gradúa y se muda al **Santuario**. Reglas en `src/lib/game/lifecycle.ts`.
- **Monedas, mochila y tienda:** comidas, útiles, sombreros, muebles y huevos (`src/lib/game/items.ts`). Se ganan con juegos, 3 misiones diarias y 17 logros.
- **Tiempo, estaciones y fiestas** inventados por el juego (`src/lib/game/calendar.ts`), sin pedir ubicación.
- **Cámara y álbum:** hasta 24 fotos por jugador guardadas en MariaDB, más los momentos clave de cada vida.
- **Bestiario y Memorial persistentes** entre generaciones.
- **PWA instalable**, **sonido sintetizado al vuelo (Web Audio API)**, sin archivos: música por isla de día y de noche, voz propia por especie, ambiente según el clima y volumen por separado y vibración háptica en móvil.
- **Web Push real en segundo plano** mediante un worker dedicado con cooldown de 2 horas.

---

## Despliegue en Docker + Nginx Proxy Manager

1. Copia el archivo de entorno y rellena tus valores:
   ```bash
   cp .env.example .env
   ```

2. Genera tus claves VAPID para Web Push:
   ```bash
   npx web-push generate-vapid-keys
   ```
   Pega `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y tu correo en `VAPID_SUBJECT` dentro de `.env`.

3. Configura **Google OAuth 2.0**:
   - Ve a [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → Crear credenciales → **ID de cliente de OAuth** (Aplicación web).
   - Agrega como **URI de redireccionamiento autorizado**:
     ```text
     https://tamago.tu-dominio.com/api/auth/google/callback
     ```
   - Pega `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `.env`.

4. Asegúrate de que tu red externa `npm-network` exista y levanta los contenedores de **producción**:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
   Al iniciar, `tamago-app` espera a que MariaDB esté saludable y ejecuta automáticamente las migraciones de Drizzle (`dist/migrate.mjs`). El worker no arranca hasta que la app está lista. En desarrollo con Docker ocurre lo mismo: no hace falta lanzar `pnpm db:migrate`.

5. Configura el **Proxy Host** en **Nginx Proxy Manager**:
   - Domain Name: `tamago.tu-dominio.com`
   - Scheme: `http`
   - Forward Hostname / IP: `tamago-app`
   - Forward Port: `3000`
   - Activa **Block Common Exploits**, **Websockets Support** y certificado **SSL (Force SSL)**.

---

## Desarrollo con Docker

Para levantar el entorno de desarrollo con **hot-reload**, MariaDB aislada y **sin depender de `npm-network`**:

```bash
docker compose -f docker-compose.dev.yml up --build
```

- App: `http://localhost:3000` (configurable con `DEV_APP_PORT` / `DEV_APP_URL`).
- MariaDB: `127.0.0.1:3306` (configurable con `DEV_DB_PORT`).
- Incluye el botón **"Entrar en modo desarrollo"** y el **Panel QA** (`NODE_ENV=development`).

## Desarrollo local (sin Docker)

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

En `NODE_ENV=development` aparece el botón **"Entrar en modo desarrollo"** en la pantalla de login y el **Panel QA** para adelantar tiempo, añadir XP, simular enfermedad o probar el Memorial. Ambos están bloqueados en producción (`403`).

### Scripts útiles
- `pnpm test` — tests unitarios del motor de simulación (Vitest)
- `pnpm typecheck` — verificación de tipos TypeScript
- `pnpm build` — compilación standalone de Next.js
- `pnpm build:scripts` — empaqueta `dist/migrate.mjs` y `dist/push-worker.mjs`
- `pnpm db:generate` — genera nuevas migraciones SQL con Drizzle
- `pnpm icons:generate` — regenera los iconos PNG de la PWA
