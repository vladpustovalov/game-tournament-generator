const path = require('node:path');

const express = require('express');
const cors = require('cors');

const { syncAllTournamentStatuses } = require('./services/tournamentService');

const tournamentRoutes = require('./routes/tournaments');
const participantRoutes = require('./routes/participants');
const matchRoutes = require('./routes/matches');
const statisticsRoutes = require('./routes/statistics');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Синхронизация статусов турниров при запуске.
syncAllTournamentStatuses();

// Проверка доступности backend.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// API-маршруты.
app.use('/api/tournaments', tournamentRoutes);
app.use('/api/tournaments', participantRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/statistics', statisticsRoutes);

// Путь к собранному frontend.
const frontendPath = path.resolve(__dirname, '../../frontend/dist');

// Раздача файлов сайта.
app.use(express.static(frontendPath));

// Поддержка переходов между страницами React.
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/')) {
    return next();
  }

  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) next(err);
  });
});

// Обработка серверных ошибок.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});