const express = require('express');

const db = require('../db');
const { getTournament, syncTournamentStatus } = require('../services/tournamentService');
const { getBracket, generateBracket } = require('../services/bracket');

const router = express.Router();

// Добавление участника
router.post('/:id/participants', (req, res) => {
  const tournamentId = req.params.id;
  const name = req.body.name;

  const tournament = getTournament(tournamentId);

  if (!tournament) {
    return res.status(404).json({
      error: 'Турнир не найден'
    });
  }

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({
      error: 'Укажи имя участника'
    });
  }

  if (name.trim().length > 40) {
    return res.status(400).json({
      error: 'Имя не должно превышать 40 символов'
    });
  }

  if (tournament.participantsCount >= tournament.maxParticipants) {
    return res.status(400).json({
      error: 'Турнир уже заполнен'
    });
  }

  const existing = db.prepare(`
    SELECT id FROM participants
    WHERE tournament_id = ? AND name = ? COLLATE NOCASE
  `).get(tournamentId, name.trim());

  if (existing) {
    return res.status(400).json({
      error: 'Такой участник уже добавлен'
    });
  }

  const position = db.prepare(`
    SELECT COALESCE(MAX(position), -1) + 1 AS nextPosition
    FROM participants
    WHERE tournament_id = ?
  `).get(tournamentId).nextPosition;

  const transaction = db.transaction(() => {
    db.prepare(`
      DELETE FROM matches WHERE tournament_id = ?
    `).run(tournamentId);

    db.prepare(`
      INSERT INTO participants
      (tournament_id, name, position)
      VALUES (?, ?, ?)
    `).run(tournamentId, name.trim(), position);
  });

  transaction();

  syncTournamentStatus(tournamentId);

  res.status(201).json(getTournament(tournamentId));
});

// Удаление участника
router.delete(
  '/:id/participants/:participantId',
  (req, res) => {
    const tournamentId = req.params.id;
    const participantId = Number(req.params.participantId);

    if (!getTournament(tournamentId)) {
      return res.status(404).json({
        error: 'Турнир не найден'
      });
    }

    const participant = db.prepare(`
      SELECT id FROM participants
      WHERE id = ? AND tournament_id = ?
    `).get(participantId, tournamentId);

    if (!participant) {
      return res.status(404).json({
        error: 'Участник не найден'
      });
    }

    const transaction = db.transaction(() => {
      db.prepare(`
        DELETE FROM matches WHERE tournament_id = ?
      `).run(tournamentId);

      db.prepare(`
        DELETE FROM participants
        WHERE id = ? AND tournament_id = ?
      `).run(participantId, tournamentId);
    });

    transaction();
    syncTournamentStatus(tournamentId);

    res.json(getTournament(tournamentId));
  }
);

// Изменение порядка участников
router.patch(
  '/:id/participants/reorder',
  (req, res) => {
    const tournamentId = req.params.id;
    const participantIds = req.body.participantIds;

    if (!getTournament(tournamentId)) {
      return res.status(404).json({
        error: 'Турнир не найден'
      });
    }

    if (
      !Array.isArray(participantIds) ||
      !participantIds.every(Number.isSafeInteger)
    ) {
      return res.status(400).json({
        error: 'Некорректный список участников'
      });
    }

    const currentIds = db.prepare(`
      SELECT id FROM participants
      WHERE tournament_id = ?
    `).all(tournamentId).map(p => p.id);

    if (
      participantIds.length !== currentIds.length ||
      new Set(participantIds).size !== participantIds.length ||
      !participantIds.every(id => currentIds.includes(id))
    ) {
      return res.status(400).json({
        error: 'Список участников не совпадает с базой данных'
      });
    }

    const updatePosition = db.prepare(`
      UPDATE participants
      SET position = ?
      WHERE id = ? AND tournament_id = ?
    `);


    const hadBracket = getBracket(db, tournamentId).rounds.length > 0;


    const transaction = db.transaction(() => {
      participantIds.forEach((id, index) => {
        updatePosition.run(index, id, tournamentId);
      });
    });

    transaction();

    if (hadBracket) {
      generateBracket(db, tournamentId);
    }

    syncTournamentStatus(tournamentId);
    res.json(getTournament(tournamentId));
  }
);

module.exports = router;
