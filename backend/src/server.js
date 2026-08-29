require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initSchema } = require('./db');
const apiRouter = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api', apiRouter);

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Sirve el build de React (carpeta generada por `npm run build` en /frontend).
const frontendDist = path.join(__dirname, '..', 'public');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(frontendDist, 'index.html'));
});

// Manejador de errores centralizado
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
});

initSchema()
  .then(() => {
    app.listen(PORT, () => console.log(`[server] Escuchando en el puerto ${PORT}`));
  })
  .catch((err) => {
    console.error('[server] No se pudo inicializar la base de datos:', err);
    process.exit(1);
  });
