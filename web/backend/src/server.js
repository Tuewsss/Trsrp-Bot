const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const express = require('express');
const cors = require('cors');
const rotas = require('./rotas');

const app = express();
const PORTA = Number(process.env.PORT) || 3001;

// Quais sites podem chamar a API (o front em desenvolvimento e o endereço final)
const origens = (process.env.ORIGENS || 'http://localhost:5173').split(',').map((s) => s.trim());
app.use(cors({ origin: origens }));

// Cache curtinho: os dados mudam pouco e isso alivia o servidor
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'public, max-age=30');
  next();
});
app.use('/api', rotas);

// Se o front já foi compilado (npm run build no frontend), a API também serve o site.
// Assim dá pra hospedar tudo num lugar só.
const pastaSite = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(pastaSite)) {
  app.use(express.static(pastaSite, { extensions: ['html'] }));
  console.log('Servindo o site compilado de web/frontend/dist');
}

app.use((_req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ erro: 'Erro interno' });
});

app.listen(PORTA, () => console.log(`API rodando em http://localhost:${PORTA}/api`));
