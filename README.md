# GuisoTrack — Control de ventas de tortas de guisado

App para registrar las ventas diarias de tortas de guisado y agua fresca, y
ver en un dashboard qué guisado se vende más, qué agua es la más pedida y
cuánto se gana cada día (ingresos − costo de producción).

Pensada desde el inicio para varias sucursales: cada venta se guarda ligada
a una sucursal, así que agregar una nueva solo es dar de alta el nombre.

## Estructura

```
tortas-app/
├── backend/     API en Express + PostgreSQL
├── frontend/    Interfaz en React (Vite) + gráficos con Recharts
├── package.json Orquesta el build para Railway (un solo servicio)
└── railway.json Configuración de build/start para Railway
```

El backend sirve el build del frontend, así que en producción todo corre
como **un solo servicio web** (más simple y barato que separar dos).

## Cómo funciona

- **Registrar venta**: cada día capturas los guisados que hiciste (pueden
  ser 3, 4 o los que sean — no hay límite fijo) y las aguas, con cantidad
  vendida, precio de venta y costo de producción de cada uno.
- **Dashboard**: tortas vendidas por día, ganancia neta por día, ranking de
  guisados y aguas más vendidos (por cantidad y por ganancia que dejan).
- **Historial**: consulta o borra cualquier día ya registrado.

## Desarrollo local

Necesitas una base de datos PostgreSQL corriendo localmente o en la nube
(puedes usar Railway también para esto).

```bash
# Backend
cd backend
cp .env.example .env      # y pon ahí tu DATABASE_URL real
npm install
npm run dev                # http://localhost:3001

# Frontend (en otra terminal)
cd frontend
npm install
npm run dev                # http://localhost:5173, ya proxea /api al backend
```

El esquema de la base de datos se crea solo la primera vez que arranca el
backend (no necesitas correr nada a mano).

## Desplegar en Railway

1. **Sube el proyecto a un repo de GitHub** (o usa `railway up` desde la
   carpeta si prefieres subirlo directo desde tu compu con el CLI de
   Railway).

2. **Crea un nuevo proyecto en Railway** y elige "Deploy from GitHub repo",
   seleccionando este repositorio.

3. **Agrega una base de datos**: dentro del proyecto, click en
   "New" → "Database" → "Add PostgreSQL". Railway la crea y la deja lista
   para conectarse.

4. **Conecta la base de datos a tu servicio web**: entra a las variables
   ("Variables") del servicio de tu app y agrega:
   ```
   DATABASE_URL = ${{Postgres.DATABASE_URL}}
   ```
   (Railway te autocompleta esa referencia al escribir `${{` y elegir el
   servicio de Postgres — así quedan enlazados automáticamente.)

5. **Railway detecta `railway.json`** y usa `npm run build` para compilar
   el frontend y `npm start` para levantar el backend. No necesitas
   configurar nada más — dale a "Deploy".

6. Cuando termine, Railway te da una URL pública (algo como
   `tu-app.up.railway.app`) donde ya puedes usar la app desde tu celular
   o compu, en el puesto o donde sea.

### Agregar una sucursal nueva

Cuando abras otra sucursal, solo entra a la app, usa el botón
"+ Sucursal" en la parte de arriba, escribe el nombre, y ya puedes
empezar a registrar sus ventas por separado — el dashboard y el
historial se filtran por sucursal.

## Próximas mejoras posibles

- Login por sucursal (para que cada encargado solo vea/edite la suya)
- Exportar el historial a Excel/PDF
- Comparativo entre sucursales lado a lado
- Metas de venta diarias/semanales
