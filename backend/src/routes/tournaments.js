const express = require('express');
const crypto = require('node:crypto');

const db = require('../db');
const { getTournament, syncTournamentStatus } = require('../services/tournamentService');
const { generateBracket, getBracket } = require('../services/bracket');
const { getTournamentStatistics } = require('../services/statistics');

const router = express.Router();

// Получение списка турниров
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT id FROM tournaments ORDER BY rowid DESC
  `).all();

  res.json(rows.map(row => getTournament(row.id)));
});

// Создание турнира
router.post('/', (req, res) => {
  const { title, game } = req.body;
  const participantsCount = Number(req.body.participantsCount);

  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof game !== 'string' ||
    !game.trim() ||
    !Number.isInteger(participantsCount) ||
    participantsCount < 2 ||
    participantsCount > 64
  ) {
    return res.status(400).json({
      error: 'Некорректные данные турнира'
    });
  }

  const id = crypto.randomUUID();
  const date = new Date().toLocaleDateString('ru-RU');

  db.prepare(`
    INSERT INTO tournaments
    (id, title, game, date, participants_count, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    id,
    title.trim(),
    game.trim(),
    date,
    participantsCount,
    'Запланирован'
  );

  res.status(201).json(getTournament(id));
});



// Получение статистики турнира
router.get('/:id/statistics', (req, res) => {
  const statistics = getTournamentStatistics(
    db,
    req.params.id
  );

  if (!statistics) {
    return res.status(404).json({
      error: 'Турнир не найден'
    });
  }

  res.json(statistics);
});


// Получение существующей сетки
router.get('/:id/bracket', (req, res) => {
  if (!getTournament(req.params.id)) {
    return res.status(404).json({
      error: 'Турнир не найден'
    });
  }

  res.json(getBracket(db, req.params.id));
});

// Генерация новой сетки
router.post('/:id/bracket', (req, res) => {
  const tournament = getTournament(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      error: 'Турнир не найден'
    });
  }

  if (tournament.participantsCount < 2) {
    return res.status(400).json({
      error: 'Для генерации необходимо минимум 2 участника'
    });
  }

  const existingBracket = getBracket(db, req.params.id);

  const hasCompletedMatches = existingBracket.rounds.some(
    (round) => round.matches.some(
      (match) => match.status === 'completed'
    )
  );

  if (hasCompletedMatches) {
    return res.status(409).json({
      error: 'Нельзя пересоздать сетку после завершения матчей'
    });
  }

  try {
    const bracket = generateBracket(db, req.params.id);
    syncTournamentStatus(req.params.id);
    res.status(201).json(bracket);
  } catch (error) {
    console.error(error);

    res.status(400).json({
      error: error.message || 'Ошибка генерации сетки'
    });
  }
});

// Удаление турнира
router.delete('/:id', (req, res) => {
  const result = db.prepare(`
    DELETE FROM tournaments WHERE id = ?
  `).run(req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({
      error: 'Турнир не найден'
    });
  }

  res.status(204).end();
});

module.exports = router;
